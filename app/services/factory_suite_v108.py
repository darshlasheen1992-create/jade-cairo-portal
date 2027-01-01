"""JADE v108 — Factory Final Suite Backend Service:
- Unified 6-Point Monthly Inspection Comparison Report & CSV Exports (syncing stage_photos['monthly_inspections'] & 'card_reports')
- Multi-Phone LAN IP Discovery & Automatic Parallel HTTPS Server on Port 5443 (enabling live QR camera & Service Worker offline PWA across all phones on factory Wi-Fi / Hotspot).
"""
from __future__ import annotations

import csv
from datetime import datetime
import io
import ipaddress
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import threading
from typing import Any

from flask import Response, jsonify, request

from app.models.accounts import User
from app.models.operations_extended import FaultReport, OperationalAuditLog
from app.models.panels import ElectricalPanel, InspectionRecord

OFFICIAL_TITLE_1LINE_V108 = "JADE TEXTILE CAIRO. ELECTRICAL PANELS."
OFFICIAL_TITLE_LINE1_V108 = "JADE TEXTILE CAIRO."
OFFICIAL_TITLE_LINE2_V108 = "ELECTRICAL PANELS."

_FALLBACK_CERT_PEM = '-----BEGIN CERTIFICATE-----\nMIIDhjCCAm6gAwIBAgIUISS67TKu1v27oksAfr7FuxXCr60wDQYJKoZIhvcNAQEL\nBQAwUTEvMC0GA1UECgwmSkFERSBURVhUSUxFIENBSVJPLiBFTEVDVFJJQ0FMIFBB\nTkVMUy4xHjAcBgNVBAMMFUpBREUtQ0FJUk8tUEFORUxTLUxBTjAeFw0yNjEyMTkw\nOTM5MDBaFw0zNjEyMTcwOTM5MDBaMFExLzAtBgNVBAoMJkpBREUgVEVYVElMRSBD\nQUlSTy4gRUxFQ1RSSUNBTCBQQU5FTFMuMR4wHAYDVQQDDBVKQURFLUNBSVJPLVBB\nTkVMUy1MQU4wggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQC0Z6JuBYi2\n4YsgeZl6K9yeAsj8IkL1MxP0eFA9o82/Gs767pzyxels3KqElDvtGjE2Vmg2CkdP\n1SvnLNSCHUc6Vg2yZ3pR2tKzyfG123g1+5dww8rv+RqaJ4K7G5gpXObWO7KunHdN\n6v42nfGad3qoGdMEVXsbMtw0bol5inlAbizslcb5VsifHQ84UYNoNISxaV0A3H1V\nASKcG2i4UpT7Zhb3LYR5kYDx+W5Qn23EnRDl2qbtF9QDPcA29ChuWzs6i6Iy7Hwq\nwDugj4LT2Zt+RgmqamgWyiag+L1fskv2w12rxc87jDb+aoYIZEQ1FmNQ2Y0wfOt7\nboyqi7mN9d4ZAgMBAAGjVjBUMD4GA1UdEQQ3MDWCCWxvY2FsaG9zdIIKamFkZS5s\nb2NhbIcEfwAAAYcEwKgrAYcEwKiJAYcEwKgBAYcEwKgAATASBgNVHRMBAf8ECDAG\nAQH/AgEAMA0GCSqGSIb3DQEBCwUAA4IBAQA9o+9lB699wcsGxkcPAII6VQIvxMXM\nN1lM60JjYLiqP78M2dIiIHHSPGj4HLVuJYZVIeIpcQvQ7Oi4SonHfKI3oq3G+y/L\nFUuWfvCy+NqnY6dmrZ0goDhVZeH136WIlmXjrtIHeV5BoV19pLPvGlssvxM6kHf9\n2rsZy4Z3ogKtCiz7N7jSIsoz/Uxgq7sZn/Ajet8H+4tFebQAcckEDrrNKuwznI2n\noVX2fqhnAXrQAmDB2Ob9JQjPiHtQ5GR3MA+fLbbUls10tjWeIZLDMQNINd5isgVS\nEce3n1bvUL4MohpKwyltwZMaFrUis+irJWx468Y9XgbW6iaSybfzsl8w\n-----END CERTIFICATE-----\n'
_FALLBACK_KEY_PEM = '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEAtGeibgWItuGLIHmZeivcngLI/CJC9TMT9HhQPaPNvxrO+u6c\n8sXpbNyqhJQ77RoxNlZoNgpHT9Ur5yzUgh1HOlYNsmd6UdrSs8nxtdt4NfuXcMPK\n7/kamieCuxuYKVzm1juyrpx3Ter+Np3xmnd6qBnTBFV7GzLcNG6JeYp5QG4s7JXG\n+VbInx0POFGDaDSEsWldANx9VQEinBtouFKU+2YW9y2EeZGA8fluUJ9txJ0Q5dqm\n7RfUAz3ANvQobls7OouiMux8KsA7oI+C09mbfkYJqmpoFsomoPi9X7JL9sNdq8XP\nO4w2/mqGCGRENRZjUNmNMHzre26Mqou5jfXeGQIDAQABAoIBAAPboYAb0zAiA6Em\nqI8RyA6C/bxSmT74ICmetwySZ7B6CMoZ9zZD4DmJQIZES0HHSR0h3Omm75537w/r\nCAJeUOsg8vsJNnbwqIfavjYG4vu4jSUGstzN5XE9fhC1Rtw/ldon/aq5Qt3iNByD\n5SpJ+tAEeVxC3baXsFjYskzslqo3h8Ii6Yiwkk0/OaaeRxa5zb9I303Ke31wHORX\nzHLIdW3iB7in5RkQVceii4y8PHcco4Xq14+tbzAEmz/sPCbMMry96SxrN0WlGRHQ\nJG6QI4547TzlirFLP3T5OpXbjQKzeHP7NpNtV23Q7+jmEG3ZinfQNQHJyT5AwpMV\nBoRhgbkCgYEA2gpkRh35HCnRvWsDebdqlpORRAGqPMTs3p1rMjxdEHTdOzNU9mR+\nA2axbGAliIlaC1x6uWl79cIUq3TxShSbhl4+qigeYiJIbN28cu/6uEefHD5Z1lPy\nRx1XMuiQxZZ62NbIXHNE7uApBNlqxx8ITZ9QlD2sxaTE3YADIyruAX0CgYEA08/l\nZMy71lIggQxtavUIUF9OcjJ4zK2+K/ujvRc8/aizICND6eCSvh7P9xxyAR14D2Pc\nx+Hc65j3h+upKw/7KAofIuhNYcDMERVZRgMAYlNVPUcGUvShHsQTmiiPyQBjtRA7\nubh+SgHgYPlG4I+fJrUoAxZJhUWhChGsXvdY8c0CgYEAigo4L5f8RVNIgSZF/gIc\nDhaAylBPiceWut1op1ZGCQwjn75A1PkMOnUCcL1yJb3nbvfujoH0w8NKuL4BoMfp\nKqlx/OIHUlOoDJxZGV9LGO3nEsd6stFUuqcdtJI+TYmWXr+j+7vScXUjIvnOux+v\nbw0kw6VEQ6CsLhtEYThllDUCgYBpEuXqNkIsVLt5KTASchG4xT7GGdGhP8NqUD/u\n6ts/vnN1yujC2bwSAnkKThskAHlxsQlyQtJ0MYMB818NVLU0LKk7iN/yUVEqXFvY\nBl8nZ82OQ3CYsHBJMd3DiMGjZcUQqkfmnuZPUlT75k1J0xWRfyalOWYpbdwwgYnv\n5mZCNQKBgAH4bT8nd+zvwPDlpqfV292sVFBczgjpPuI5h56jYggmx84HAsu3LYsM\nmNMmk692r/+Dum1TdkeIX0192olnqfRVdEwPL2BJ4BqQQbIkBF/g/FICSW82o/br\nUz2I82z827utsqhkz+tMSaHS9LO85/fIet7ALoIvuZnYssoVk7nO\n-----END RSA PRIVATE KEY-----\n'
_HTTPS_SERVER_STARTED = False
_HTTPS_LOCK = threading.Lock()
_ACTIVE_HTTPS_PORT = int(os.environ.get("JADE_HTTPS_PORT", "5443"))


def detect_lan_ips_v108() -> list[str]:
    """Detect active non-loopback IPv4 addresses on Wi-Fi / Hotspot / LAN without external traffic."""
    ips: list[str] = []
    for target in (("192.168.43.1", 80), ("10.255.255.255", 1), ("8.8.8.8", 80)):
        s = None
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.settimeout(0.15)
            s.connect(target)
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127.") and ip not in ips:
                ips.append(ip)
        except Exception:
            pass
        finally:
            if s:
                try:
                    s.close()
                except Exception:
                    pass
    try:
        host_ips = socket.gethostbyname_ex(socket.gethostname())[2]
        for ip in host_ips:
            if ip and not ip.startswith("127.") and ":" not in ip and ip not in ips:
                ips.append(ip)
    except Exception:
        pass
    # Check ip addr / ifconfig output on Android Termux if available
    for cmd in (["ip", "-4", "addr"], ["ifconfig"]):
        if not shutil.which(cmd[0]):
            continue
        try:
            out = subprocess.check_output(cmd, stderr=subprocess.DEVNULL, timeout=1.2).decode("utf-8", "ignore")
            import re as _re
            for m in _re.finditer(r"inet\s+(?:addr:)?(\d+\.\d+\.\d+\.\d+)", out):
                ip = m.group(1)
                if ip and not ip.startswith("127.") and ip not in ips:
                    ips.append(ip)
        except Exception:
            pass
    return ips


