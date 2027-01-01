"""Database-backed permissions, scopes, IP rate limiting, Admin PIN, and recovery."""
import secrets
from datetime import datetime, timedelta, timezone
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.accounts import User
from app.models.authorization import (
    AdminPinSecurityState, IpRateLimitState, UserAccessScope, UserPermission,
)
from app.models.security import AdminSecuritySettings, LoginSecurityState, UserSession
from app.security.passwords import hash_password, verify_password
from app.security.permissions import (
    AccessScope, ActorContext, normalize_technician_permissions,
)

IP_WINDOW_MINUTES = 5
IP_MAX_FAILURES = 7
IP_BLOCK_MINUTES = 10
PIN_MAX_FAILURES = 3
PIN_LOCK_MINUTES = 5
RECOVERY_CODE_MINUTES = 10
VALID_SCOPE_TYPES = frozenset({
    "all_factory", "department", "floor", "hall", "warehouse", "panel_code",
})


def _utc(dt: datetime | None = None) -> datetime:
    val = dt or datetime.now(timezone.utc)
    return val.replace(tzinfo=timezone.utc) if val.tzinfo is None else val.astimezone(timezone.utc)


def load_actor_context(db_session: Session, user_id: str) -> ActorContext | None:
    user = db_session.get(User, user_id)
    if user is None or user.status != "active":
        return None
    if user.role == "admin":
        return ActorContext(
            user_id=user.id, role="admin", status=user.status,
            scope=AccessScope(all_factory=True),
        )
    perms = frozenset()
    if user.role == "technician":
        rows = db_session.scalars(
            select(UserPermission.permission).where(UserPermission.user_id == user.id)
        ).all()
        perms = normalize_technician_permissions(rows)

    scope_rows = db_session.scalars(
        select(UserAccessScope).where(UserAccessScope.user_id == user.id)
    ).all()
    all_fac = any(r.scope_type == "all_factory" for r in scope_rows)
    scope = AccessScope(
        all_factory=all_fac,
        departments=frozenset(r.scope_value for r in scope_rows if r.scope_type == "department"),
        floors=frozenset(r.scope_value for r in scope_rows if r.scope_type == "floor"),
        halls=frozenset(r.scope_value for r in scope_rows if r.scope_type == "hall"),
        warehouses=frozenset(r.scope_value for r in scope_rows if r.scope_type == "warehouse"),
        panel_ids=frozenset(r.scope_value for r in scope_rows if r.scope_type == "panel_code"),
    )
    return ActorContext(
        user_id=user.id, role=user.role, status=user.status, permissions=perms, scope=scope,
    )


def set_user_permissions(
    db_session: Session, *, admin_id: str, target_user_id: str, permissions: list[str],
) -> tuple[bool, str, frozenset[str]]:
    target = db_session.get(User, target_user_id)
    if target is None or target.role != "technician":
        return False, "invalid_technician_account", frozenset()
    clean = normalize_technician_permissions(permissions)
    db_session.execute(delete(UserPermission).where(UserPermission.user_id == target.id))
    for perm in sorted(clean):
        db_session.add(UserPermission(
            user_id=target.id, permission=perm, granted_by_user_id=admin_id,
        ))
    db_session.commit()
    return True, "permissions_updated", clean


def set_user_scopes(
    db_session: Session, *, admin_id: str, target_user_id: str, scopes: list[dict],
) -> tuple[bool, str]:
    target = db_session.get(User, target_user_id)
    if target is None or target.role not in ("technician", "visitor"):
        return False, "invalid_target_account"
    seen: set[tuple[str, str]] = set()
    entries: list[tuple[str, str]] = []
    for item in scopes:
        stype = str(item.get("scope_type", "")).strip()
        sval = "*" if stype == "all_factory" else str(item.get("scope_value", "")).strip()
        if stype not in VALID_SCOPE_TYPES or not sval:
            return False, "invalid_scope_entry"
        if (stype, sval) not in seen:
            seen.add((stype, sval))
            entries.append((stype, sval))
    db_session.execute(delete(UserAccessScope).where(UserAccessScope.user_id == target.id))
    for stype, sval in entries:
        db_session.add(UserAccessScope(
            user_id=target.id, scope_type=stype, scope_value=sval, granted_by_user_id=admin_id,
        ))
    db_session.commit()
    return True, "scopes_updated"


def check_ip_rate_limit(
    db_session: Session, ip_address: str | None, now: datetime | None = None,
) -> tuple[bool, str]:
    current = _utc(now)
    ip_key = (ip_address or "unknown").strip()[:64] or "unknown"
    state = db_session.get(IpRateLimitState, ip_key)
    if state is None:
        db_session.rollback()
        return True, "ok"
    if state.blocked_until is not None:
        if current < _utc(state.blocked_until):
            db_session.rollback()
            return False, "ip_rate_limited"
        state.blocked_until = None
        state.failure_timestamps = []
        db_session.commit()
        return True, "ok"
    db_session.rollback()
    return True, "ok"


