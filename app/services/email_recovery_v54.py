"""JADE_CAIRO_PANELS v102 (upgraded from v54) - Universal Email OTP Password Recovery + Resilient Gmail SMTP Engine.

Fixes `[Errno 104] Connection reset by peer` on Egyptian ISPs (WE / Etisalat / Vodafone / Orange) & Android Termux:
- Prefers direct encrypted TLS on Port 465 (`SMTP_SSL`) over explicit IPv4 (`AF_INET`) to bypass broken IPv6 CGNAT
  resets and router/ISP cleartext `STARTTLS` DPI resets on Port 587.
- Automatically fails over across:
    1. `smtp.gmail.com:465` (Implicit TLS over IPv4)
    2. `smtp.gmail.com:587` (STARTTLS over IPv4)
    3. `smtp.googlemail.com:465` (Implicit TLS over IPv4)
    4. `smtp.googlemail.com:587` (STARTTLS over IPv4)
    5. Google DNS-over-HTTPS (`https://dns.google/resolve`) IPv4 A-records on Port 465 & 587
    6. Standard dual-stack (`465` SSL -> `587` STARTTLS) fallback
- Sanitizes invisible RTL/LTR Unicode bidi marks and non-breaking spaces (`&nbsp;`) from copied 16-char App Passwords.
- Auto-loads Android Termux CA bundle (`/data/data/com.termux/files/usr/etc/tls/cert.pem` or `certifi`) when needed.
- Preserves 100% of existing Admin manual password reset and Admin PIN/password recovery flows.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from email.header import Header
from email.message import EmailMessage
from email.utils import formataddr
import json
import os
from pathlib import Path
import re
import secrets
import smtplib
import socket
import ssl
import urllib.request
import uuid

from flask import current_app, jsonify, request
from sqlalchemy import select

from app.models.accounts import User
from app.models.operations_extended import OperationalAuditLog
import app.security.admin_pin as _ap
AdminPinSecurityState = getattr(_ap, "AdminPinSecurityState", None)
LoginSecurityState = getattr(_ap, "LoginSecurityState", None)
from app.security.admin_pin import (
    _revoke_sessions,
    _utc,
    hash_password,
    verify_admin_pin,
    verify_password,
)
from app.security.service import check_ip_rate_limit, record_ip_login_failure
from app.services.user_profiles import get_user_profile_extras

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
INVISIBLE_STRIP_RE = re.compile(r"[\s\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\xa0]+")
PW_STRIP_RE = re.compile(r"[\s\-\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\xa0]+")
OTP_EXPIRY_MINUTES = 15
OTP_RESEND_COOLDOWN_SECONDS = 45
OTP_MAX_ATTEMPTS = 250

TERMUX_CA_CANDIDATES = (
    "/data/data/com.termux/files/usr/etc/tls/cert.pem",
    "/data/data/com.termux/files/usr/etc/ssl/certs/ca-certificates.crt",
    "/etc/ssl/certs/ca-certificates.crt",
)


def _clean_email(val: str | None) -> str:
    return INVISIBLE_STRIP_RE.sub("", str(val or "")).strip()


def _clean_app_password(val: str | None) -> str:
    return PW_STRIP_RE.sub("", str(val or "")).strip()


def _project_root() -> Path:
    return Path(current_app.root_path).resolve().parent


def _instance_dir(root: Path | None = None) -> Path:
    r = root or _project_root()
    d = r / "instance"
    d.mkdir(parents=True, exist_ok=True)
    return d


def _uploads_dir(root: Path | None = None) -> Path:
    r = root or _project_root()
    d = r / "uploads"
    d.mkdir(parents=True, exist_ok=True)
    return d


def _smtp_cfg_file(root: Path | None = None) -> Path:
    return _instance_dir(root) / "smtp_config.json"


def _otp_state_file(root: Path | None = None) -> Path:
    return _instance_dir(root) / "email_otp_states.json"


def load_smtp_config(root: Path | None = None) -> dict:
    p = _smtp_cfg_file(root)
    cfg = {
        "enabled": True,
        "smtp_host": "smtp.gmail.com",
        "smtp_port": 465,
        "sender_email": "",
        "app_password": "",
        "sender_name": "JADE TEXTILE CAIRO. ELECTRICAL PANELS.",
    }
    if p.is_file():
        try:
            raw = json.loads(p.read_text("utf-8"))
            if isinstance(raw, dict):
                cfg.update(raw)
        except Exception:
            pass
    if not cfg.get("sender_email") and os.environ.get("JADE_SMTP_EMAIL"):
        cfg["sender_email"] = os.environ["JADE_SMTP_EMAIL"]
    if not cfg.get("app_password") and os.environ.get("JADE_SMTP_APP_PASSWORD"):
        cfg["app_password"] = os.environ["JADE_SMTP_APP_PASSWORD"]

    cfg["sender_email"] = _clean_email(cfg.get("sender_email"))
    cfg["app_password"] = _clean_app_password(cfg.get("app_password"))
    cfg["smtp_host"] = _clean_email(cfg.get("smtp_host")) or "smtp.gmail.com"
    try:
        cfg["smtp_port"] = int(cfg.get("smtp_port") or 465)
    except Exception:
        cfg["smtp_port"] = 465
    return cfg


def save_smtp_config(new_data: dict, root: Path | None = None) -> dict:
    cur = load_smtp_config(root)
    sender_email = _clean_email(new_data.get("sender_email", cur.get("sender_email", "")))
    raw_pw = _clean_app_password(new_data.get("app_password"))
    app_pw = raw_pw if raw_pw else _clean_app_password(cur.get("app_password"))
    host = _clean_email(new_data.get("smtp_host") or cur.get("smtp_host")) or "smtp.gmail.com"
    try:
        port = int(new_data.get("smtp_port") or cur.get("smtp_port") or 465)
    except Exception:
        port = 465
    sender_name = str(
        new_data.get("sender_name") or cur.get("sender_name") or "JADE TEXTILE CAIRO. ELECTRICAL PANELS."
    ).strip()
    enabled = bool(new_data.get("enabled", True))

    clean = {
        "enabled": enabled,
        "smtp_host": host,
        "smtp_port": port,
        "sender_email": sender_email,
        "app_password": app_pw,
        "sender_name": sender_name,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    p = _smtp_cfg_file(root)
    tmp = p.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(clean, ensure_ascii=False, indent=2), "utf-8")
    os.replace(tmp, p)
    return clean


def _persist_working_transport(host: str, port: int, transport_tag: str, root: Path | None = None) -> None:
    try:
        p = _smtp_cfg_file(root)
        if not p.is_file():
            return
        raw = json.loads(p.read_text("utf-8"))
        if not isinstance(raw, dict):
            return
        if raw.get("smtp_port") == port and raw.get("last_working_transport") == transport_tag:
            return
        raw["smtp_host"] = host
        raw["smtp_port"] = port
        raw["last_working_transport"] = transport_tag
        tmp = p.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(raw, ensure_ascii=False, indent=2), "utf-8")
        os.replace(tmp, p)
    except Exception:
        pass


def public_smtp_view(cfg: dict) -> dict:
    pw = _clean_app_password(cfg.get("app_password"))
    has_pw = len(pw) > 0
    masked = ("•••• •••• •••• " + pw[-2:]) if len(pw) >= 4 else ("••••" if has_pw else "")
    return {
        "enabled": bool(cfg.get("enabled", True)),
        "configured": bool(cfg.get("sender_email") and has_pw),
        "smtp_host": cfg.get("smtp_host", "smtp.gmail.com"),
        "smtp_port": cfg.get("smtp_port", 465),
        "sender_email": cfg.get("sender_email", ""),
        "sender_name": cfg.get("sender_name", "JADE TEXTILE CAIRO. ELECTRICAL PANELS."),
        "has_app_password": has_pw,
        "masked_app_password": masked,
    }


def mask_email(email: str) -> str:
    e = _clean_email(email)
    if "@" not in e:
        return "***"
    local, dom = e.split("@", 1)
    if len(local) <= 2:
        m_local = local[:1] + "***"
    elif len(local) <= 4:
        m_local = local[:2] + "***"
    else:
        m_local = local[:2] + "***" + local[-2:]
    return f"{m_local}@{dom}"


def _build_ssl_context() -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    try:
        ctx.minimum_version = ssl.TLSVersion.TLSv1_2
    except Exception:
        pass

    need_ca = False
    try:
        need_ca = int(ctx.cert_store_stats().get("x509_ca", 0)) == 0
    except Exception:
        need_ca = False

    if need_ca:
        loaded = False
        try:
            import certifi  # type: ignore

            ca_p = certifi.where()
            if ca_p and os.path.isfile(ca_p):
                ctx.load_verify_locations(cafile=ca_p)
                loaded = True
        except Exception:
            pass
        if not loaded:
            for cand in TERMUX_CA_CANDIDATES:
                if os.path.isfile(cand):
                    try:
                        ctx.load_verify_locations(cafile=cand)
                        break
                    except Exception:
                        continue
    return ctx


class _FixedIPSMTP_SSL(smtplib.SMTP_SSL):
    """Connects TCP directly to an IPv4 address while preserving TLS SNI & hostname verification."""

    def __init__(
        self,
        sni_host: str,
        target_ip: str,
        port: int,
        *,
        context: ssl.SSLContext,
        timeout: float = 9.0,
    ):
        self._target_ip = target_ip
        self._sni_host = sni_host
        super().__init__(
            host=sni_host,
            port=port,
            local_hostname="localhost",
            timeout=timeout,
            context=context,
        )

    def _get_socket(self, host, port, timeout):
        raw_sock = socket.create_connection((self._target_ip, port), timeout, self.source_address)
        try:
            raw_sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        except Exception:
            pass
        return self.context.wrap_socket(raw_sock, server_hostname=self._sni_host)


class _FixedIPSMTP(smtplib.SMTP):
    """Connects TCP directly to an IPv4 address for STARTTLS while keeping `self._host = sni_host`."""

    def __init__(self, sni_host: str, target_ip: str, port: int, *, timeout: float = 9.0):
        self._target_ip = target_ip
        self._sni_host = sni_host
        super().__init__(
            host=sni_host,
            port=port,
            local_hostname="localhost",
            timeout=timeout,
        )

    def _get_socket(self, host, port, timeout):
        raw_sock = socket.create_connection((self._target_ip, port), timeout, self.source_address)
        try:
            raw_sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        except Exception:
            pass
        return raw_sock


def _resolve_ipv4_addrs(host: str, port: int) -> list[str]:
    ips: list[str] = []
    try:
        infos = socket.getaddrinfo(host, port, socket.AF_INET, socket.SOCK_STREAM)
        for info in infos:
            ip = info[4][0]
            if ip and ip not in ips:
                ips.append(ip)
    except Exception:
        pass
    return ips


def _resolve_ipv4_via_doh(host: str, ctx: ssl.SSLContext) -> list[str]:
    ips: list[str] = []
    url = f"https://dns.google/resolve?name={host}&type=A"
    try:
        req = urllib.request.Request(url, headers={"Accept": "application/dns-json", "User-Agent": "JadePanels/1.0"})
        with urllib.request.urlopen(req, timeout=5.0, context=ctx) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="replace"))
        for ans in data.get("Answer") or []:
            if int(ans.get("type") or 0) == 1:
                ip = str(ans.get("data") or "").strip()
                if ip and ip not in ips:
                    ips.append(ip)
    except Exception:
        pass
    return ips


def _deliver_over_single_attempt(
    *,
    sni_host: str,
    target_ip: str | None,
    port: int,
    use_ssl: bool,
    ctx: ssl.SSLContext,
    sender: str,
    pw: str,
    msg: EmailMessage,
    timeout: float = 9.0,
) -> None:
    if use_ssl:
        if target_ip:
            with _FixedIPSMTP_SSL(sni_host, target_ip, port, context=ctx, timeout=timeout) as srv:
                srv.ehlo("localhost")
                srv.login(sender, pw)
                srv.send_message(msg)
        else:
            with smtplib.SMTP_SSL(
                sni_host, port, local_hostname="localhost", timeout=timeout, context=ctx
            ) as srv:
                srv.ehlo("localhost")
                srv.login(sender, pw)
                srv.send_message(msg)
    else:
        if target_ip:
            with _FixedIPSMTP(sni_host, target_ip, port, timeout=timeout) as srv:
                srv.ehlo("localhost")
                srv.starttls(context=ctx)
                srv.ehlo("localhost")
                srv.login(sender, pw)
                srv.send_message(msg)
        else:
            with smtplib.SMTP(sni_host, port, local_hostname="localhost", timeout=timeout) as srv:
                srv.ehlo("localhost")
                srv.starttls(context=ctx)
                srv.ehlo("localhost")
                srv.login(sender, pw)
                srv.send_message(msg)


def send_smtp_email(
    *,
    to_email: str,
    subject: str,
    text_body: str,
    html_body: str,
    root: Path | None = None,
) -> tuple[bool, str]:
    cfg = load_smtp_config(root)
    if not cfg.get("enabled", True):
        return (False, "إرسال البريد متوقف حالياً من الإعدادات.")

    sender = _clean_email(cfg.get("sender_email"))
    pw = _clean_app_password(cfg.get("app_password"))
    primary_host = _clean_email(cfg.get("smtp_host")) or "smtp.gmail.com"
    sender_name = (cfg.get("sender_name") or "JADE TEXTILE EGYPT").strip()
    clean_to = _clean_email(to_email)

    if not sender or not pw:
        return (False, "يرجى إدخال إيميل الإرسال وكود App Password وحفظهما بالـ PIN أولاً.")

    if len(pw) != 16 and primary_host in ("smtp.gmail.com", "smtp.googlemail.com"):
        return (
            False,
            f"كود App Password المحفوظ طوله ({len(pw)}) حرفاً — يجب أن يكون 16 حرفاً إنجليزياً بالضبط من صفحة كلمات مرور التطبيقات في جوجل.",
        )

    msg = EmailMessage()
    msg["Subject"] = subject
    try:
        encoded_name = str(Header(sender_name, "utf-8"))
        msg["From"] = formataddr((encoded_name, sender))
    except Exception:
        msg["From"] = sender
    msg["To"] = clean_to
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    ctx = _build_ssl_context()

    hosts_to_try = [primary_host]
    if primary_host.lower() == "smtp.gmail.com":
        hosts_to_try.append("smtp.googlemail.com")
    elif primary_host.lower() == "smtp.googlemail.com":
        hosts_to_try.append("smtp.gmail.com")

    # Build ordered attempt plan:
    # 1. Explicit IPv4 + Port 465 Implicit TLS (bypasses WE/Egypt Port-587 DPI reset & broken IPv6!)
    # 2. Explicit IPv4 + Port 587 STARTTLS
    # 3. Alternate Google SMTP hostname over IPv4 (465 SSL -> 587 STARTTLS)
    # 4. Google DNS-over-HTTPS (port 443) IPv4 A-record fallback (465 SSL -> 587 STARTTLS)
    # 5. Standard dual-stack fallback (465 SSL -> 587 STARTTLS)
    attempts: list[tuple[str, str | None, int, bool, str]] = []
    seen_targets: set[tuple[str, int, bool]] = set()

    for h in hosts_to_try:
        v4_list = _resolve_ipv4_addrs(h, 465) or _resolve_ipv4_addrs(h, 587)
        for ip in v4_list[:2]:
            if (ip, 465, True) not in seen_targets:
                seen_targets.add((ip, 465, True))
                attempts.append((h, ip, 465, True, f"{h}:465:ssl_ipv4"))
            if (ip, 587, False) not in seen_targets:
                seen_targets.add((ip, 587, False))
                attempts.append((h, ip, 587, False, f"{h}:587:starttls_ipv4"))

    if primary_host.lower() in ("smtp.gmail.com", "smtp.googlemail.com"):
        doh_ips = _resolve_ipv4_via_doh("smtp.gmail.com", ctx)
        for ip in doh_ips[:2]:
            if (ip, 465, True) not in seen_targets:
                seen_targets.add((ip, 465, True))
                attempts.append(("smtp.gmail.com", ip, 465, True, "smtp.gmail.com:465:ssl_doh_ipv4"))
            if (ip, 587, False) not in seen_targets:
                seen_targets.add((ip, 587, False))
                attempts.append(("smtp.gmail.com", ip, 587, False, "smtp.gmail.com:587:starttls_doh_ipv4"))

    attempts.append((primary_host, None, 465, True, f"{primary_host}:465:ssl_auto"))
    attempts.append((primary_host, None, 587, False, f"{primary_host}:587:starttls_auto"))

    # Prioritize last known working port mode if recorded
    last_good = str(cfg.get("last_working_transport") or "")
    if last_good:
        attempts.sort(key=lambda item: 0 if item[4] == last_good else 1)

    errors_seen: list[str] = []
    for sni_host, target_ip, port, use_ssl, tag in attempts:
        try:
            _deliver_over_single_attempt(
                sni_host=sni_host,
                target_ip=target_ip,
                port=port,
                use_ssl=use_ssl,
                ctx=ctx,
                sender=sender,
                pw=pw,
                msg=msg,
                timeout=8.5,
            )
            _persist_working_transport(sni_host, port, tag, root)
            return (True, "sent")
        except smtplib.SMTPAuthenticationError:
            return (
                False,
                "رفض جوجل تسجيل الدخول: تأكد أن كود App Password المكون من 16 حرفاً صحيح وتم استخراجه من نفس الإيميل المكتوب في خانة إيميل الإرسال ("
                + sender
                + ")، ثم احفظه بالـ PIN مجدداً.",
            )
        except smtplib.SMTPRecipientsRefused:
            return (False, f"عنوان البريد المرسل إليه غير مقبول: {clean_to}")
        except ssl.SSLError as exc:
            errors_seen.append(f"[{tag}] SSL: {exc}")
        except OSError as exc:
            errors_seen.append(f"[{tag}] {exc}")
        except Exception as exc:
            errors_seen.append(f"[{tag}] {exc}")

    last_err = errors_seen[0] if errors_seen else "unknown_network_error"
    return (
        False,
        "تعذر الوصول لخوادم بريد جوجل على المنفذين 465 و587 من الشبكة الحالية (قد يكون راوتر الواي فاي أو VPN يحجب منافذ البريد الخارجي SMTP). جرب إيقاف أي VPN أو افتح بيانات الهاتف (Mobile Data / باقة الموبايل) وجرب إرسال رسالة الاختبار. التفاصيل: "
        + last_err,
    )


def _resolve_user_recovery_email(db, user: User, root: Path | None = None) -> tuple[str, str]:
    """Return (recovery_email, display_name) for any role (technician, visitor, admin)."""
    r = root or _project_root()
    extras = get_user_profile_extras(_uploads_dir(r), db, user, _instance_dir(r))
    rec_email = _clean_email(extras.get("recovery_email") or extras.get("email")).lower()
    disp_name = str(
        extras.get("full_name")
        or extras.get("display_name")
        or getattr(user, "full_name", "")
        or getattr(user, "display_name", "")
        or user.username
    ).strip()

    if not rec_email and user.role == "admin":
        st = db.get(AdminPinSecurityState, user.id) if AdminPinSecurityState is not None else None
        if st and st.recovery_email:
            rec_email = _clean_email(st.recovery_email).lower()

    if not rec_email and getattr(user, "email", None):
        rec_email = _clean_email(getattr(user, "email")).lower()

    return rec_email, disp_name


def find_user_for_email_recovery(
    db, identifier: str, root: Path | None = None
) -> tuple[User | None, str, str, str]:
    """Resolve active user by username (e.g. Darsh11 / @Darsh11) OR registered recovery email."""
    clean = (identifier or "").strip()
    if clean.startswith("@"):
        clean = clean[1:].strip()
    if not clean:
        return (None, "", "", "identifier_required")

    active_users = db.scalars(select(User)).all()
    valid_users = [
        u
        for u in active_users
        if getattr(u, "status", "active") not in ("deleted", "disabled", "suspended")
    ]

    if "@" in clean:
        target_email = _clean_email(clean).lower()
        matches: list[tuple[User, str, str]] = []
        for u in valid_users:
            em, dname = _resolve_user_recovery_email(db, u, root)
            if em and em == target_email:
                matches.append((u, em, dname))
        if not matches:
            return (None, "", "", "email_not_registered_to_any_active_account")
        if len(matches) > 1:
            return (None, "", "", "multiple_accounts_share_email_enter_username")
        u, em, dname = matches[0]
        return (u, em, dname, "")

    uname_low = clean.lower()
    matched_user = next((u for u in valid_users if (u.username or "").lower() == uname_low), None)
    if matched_user is None:
        return (None, "", "", "account_not_found")
    em, dname = _resolve_user_recovery_email(db, matched_user, root)
    if not em or not EMAIL_RE.match(em):
        return (matched_user, "", dname, "account_has_no_registered_email")
    return (matched_user, em, dname, "")


def _load_otp_states(root: Path | None = None) -> dict:
    p = _otp_state_file(root)
    if not p.is_file():
        return {}
    try:
        d = json.loads(p.read_text("utf-8"))
        return d if isinstance(d, dict) else {}
    except Exception:
        return {}


def _save_otp_states(states: dict, root: Path | None = None) -> None:
    p = _otp_state_file(root)
    tmp = p.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(states, ensure_ascii=False, indent=2), "utf-8")
    os.replace(tmp, p)


def _build_otp_email_bodies(username: str, display_name: str, code: str) -> tuple[str, str, str]:
    subj = f"كود استعادة كلمة المرور ({code}) - JADE TEXTILE CAIRO. ELECTRICAL PANELS."
    txt = (
        f"مرحباً {display_name} (@{username})،\n\n"
        f"كود استعادة كلمة المرور الخاص بحسابك في نظام اللوحات الكهربائية (JADE TEXTILE CAIRO. ELECTRICAL PANELS.) هو:\n\n"
        f"    {code}\n\n"
        f"هذا الكود صالح لمدة {OTP_EXPIRY_MINUTES} دقيقة فقط.\n"
        f"إذا لم تطلب استعادة كلمة المرور، يمكنك تجاهل هذه الرسالة بأمان.\n"
    )
    html = f"""<!doctype html>