def ensure_lan_ssl_cert_v108(proj_root: Path) -> tuple[Path, Path]:
    """Ensure a valid self-signed PEM certificate + key exist in instance/ssl/ covering current LAN IPs."""
    ssl_dir = proj_root / "instance" / "ssl"
    ssl_dir.mkdir(parents=True, exist_ok=True)
    cert_path = ssl_dir / "jade_lan_cert.pem"
    key_path = ssl_dir / "jade_lan_key.pem"
    ips_meta = ssl_dir / "jade_lan_ips.json"

    cur_ips = sorted(set(["127.0.0.1", "192.168.43.1"] + detect_lan_ips_v108()))
    prev_ips: list[str] = []
    if ips_meta.is_file():
        try:
            prev_ips = json.loads(ips_meta.read_text(encoding="utf-8"))
        except Exception:
            prev_ips = []

    if cert_path.is_file() and key_path.is_file() and set(cur_ips).issubset(set(prev_ips)):
        return cert_path, key_path

    # Tier 1: python cryptography
    generated = False
    try:
        from datetime import timedelta, timezone
        from cryptography import x509 as _x509
        from cryptography.hazmat.primitives import hashes as _hashes, serialization as _ser
        from cryptography.hazmat.primitives.asymmetric import rsa as _rsa
        from cryptography.x509.oid import NameOID as _OID

        k = _rsa.generate_private_key(public_exponent=65537, key_size=2048)
        subj = _x509.Name(
            [
                _x509.NameAttribute(_OID.ORGANIZATION_NAME, OFFICIAL_TITLE_1LINE_V108),
                _x509.NameAttribute(_OID.COMMON_NAME, cur_ips[-1] if cur_ips else "JADE-CAIRO-LAN"),
            ]
        )
        now = datetime.now(timezone.utc)
        sans: list[Any] = [_x509.DNSName("localhost")]
        for ip_s in cur_ips:
            try:
                sans.append(_x509.IPAddress(ipaddress.ip_address(ip_s)))
            except Exception:
                pass
        c = (
            _x509.CertificateBuilder()
            .subject_name(subj)
            .issuer_name(subj)
            .public_key(k.public_key())
            .serial_number(_x509.random_serial_number())
            .not_valid_before(now - timedelta(days=1))
            .not_valid_after(now + timedelta(days=3650))
            .add_extension(_x509.SubjectAlternativeName(sans), critical=False)
            .add_extension(_x509.BasicConstraints(ca=True, path_length=0), critical=True)
            .sign(k, _hashes.SHA256())
        )
        cert_path.write_bytes(c.public_bytes(_ser.Encoding.PEM))
        key_path.write_bytes(
            k.private_bytes(_ser.Encoding.PEM, _ser.PrivateFormat.TraditionalOpenSSL, _ser.NoEncryption())
        )
        generated = True
    except Exception:
        pass

    # Tier 2: openssl CLI
    if not generated and shutil.which("openssl"):
        try:
            san_str = ",".join(["DNS:localhost"] + [f"IP:{ip}" for ip in cur_ips])
            subprocess.run(
                [
                    "openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes",
                    "-keyout", str(key_path), "-out", str(cert_path),
                    "-days", "3650", "-subj", "/O=JADE TEXTILE CAIRO/CN=JADE-LAN",
                    "-addext", f"subjectAltName={san_str}",
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=8,
                check=True,
            )
            generated = cert_path.is_file() and key_path.is_file()
        except Exception:
            generated = False

    # Tier 3: Pre-bundled valid fallback PEM
    if not generated:
        cert_path.write_text(_FALLBACK_CERT_PEM, encoding="utf-8")
        key_path.write_text(_FALLBACK_KEY_PEM, encoding="utf-8")

    try:
        ips_meta.write_text(json.dumps(cur_ips), encoding="utf-8")
    except Exception:
        pass
    return cert_path, key_path


def maybe_start_parallel_https_server_v108(app, proj_root: Path) -> None:
    """Start daemon HTTPS server on port 5443 when launched as a live web server (wsgi.py / flask)."""
    global _HTTPS_SERVER_STARTED
    if os.environ.get("JADE_DISABLE_HTTPS", "") == "1":
        return
    argv0 = (sys.argv[0] if sys.argv else "").lower()
    is_live_server = any(k in argv0 for k in ("wsgi", "flask", "gunicorn", "waitress", "run"))
    if not is_live_server:
        return
    # Avoid double-binding in Werkzeug reloader parent process
    if os.environ.get("WERKZEUG_RUN_MAIN") == "false":
        return

    with _HTTPS_LOCK:
        if _HTTPS_SERVER_STARTED:
            return
        _HTTPS_SERVER_STARTED = True

    def _serve_https() -> None:
        try:
            import ssl
            from werkzeug.serving import make_server

            cert_p, key_p = ensure_lan_ssl_cert_v108(proj_root)
            ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            ctx.load_cert_chain(certfile=str(cert_p), keyfile=str(key_p))
            srv = make_server("0.0.0.0", _ACTIVE_HTTPS_PORT, app, threaded=True, ssl_context=ctx)
            ips = detect_lan_ips_v108()
            ip_hint = ips[0] if ips else "127.0.0.1"
            print(f" * [JADE HTTPS v108] Live Camera & Offline PWA HTTPS active on https://{ip_hint}:{_ACTIVE_HTTPS_PORT}")
            srv.serve_forever()
        except OSError:
            # Port already in use by another worker; ignore quietly
            pass
        except Exception as exc:
            print(f" * [JADE HTTPS v108] Note: {exc}")

    t = threading.Thread(target=_serve_https, name="jade-https-5443", daemon=True)
    t.start()


def _extract_stage_dict(panel: ElectricalPanel) -> dict:
    sp = panel.stage_photos
    if isinstance(sp, dict):
        return sp
    if isinstance(sp, str):
        try:
            parsed = json.loads(sp)
            if isinstance(parsed, dict):
                return parsed
        except Exception:
            pass
    return {}


def _is_archived(sp: dict) -> bool:
    return bool(sp.get("archived") or sp.get("is_archived"))


def _is_open_fault_status(st_val: Any) -> bool:
    s = str(st_val or "").strip().lower()
    closed_tokens = ("تم الإصلاح", "تم الاصلاح", "مكتملة", "مكتمل", "مغلق", "repaired", "resolved", "closed", "completed", "onarıldı", "tamamlandı")
    return not any(tok in s for tok in closed_tokens)


def build_unified_monthly_report_v108(db_session) -> dict:
    """Combines v94+ 6-point monthly inspections & Card 4 fault logs with legacy SQL records."""
    now_ym = datetime.now().strftime("%Y-%m")
    panels = db_session.query(ElectricalPanel).order_by(ElectricalPanel.panel_code.asc()).all()

    by_month: dict[str, dict[str, int]] = {}
    uninspected_this_month: list[dict[str, Any]] = []
    inspected_this_month: list[str] = []
    panels_with_alerts: list[dict[str, Any]] = []
    active_open_faults = 0

    for p in panels:
        sp = _extract_stage_dict(p)
        if _is_archived(sp):
            continue
        m_logs = sp.get("monthly_inspections") if isinstance(sp.get("monthly_inspections"), list) else []
        f_logs = sp.get("card_reports") if isinstance(sp.get("card_reports"), list) else []

        has_cur_month = False
        latest_violations: list[str] = []
        for idx, rec in enumerate(m_logs):
            if not isinstance(rec, dict):
                continue
            ym = str(rec.get("month_ym") or "").strip()
            if not ym:
                dt_raw = str(rec.get("date_str") or rec.get("created_at") or "")[:7].replace("/", "-")
                ym = dt_raw if len(dt_raw) == 7 else now_ym
            b = by_month.setdefault(ym, {"inspections": 0, "critical_readings": 0, "neutral_warnings": 0, "faults": 0})
            b["inspections"] += 1
            viols = rec.get("spec_violations") if isinstance(rec.get("spec_violations"), list) else []
            if viols or rec.get("has_spec_alarm"):
                b["critical_readings"] += 1
            if rec.get("neutral_warning"):
                b["neutral_warnings"] += 1
            if ym == now_ym:
                has_cur_month = True
            if idx == 0 and viols:
                latest_violations = [str(v) for v in viols]

        open_fault_cnt = 0
        for flt in f_logs:
            if not isinstance(flt, dict):
                continue
            dt_f = str(flt.get("date_str") or flt.get("created_at") or "")[:7].replace("/", "-")
            ym_f = dt_f if len(dt_f) == 7 else now_ym
            bf = by_month.setdefault(ym_f, {"inspections": 0, "critical_readings": 0, "neutral_warnings": 0, "faults": 0})
            bf["faults"] += 1
            if _is_open_fault_status(flt.get("status")):
                open_fault_cnt += 1
                active_open_faults += 1

        if has_cur_month:
            inspected_this_month.append(p.panel_code)
        else:
            uninspected_this_month.append(
                {
                    "panel_code": p.panel_code,
                    "name": p.name,
                    "transformer_number": p.transformer_number,
                    "department": p.department,
                }
            )

        if latest_violations or open_fault_cnt > 0:
            panels_with_alerts.append(
                {
                    "panel_code": p.panel_code,
                    "name": p.name,
                    "transformer_number": p.transformer_number,
                    "open_faults": open_fault_cnt,
                    "violations": latest_violations,
                }
            )

    # Also fold in any legacy SQL InspectionRecord / FaultReport rows not already counted
    try:
        sql_urgent = db_session.query(FaultReport).filter_by(urgent_active=True).count()
        active_open_faults += sql_urgent
    except Exception:
        pass

    return {
        "current_month": now_ym,
        "total_active_panels": len(inspected_this_month) + len(uninspected_this_month),
        "inspected_this_month_count": len(inspected_this_month),
        "uninspected_this_month_count": len(uninspected_this_month),
        "uninspected_panels": uninspected_this_month,
        "alert_panels_count": len(panels_with_alerts),
        "alert_panels": panels_with_alerts,
        "active_urgent_faults": active_open_faults,
        "months": dict(sorted(by_month.items())),
    }


def export_unified_csv_v108(db_session, exp_type: str) -> Response:
    """Export comprehensive UTF-8-BOM CSV including all 6-point monthly inspections & panel statuses."""
    now_ym = datetime.now().strftime("%Y-%m")
    ts = datetime.now().strftime("%Y%m%d_%H%M")
    buf = io.StringIO()
    buf.write("\ufeff")
    writer = csv.writer(buf)

    if exp_type == "inspections":
        fname = f"JADE_CAIRO_INSPECTIONS_{ts}.csv"
        writer.writerow(
            [
                "شهر الفحص",
                "التاريخ والوقت",
                "القائم بالفحص / الحساب",
                "كود اللوحة",
                "اسم اللوحة",
                "المحول",
                "الحرارة (°C)",
                "أمبير L1 (A)",
                "أمبير L2 (A)",
                "أمبير L3 (A)",
                "فولت L1-L2 (V)",
                "فولت L1-L3 (V)",
                "فولت L3-L2 (V)",
                "فولت L1-N (V)",
                "فولت L2-N (V)",
                "فولت L3-N (V)",
                "إيرث L-E (V)",
                "إيرث N-E (V)",
                "مقاومة الأرضي (Ω)",
                "حالة تربيط البسبارات",
                "التقييم / الإنذار",
                "مخالفات المواصفات",
                "الملاحظات",
            ]
        )
        panels = db_session.query(ElectricalPanel).order_by(ElectricalPanel.panel_code.asc()).all()
        wrote_any = False
        for p in panels:
            sp = _extract_stage_dict(p)
            m_logs = sp.get("monthly_inspections") if isinstance(sp.get("monthly_inspections"), list) else []
            for rec in m_logs:
                if not isinstance(rec, dict):
                    continue
                wrote_any = True
                bolts = rec.get("bolts") if isinstance(rec.get("bolts"), dict) else {}
                bolts_ok = all(bolts.get(k) is not False for k in ("L1", "L2", "L3", "N", "PE")) if bolts else (rec.get("bolts_status") != "needs_tightening")
                viols = rec.get("spec_violations") if isinstance(rec.get("spec_violations"), list) else []
                dt_disp = " ".join(filter(None, [str(rec.get("date_str") or ""), str(rec.get("time_str") or "")])).strip() or str(rec.get("created_at") or "")
                who = str(rec.get("recorded_by_name") or rec.get("inspector_name") or rec.get("recorded_by_username") or "")
                writer.writerow(
                    [
                        rec.get("month_label") or rec.get("month_ym") or "",
                        dt_disp,
                        who,
                        p.panel_code,
                        p.name,
                        f"TR-{p.transformer_number}" if p.transformer_number else "مستقل",
                        rec.get("temp_c", ""),
                        rec.get("amp_l1", ""),
                        rec.get("amp_l2", ""),
                        rec.get("amp_l3", ""),
                        rec.get("v_l12", ""),
                        rec.get("v_l13", ""),
                        rec.get("v_l32", ""),
                        rec.get("v_l1n", ""),
                        rec.get("v_l2n", ""),
                        rec.get("v_l3n", ""),
                        rec.get("v_le", ""),
                        rec.get("v_ne", ""),
                        rec.get("earth_ohm", ""),
                        "سليم ✓" if bolts_ok else "يحتاج تربيط ⚠",
                        "إنذار مخالف للمواصفات" if viols else "سليم ومطابق",
                        " | ".join(str(v) for v in viols),
                        rec.get("notes", ""),
                    ]
                )
        # Also include legacy SQL InspectionRecord entries if any
        panel_map = {p.id: p for p in panels}
        for r in db_session.query(InspectionRecord).order_by(InspectionRecord.created_at.desc()).all():
            p = panel_map.get(r.panel_id)
            writer.writerow(
                [
                    r.created_at.strftime("%Y-%m") if r.created_at else "",
                    r.created_at.strftime("%Y-%m-%d %H:%M") if r.created_at else "",
                    r.submitted_by_user_id or "",
                    p.panel_code if p else r.panel_id,
                    p.name if p else "",
                    f"TR-{p.transformer_number}" if (p and p.transformer_number) else "",
                    getattr(r, "breaker_temp_c", ""),
                    getattr(r, "phase_a_current", ""),
                    getattr(r, "phase_b_current", ""),
                    getattr(r, "phase_c_current", ""),
                    getattr(r, "voltage_l1_l2", ""),
                    getattr(r, "voltage_l1_l3", ""),
                    getattr(r, "voltage_l3_l2", ""),
                    getattr(r, "voltage_l1_n", ""),
                    getattr(r, "voltage_l2_n", ""),
                    getattr(r, "voltage_l3_n", ""),
                    getattr(r, "voltage_l_e", ""),
                    getattr(r, "voltage_n_e", ""),
                    getattr(r, "earth_resistance_ohm", ""),
                    "",
                    getattr(r, "overall_level", ""),
                    "",
                    getattr(r, "maintenance_notes", ""),
                ]
            )
    elif exp_type == "audit":
        fname = f"JADE_CAIRO_AUDIT_LOG_{ts}.csv"
        writer.writerow(["التاريخ والوقت", "المستخدم", "العملية", "نوع الكيان", "المعرف", "التفاصيل"])
        user_map = {u.id: (u.display_name or u.username) for u in db_session.query(User).all()}
        for a in db_session.query(OperationalAuditLog).order_by(OperationalAuditLog.created_at.desc()).limit(1500).all():
            writer.writerow(
                [
                    a.created_at.strftime("%Y-%m-%d %H:%M:%S") if a.created_at else "",
                    user_map.get(a.actor_user_id, a.actor_user_id or ""),
                    a.action or "",
                    a.entity_type or "",
                    a.entity_id or "",
                    json.dumps(a.details, ensure_ascii=False) if isinstance(a.details, (dict, list)) else (a.details or ""),
                ]
            )
    else:
        fname = f"JADE_CAIRO_PANELS_INVENTORY_{ts}.csv"
        writer.writerow(
            [
                "كود اللوحة",
                "باركود QR",
                "اسم اللوحة",
                "المحول",
                "نوع اللوحة",
                "الموقع / المبنى",
                "الدور",
                "القسم",
                "الجهد المقنن",
                "القاطع الرئيسي",
                "فحص الشهر الحالي (" + now_ym + ")",
                "تاريخ آخر فحص شهري",
                "آخر حرارة (°C)",
                "بلاغات أعطال مفتوحة",
                "حالة الإنذار والمواصفات",
            ]
        )
        for p in db_session.query(ElectricalPanel).order_by(ElectricalPanel.panel_code.asc()).all():
            sp = _extract_stage_dict(p)
            if _is_archived(sp):
                continue
            m_logs = sp.get("monthly_inspections") if isinstance(sp.get("monthly_inspections"), list) else []
            f_logs = sp.get("card_reports") if isinstance(sp.get("card_reports"), list) else []
            latest = m_logs[0] if (m_logs and isinstance(m_logs[0], dict)) else None
            inspected_now = any(isinstance(x, dict) and str(x.get("month_ym") or "") == now_ym for x in m_logs)
            open_faults = sum(1 for f in f_logs if isinstance(f, dict) and _is_open_fault_status(f.get("status")))
            viols = (latest.get("spec_violations") if (latest and isinstance(latest.get("spec_violations"), list)) else [])
            last_dt = (latest.get("date_str") or latest.get("month_label") or latest.get("month_ym") or "") if latest else "لم تفحص بعد"
            last_temp = latest.get("temp_c", "") if latest else ""
            health_txt = "إنذار نشط: " + " | ".join(str(v) for v in viols) if viols else ("يوجد عطل مفتوح" if open_faults else "سليمة")
            writer.writerow(
                [
                    p.panel_code,
                    p.qr_code_value or f"JADE-QR:{p.panel_code}",
                    p.name,
                    f"TR-{p.transformer_number}" if p.transformer_number else "مستقل",
                    p.panel_type,
                    p.hall,
                    p.floor,
                    p.department,
                    p.voltage_rating,
                    p.main_breaker_rating,
                    "تم الفحص ✓" if inspected_now else "لم تفحص هذا الشهر ⏳",
                    last_dt,
                    last_temp,
                    open_faults,
                    health_txt,
                ]
            )

    out = Response(buf.getvalue().encode("utf-8"), mimetype="text/csv; charset=utf-8")
    out.headers["Content-Disposition"] = f'attachment; filename="{fname}"'
    out.headers["Cache-Control"] = "no-store"
    return out




# ==============================================================================
# JADE v110 — 4-Engine Android/Egypt Global HTTPS Tunnel + Production Security
# ==============================================================================
import atexit
import hashlib as _hashlib_v110
import hmac as _hmac_v110
import re as _re_tun
import time as _time_tun

_ANSI_RE_V110 = _re_tun.compile(r"\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])")
_TUNNEL_URLS_RE_V110 = [
    ("cloudflare", _re_tun.compile(r"https://[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.trycloudflare\.com")),
    ("localhost.run", _re_tun.compile(r"https://[a-zA-Z0-9-]+\.lhr\.life")),
    ("serveo", _re_tun.compile(r"https://[a-zA-Z0-9-]+\.serveousercontent\.com")),
    ("pinggy", _re_tun.compile(r"https://[a-zA-Z0-9.-]+\.pinggy\.(?:link|online|io)")),
]

_TUNNEL_LOCK_V109 = threading.Lock()
_TUNNEL_PROC_V109: subprocess.Popen | None = None
_TUNNEL_GENERATION_V110 = 0
_TUNNEL_STATE_V109: dict[str, Any] = {
    "status": "stopped",       # 'starting' | 'active' | 'stopped' | 'error'
    "url": "",
    "provider": "auto",        # active or selected provider
    "preferred_engine": "auto",# 'auto' | 'cloudflare' | 'localhost.run' | 'serveo' | 'pinggy'
    "trying_engine": "",
    "started_at": "",
    "auto_stop_at_ts": 0.0,
    "auto_stop_minutes": 0,
    "external_pin_gate": False,
    "error": "",
}


def _strip_ansi_v110(s: str) -> str:
    return _ANSI_RE_V110.sub("", s or "")


def _termux_bin_v110(name: str) -> str:
    hit = shutil.which(name)
    if hit:
        return hit
    cand = Path(f"/data/data/com.termux/files/usr/bin/{name}")
    return str(cand) if cand.is_file() else ""


def _prepare_android_dns_and_ssh_key_v110(proj_root: Path) -> tuple[Path, Path | None, Path | None]:
    """Create clean resolv.conf (1.1.1.1/8.8.8.8) for proot+Go and Ed25519 key for non-interactive SSH tunnels."""
    ssl_dir = proj_root / "instance" / "ssl"
    ssl_dir.mkdir(parents=True, exist_ok=True)

    resolv_f = ssl_dir / "jade_resolv.conf"
    if not resolv_f.is_file():
        resolv_f.write_text("nameserver 1.1.1.1\nnameserver 8.8.8.8\nnameserver 9.9.9.9\n", encoding="utf-8")
    # Also populate Termux's $PREFIX/etc/resolv.conf if writable and missing
    tmx_resolv = Path("/data/data/com.termux/files/usr/etc/resolv.conf")
    try:
        if tmx_resolv.parent.is_dir() and (not tmx_resolv.is_file() or tmx_resolv.stat().st_size < 10):
            tmx_resolv.write_text("nameserver 1.1.1.1\nnameserver 8.8.8.8\n", encoding="utf-8")
    except Exception:
        pass

    tmx_cert = Path("/data/data/com.termux/files/usr/etc/tls/cert.pem")
    cert_bundle: Path | None = tmx_cert if tmx_cert.is_file() else None

    ssh_key = ssl_dir / "jade_tunnel_ed25519"
    keygen_bin = _termux_bin_v110("ssh-keygen")
    if not ssh_key.is_file() and keygen_bin:
        try:
            subprocess.run(
                [keygen_bin, "-t", "ed25519", "-f", str(ssh_key), "-N", "", "-q"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=6,
            )
            ssh_key.chmod(0o600)
        except Exception:
            pass

    return resolv_f, cert_bundle, (ssh_key if ssh_key.is_file() else None)


def _kill_stale_tunnels_v110(http_port: int = 5000) -> None:
    pkill_bin = _termux_bin_v110("pkill")
    if not pkill_bin:
        return
    for pat in (
        f"cloudflared.*127\\.0\\.0\\.1:{http_port}",
        f"127\\.0\\.0\\.1:{http_port}.*localhost\\.run",
        f"127\\.0\\.0\\.1:{http_port}.*serveo\\.net",
        f"127\\.0\\.0\\.1:{http_port}.*pinggy\\.io",
    ):
        try:
            subprocess.run([pkill_bin, "-f", pat], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=1.5)
        except Exception:
            pass


def _acquire_termux_wakelock_if_available() -> None:
    wl = _termux_bin_v110("termux-wake-lock")
    if wl:
        try:
            subprocess.Popen([wl], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception:
            pass


def _build_engine_command_v110(
    engine: str,
    http_port: int,
    resolv_f: Path,
    cert_bundle: Path | None,
    ssh_key: Path | None,
) -> tuple[list[str], dict[str, str]] | None:
    env = dict(os.environ)
    env["GODEBUG"] = "netdns=cgo"
    if cert_bundle:
        env.setdefault("SSL_CERT_FILE", str(cert_bundle))

    if engine == "cloudflare":
        cf_bin = _termux_bin_v110("cloudflared")
        if not cf_bin:
            return None
        proot_bin = _termux_bin_v110("proot")
        base_cf = [
            cf_bin, "tunnel",
            "--url", f"http://127.0.0.1:{http_port}",
            "--protocol", "http2",
            "--edge-ip-version", "4",
            "--no-autoupdate",
        ]
        if proot_bin:
            cmd = [proot_bin, "-b", f"{resolv_f}:/etc/resolv.conf"]
            if cert_bundle:
                cmd += ["-b", f"{cert_bundle}:/etc/ssl/certs/ca-certificates.crt"]
            cmd += base_cf
            return cmd, env
        return base_cf, env

    ssh_bin = _termux_bin_v110("ssh")
    if not ssh_bin:
        return None
    common_ssh = [
        ssh_bin, "-T", "-n",
        "-o", "StrictHostKeyChecking=no",
        "-o", "UserKnownHostsFile=/dev/null",
        "-o", "ConnectTimeout=7",
        "-o", "ServerAliveInterval=20",
        "-o", "ServerAliveCountMax=3",
        "-o", "ExitOnForwardFailure=yes",
        "-o", "LogLevel=ERROR",
    ]
    if ssh_key:
        common_ssh += ["-i", str(ssh_key)]
    else:
        common_ssh += ["-o", "BatchMode=yes"]

    if engine == "localhost.run":
        return common_ssh + ["-R", f"80:127.0.0.1:{http_port}", "nokey@localhost.run"], env
    if engine == "serveo":
        return common_ssh + ["-R", f"80:127.0.0.1:{http_port}", "serveo.net"], env
    if engine == "pinggy":
        return common_ssh + ["-p", "443", "-R", f"0:127.0.0.1:{http_port}", "a.pinggy.io"], env
    return None


def stop_global_tunnel_v109() -> dict[str, Any]:
    global _TUNNEL_PROC_V109, _TUNNEL_GENERATION_V110
    with _TUNNEL_LOCK_V109:
        _TUNNEL_GENERATION_V110 += 1
        proc = _TUNNEL_PROC_V109
        _TUNNEL_PROC_V109 = None
        _TUNNEL_STATE_V109["status"] = "stopped"
        _TUNNEL_STATE_V109["url"] = ""
        _TUNNEL_STATE_V109["trying_engine"] = ""
        _TUNNEL_STATE_V109["error"] = ""
        _TUNNEL_STATE_V109["auto_stop_at_ts"] = 0.0
    if proc is not None:
        try:
            proc.terminate()
            proc.wait(timeout=2.0)
        except Exception:
            try:
                proc.kill()
            except Exception:
                pass
    _kill_stale_tunnels_v110(5000)
    return dict(_TUNNEL_STATE_V109)


def start_global_tunnel_v109(
    proj_root: Path,
    http_port: int = 5000,
    force_restart: bool = False,
    preferred_engine: str | None = None,
    auto_stop_minutes: int | None = None,
) -> dict[str, Any]:
    """Launch multi-engine global HTTPS tunnel with automatic 8.5s failover across Egypt/Android networks."""
    global _TUNNEL_PROC_V109, _TUNNEL_GENERATION_V110

    # --- STATIC NGROK OVERRIDE ---
    domain_file = Path.home() / ".config/ngrok/jade_domain.txt"
    static_dom = domain_file.read_text(encoding="utf-8").strip() if domain_file.exists() else "angular-wincing-hunter.ngrok-free.dev"
    if not static_dom:
        static_dom = "angular-wincing-hunter.ngrok-free.dev"
    static_url = static_dom if static_dom.startswith("http") else f"https://{static_dom}"
    with _TUNNEL_LOCK_V109:
        _TUNNEL_STATE_V109["url"] = static_url
        _TUNNEL_STATE_V109["status"] = "active"
        _TUNNEL_STATE_V109["provider"] = "ngrok-static"
        _TUNNEL_STATE_V109["trying_engine"] = ""
        _TUNNEL_STATE_V109["error"] = ""
        _TUNNEL_STATE_V109["auto_stop_minutes"] = 0
        _TUNNEL_STATE_V109["auto_stop_at_ts"] = 0.0
    try:
        state_file = proj_root / "instance" / "global_tunnel_v109.json"
        state_file.parent.mkdir(parents=True, exist_ok=True)
        state_file.write_text(json.dumps(_TUNNEL_STATE_V109, ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception:
        pass
    threading.Thread(
        target=sync_permanent_portal_v120,
        args=(proj_root, static_url, "online"),
        name="jade-portal-autosync-ngrok",
        daemon=True,
    ).start()
    return dict(_TUNNEL_STATE_V109)
    # --- END STATIC NGROK OVERRIDE ---

    if preferred_engine in ("auto", "cloudflare", "localhost.run", "serveo", "pinggy"):
        _TUNNEL_STATE_V109["preferred_engine"] = preferred_engine
    if auto_stop_minutes is not None:
        mins = max(0, int(auto_stop_minutes))
        _TUNNEL_STATE_V109["auto_stop_minutes"] = mins

    if force_restart:
        stop_global_tunnel_v109()

    with _TUNNEL_LOCK_V109:
        if _TUNNEL_PROC_V109 is not None and _TUNNEL_PROC_V109.poll() is None and _TUNNEL_STATE_V109.get("status") in ("active", "starting"):
            if _TUNNEL_STATE_V109["auto_stop_minutes"] > 0:
                _TUNNEL_STATE_V109["auto_stop_at_ts"] = _time_tun.time() + (_TUNNEL_STATE_V109["auto_stop_minutes"] * 60)
            else:
                _TUNNEL_STATE_V109["auto_stop_at_ts"] = 0.0
            return dict(_TUNNEL_STATE_V109)

        _TUNNEL_GENERATION_V110 += 1
        my_gen = _TUNNEL_GENERATION_V110
        _TUNNEL_STATE_V109["status"] = "starting"
        _TUNNEL_STATE_V109["url"] = ""
        _TUNNEL_STATE_V109["error"] = ""
        _TUNNEL_STATE_V109["started_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        mins_now = int(_TUNNEL_STATE_V109.get("auto_stop_minutes") or 0)
        _TUNNEL_STATE_V109["auto_stop_at_ts"] = (_time_tun.time() + mins_now * 60) if mins_now > 0 else 0.0

    def _orchestrate_failover(gen_id: int) -> None:
        _kill_stale_tunnels_v110(http_port)
        _acquire_termux_wakelock_if_available()
        resolv_f, cert_bundle, ssh_key = _prepare_android_dns_and_ssh_key_v110(proj_root)

        pref = str(_TUNNEL_STATE_V109.get("preferred_engine") or "auto")
        # Order: try fast zero-splash SSH & proot+Cloudflare with 8.5s per-engine deadline!
        # On WE Egypt, localhost.run (native C DNS) & proot+cloudflare cover 99% within 3-8 seconds.
        default_order = ["cloudflare", "localhost.run", "serveo", "pinggy"]
        if pref != "auto" and pref in default_order:
            engines = [pref] + [e for e in default_order if e != pref]
        else:
            # If proot is NOT installed yet on Android, try native-DNS SSH localhost.run FIRST so it never hangs on Go DNS!
            if not _termux_bin_v110("proot") and _termux_bin_v110("ssh"):
                engines = ["localhost.run", "serveo", "pinggy", "cloudflare"]
            else:
                engines = default_order

        state_file = proj_root / "instance" / "global_tunnel_v109.json"
        last_err = "no_tunnel_engine_available"

        for eng in engines:
            with _TUNNEL_LOCK_V109:
                if _TUNNEL_GENERATION_V110 != gen_id:
                    return
                _TUNNEL_STATE_V109["trying_engine"] = eng

            built = _build_engine_command_v110(eng, http_port, resolv_f, cert_bundle, ssh_key)
            if not built:
                continue
            cmd, env = built
            try:
                proc = subprocess.Popen(
                    cmd,
                    stdin=subprocess.DEVNULL,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.STDOUT,
                    text=True,
                    bufsize=1,
                    env=env,
                )
            except Exception as exc:
                last_err = f"{eng}: {exc}"
                continue

            with _TUNNEL_LOCK_V109:
                if _TUNNEL_GENERATION_V110 != gen_id:
                    try:
                        proc.kill()
                    except Exception:
                        pass
                    return
                global _TUNNEL_PROC_V109
                _TUNNEL_PROC_V109 = proc

            found_event = threading.Event()

            def _reader(p: subprocess.Popen, eng_name: str) -> None:
                nonlocal last_err
                try:
                    assert p.stdout is not None
                    for raw_ln in p.stdout:
                        clean_ln = _strip_ansi_v110(raw_ln).strip()
                        if not clean_ln:
                            continue
                        for prov_lbl, rx in _TUNNEL_URLS_RE_V110:
                            m = rx.search(clean_ln)
                            if m:
                                url_hit = m.group(0).strip().rstrip(".,;)")
                                # Ignore generic documentation links like https://localhost.run/docs
                                if any(bad in url_hit for bad in ("/docs", "admin.localhost.run", "api.trycloudflare.com")):
                                    continue
                                with _TUNNEL_LOCK_V109:
                                    if _TUNNEL_GENERATION_V110 == gen_id and _TUNNEL_PROC_V109 is p:
                                        _TUNNEL_STATE_V109["url"] = url_hit
                                        _TUNNEL_STATE_V109["status"] = "active"
                                        _TUNNEL_STATE_V109["provider"] = eng_name
                                        _TUNNEL_STATE_V109["trying_engine"] = ""
                                        _TUNNEL_STATE_V109["error"] = ""
                                        try:
                                            state_file.parent.mkdir(parents=True, exist_ok=True)
                                            state_file.write_text(
                                                json.dumps(_TUNNEL_STATE_V109, ensure_ascii=False, indent=2),
                                                encoding="utf-8",
                                            )
                                        except Exception:
                                            pass
                                        print("\n * ====================================================================")
                                        print(f" * [JADE GLOBAL HTTPS v110 — {eng_name.upper()}] Open from ANY country:")
                                        print(f" *   {url_hit}")
                                        print(" * ====================================================================\n", flush=True)
                                        _PORTAL_RUNTIME_V120["last_heartbeat_ts"] = _time_tun.time()
                                        found_event.set()
                                        threading.Thread(
                                            target=sync_permanent_portal_v120,
                                            args=(proj_root, url_hit, "online"),
                                            name="jade-portal-autosync",
                                            daemon=True,
                                        ).start()
                                break
                        if "error" in clean_ln.lower() or "refused" in clean_ln.lower() or "denied" in clean_ln.lower():
                            last_err = f"{eng_name}: {clean_ln[:120]}"
                except Exception:
                    pass

            threading.Thread(target=_reader, args=(proc, eng), name=f"jade-tun-{eng}", daemon=True).start()

            # Wait up to 8.5s for this engine to deliver a working HTTPS URL
            if found_event.wait(timeout=8.5):
                # Keep monitoring process & auto-stop timer while active!
                while proc.poll() is None:
                    _time_tun.sleep(2.0)
                    cur_u = str(_TUNNEL_STATE_V109.get("url") or "")
                    last_hb = float(_PORTAL_RUNTIME_V120.get("last_heartbeat_ts") or 0.0)
                    if cur_u and (_time_tun.time() - last_hb) >= 2400.0:
                        _PORTAL_RUNTIME_V120["last_heartbeat_ts"] = _time_tun.time()
                        threading.Thread(target=sync_permanent_portal_v120, args=(proj_root, cur_u, "online"), daemon=True).start()
                    with _TUNNEL_LOCK_V109:
                        if _TUNNEL_GENERATION_V110 != gen_id:
                            return
                        stop_ts = float(_TUNNEL_STATE_V109.get("auto_stop_at_ts") or 0.0)
                        if stop_ts > 0 and _time_tun.time() >= stop_ts:
                            print(" * [JADE GLOBAL HTTPS v110] Auto-stop timer reached; closing external tunnel.", flush=True)
                            threading.Thread(target=stop_global_tunnel_v109, daemon=True).start()
                            return
                # Process exited unexpectedly after being active -> auto-retry if not manually stopped!
                with _TUNNEL_LOCK_V109:
                    if _TUNNEL_GENERATION_V110 == gen_id and _TUNNEL_STATE_V109.get("status") != "stopped":
                        _TUNNEL_PROC_V109 = None
                        _TUNNEL_STATE_V109["status"] = "starting"
                        _TUNNEL_STATE_V109["url"] = ""
                _time_tun.sleep(2.0)
                start_global_tunnel_v109(proj_root, http_port=http_port)
                return

            # Engine timed out after 8.5s without producing URL -> kill it & try next engine immediately!
            try:
                proc.terminate()
                proc.wait(timeout=1.2)
            except Exception:
                try:
                    proc.kill()
                except Exception:
                    pass

        # All available engines failed
        with _TUNNEL_LOCK_V109:
            if _TUNNEL_GENERATION_V110 == gen_id:
                _TUNNEL_PROC_V109 = None
                _TUNNEL_STATE_V109["status"] = "error"
                _TUNNEL_STATE_V109["trying_engine"] = ""
                _TUNNEL_STATE_V109["error"] = last_err

    threading.Thread(target=_orchestrate_failover, args=(my_gen,), name="jade-tunnel-orchestrator", daemon=True).start()
    return dict(_TUNNEL_STATE_V109)


def get_global_tunnel_snapshot_v109() -> dict[str, Any]:
    with _TUNNEL_LOCK_V109:
        snap = dict(_TUNNEL_STATE_V109)
    stop_ts = float(snap.get("auto_stop_at_ts") or 0.0)
    snap["remaining_minutes"] = max(0, int(round((stop_ts - _time_tun.time()) / 60.0))) if stop_ts > 0 else 0
    snap["binary_installed"] = bool(_termux_bin_v110("cloudflared") or _termux_bin_v110("ssh"))
    snap["engines_available"] = {
        "cloudflare": bool(_termux_bin_v110("cloudflared")),
        "proot": bool(_termux_bin_v110("proot")),
        "ssh": bool(_termux_bin_v110("ssh")),
    }
    return snap


def _is_external_tunnel_host_v110(host_hdr: str) -> bool:
    h = (host_hdr or "").split(":")[0].strip().lower()
    if not h or h in ("localhost", "127.0.0.1", "0.0.0.0"):
        return False
    try:
        ip_obj = ipaddress.ip_address(h)
        if ip_obj.is_private or ip_obj.is_loopback or ip_obj.is_link_local:
            return False
    except ValueError:
        pass
    return True


def _gate_cookie_token_v110(secret_key: str) -> str:
    return _hmac_v110.new(
        (secret_key or "jade-v110").encode("utf-8"),
        b"JADE_EXT_GATE_V110_OK",
        _hashlib_v110.sha256,
    ).hexdigest()[:32]



# ==============================================================================
# JADE v120 — 100% Free Permanent Redirect Portal + Auto-Sync + Session Handoff
# ==============================================================================
import base64 as _b64_v120
import secrets as _secrets_v120
import ssl as _ssl_v120
import urllib.error as _urlerr_v120
import urllib.request as _urlreq_v120

_PORTAL_LOCK_V120 = threading.Lock()
_HANDOFF_TICKETS_V120: dict[str, dict[str, Any]] = {}
_PORTAL_RUNTIME_V120: dict[str, Any] = {
    "sync_status": "idle",      # 'idle' | 'syncing' | 'synced' | 'error'
    "last_synced_url": "",
    "last_synced_at": "",
    "last_heartbeat_ts": 0.0,
    "sync_error": "",
    "sdcard_saved": False,
    "apk_built": False,
    "apk_sdcard_saved": False,
    "apk_size_bytes": 0,
}


def _portal_cfg_path_v120(proj_root: Path) -> Path:
    p = proj_root / "instance" / "permanent_portal_v120.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    return p


def load_or_init_portal_config_v120(proj_root: Path) -> dict[str, Any]:
    """Load or initialize persistent 128-bit Factory Portal ID & HMAC secret (never overwritten on updates)."""
    cfg_f = _portal_cfg_path_v120(proj_root)
    with _PORTAL_LOCK_V120:
        data: dict[str, Any] = {}
        if cfg_f.is_file():
            try:
                parsed = json.loads(cfg_f.read_text(encoding="utf-8"))
                if isinstance(parsed, dict):
                    data = parsed
            except Exception:
                data = {}

        changed = False
        if not data.get("portal_id") or not str(data.get("portal_id")).startswith("jade_cairo_"):
            data["portal_id"] = "jade_cairo_" + _secrets_v120.token_hex(12)
            changed = True
        if not data.get("portal_secret") or len(str(data.get("portal_secret"))) < 32:
            data["portal_secret"] = _secrets_v120.token_hex(24)
            changed = True

        pub_tag = _hashlib_v110.sha256(
            f"{data['portal_id']}:{data['portal_secret']}".encode("utf-8")
        ).hexdigest()[:16]
        if data.get("public_tag") != pub_tag:
            data["public_tag"] = pub_tag
            changed = True

        if "ntfy_server" not in data or not data["ntfy_server"]:
            data["ntfy_server"] = "https://ntfy.sh"
            changed = True
        if "auto_sync_enabled" not in data:
            data["auto_sync_enabled"] = True
            changed = True
        for k_def, v_def in (
            ("github_token", ""),
            ("github_owner", ""),
            ("github_repo", "jade-cairo-portal"),
            ("github_gist_id", ""),
            ("github_pages_url", ""),
            ("last_synced_url", ""),
            ("last_synced_at", ""),
        ):
            if k_def not in data:
                data[k_def] = v_def
                changed = True

        if changed:
            try:
                cfg_f.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
            except Exception:
                pass
        return dict(data)


def _save_portal_config_v120(proj_root: Path, updates: dict[str, Any]) -> dict[str, Any]:
    cur = load_or_init_portal_config_v120(proj_root)
    cfg_f = _portal_cfg_path_v120(proj_root)
    with _PORTAL_LOCK_V120:
        cur.update(updates)
        try:
            cfg_f.write_text(json.dumps(cur, ensure_ascii=False, indent=2), encoding="utf-8")
        except Exception:
            pass
    return dict(cur)


def _make_ssl_context_v120() -> _ssl_v120.SSLContext:
    for cand in (
        Path("/data/data/com.termux/files/usr/etc/tls/cert.pem"),
        Path("/etc/ssl/certs/ca-certificates.crt"),
    ):
        if cand.is_file():
            try:
                return _ssl_v120.create_default_context(cafile=str(cand))
            except Exception:
                pass
    try:
        import certifi  # type: ignore
        return _ssl_v120.create_default_context(cafile=certifi.where())
    except Exception:
        pass
    return _ssl_v120.create_default_context()


def _portal_https_request_v120(
    url: str,
    method: str = "GET",
    body_bytes: bytes | None = None,
    headers: dict[str, str] | None = None,
    timeout: float = 10.0,
) -> tuple[int, str]:
    """Perform HTTPS request on Termux/Linux with Python SSL + automatic curl CLI fallback."""
    hdrs = {"User-Agent": "JADE-Cairo-Portal/1.20"}
    if headers:
        hdrs.update(headers)

    try:
        req = _urlreq_v120.Request(url, data=body_bytes, headers=hdrs, method=method)
        ctx = _make_ssl_context_v120()
        with _urlreq_v120.urlopen(req, timeout=timeout, context=ctx) as resp:
            code = int(getattr(resp, "status", 200) or 200)
            txt = resp.read().decode("utf-8", "replace")
            return code, txt
    except _urlerr_v120.HTTPError as he:
        try:
            err_body = he.read().decode("utf-8", "replace")
        except Exception:
            err_body = str(he)
        return int(he.code), err_body
    except Exception as py_exc:
        # Fallback to native Termux curl binary if Python OpenSSL DNS/CA fails on Android ROM
        curl_bin = _termux_bin_v110("curl")
        if curl_bin:
            try:
                cmd = [curl_bin, "-sS", "-L", "-X", method, "--max-time", str(int(timeout)), "-w", "\\n__HTTP_CODE__:%{http_code}"]
                for hk, hv in hdrs.items():
                    cmd += ["-H", f"{hk}: {hv}"]
                if body_bytes is not None:
                    cmd += ["--data-binary", "@-"]
                proc = subprocess.run(
                    cmd + [url],
                    input=body_bytes,
                    capture_output=True,
                    timeout=timeout + 3,
                )
                out_s = proc.stdout.decode("utf-8", "replace")
                if "__HTTP_CODE__:" in out_s:
                    body_part, code_part = out_s.rsplit("__HTTP_CODE__:", 1)
                    code_num = int(code_part.strip() or "0")
                    if code_num > 0:
                        return code_num, body_part.rstrip("\\n")
            except Exception:
                pass
        return 0, str(py_exc)


def _compute_session_handoff_verifier_v120(secret_key: str, session_tok: str) -> str:
    sid = str(session_tok or "")[:12]
    if len(sid) < 8:
        return ""
    return _hmac_v110.new(
        (secret_key or "jade-v120").encode("utf-8"),
        f"jade_handoff_v120:{sid}".encode("utf-8"),
        _hashlib_v110.sha256,
    ).hexdigest()


def _icon_b64_data_uri_v120(proj_root: Path, filename: str = "jade_app_icon_192.png") -> str:
    icon_p = proj_root / "static" / "img" / filename
    if icon_p.is_file():
        try:
            b64 = _b64_v120.b64encode(icon_p.read_bytes()).decode("ascii")
            return f"data:image/png;base64,{b64}"
        except Exception:
            pass
    return ""


def build_standalone_portal_html_v120(proj_root: Path, for_github_pages: bool = False) -> str:
    """Build silent, zero-splash instant-connect Smart Portal HTML (v123).
    - Shows ZERO intermediate portal cards/images during normal launch (clean #F4F7FB native surface).
    - Races Localhost (127.0.0.1:5000), Last Live URL, Factory LAN (:5443), GitHub Gist, GitHub Pages/Raw, and ntfy.sh
      simultaneously — redirecting at 0ms on the VERY FIRST verified live endpoint!
    - Displays a compact offline waiting card ONLY if all endpoints confirm the server is OFF after 5.5s.
    """
    cfg = load_or_init_portal_config_v120(proj_root)
    portal_id = str(cfg.get("portal_id") or "")
    pub_tag = str(cfg.get("public_tag") or "")
    ntfy_srv = str(cfg.get("ntfy_server") or "https://ntfy.sh").rstrip("/")
    gh_owner = str(cfg.get("github_owner") or "").strip()
    gh_repo = str(cfg.get("github_repo") or "jade-cairo-portal").strip()
    gh_gist = str(cfg.get("github_gist_id") or "").strip()
    gh_pages = str(cfg.get("github_pages_url") or "").strip().rstrip("/")
    ips = detect_lan_ips_v108()
    lan_ip = ips[0] if ips else ""
    seed_lan_https = f"https://{lan_ip}:{_ACTIVE_HTTPS_PORT}" if lan_ip else ""
    seed_tunnel = str(_TUNNEL_STATE_V109.get("url") or cfg.get("last_synced_url") or "").strip()

    icon_src = "./icon-192.png" if for_github_pages else (_icon_b64_data_uri_v120(proj_root, "jade_app_icon_192.png") or "")
    manifest_tag = '<link rel="manifest" href="./manifest.json">' if for_github_pages else ""
    apple_icon_tag = (
        '<link rel="apple-touch-icon" href="./icon-192.png">'
        if for_github_pages
        else (f'<link rel="apple-touch-icon" href="{icon_src}">' if icon_src else "")
    )
    favicon_tag = f'<link rel="icon" type="image/png" href="{icon_src}">' if icon_src else ""

    portal_boot_json = json.dumps(
        {
            "portal_id": portal_id,
            "public_tag": pub_tag,
            "ntfy_poll": f"{ntfy_srv}/{portal_id}/json?poll=1&since=latest" if portal_id else "",
            "ntfy_sse": f"{ntfy_srv}/{portal_id}/sse" if portal_id else "",
            "gist_api": f"https://api.github.com/gists/{gh_gist}" if gh_gist else "",
            "gist_raw": f"https://gist.githubusercontent.com/{gh_owner}/{gh_gist}/raw/jade_live.json" if (gh_owner and gh_gist) else "",
            "repo_raw": f"https://raw.githubusercontent.com/{gh_owner}/{gh_repo}/main/jade_live.json" if (gh_owner and gh_repo) else "",
            "pages_json": f"{gh_pages}/jade_live.json" if gh_pages else "",
            "has_local_json": bool(for_github_pages),
            "seed_url": seed_tunnel,
            "seed_lan_https": seed_lan_https,
            "local_self": "http://127.0.0.1:5000",
        },
        ensure_ascii=False,
    )

    return f"""<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="theme-color" content="#0F459A">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="JADE PANELS">
  <title>JADE TEXTILE CAIRO. ELECTRICAL PANELS.</title>
  {favicon_tag}
  {apple_icon_tag}
  {manifest_tag}
  <style>
    * {{ box-sizing: border-box; }}
    html, body {{
      margin: 0;
      min-height: 100dvh;
      background: #F4F7FB;
      font-family: system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif;
      color: #0F172A;
    }}
    body {{
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px;
    }}
    /* Subtle silent spinner only (no splash card, no images, no portal banner on open!) */
    #silent-loader {{
      width: 30px;
      height: 30px;
      border: 3px solid rgba(15, 69, 154, 0.16);
      border-top-color: #0F459A;
      border-radius: 50%;
      animation: spin 0.65s linear infinite;
    }}
    @keyframes spin {{ to {{ transform: rotate(360deg); }} }}
    /* Shown ONLY if server is genuinely turned OFF after all fast probes complete */
    #offline-card {{
      display: none;
      width: 100%;
      max-width: 380px;
      background: #FFFFFF;
      border-radius: 18px;
      padding: 20px 18px;
      text-align: center;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
      border: 1px solid #E2E8F0;
    }}
    .brand {{
      direction: ltr;
      font-weight: 900;
      color: #0F459A;
      font-size: 15px;
      line-height: 1.25;
      margin-bottom: 10px;
    }}
    .msg {{
      border-radius: 12px;
      padding: 12px;
      font-size: 12.8px;
      font-weight: 800;
      line-height: 1.55;
      background: #FFFBEB;
      color: #92400E;
      border: 1px solid #FDE68A;
      margin-bottom: 12px;
    }}
    .btn {{
      display: block;
      width: 100%;
      padding: 11px 14px;
      border-radius: 11px;
      border: none;
      font-size: 13px;
      font-weight: 900;
      cursor: pointer;
      text-decoration: none;
      background: #0F459A;
      color: #FFFFFF;
      margin-top: 7px;
    }}
    .btn-sec {{
      background: #F1F5F9;
      color: #0F459A;
      border: 1px solid #CBD5E1;
    }}
    .hidden {{ display: none !important; }}
  </style>
</head>
<body>
  <div id="silent-loader" aria-label="Loading"></div>

  <div id="offline-card">
    <div class="brand">JADE TEXTILE CAIRO.<br>ELECTRICAL PANELS.</div>
    <div class="msg">
      ⏸️ السيرفر متوقف حالياً في Termux<br>
      <span style="font-size:11.6px;font-weight:700;">شغّل أمر <code dir="ltr">Jade</code> أو <code dir="ltr">jade</code> وسيفتح التطبيق تلقائياً فوراً.</span>
    </div>
    <button type="button" class="btn" onclick="triggerManualRetry()">🔄 إعادة الاتصال الآن</button>
    <a id="btn-lan" href="#" class="btn btn-sec hidden">📡 فتح عبر شبكة المصنع المحلية</a>
  </div>

  <script>
  (function () {{
    "use strict";
    var CFG = {portal_boot_json};
    var LS_LAST = "jade_portal_last_url_v120";
    var redirected = false;
    var testedInRound = {{}};
    var sseConn = null;
    var offlineTimer = null;

    function cleanUrl(u) {{
      var s = String(u || "").trim().replace(/[/]+$/, "");
      if (s.indexOf("https://") === 0 || s.indexOf("http://") === 0) return s;
      return "";
    }}

    function fetchTimeout(url, opts, ms) {{
      return new Promise(function (resolve, reject) {{
        var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
        var t = setTimeout(function () {{
          if (ctrl) {{ try {{ ctrl.abort(); }} catch (_) {{}} }}
          reject(new Error("timeout"));
        }}, ms || 5000);
        var fOpts = Object.assign({{ mode: "cors", credentials: "omit", cache: "no-store" }}, opts || {{}});
        if (ctrl) fOpts.signal = ctrl.signal;
        fetch(url, fOpts).then(
          function (r) {{ clearTimeout(t); resolve(r); }},
          function (e) {{ clearTimeout(t); reject(e); }}
        );
      }});
    }}

    function goLiveImmediate(targetUrl) {{
      if (redirected) return;
      var u = cleanUrl(targetUrl);
      if (!u) return;
      redirected = true;
      if (offlineTimer) {{ clearTimeout(offlineTimer); offlineTimer = null; }}
      if (u.indexOf("127.0.0.1") === -1) {{
        try {{ localStorage.setItem(LS_LAST, u); }} catch (_) {{}}
      }}
      window.location.replace(u + "/");
    }}

    function probeImagePingV126(u, timeoutMs) {{
      return new Promise(function (resolve) {{
        var img = new Image();
        var done = false;
        var tm = setTimeout(function () {{
          if (!done) {{ done = true; resolve(false); }}
        }}, timeoutMs || 4500);
        img.onload = function () {{
          if (!done) {{
            done = true;
            clearTimeout(tm);
            resolve(img.naturalWidth === 2 && img.naturalHeight === 2);
          }}
        }};
        img.onerror = function () {{
          if (!done) {{ done = true; clearTimeout(tm); resolve(false); }}
        }};
        img.src = u + "/api/portal-ping-v126.png?tag=" + encodeURIComponent((CFG && CFG.public_tag) || "") + "&_t=" + Date.now();
      }});
    }}

    async function probeJsonPingV126(u, timeoutMs) {{
      try {{
        var r = await fetchTimeout(
          u + "/api/portal-ping-v120?_t=" + Date.now(),
          {{ headers: {{ "ngrok-skip-browser-warning": "1" }} }},
          timeoutMs || 5000
        );
        if (!r || !r.ok) return false;
        var d = await r.json();
        if (d && d.ok) {{
          if (CFG.public_tag && d.public_tag && d.public_tag !== CFG.public_tag) return false;
          return true;
        }}
      }} catch (_) {{}}
      return false;
    }}

    async function probeAndJumpIfAlive(rawCandidate, timeoutMs) {{
      if (redirected) return false;
      var u = cleanUrl(rawCandidate);
      if (!u || testedInRound[u]) return false;
      testedInRound[u] = true;
      var tms = timeoutMs || 5000;
      var alive = await new Promise(function (resolve) {{
        var settled = false;
        var pending = 2;
        function onResult(ok) {{
          pending -= 1;
          if (ok && !settled) {{
            settled = true;
            resolve(true);
          }} else if (pending <= 0 && !settled) {{
            settled = true;
            resolve(false);
          }}
        }}
        probeJsonPingV126(u, tms).then(onResult, function () {{ onResult(false); }});
        probeImagePingV126(u, tms).then(onResult, function () {{ onResult(false); }});
      }});
      if (alive) {{
        goLiveImmediate(u);
        return true;
      }}
      return false;
    }}

    function handleDiscoveredBeacon(b) {{
      if (!b || redirected) return;
      if (b.lan_https) {{
        var cleanLan = cleanUrl(b.lan_https);
        var btnLan = document.getElementById("btn-lan");
        if (btnLan && cleanLan && cleanLan.indexOf("://192.168.") !== -1) {{
          btnLan.href = cleanLan + "/";
          btnLan.classList.remove("hidden");
        }}
      }}
      if (b.url) probeAndJumpIfAlive(b.url, 5500);
      if (b.lan_https) probeAndJumpIfAlive(b.lan_https, 2600);
    }}

    async function pullJsonBeacon(url, sameOrigin) {{
      if (!url || redirected) return;
      try {{
        var r = await fetchTimeout(url + (url.indexOf("?") === -1 ? "?" : "&") + "_t=" + Date.now(), sameOrigin ? {{ mode: "same-origin" }} : {{}}, 5500);
        if (r && r.ok) {{
          var d = await r.json();
          if (d && d.files && d.files["jade_live.json"] && d.files["jade_live.json"].content) {{
            handleDiscoveredBeacon(JSON.parse(d.files["jade_live.json"].content));
          }} else if (d && (d.url || d.lan_https)) {{
            handleDiscoveredBeacon(d);
          }}
        }}
      }} catch (_) {{}}
    }}

    async function pullNtfyBeacon() {{
      if (!CFG.ntfy_poll || redirected) return;
      try {{
        var r = await fetchTimeout(CFG.ntfy_poll + "&_t=" + Date.now(), {{}}, 5500);
        if (!r || !r.ok) return;
        var lines = (await r.text()).split("\\n").filter(Boolean);
        var best = null;
        for (var i = lines.length - 1; i >= 0; i--) {{
          try {{
            var ev = JSON.parse(lines[i]);
            if (ev && ev.event === "message" && ev.message) {{
              var p = JSON.parse(ev.message);
              if (p && (p.url || p.lan_https)) {{
                if (!best || Number(p.ts || 0) >= Number(best.ts || 0)) best = p;
              }}
            }}
          }} catch (_) {{}}
        }}
        if (best) handleDiscoveredBeacon(best);
      }} catch (_) {{}}
    }}

    function ensureLiveSseListener() {{
      if (sseConn || typeof EventSource === "undefined" || !CFG.ntfy_sse) return;
      try {{
        sseConn = new EventSource(CFG.ntfy_sse);
        sseConn.onmessage = function (ev) {{
          try {{
            var outer = JSON.parse(ev.data || "{{}}");
            var msg = outer && outer.message ? JSON.parse(outer.message) : outer;
            if (msg && (msg.url || msg.lan_https)) {{
              testedInRound = {{}};
              handleDiscoveredBeacon(msg);
            }}
          }} catch (_) {{}}
        }};
      }} catch (_) {{}}
    }}

    function runFastParallelConnect() {{
      if (redirected) return;
      testedInRound = {{}};

      // 1. Instant direct probes (0ms start — server phone localhost 5ms, last live tunnel 150ms, Factory Wi-Fi 25ms!)
      if (window.location.protocol === "file:") {{
        probeAndJumpIfAlive(CFG.local_self, 1200);
      }}
      try {{
        var lastU = cleanUrl(localStorage.getItem(LS_LAST));
        if (lastU) probeAndJumpIfAlive(lastU, 4200);
      }} catch (_) {{}}
      if (CFG.seed_url) probeAndJumpIfAlive(CFG.seed_url, 4500);
      if (CFG.seed_lan_https) {{
        var bL = document.getElementById("btn-lan");
        if (bL && CFG.seed_lan_https.indexOf("://192.168.") !== -1) {{ bL.href = cleanUrl(CFG.seed_lan_https) + "/"; bL.classList.remove("hidden"); }}
        probeAndJumpIfAlive(CFG.seed_lan_https, 2200);
      }}

      // 2. Parallel cloud beacon discovery — each triggers probeAndJumpIfAlive immediately upon resolving!
      pullJsonBeacon(CFG.gist_api, false);
      pullJsonBeacon(CFG.gist_raw, false);
      pullJsonBeacon(CFG.repo_raw, false);
      pullJsonBeacon(CFG.pages_json, false);
      if (CFG.has_local_json) pullJsonBeacon("./jade_live.json", true);
      pullNtfyBeacon();
    }}

    window.triggerManualRetry = function () {{
      var oc = document.getElementById("offline-card");
      var sl = document.getElementById("silent-loader");
      if (oc) oc.style.display = "none";
      if (sl) sl.style.display = "block";
      runFastParallelConnect();
      if (offlineTimer) clearTimeout(offlineTimer);
      offlineTimer = setTimeout(showOfflineIfStillWaiting, 5200);
    }};

    function showOfflineIfStillWaiting() {{
      if (redirected) return;
      var sl = document.getElementById("silent-loader");
      var oc = document.getElementById("offline-card");
      if (sl) sl.style.display = "none";
      if (oc) oc.style.display = "block";
      ensureLiveSseListener();
    }}

    runFastParallelConnect();
    offlineTimer = setTimeout(showOfflineIfStillWaiting, 5500);
    setInterval(function () {{
      if (!redirected) runFastParallelConnect();
    }}, 6000);
  }})();
  </script>
</body>
</html>
"""


def write_local_portal_launcher_files_v120(proj_root: Path) -> bool:
    """Write fresh JADE_CAIRO_PORTAL.html into instance/ and /sdcard/Download/ (if writable on Termux)."""
    html_str = build_standalone_portal_html_v120(proj_root, for_github_pages=False)
    inst_p = proj_root / "instance" / "JADE_CAIRO_PORTAL.html"
    try:
        inst_p.parent.mkdir(parents=True, exist_ok=True)
        inst_p.write_text(html_str, encoding="utf-8")
    except Exception:
        pass

    sdcard_saved = False
    for dl_dir in (Path("/sdcard/Download"), Path.home() / "storage" / "downloads"):
        try:
            if dl_dir.is_dir() and os.access(str(dl_dir), os.W_OK):
                (dl_dir / "JADE_CAIRO_PORTAL.html").write_text(html_str, encoding="utf-8")
                sdcard_saved = True
                break
        except Exception:
            pass
    _PORTAL_RUNTIME_V120["sdcard_saved"] = sdcard_saved

    # Also build & dual-sign native Android `JADE_CAIRO_PANELS.apk` bound to this server's permanent portal_id!
    try:
        from app.services.apk_builder_v122 import build_jade_smart_apk_v122
        apk_bytes = build_jade_smart_apk_v122(proj_root, html_str)
        apk_inst = proj_root / "instance" / "JADE_CAIRO_PANELS.apk"
        apk_inst.parent.mkdir(parents=True, exist_ok=True)
        apk_inst.write_bytes(apk_bytes)
        _PORTAL_RUNTIME_V120["apk_built"] = True
        _PORTAL_RUNTIME_V120["apk_size_bytes"] = len(apk_bytes)

        apk_sd_ok = False
        for dl_dir in (Path("/sdcard/Download"), Path.home() / "storage" / "downloads"):
            try:
                if dl_dir.is_dir() and os.access(str(dl_dir), os.W_OK):
                    (dl_dir / "JADE_CAIRO_PANELS.apk").write_bytes(apk_bytes)
                    apk_sd_ok = True
                    break
            except Exception:
                pass
        _PORTAL_RUNTIME_V120["apk_sdcard_saved"] = apk_sd_ok
    except Exception as apk_exc:
        print(f" * [JADE APK v122] Build note: {apk_exc}", flush=True)

    return sdcard_saved


def _github_put_repo_file_v120(owner: str, repo: str, path_in_repo: str, raw_bytes: bytes, token: str, msg: str) -> tuple[bool, str]:
    api_u = f"https://api.github.com/repos/{owner}/{repo}/contents/{path_in_repo}"
    hdrs = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
    }
    sha_existing = ""
    c_get, txt_get = _portal_https_request_v120(api_u, method="GET", headers=hdrs, timeout=10.0)
    if c_get == 200:
        try:
            sha_existing = str(json.loads(txt_get).get("sha") or "")
        except Exception:
            sha_existing = ""
    payload: dict[str, Any] = {
        "message": msg,
        "content": _b64_v120.b64encode(raw_bytes).decode("ascii"),
    }
    if sha_existing:
        payload["sha"] = sha_existing
    c_put, txt_put = _portal_https_request_v120(
        api_u,
        method="PUT",
        body_bytes=json.dumps(payload).encode("utf-8"),
        headers=hdrs,
        timeout=14.0,
    )
    return (c_put in (200, 201)), txt_put[:180]


def sync_permanent_portal_v120(proj_root: Path, live_url: str, status_str: str = "online") -> dict[str, Any]:
    """Automatically push the current tunnel URL to ntfy.sh (+ GitHub Gist/Pages if configured) & refresh HTML launcher."""
    cfg = load_or_init_portal_config_v120(proj_root)
    if not cfg.get("auto_sync_enabled", True) and status_str == "online":
        return get_permanent_portal_snapshot_v120(proj_root)

    ips = detect_lan_ips_v108()
    lan_ip = ips[0] if ips else ""
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    now_ts = int(_time_tun.time())

    beacon = {
        "v": "v120",
        "status": status_str,
        "url": str(live_url or "").strip(),
        "lan_https": f"https://{lan_ip}:{_ACTIVE_HTTPS_PORT}" if lan_ip else "",
        "lan_http": f"http://{lan_ip}:5000" if lan_ip else "",
        "provider": str(_TUNNEL_STATE_V109.get("provider") or "auto"),
        "public_tag": str(cfg.get("public_tag") or ""),
        "updated_at": now_str,
        "ts": now_ts,
    }
    beacon_bytes = json.dumps(beacon, ensure_ascii=False).encode("utf-8")

    _PORTAL_RUNTIME_V120["sync_status"] = "syncing"
    _PORTAL_RUNTIME_V120["sync_error"] = ""

    # Always refresh local & /sdcard/Download/JADE_CAIRO_PORTAL.html launcher
    write_local_portal_launcher_files_v120(proj_root)

    # 1. Push to zero-signup permanent ntfy.sh topic (with 1 automatic retry on transient mobile blip)
    ntfy_srv = str(cfg.get("ntfy_server") or "https://ntfy.sh").rstrip("/")
    portal_id = str(cfg.get("portal_id") or "")
    ntfy_ok = False
    err_msg = ""
    if portal_id:
        for attempt in range(2):
            code, resp_txt = _portal_https_request_v120(
                f"{ntfy_srv}/{portal_id}",
                method="POST",
                body_bytes=beacon_bytes,
                headers={"Content-Type": "application/json", "Title": "JADE Cairo Portal Sync"},
                timeout=9.0,
            )
            if 200 <= code < 300:
                ntfy_ok = True
                break
            err_msg = f"ntfy({code}): {resp_txt[:100]}"
            if attempt == 0:
                _time_tun.sleep(1.8)

    # 2. If GitHub Permanent Web Portal is configured, also push to Gist (0.1s live) & Pages repo jade_live.json
    gh_tok = str(cfg.get("github_token") or "").strip()
    gh_owner = str(cfg.get("github_owner") or "").strip()
    gh_repo = str(cfg.get("github_repo") or "jade-cairo-portal").strip()
    gh_gist = str(cfg.get("github_gist_id") or "").strip()
    gh_ok = False
    if gh_tok:
        gh_hdrs = {
            "Authorization": f"Bearer {gh_tok}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "Content-Type": "application/json",
        }
        if gh_gist:
            g_body = json.dumps({"files": {"jade_live.json": {"content": json.dumps(beacon, ensure_ascii=False, indent=2)}}}).encode("utf-8")
            gc, _ = _portal_https_request_v120(f"https://api.github.com/gists/{gh_gist}", method="PATCH", body_bytes=g_body, headers=gh_hdrs, timeout=10.0)
            if 200 <= gc < 300:
                gh_ok = True
        if gh_owner and gh_repo:
            if cfg.get("portal_ui_ver") != "v123":
                ok_idx_up, _ = _github_put_repo_file_v120(
                    gh_owner,
                    gh_repo,
                    "index.html",
                    build_standalone_portal_html_v120(proj_root, for_github_pages=True).encode("utf-8"),
                    gh_tok,
                    "Upgrade JADE Portal to silent zero-splash v123",
                )
                if ok_idx_up:
                    _save_portal_config_v120(proj_root, {"portal_ui_ver": "v123"})
            ok_put, _ = _github_put_repo_file_v120(
                gh_owner,
                gh_repo,
                "jade_live.json",
                json.dumps(beacon, ensure_ascii=False, indent=2).encode("utf-8"),
                gh_tok,
                f"Auto-sync JADE tunnel ({now_str})",
            )
            if ok_put:
                gh_ok = True

    if ntfy_ok or gh_ok:
        _PORTAL_RUNTIME_V120["sync_status"] = "synced"
        _PORTAL_RUNTIME_V120["last_heartbeat_ts"] = float(now_ts)
        if live_url:
            _PORTAL_RUNTIME_V120["last_synced_url"] = live_url
            _PORTAL_RUNTIME_V120["last_synced_at"] = now_str
            _save_portal_config_v120(proj_root, {"last_synced_url": live_url, "last_synced_at": now_str})
        if status_str == "online" and live_url:
            fixed_web = str(cfg.get("github_pages_url") or "").strip()
            print(" * [JADE PERMANENT PORTAL v120] Auto-synced live URL to permanent portal ✓", flush=True)
            if fixed_web:
                print(f" *   Fixed Web Link : {fixed_web}", flush=True)
            if _PORTAL_RUNTIME_V120.get("sdcard_saved"):
                print(" *   Smart Launcher : /sdcard/Download/JADE_CAIRO_PORTAL.html", flush=True)
            if _PORTAL_RUNTIME_V120.get("apk_sdcard_saved"):
                pass  # hidden Android APK line
    else:
        _PORTAL_RUNTIME_V120["sync_status"] = "error"
        _PORTAL_RUNTIME_V120["sync_error"] = err_msg or "sync_failed"

    return get_permanent_portal_snapshot_v120(proj_root)


def provision_github_pages_portal_v120(proj_root: Path, github_token: str) -> tuple[bool, str, dict[str, Any]]:
    """1-Click Automatic GitHub Gist + GitHub Pages Permanent HTTPS Web Portal Builder."""
    tok = str(github_token or "").strip()
    if not tok:
        return False, "يرجى إدخال كود GitHub Token أولاً", get_permanent_portal_snapshot_v120(proj_root)

    hdrs = {
        "Authorization": f"Bearer {tok}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
    }
    c_u, txt_u = _portal_https_request_v120("https://api.github.com/user", method="GET", headers=hdrs, timeout=10.0)
    if c_u != 200:
        return False, "كود GitHub غير صالح أو منتهي الصلاحية", get_permanent_portal_snapshot_v120(proj_root)
    try:
        owner = str(json.loads(txt_u).get("login") or "").strip()
    except Exception:
        owner = ""
    if not owner:
        return False, "تعذر قراءة اسم حساب GitHub", get_permanent_portal_snapshot_v120(proj_root)

    cfg = load_or_init_portal_config_v120(proj_root)
    repo_name = str(cfg.get("github_repo") or "jade-cairo-portal").strip()
    gist_id = str(cfg.get("github_gist_id") or "").strip()

    live_u = str(_TUNNEL_STATE_V109.get("url") or cfg.get("last_synced_url") or "").strip()
    ips = detect_lan_ips_v108()
    lan_ip = ips[0] if ips else ""
    init_beacon = json.dumps(
        {
            "v": "v120",
            "status": "online" if live_u else "waiting",
            "url": live_u,
            "lan_https": f"https://{lan_ip}:{_ACTIVE_HTTPS_PORT}" if lan_ip else "",
            "public_tag": str(cfg.get("public_tag") or ""),
            "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "ts": int(_time_tun.time()),
        },
        ensure_ascii=False,
        indent=2,
    )

    # 1. Create or update public Gist for 0.1s instant redirect resolution
    if not gist_id:
        g_create = json.dumps(
            {
                "description": "JADE TEXTILE CAIRO — Live Portal Pointer",
                "public": True,
                "files": {"jade_live.json": {"content": init_beacon}},
            }
        ).encode("utf-8")
        cg, tg = _portal_https_request_v120("https://api.github.com/gists", method="POST", body_bytes=g_create, headers=hdrs, timeout=12.0)
        if cg in (200, 201):
            try:
                gist_id = str(json.loads(tg).get("id") or "").strip()
            except Exception:
                gist_id = ""

    # 2. Ensure public repository `<owner>/jade-cairo-portal` exists
    cr_get, _ = _portal_https_request_v120(f"https://api.github.com/repos/{owner}/{repo_name}", method="GET", headers=hdrs, timeout=10.0)
    if cr_get != 200:
        r_body = json.dumps(
            {
                "name": repo_name,
                "description": "JADE TEXTILE CAIRO. ELECTRICAL PANELS. — Permanent Smart Portal",
                "private": False,
                "auto_init": True,
            }
        ).encode("utf-8")
        cr_post, tr_post = _portal_https_request_v120("https://api.github.com/user/repos", method="POST", body_bytes=r_body, headers=hdrs, timeout=14.0)
        if cr_post not in (200, 201, 422):
            return False, f"تعذر إنشاء مستودع البوابة ({cr_post}): {tr_post[:90]}", get_permanent_portal_snapshot_v120(proj_root)
        _time_tun.sleep(1.2)

    pages_url = f"https://{owner}.github.io/{repo_name}/"
    _save_portal_config_v120(
        proj_root,
        {
            "github_token": tok,
            "github_owner": owner,
            "github_repo": repo_name,
            "github_gist_id": gist_id,
            "github_pages_url": pages_url,
        },
    )

    # 3. Upload index.html, manifest.json, official JADE [Y*] icons, and jade_live.json
    portal_html = build_standalone_portal_html_v120(proj_root, for_github_pages=True).encode("utf-8")
    ok_idx, err_idx = _github_put_repo_file_v120(owner, repo_name, "index.html", portal_html, tok, "Deploy JADE Permanent Smart Portal v120")
    if not ok_idx:
        return False, f"تعذر رفع صفحة البوابة: {err_idx}", get_permanent_portal_snapshot_v120(proj_root)

    manifest_portal = json.dumps(
        {
            "name": "JADE TEXTILE CAIRO. ELECTRICAL PANELS.",
            "short_name": "JADE PANELS",
            "start_url": "./",
            "scope": "./",
            "display": "standalone",
            "background_color": "#0F459A",
            "theme_color": "#0F459A",
            "icons": [
                {"src": "./icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable"},
                {"src": "./icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"},
            ],
        },
        ensure_ascii=False,
        indent=2,
    ).encode("utf-8")
    _github_put_repo_file_v120(owner, repo_name, "manifest.json", manifest_portal, tok, "Add JADE Portal PWA manifest")

    for src_ico, dst_ico in (("jade_app_icon_192.png", "icon-192.png"), ("jade_app_icon_512.png", "icon-512.png")):
        ip = proj_root / "static" / "img" / src_ico
        if ip.is_file():
            _github_put_repo_file_v120(owner, repo_name, dst_ico, ip.read_bytes(), tok, f"Add {dst_ico}")

    _github_put_repo_file_v120(owner, repo_name, "jade_live.json", init_beacon.encode("utf-8"), tok, "Sync live tunnel pointer")

    # 4. Enable GitHub Pages on main/master root
    for br in ("main", "master"):
        pg_body = json.dumps({"source": {"branch": br, "path": "/"}}).encode("utf-8")
        cp, _ = _portal_https_request_v120(
            f"https://api.github.com/repos/{owner}/{repo_name}/pages",
            method="POST",
            body_bytes=pg_body,
            headers=hdrs,
            timeout=10.0,
        )
        if cp in (201, 409):
            break

    snap = sync_permanent_portal_v120(proj_root, live_u, "online" if live_u else "waiting")
    return True, pages_url, snap


def get_permanent_portal_snapshot_v120(proj_root: Path) -> dict[str, Any]:
    cfg = load_or_init_portal_config_v120(proj_root)
    tok = str(cfg.get("github_token") or "").strip()
    ntfy_srv = str(cfg.get("ntfy_server") or "https://ntfy.sh").rstrip("/")
    pid = str(cfg.get("portal_id") or "")
    return {
        "portal_id": pid,
        "public_tag": str(cfg.get("public_tag") or ""),
        "auto_sync_enabled": bool(cfg.get("auto_sync_enabled", True)),
        "ntfy_poll_url": f"{ntfy_srv}/{pid}/json?poll=1&since=latest" if pid else "",
        "ntfy_sse_url": f"{ntfy_srv}/{pid}/sse" if pid else "",
        "sync_status": str(_PORTAL_RUNTIME_V120.get("sync_status") or "idle"),
        "last_synced_url": str(_PORTAL_RUNTIME_V120.get("last_synced_url") or cfg.get("last_synced_url") or ""),
        "last_synced_at": str(_PORTAL_RUNTIME_V120.get("last_synced_at") or cfg.get("last_synced_at") or ""),
        "sync_error": str(_PORTAL_RUNTIME_V120.get("sync_error") or ""),
        "sdcard_saved": bool(_PORTAL_RUNTIME_V120.get("sdcard_saved")),
        "apk_built": bool(_PORTAL_RUNTIME_V120.get("apk_built") or (proj_root / "instance/JADE_CAIRO_PANELS.apk").is_file()),
        "apk_sdcard_saved": bool(_PORTAL_RUNTIME_V120.get("apk_sdcard_saved")),
        "apk_size_kb": round(int(_PORTAL_RUNTIME_V120.get("apk_size_bytes") or 0) / 1024.0, 1),
        "apk_download_path": f"/download/JADE_CAIRO_PANELS.apk?k={cfg.get('public_tag', '')}",
        "github_connected": bool(tok and cfg.get("github_pages_url")),
        "github_owner": str(cfg.get("github_owner") or ""),
        "github_pages_url": str(cfg.get("github_pages_url") or ""),
        "github_gist_id": str(cfg.get("github_gist_id") or ""),
        "github_token_masked": (tok[:6] + "••••••••") if len(tok) > 8 else "",
    }


def _cors_json_v120(payload: dict[str, Any], status_code: int = 200) -> Response:
    resp = jsonify(payload)
    resp.status_code = status_code
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, ngrok-skip-browser-warning"
    resp.headers["Access-Control-Max-Age"] = "86400"
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return resp


atexit.register(stop_global_tunnel_v109)


def register_v108_factory_suite(app, db_getter) -> None:
    """Attach v110 4-Engine Global HTTPS Tunnel, Production Security Hardening, LAN HTTPS 5443 & Unified Monthly Reports/CSV."""
    proj_root = Path(app.root_path).resolve().parent
    # Cap upload payload size to 25 MB against memory/disk exhaustion attacks
    app.config["MAX_CONTENT_LENGTH"] = 25 * 1024 * 1024

    maybe_start_parallel_https_server_v108(app, proj_root)
    if os.environ.get("JADE_DISABLE_GLOBAL_TUNNEL", "") != "1":
        argv0 = (sys.argv[0] if sys.argv else "").lower()
        if any(k in argv0 for k in ("wsgi", "flask", "gunicorn", "waitress", "run")) and os.environ.get("WERKZEUG_RUN_MAIN") != "false":
            start_global_tunnel_v109(proj_root, http_port=5000)

    @app.get("/robots.txt")
    def jade_robots_disallow_all_v110():
        return Response("User-agent: *\nDisallow: /\n", mimetype="text/plain")

    @app.post("/api/ext-gate-unlock-v110")
    def api_unlock_external_gate_v110():
        from app.api.routes import _ip
        from app.models.authorization import check_ip_rate_limit, record_ip_login_failure, clear_ip_login_failures
        from app.models.accounts import User
        from app.models.security import verify_admin_pin
        db = db_getter()
        ip = _ip()
        if not check_ip_rate_limit(db, ip)[0]:
            return (jsonify({"ok": False, "error": "rate_limited"}), 429)
        body = request.get_json(silent=True) or {}
        pin = str(body.get("pin") or "").strip()
        admins = db.query(User).filter_by(role="admin").all()
        valid = any(verify_admin_pin(db, admin_id=a.id, pin=pin)[0] for a in admins)
        if not valid:
            record_ip_login_failure(db, ip)
            return (jsonify({"ok": False, "error": "invalid_pin"}), 403)
        clear_ip_login_failures(db, ip)
        resp = jsonify({"ok": True})
        resp.set_cookie(
            "jade_ext_gate_v110",
            _gate_cookie_token_v110(str(app.config.get("SECRET_KEY") or "")),
            max_age=86400 * 7,
            httponly=True,
            samesite="Lax",
            secure=request.is_secure or request.headers.get("X-Forwarded-Proto") == "https",
        )
        return resp

    @app.get("/api/system/lan-info-v108")
    def api_lan_info_v108():
        # Strictly Admin-authenticated so external internet visitors cannot inspect internal LAN IPs
        from app.api.routes import _actor
        db = db_getter()
        actor, err = _actor(db)
        if err:
            return err
        if actor.role != "admin":
            return (jsonify({"ok": False, "error": "admin_only"}), 403)
        ips = detect_lan_ips_v108()
        primary_ip = ips[0] if ips else ""
        http_port = 5000
        return jsonify(
            {
                "ok": True,
                "official_title": OFFICIAL_TITLE_1LINE_V108,
                "lan_ips": ips,
                "primary_ip": primary_ip,
                "https_port": _ACTIVE_HTTPS_PORT,
                "http_port": http_port,
                "https_url": f"https://{primary_ip}:{_ACTIVE_HTTPS_PORT}" if primary_ip else "",
                "http_url": f"http://{primary_ip}:{http_port}" if primary_ip else "",
                "global_tunnel": get_global_tunnel_snapshot_v109(),
                "permanent_portal": get_permanent_portal_snapshot_v120(proj_root),
            }
        )

    @app.post("/api/admin/system/global-tunnel-v109")
    def api_control_global_tunnel_v109():
        from app.api.routes import _actor
        db = db_getter()
        actor, err = _actor(db)
        if err:
            return err
        if actor.role != "admin":
            return (jsonify({"ok": False, "error": "admin_only"}), 403)
        body = request.get_json(silent=True) or {}
        act = str(body.get("action") or "start").strip().lower()
        pref = body.get("preferred_engine")
        mins = body.get("auto_stop_minutes")
        if act == "toggle_gate":
            with _TUNNEL_LOCK_V109:
                _TUNNEL_STATE_V109["external_pin_gate"] = bool(body.get("external_pin_gate"))
            snap = get_global_tunnel_snapshot_v109()
        elif act == "stop":
            snap = stop_global_tunnel_v109()
            snap = get_global_tunnel_snapshot_v109()
        elif act == "restart":
            start_global_tunnel_v109(proj_root, http_port=5000, force_restart=True, preferred_engine=pref, auto_stop_minutes=mins)
            snap = get_global_tunnel_snapshot_v109()
        else:
            start_global_tunnel_v109(proj_root, http_port=5000, force_restart=False, preferred_engine=pref, auto_stop_minutes=mins)
            snap = get_global_tunnel_snapshot_v109()
        return jsonify({"ok": True, "global_tunnel": snap})


    # Ensure persistent portal config & local JADE_CAIRO_PORTAL.html launcher exist on startup
    load_or_init_portal_config_v120(proj_root)
    write_local_portal_launcher_files_v120(proj_root)

    @app.route("/api/portal-ping-v120", methods=["GET", "OPTIONS"])
    def api_portal_ping_v120():
        if request.method == "OPTIONS":
            return _cors_json_v120({"ok": True}, 204)
        cfg = load_or_init_portal_config_v120(proj_root)
        sid = str(request.args.get("sid") or "").strip()[:12]
        nonce = str(request.args.get("nonce") or "").strip()[:64]
        proof = ""
        if len(sid) >= 8 and nonce:
            sk = str(app.config.get("SECRET_KEY") or "")
            verifier = _hmac_v110.new(
                (sk or "jade-v120").encode("utf-8"),
                f"jade_handoff_v120:{sid}".encode("utf-8"),
                _hashlib_v110.sha256,
            ).hexdigest()
            proof = _hmac_v110.new(
                verifier.encode("utf-8"),
                nonce.encode("utf-8"),
                _hashlib_v110.sha256,
            ).hexdigest()
        return _cors_json_v120(
            {
                "ok": True,
                "version": "v123",
                "portal_id": cfg.get("portal_id", ""),
                "public_tag": cfg.get("public_tag", ""),
                "external_pin_gate": bool(_TUNNEL_STATE_V109.get("external_pin_gate")),
                "proof": proof,
            }
        )

    @app.get("/api/portal-client-bootstrap-v120")
    def api_portal_client_bootstrap_v120():
        cfg = load_or_init_portal_config_v120(proj_root)
        ntfy_srv = str(cfg.get("ntfy_server") or "https://ntfy.sh").rstrip("/")
        pid = str(cfg.get("portal_id") or "")
        gh_owner = str(cfg.get("github_owner") or "").strip()
        gh_gist = str(cfg.get("github_gist_id") or "").strip()
        ips = detect_lan_ips_v108()
        lan_ip = ips[0] if ips else ""

        verifier = ""
        sid_prefix = ""
        auth_h = request.headers.get("Authorization", "")
        if auth_h.startswith("Bearer "):
            tok = auth_h[7:].strip()
            if len(tok) >= 12:
                from app.auth.sessions import validate_session
                db = db_getter()
                sres = validate_session(db, tok)
                if sres.authenticated:
                    sid_prefix = tok[:12]
                    verifier = _compute_session_handoff_verifier_v120(str(app.config.get("SECRET_KEY") or ""), tok)

        resp = jsonify(
            {
                "ok": True,
                "version": "v123",
                "portal_id": pid,
                "public_tag": str(cfg.get("public_tag") or ""),
                "ntfy_poll_url": f"{ntfy_srv}/{pid}/json?poll=1&since=latest" if pid else "",
                "ntfy_sse_url": f"{ntfy_srv}/{pid}/sse" if pid else "",
                "github_pages_url": str(cfg.get("github_pages_url") or ""),
                "gist_api_url": f"https://api.github.com/gists/{gh_gist}" if gh_gist else "",
                "gist_raw_url": f"https://gist.githubusercontent.com/{gh_owner}/{gh_gist}/raw/jade_live.json" if (gh_owner and gh_gist) else "",
                "lan_https_url": f"https://{lan_ip}:{_ACTIVE_HTTPS_PORT}" if lan_ip else "",
                "sid_prefix": sid_prefix,
                "handoff_verifier": verifier,
            }
        )
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        return resp

    @app.route("/api/portal-handoff-issue-v120", methods=["POST", "OPTIONS"])
    def api_portal_handoff_issue_v120():
        if request.method == "OPTIONS":
            return _cors_json_v120({"ok": True}, 204)
        from app.auth.sessions import validate_session
        auth_h = request.headers.get("Authorization", "")
        tok = auth_h[7:].strip() if auth_h.startswith("Bearer ") else ""
        if not tok:
            return _cors_json_v120({"ok": False, "error": "missing_token"}, 401)
        db = db_getter()
        sres = validate_session(db, tok)
        if not sres.authenticated or not sres.user_id:
            return _cors_json_v120({"ok": False, "error": "invalid_session"}, 401)

        body = request.get_json(silent=True) or {}
        off_q = body.get("offline_queue")
        if not isinstance(off_q, list) or len(off_q) > 80:
            off_q = []

        now_ts = _time_tun.time()
        ticket = _secrets_v120.token_urlsafe(24)
        with _PORTAL_LOCK_V120:
            # Purge expired single-use tickets (>40s old)
            expired_keys = [k for k, v in _HANDOFF_TICKETS_V120.items() if now_ts - float(v.get("ts", 0)) > 40.0]
            for ek in expired_keys:
                _HANDOFF_TICKETS_V120.pop(ek, None)
            _HANDOFF_TICKETS_V120[ticket] = {
                "token": tok,
                "user_id": sres.user_id,
                "offline_queue": off_q,
                "ts": now_ts,
            }
        return _cors_json_v120({"ok": True, "ticket": ticket, "expires_in": 35})

    @app.post("/api/portal-handoff-redeem-v120")
    def api_portal_handoff_redeem_v120():
        body = request.get_json(silent=True) or {}
        ticket = str(body.get("ticket") or "").strip()
        if not ticket:
            return (jsonify({"ok": False, "error": "missing_ticket"}), 400)
        now_ts = _time_tun.time()
        with _PORTAL_LOCK_V120:
            rec = _HANDOFF_TICKETS_V120.pop(ticket, None)
        if not rec or (now_ts - float(rec.get("ts", 0))) > 40.0:
            return (jsonify({"ok": False, "error": "expired_or_used_ticket"}), 403)
        return jsonify(
            {
                "ok": True,
                "token": rec["token"],
                "offline_queue": rec.get("offline_queue") or [],
            }
        )

    @app.get("/api/admin/system/portal-launcher-html-v120")
    def api_download_portal_launcher_html_v120():
        from app.auth.sessions import validate_session
        db = db_getter()
        auth_h = request.headers.get("Authorization", "")
        tok = auth_h[7:].strip() if auth_h.startswith("Bearer ") else (request.args.get("token") or "").strip()
        sres = validate_session(db, tok)
        if not sres.authenticated or not sres.user_id:
            return (jsonify({"ok": False, "error": "unauthenticated"}), 401)
        u = db.get(User, sres.user_id)
        if not u or u.role != "admin":
            return (jsonify({"ok": False, "error": "admin_only"}), 403)

        write_local_portal_launcher_files_v120(proj_root)
        html_str = build_standalone_portal_html_v120(proj_root, for_github_pages=False)
        resp = Response(html_str, mimetype="text/html; charset=utf-8")
        resp.headers["Content-Disposition"] = 'attachment; filename="JADE_CAIRO_PORTAL.html"'
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        return resp

    @app.post("/api/admin/system/permanent-portal-v120")
    def api_admin_permanent_portal_v120():
        from app.api.routes import _actor
        db = db_getter()
        actor, err = _actor(db)
        if err:
            return err
        if actor.role != "admin":
            return (jsonify({"ok": False, "error": "admin_only"}), 403)

        body = request.get_json(silent=True) or {}
        act = str(body.get("action") or "sync_now").strip().lower()
        live_u = str(_TUNNEL_STATE_V109.get("url") or "").strip()

        if act == "setup_github":
            gh_tok = str(body.get("github_token") or "").strip()
            ok_gh, msg_gh, snap = provision_github_pages_portal_v120(proj_root, gh_tok)
            if not ok_gh:
                return (jsonify({"ok": False, "error": msg_gh, "permanent_portal": snap}), 400)
            return jsonify({"ok": True, "pages_url": msg_gh, "permanent_portal": snap})

        if act == "disconnect_github":
            _save_portal_config_v120(
                proj_root,
                {"github_token": "", "github_pages_url": "", "github_gist_id": "", "github_owner": ""},
            )
            snap = get_permanent_portal_snapshot_v120(proj_root)
            return jsonify({"ok": True, "permanent_portal": snap})

        snap = sync_permanent_portal_v120(proj_root, live_u, "online" if live_u else "waiting")
        return jsonify({"ok": True, "permanent_portal": snap})


    @app.get("/download/JADE_CAIRO_PANELS.apk")
    def download_jade_smart_apk_v122():
        cfg = load_or_init_portal_config_v120(proj_root)
        want_tag = str(cfg.get("public_tag") or "")
        got_tag = str(request.args.get("k") or "").strip()

        authorized = bool(want_tag and got_tag and _hmac_v110.compare_digest(got_tag, want_tag))
        if not authorized:
            from app.auth.sessions import validate_session
            db = db_getter()
            auth_h = request.headers.get("Authorization", "")
            tok = auth_h[7:].strip() if auth_h.startswith("Bearer ") else (request.args.get("token") or "").strip()
            sres = validate_session(db, tok)
            if sres.authenticated and sres.user_id:
                authorized = True

        if not authorized:
            return (jsonify({"ok": False, "error": "unauthorized_apk_download"}), 403)

        apk_inst = proj_root / "instance" / "JADE_CAIRO_PANELS.apk"
        if not apk_inst.is_file():
            write_local_portal_launcher_files_v120(proj_root)
        if not apk_inst.is_file():
            return (jsonify({"ok": False, "error": "apk_build_unavailable"}), 500)

        apk_data = apk_inst.read_bytes()
        resp = Response(apk_data, mimetype="application/vnd.android.package-archive")
        resp.headers["Content-Disposition"] = 'attachment; filename="JADE_CAIRO_PANELS.apk"'
        resp.headers["Content-Length"] = str(len(apk_data))
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        return resp

    @app.get("/api/build-version")
    def _v118_build_version():
        resp = jsonify({"ok": True, "version": "v123"})
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        return resp

    @app.get("/favicon.ico")
    def _v115_favicon_ico():
        from flask import send_from_directory
        return send_from_directory(app.static_folder, "favicon.ico", mimetype="image/x-icon")

    @app.get("/apple-touch-icon.png")
    @app.get("/apple-touch-icon-precomposed.png")
    def _v115_apple_touch_icon():
        from flask import send_from_directory
        return send_from_directory(Path(app.static_folder) / "img", "jade_apple_touch_icon.png", mimetype="image/png")

    @app.after_request
    def _v110_security_headers(resp):
        req_p = request.path or ""
        if (
            req_p in ("/manifest.json", "/favicon.ico", "/apple-touch-icon.png", "/apple-touch-icon-precomposed.png")
            or req_p.startswith("/static/img/jade_app_icon")
            or req_p.startswith("/static/img/jade_apple_touch_icon")
        ):
            resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
            resp.headers["Pragma"] = "no-cache"
            resp.headers["Expires"] = "0"
        resp.headers.setdefault("X-Content-Type-Options", "nosniff")
        resp.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        resp.headers.setdefault("X-Robots-Tag", "noindex, nofollow, noarchive")
        resp.headers.setdefault("Permissions-Policy", "camera=(self), microphone=(), geolocation=()")
        resp.headers["X-Jade-Build"] = "v123"
        if request.is_secure or request.headers.get("X-Forwarded-Proto") == "https":
            resp.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")

        # Fast HTTP Gzip Compression for JS/CSS/HTML/JSON/SVG over Wi-Fi & Global Tunnels (~82% smaller transfer!)
        try:
            import gzip as _gz_v118
            ae = (request.headers.get("Accept-Encoding") or "").lower()
            ctype = (resp.mimetype or "").lower()
            if (
                "gzip" in ae
                and not resp.direct_passthrough
                and "Content-Encoding" not in resp.headers and not resp.headers.get("X-Jade-Turbo-Skipped")
                and resp.status_code == 200
                and any(t in ctype for t in ("javascript", "text/html", "text/css", "application/json", "image/svg"))
            ):
                raw_bytes = resp.get_data()
                if len(raw_bytes) >= 800:
                    comp_bytes = _gz_v118.compress(raw_bytes, compresslevel=5)
                    if len(comp_bytes) < len(raw_bytes):
                        resp.set_data(comp_bytes)
                        resp.headers["Content-Encoding"] = "gzip"
                        resp.headers["Content-Length"] = str(len(comp_bytes))
                        vary = resp.headers.get("Vary") or ""
                        if "Accept-Encoding" not in vary:
                            resp.headers["Vary"] = (vary + ", Accept-Encoding").strip(", ")
        except Exception:
            pass
        return resp

    @app.before_request
    def _v108_intercept_reports_and_csv():
        # 1. Extract real remote client IP ONLY when request arrives from local reverse tunnel on 127.0.0.1
        if request.environ.get("REMOTE_ADDR") == "127.0.0.1":
            ext_ip = (
                request.headers.get("CF-Connecting-IP")
                or (request.headers.get("X-Forwarded-For") or "").split(",")[0]
                or ""
            ).strip()
            if ext_ip and ext_ip != "127.0.0.1":
                request.environ["REMOTE_ADDR"] = ext_ip

        # 2. Optional External PIN Gate for public tunnel domains (local Wi-Fi / LAN passes directly!)
        p = request.path or ""
        if (
            request.method != "OPTIONS"
            and p not in ("/api/portal-ping-v120", "/api/portal-handoff-issue-v120", "/api/portal-handoff-redeem-v120", "/download/JADE_CAIRO_PANELS.apk")
            and _TUNNEL_STATE_V109.get("external_pin_gate")
            and _is_external_tunnel_host_v110(request.host)
        ):
            if p not in ("/robots.txt", "/api/ext-gate-unlock-v110", "/manifest.json", "/favicon.ico", "/apple-touch-icon.png", "/apple-touch-icon-precomposed.png") and not p.startswith("/static/img/jade_app_icon") and not p.startswith("/static/img/jade_apple_touch_icon") and not p.startswith("/static/img/jade_cover_banner"):
                want_ck = _gate_cookie_token_v110(str(app.config.get("SECRET_KEY") or ""))
                got_ck = request.cookies.get("jade_ext_gate_v110", "")
                if not _hmac_v110.compare_digest(got_ck, want_ck):
                    if p.startswith("/api/"):
                        return (jsonify({"error": "external_gate_locked"}), 403)
                    gate_html = (
                        "<!DOCTYPE html><html lang='ar' dir='rtl'><head><meta charset='utf-8'>"
                        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                        "<title>JADE TEXTILE CAIRO — Security Gate</title>"
                        "<style>body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;background:#0F172A;font-family:system-ui,sans-serif;padding:16px;}"
                        ".box{background:#FFF;max-width:360px;width:100%;border-radius:18px;padding:22px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.4);}"
                        "h2{margin:0 0 6px;color:#0A4D9C;font-size:16px;direction:ltr;}p{font-size:12.5px;color:#475569;margin:8px 0 14px;}"
                        "input{width:100%;box-sizing:border-box;padding:12px;font-size:20px;text-align:center;letter-spacing:6px;border:1.8px solid #93C5FD;border-radius:12px;margin-bottom:12px;}"
                        "button{width:100%;padding:12px;background:#0A4D9C;color:#FFF;border:none;border-radius:12px;font-weight:900;font-size:14px;cursor:pointer;}"
                        "#err{color:#DC2626;font-size:12px;font-weight:800;margin-top:8px;min-height:16px;}</style></head><body>"
                        "<div class='box'><h2>JADE TEXTILE CAIRO.<br>ELECTRICAL PANELS.</h2>"
                        "<p>🔒 بوابة الحماية الخارجية — أدخل رمز PIN المصنع للمتابعة:</p>"
                        "<form onsubmit='unlock(event)'><input id='p' type='password' inputmode='numeric' maxlength='8' placeholder='••••' required autofocus>"
                        "<button type='submit'>تأكيد الدخول</button><div id='err'></div></form></div>"
                        "<script>async function unlock(e){e.preventDefault();var r=await fetch('/api/ext-gate-unlock-v110',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:document.getElementById('p').value})});"
                        "if(r.ok){location.reload();}else{document.getElementById('err').textContent='رمز البوابة غير صحيح';}}</script></body></html>"
                    )
                    return Response(gate_html, status=200, mimetype="text/html")

        if request.method == "GET" and p == "/api/admin/reports/monthly":
            # Verify authenticated admin via existing route token check
            from app.api.routes import _actor
            db = db_getter()
            actor, err = _actor(db)
            if err:
                return err
            if actor.role != "admin":
                return (jsonify({"error": "admin_only"}), 403)
            return (jsonify(build_unified_monthly_report_v108(db)), 200)

        if request.method == "GET" and p == "/api/admin/system/export-csv-v53":
            from app.auth.sessions import validate_session
            db = db_getter()
            auth_h = request.headers.get("Authorization", "")
            tok = auth_h[7:].strip() if auth_h.startswith("Bearer ") else (request.args.get("token") or "").strip()
            sres = validate_session(db, tok)
            if not sres.authenticated or not sres.user_id:
                return (jsonify({"error": "unauthenticated"}), 401)
            u = db.get(User, sres.user_id)
            if not u or u.role != "admin":
                return (jsonify({"error": "admin_only"}), 403)
            exp_t = (request.args.get("type") or "panels").strip().lower()
            return export_unified_csv_v108(db, exp_t)
        return None


# === JADE_V129_PORTAL_OFFLINE_PWA_JUMP ===
try:
    if "build_permanent_portal_html_v120" in globals():
        _orig_build_portal_v120 = build_permanent_portal_html_v120
        def build_permanent_portal_html_v120(*args, **kwargs):
            _html = _orig_build_portal_v120(*args, **kwargs)
            _jump_js = (
                '<script id="jade-v129-gh-offline-jump">'
                '(function(){'
                'var U="https://angular-wincing-hunter.ngrok-free.dev/";'
                'if(typeof navigator!=="undefined"&&navigator.onLine===false){window.location.replace(U);return;}'
                'setTimeout(function(){window.location.replace(U);},2200);'
                '})();'
                '</script>'
            )
            if isinstance(_html, str) and "jade-v129-gh-offline-jump" not in _html and "</body>" in _html:
                _html = _html.replace("</body>", _jump_js + "\n</body>", 1)
            return _html
except Exception:
    pass


# === JADE_V130_PORTAL_HTML_OVERRIDE ===
_JADE_V130_PORTAL_HTML = '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">\n  <meta name="theme-color" content="#0752B8">\n  <title>JADE TEXTILE</title>\n  <style>\n    * { box-sizing: border-box; margin: 0; padding: 0; }\n    html, body {\n      width: 100%; height: 100%; overflow: hidden;\n      background: #0547A6;\n      user-select: none; -webkit-user-select: none;\n    }\n    .splash-full {\n      position: fixed; inset: 0; width: 100%; height: 100%;\n      background: #0547A6 url("data:image/webp;base64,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") center center / cover no-repeat;\n    }\n    /* Subtle live rotation strictly over the circle in the image — zero extra text! */\n    .live-ring {\n      position: fixed; left: 50%; top: 85.4%;\n      width: 7.6vmin; height: 7.6vmin; min-width: 28px; min-height: 28px; max-width: 42px; max-height: 42px;\n      transform: translate(-50%, -50%);\n      border-radius: 50%;\n      border: 3px solid rgba(255,255,255,0.18);\n      border-top-color: #FFFFFF;\n      animation: jspin 0.85s linear infinite;\n      pointer-events: none;\n    }\n    @keyframes jspin { to { transform: translate(-50%, -50%) rotate(360deg); } }\n  </style>\n</head>\n<body>\n  <div class="splash-full" onclick="window.__jgo && window.__jgo()"></div>\n  <div class="live-ring"></div>\n  <script>\n    (function () {\n      var TARGET = "https://angular-wincing-hunter.ngrok-free.dev/";\n      var jumped = false;\n      function go() {\n        if (jumped) return;\n        jumped = true;\n        try { window.location.replace(TARGET); } catch (_) { window.location.href = TARGET; }\n      }\n      window.__jgo = go;\n      if (typeof navigator !== "undefined" && navigator.onLine === false) {\n        setTimeout(go, 250);\n        return;\n      }\n      var img = new Image();\n      img.onload = function () { setTimeout(go, 350); };\n      img.onerror = function () { setTimeout(go, 500); };\n      img.src = "https://angular-wincing-hunter.ngrok-free.dev/api/portal-ping-v126.png?_t=" + Date.now();\n      setTimeout(go, 1100);\n    })();\n  </script>\n</body>\n</html>\n'
if "build_standalone_portal_html_v120" in globals():
    _orig_bsph_v120 = build_standalone_portal_html_v120
    def build_standalone_portal_html_v120(*args, **kwargs):
        return _JADE_V130_PORTAL_HTML
if "build_permanent_portal_html_v120" in globals():
    def build_permanent_portal_html_v120(*args, **kwargs):
        return _JADE_V130_PORTAL_HTML