def record_ip_login_failure(
    db_session: Session, ip_address: str | None, now: datetime | None = None,
) -> bool:
    current = _utc(now)
    ip_key = (ip_address or "unknown").strip()[:64] or "unknown"
    cutoff = current - timedelta(minutes=IP_WINDOW_MINUTES)
    state = db_session.get(IpRateLimitState, ip_key)
    if state is None:
        state = IpRateLimitState(ip_address=ip_key, failure_timestamps=[])
        db_session.add(state)
    if state.blocked_until is not None and current < _utc(state.blocked_until):
        db_session.commit()
        return True
    recent = [
        ts for ts in (state.failure_timestamps or [])
        if _utc(datetime.fromisoformat(ts)) > cutoff
    ]
    recent.append(current.isoformat())
    if len(recent) >= IP_MAX_FAILURES:
        state.blocked_until = current + timedelta(minutes=IP_BLOCK_MINUTES)
        state.failure_timestamps = []
        db_session.commit()
        return True
    state.blocked_until = None
    state.failure_timestamps = recent
    db_session.commit()
    return False


def clear_ip_login_failures(db_session: Session, ip_address: str | None) -> None:
    ip_key = (ip_address or "unknown").strip()[:64] or "unknown"
    state = db_session.get(IpRateLimitState, ip_key)
    if state is not None:
        state.failure_timestamps = []
        state.blocked_until = None
        db_session.commit()
    else:
        db_session.rollback()


def is_valid_pin(pin: str) -> bool:
    return isinstance(pin, str) and len(pin) == 4 and pin.isdigit()


def _pin_state(db_session: Session, admin_id: str) -> AdminPinSecurityState:
    st = db_session.get(AdminPinSecurityState, admin_id)
    if st is None:
        st = AdminPinSecurityState(user_id=admin_id, role="admin", failed_pin_attempts=0)
        db_session.add(st)
        db_session.flush()
    return st


def configure_admin_pin(
    db_session: Session, *, admin_id: str, current_password: str, new_pin: str,
    now: datetime | None = None,
) -> tuple[bool, str]:
    current = _utc(now)
    admin = db_session.get(User, admin_id)
    if admin is None or admin.role != "admin" or admin.status != "active":
        return False, "invalid_admin_account"
    if not is_valid_pin(new_pin):
        return False, "pin_must_be_4_digits"
    if not isinstance(current_password, str) or not verify_password(current_password, admin.password_hash):
        return False, "invalid_current_password"
    cfg = db_session.get(AdminSecuritySettings, admin.id)
    if cfg is None:
        db_session.add(AdminSecuritySettings(
            user_id=admin.id, role="admin", pin_hash=hash_password(new_pin), pin_changed_at=current,
        ))
    else:
        cfg.pin_hash = hash_password(new_pin)
        cfg.pin_changed_at = current
    st = _pin_state(db_session, admin.id)
    st.failed_pin_attempts = 0
    st.pin_locked_until = None
    db_session.commit()
    return True, "admin_pin_configured"


def verify_admin_pin(
    db_session: Session, *, admin_id: str, pin: str | None, now: datetime | None = None,
) -> tuple[bool, str]:
    current = _utc(now)
    cfg = db_session.get(AdminSecuritySettings, admin_id)
    if cfg is None:
        return False, "admin_pin_not_configured"
    st = _pin_state(db_session, admin_id)
    if st.pin_locked_until is not None:
        if current < _utc(st.pin_locked_until):
            db_session.commit()
            return False, "admin_pin_locked"
        st.pin_locked_until = None
        st.failed_pin_attempts = 0
    if not isinstance(pin, str) or not is_valid_pin(pin) or not verify_password(pin, cfg.pin_hash):
        st.failed_pin_attempts += 1
        if st.failed_pin_attempts >= PIN_MAX_FAILURES:
            st.pin_locked_until = current + timedelta(minutes=PIN_LOCK_MINUTES)
            db_session.commit()
            return False, "admin_pin_locked"
        db_session.commit()
        return False, "invalid_admin_pin"
    st.failed_pin_attempts = 0
    st.pin_locked_until = None
    db_session.commit()
    return True, "pin_verified"


def set_admin_recovery_email(db_session: Session, *, admin_id: str, email: str) -> tuple[bool, str]:
    clean = (email or "").strip().lower()
    if not clean or "@" not in clean or "." not in clean.split("@")[-1]:
        return False, "invalid_email"
    st = _pin_state(db_session, admin_id)
    st.recovery_email = clean
    db_session.commit()
    return True, "recovery_email_updated"