<html dir="rtl" lang="ar">
<body style="font-family:Tahoma,Arial,sans-serif;background:#F8FAFC;padding:20px;color:#0F172A;">
  <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1.5px solid #CBD5E1;border-radius:14px;padding:22px;">
    <h2 style="color:#0A4D9C;margin:0 0 10px 0;font-size:18px;">JADE TEXTILE CAIRO. ELECTRICAL PANELS.</h2>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">
      مرحباً <strong>{display_name}</strong> (<span dir="ltr">@{username}</span>)،
    </p>
    <p style="font-size:13.5px;line-height:1.6;margin:0 0 14px 0;">
      استخدم كود التحقق التالي لتعيين كلمة مرور جديدة لحسابك:
    </p>
    <div dir="ltr" style="text-align:center;font-size:28px;font-weight:800;letter-spacing:6px;color:#0A4D9C;background:#EFF6FF;border:1.5px dashed #60A5FA;border-radius:12px;padding:14px;margin:14px 0;">
      {code}
    </div>
    <p style="font-size:12px;color:#64748B;margin:12px 0 0 0;">
      صلاحية الكود {OTP_EXPIRY_MINUTES} دقيقة. في حال تعذر الاستعادة يمكنك دائماً مراجعة مدير النظام (الأدمن).
    </p>
  </div>