def recover_admin_with_password(
    db_session: Session, *, username: str, current_password: str,
    new_pin: str | None = None, now: datetime | None = None,
) -> tuple[bool, str]:
    current = _utc(now)
    uname = (username or "").strip().lower()
    admin = db_session.scalar(select(User).where(User.role == "admin"))
    if admin is None or admin.username.lower() != uname:
        return False, "recovery_denied"
    if not isinstance(current_password, str) or not verify_password(current_password, admin.password_hash):
        return False, "recovery_denied"
    if new_pin is not None:
        if not is_valid_pin(new_pin):
            return False, "pin_must_be_4_digits"
        cfg = db_session.get(AdminSecuritySettings, admin.id)
        if cfg is None:
            db_session.add(AdminSecuritySettings(
                user_id=admin.id, role="admin", pin_hash=hash_password(new_pin), pin_changed_at=current,
            ))
        else:
            cfg.pin_hash = hash_password(new_pin)
            cfg.pin_changed_at = current
    st = _pin_state(db_session, admin.id)
    st.failed_pin_attempts = 0
    st.pin_locked_until = None
    lst = db_session.get(LoginSecurityState, uname)
    if lst is not None:
        lst.failed_attempts = 0
        lst.locked_until = None
    db_session.commit()
    return True, "admin_recovered_via_password"


def issue_admin_email_recovery_code(
    db_session: Session, *, email: str, now: datetime | None = None,
) -> tuple[bool, str, str | None]:
    current = _utc(now)
    clean = (email or "").strip().lower()
    admin = db_session.scalar(select(User).where(User.role == "admin"))
    st = db_session.get(AdminPinSecurityState, admin.id) if admin else None
    if st is None or not st.recovery_email or st.recovery_email != clean:
        return False, "recovery_denied", None
    code = f"{secrets.randbelow(1000000):06d}"
    st.recovery_code_hash = hash_password(code)
    st.recovery_code_expires_at = current + timedelta(minutes=RECOVERY_CODE_MINUTES)
    db_session.commit()
    return True, "recovery_code_issued", code


def recover_admin_with_email_code(
    db_session: Session, *, email: str, code: str,
    new_password: str | None = None, new_pin: str | None = None, now: datetime | None = None,
) -> tuple[bool, str]:
    current = _utc(now)
    clean = (email or "").strip().lower()
    admin = db_session.scalar(select(User).where(User.role == "admin"))
    st = db_session.get(AdminPinSecurityState, admin.id) if admin else None
    if (
        st is None or st.recovery_email != clean or not st.recovery_code_hash
        or st.recovery_code_expires_at is None or current >= _utc(st.recovery_code_expires_at)
        or not isinstance(code, str) or not verify_password(code, st.recovery_code_hash)
    ):
        return False, "recovery_code_invalid_or_expired"
    if new_password is None and new_pin is None:
        return False, "nothing_to_reset"
    if new_password is not None:
        if not isinstance(new_password, str) or len(new_password) < 8:
            return False, "weak_password"
        admin.password_hash = hash_password(new_password)
        admin.password_changed_at = current
    if new_pin is not None:
        if not is_valid_pin(new_pin):
            return False, "pin_must_be_4_digits"
        cfg = db_session.get(AdminSecuritySettings, admin.id)
        if cfg is None:
            db_session.add(AdminSecuritySettings(
                user_id=admin.id, role="admin", pin_hash=hash_password(new_pin), pin_changed_at=current,
            ))
        else:
            cfg.pin_hash = hash_password(new_pin)
            cfg.pin_changed_at = current
    st.recovery_code_hash = None
    st.recovery_code_expires_at = None
    st.failed_pin_attempts = 0
    st.pin_locked_until = None
    lst = db_session.get(LoginSecurityState, admin.username.lower())
    if lst is not None:
        lst.failed_attempts = 0
        lst.locked_until = None
    for sess in db_session.scalars(
        select(UserSession).where(UserSession.user_id == admin.id, UserSession.revoked_at.is_(None))
    ).all():
        sess.revoked_at = current
        sess.revocation_reason = "admin_recovery"
    db_session.commit()
    return True, "admin_recovered_via_email"


# === JADE_SECURITY_SERVICE_TR_SCOPE_V4 ===
VALID_SCOPE_TYPES = frozenset(set(VALID_SCOPE_TYPES) | {"transformer"})
_orig_load_actor_context_v4 = load_actor_context


def load_actor_context(db_session, user_id: str):
    ctx = _orig_load_actor_context_v4(db_session, user_id)
    if ctx is None:
        return None
    from dataclasses import replace as _dc_replace
    from sqlalchemy import select as _sa_select
    from app.models.authorization import UserAccessScope as _UAS

    tr_rows = db_session.scalars(
        _sa_select(_UAS.scope_value).where(
            _UAS.user_id == user_id,
            _UAS.scope_type == "transformer",
        )
    ).all()
    tr_set = frozenset(str(v).strip() for v in tr_rows if v is not None and str(v).strip())
    if tr_set and getattr(ctx.scope, "transformers", frozenset()) != tr_set:
        new_scope = _dc_replace(ctx.scope, transformers=tr_set)
        ctx = _dc_replace(ctx, scope=new_scope)
    return ctx