</body>
</html>"""
    return subj, txt, html


def request_universal_email_otp(
    db, *, identifier: str, ip_addr: str | None = None, root: Path | None = None
) -> tuple[bool, int, dict]:
    r = root or _project_root()
    cfg = load_smtp_config(r)
    if not (cfg.get("sender_email") and cfg.get("app_password")):
        return (
            False,
            400,
            {
                "ok": False,
                "error": "smtp_not_configured",
                "message_ar": "لم يتم ضبط بريد الإرسال (Gmail SMTP) في إعدادات الأدمن بعد. يمكنك استعادة كلمة المرور فوراً عن طريق مدير النظام (الأدمن).",
            },
        )

    user, rec_email, disp_name, err_code = find_user_for_email_recovery(db, identifier, r)
    if err_code or user is None:
        msg_map = {
            "identifier_required": "يرجى إدخال اسم المستخدم أو البريد الإلكتروني المسجل.",
            "account_not_found": "اسم المستخدم غير موجود — تأكد من كتابته بشكل صحيح (مثل Darsh11).",
            "account_has_no_registered_email": "لا يوجد بريد استعادة مسجل لهذا الحساب — يرجى مراجعة مدير النظام (الأدمن) لإعادة تعيين كلمة المرور.",
            "email_not_registered_to_any_active_account": "هذا البريد الإلكتروني غير مسجل لأي حساب نشط — جرب إدخال اسم المستخدم أو راجع الأدمن.",
            "multiple_accounts_share_email_enter_username": "هذا البريد مرتبط بأكثر من حساب — يرجى كتابة اسم المستخدم المحدد (مثل Darsh11).",
        }
        return (
            False,
            404 if "not_found" in err_code or "not_registered" in err_code else 400,
            {"ok": False, "error": err_code, "message_ar": msg_map.get(err_code, err_code)},
        )

    now = datetime.now(timezone.utc)
    states = _load_otp_states(r)
    uid = str(user.id)
    prev = states.get(uid)
    if isinstance(prev, dict) and prev.get("issued_at"):
        try:
            issued_dt = datetime.fromisoformat(str(prev["issued_at"]))
            if (now - issued_dt).total_seconds() < OTP_RESEND_COOLDOWN_SECONDS:
                wait_s = int(OTP_RESEND_COOLDOWN_SECONDS - (now - issued_dt).total_seconds())
                return (
                    False,
                    429,
                    {
                        "ok": False,
                        "error": "cooldown_active",
                        "message_ar": f"تم إرسال كود بالفعل — يرجى الانتظار {wait_s} ثانية قبل طلب كود جديد.",
                    },
                )
        except Exception:
            pass

    code = f"{secrets.randbelow(1000000):06d}"
    subj, txt, html = _build_otp_email_bodies(user.username, disp_name, code)
    sent_ok, send_reason = send_smtp_email(
        to_email=rec_email, subject=subj, text_body=txt, html_body=html, root=r
    )
    if not sent_ok:
        return (
            False,
            502,
            {
                "ok": False,
                "error": send_reason,
                "message_ar": send_reason,
            },
        )

    states[uid] = {
        "user_id": uid,
        "username": user.username,
        "email": rec_email,
        "code_hash": hash_password(code),
        "issued_at": now.isoformat(),
        "expires_at": (now + timedelta(minutes=OTP_EXPIRY_MINUTES)).isoformat(),
        "failed_attempts": 0,
    }
    _save_otp_states(states, r)

    try:
        db.add(
            OperationalAuditLog(
                id=str(uuid.uuid4()),
                actor_user_id=user.id,
                action="email_recovery_otp_sent",
                entity_type="user",
                entity_id=user.username,
                details=f"Sent 6-digit password recovery OTP to {mask_email(rec_email)}",
                ip_address=ip_addr,
            )
        )
        db.commit()
    except Exception:
        db.rollback()

    return (
        True,
        200,
        {
            "ok": True,
            "username": user.username,
            "masked_email": mask_email(rec_email),
            "expires_minutes": OTP_EXPIRY_MINUTES,
        },
    )


def confirm_universal_email_otp(
    db,
    *,
    identifier: str,
    code: str,
    new_password: str,
    ip_addr: str | None = None,
    root: Path | None = None,
) -> tuple[bool, int, dict]:
    r = root or _project_root()
    clean_code = _clean_app_password(code)
    if not clean_code or len(clean_code) != 6 or not clean_code.isdigit():
        return (
            False,
            400,
            {"ok": False, "error": "invalid_code_format", "message_ar": "يرجى إدخال كود التحقق المكون من 6 أرقام."},
        )
    if not isinstance(new_password, str) or len(new_password) < 8:
        return (
            False,
            400,
            {
                "ok": False,
                "error": "weak_password",
                "message_ar": "كلمة المرور الجديدة يجب أن تكون 8 حروف أو أرقام على الأقل.",
            },
        )

    user, _, _, err_code = find_user_for_email_recovery(db, identifier, r)
    if err_code or user is None:
        return (
            False,
            400,
            {"ok": False, "error": "invalid_or_expired_code", "message_ar": "كود التحقق غير صحيح أو منتهي الصلاحية."},
        )

    states = _load_otp_states(r)
    uid = str(user.id)
    st = states.get(uid)
    now = datetime.now(timezone.utc)
    if not isinstance(st, dict) or not st.get("code_hash") or not st.get("expires_at"):
        return (
            False,
            403,
            {"ok": False, "error": "no_active_code", "message_ar": "لا يوجد كود نشط — اضغط إرسال الكود أولاً."},
        )

    try:
        exp_dt = datetime.fromisoformat(str(st["expires_at"]))
        if now >= exp_dt:
            states.pop(uid, None)
            _save_otp_states(states, r)
            return (
                False,
                403,
                {"ok": False, "error": "code_expired", "message_ar": "انتهت صلاحية الكود (15 دقيقة) — اطلب كوداً جديداً."},
            )
    except Exception:
        states.pop(uid, None)
        _save_otp_states(states, r)
        return (False, 403, {"ok": False, "error": "code_expired", "message_ar": "انتهت صلاحية الكود."})

    if not verify_password(clean_code, str(st["code_hash"])):
        fails = int(st.get("failed_attempts") or 0) + 1
        if fails >= OTP_MAX_ATTEMPTS:
            states.pop(uid, None)
        else:
            st["failed_attempts"] = fails
            states[uid] = st
        _save_otp_states(states, r)
        if ip_addr:
            record_ip_login_failure(db, ip_addr)
        return (
            False,
            403,
            {"ok": False, "error": "wrong_code", "message_ar": "كود التحقق غير صحيح — تأكد من آخر رسالة وصلت لبريدك."},
        )

    cur = _utc(None)
    user.password_hash = hash_password(new_password)
    if hasattr(user, "password_changed_at"):
        user.password_changed_at = cur
    if hasattr(user, "must_change_password"):
        user.must_change_password = False
    if hasattr(user, "force_password_change"):
        user.force_password_change = False

    lst = db.get(LoginSecurityState, user.username.lower()) if LoginSecurityState is not None else None
    if lst:
        lst.failed_attempts = 0
        lst.locked_until = None

    _revoke_sessions(db, user.id, "email_recovery", cur)
    states.pop(uid, None)
    _save_otp_states(states, r)

    db.add(
        OperationalAuditLog(
            id=str(uuid.uuid4()),
            actor_user_id=user.id,
            action="password_recovered_via_email",
            entity_type="user",
            entity_id=user.username,
            details=f"User @{user.username} ({user.role}) reset password via verified email OTP",
            ip_address=ip_addr,
        )
    )
    db.commit()

    return (
        True,
        200,
        {
            "ok": True,
            "username": user.username,
            "message_ar": f"تم تغيير كلمة المرور للحساب @{user.username} بنجاح — يمكنك تسجيل الدخول الآن.",
        },
    )


def register_v54_email_recovery_routes(api_bp, _db_fn, _actor_fn, _ip_fn) -> None:
    if getattr(api_bp, "_jade_v54_email_rec_registered", False):
        return
    api_bp._jade_v54_email_rec_registered = True

    @api_bp.post("/auth/email-recovery/request-v54")
    def auth_email_recovery_request_v54():
        db = _db_fn()
        ip = _ip_fn()
        if not check_ip_rate_limit(db, ip)[0]:
            return (
                jsonify({"ok": False, "error": "ip_rate_limited", "message_ar": "محاولات كثيرة — انتظر قليلاً ثم حاول مجدداً."}),
                429,
            )
        payload = request.get_json(silent=True) or {}
        ident = str(payload.get("identifier") or payload.get("username") or payload.get("email") or "").strip()
        ok, code, body = request_universal_email_otp(db, identifier=ident, ip_addr=ip)
        return (jsonify(body), code)

    @api_bp.post("/auth/email-recovery/confirm-v54")
    def auth_email_recovery_confirm_v54():
        db = _db_fn()
        ip = _ip_fn()
        if not check_ip_rate_limit(db, ip)[0]:
            return (
                jsonify({"ok": False, "error": "ip_rate_limited", "message_ar": "محاولات كثيرة — انتظر قليلاً ثم حاول مجدداً."}),
                429,
            )
        payload = request.get_json(silent=True) or {}
        ident = str(payload.get("identifier") or "").strip()
        otp_code = str(payload.get("code") or "").strip()
        new_pw = str(payload.get("new_password") or "")
        ok, status_code, body = confirm_universal_email_otp(
            db, identifier=ident, code=otp_code, new_password=new_pw, ip_addr=ip
        )
        return (jsonify(body), status_code)

    @api_bp.get("/admin/system/smtp-config-v54")
    def admin_get_smtp_cfg_v54():
        db = _db_fn()
        actor, err = _actor_fn(db)
        if err:
            return err
        if actor.role != "admin":
            return (jsonify({"error": "admin_only"}), 403)
        return (jsonify({"ok": True, "smtp": public_smtp_view(load_smtp_config())}), 200)

    @api_bp.post("/admin/system/smtp-config-v54")
    def admin_save_smtp_cfg_v54():
        db = _db_fn()
        actor, err = _actor_fn(db)
        if err:
            return err
        if actor.role != "admin":
            return (jsonify({"error": "admin_only"}), 403)
        payload = request.get_json(silent=True) or {}
        pin = str(payload.get("admin_pin") or request.headers.get("X-Admin-Pin") or "").strip()
        pin_res = verify_admin_pin(db, admin_id=actor.user_id, pin=pin)
        pin_ok = pin_res[0] if isinstance(pin_res, tuple) else bool(pin_res)
        if not pin_ok:
            return (jsonify({"error": "invalid_admin_pin"}), 403)

        saved = save_smtp_config(payload)
        db.add(
            OperationalAuditLog(
                id=str(uuid.uuid4()),
                actor_user_id=actor.user_id,
                action="update_smtp_config",
                entity_type="system",
                entity_id="smtp",
                details=f"Updated SMTP sender={saved.get('sender_email')} host={saved.get('smtp_host')}:{saved.get('smtp_port')}",
                ip_address=_ip_fn(),
            )
        )
        db.commit()
        return (jsonify({"ok": True, "smtp": public_smtp_view(saved)}), 200)

    @api_bp.post("/admin/system/smtp-test-v54")
    def admin_test_smtp_v54():
        db = _db_fn()
        actor, err = _actor_fn(db)
        if err:
            return err
        if actor.role != "admin":
            return (jsonify({"error": "admin_only"}), 403)
        payload = request.get_json(silent=True) or {}
        to_email = _clean_email(payload.get("to_email"))
        if not EMAIL_RE.match(to_email):
            return (jsonify({"ok": False, "error": "يرجى كتابة بريد إلكتروني صحيح لاختبار الإرسال."}), 400)

        ok, reason = send_smtp_email(
            to_email=to_email,
            subject="رسالة اختبار بريد النظام - JADE TEXTILE CAIRO. ELECTRICAL PANELS.",
            text_body="تم ربط بريد النظام (Gmail SMTP) بنجاح! يمكن الآن لجميع الحسابات المسجل لها إيميل استعادة كلمة المرور تلقائياً.",
            html_body=(
                '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;padding:18px;border:1.5px solid #16A34A;border-radius:12px;background:#F0FDF4;color:#14532D;">'
                "<h3>✅ تم ربط بريد نظام JADE TEXTILE CAIRO. ELECTRICAL PANELS. بنجاح</h3>"
                "<p>تعمل الآن ميزة استعادة كلمة المرور عبر البريد الإلكتروني لجميع الحسابات المسجل لها إيميل استعادة، بجانب استعادة الأدمن اليدوية.</p>"
                "</div>"
            ),
        )
        if not ok:
            return (jsonify({"ok": False, "error": reason}), 502)
        return (jsonify({"ok": True, "sent_to": to_email}), 200)
