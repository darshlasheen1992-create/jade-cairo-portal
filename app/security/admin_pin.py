"""Per-action 4-digit Admin PIN, dual recovery, and password reset rules."""
import secrets
from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from app.auth.service import LOCK_MINUTES, MAX_FAILED_ATTEMPTS
from app.models.accounts import User
from app.models.authorization import AdminPinSecurityState
from app.models.security import AdminSecuritySettings, LoginSecurityState, UserSession
from app.security.passwords import hash_password, verify_password

PIN_MAX_FAILURES = 3
PIN_LOCK_MINUTES = 5
RECOVERY_CODE_MINUTES = 10

def _utc(dt=None):
    v = dt or datetime.now(timezone.utc)
    return v.replace(tzinfo=timezone.utc) if v.tzinfo is None else v.astimezone(timezone.utc)

def is_valid_pin(pin) -> bool:
    return isinstance(pin, str) and len(pin) == 4 and pin.isdigit()

def _pin_state(db, aid: str) -> AdminPinSecurityState:
    st = db.get(AdminPinSecurityState, aid)
    if st is None:
        st = AdminPinSecurityState(user_id=aid, role="admin", failed_pin_attempts=0)
        db.add(st)
        db.flush()
    return st

def _revoke_sessions(db, uid: str, reason: str, now) -> None:
    q = select(UserSession).where(UserSession.user_id == uid, UserSession.revoked_at.is_(None))
    for s in db.scalars(q).all():
        s.revoked_at = now
        s.revocation_reason = reason

def _save_pin(db, aid: str, new_pin: str, now) -> None:
    cfg = db.get(AdminSecuritySettings, aid)
    if cfg is None:
        db.add(AdminSecuritySettings(user_id=aid, role="admin", pin_hash=hash_password(new_pin), pin_changed_at=now))
    else:
        cfg.pin_hash = hash_password(new_pin)
        cfg.pin_changed_at = now
    st = _pin_state(db, aid)
    st.failed_pin_attempts = 0
    st.pin_locked_until = None

def set_admin_recovery_email(db, *, admin_id: str, email: str) -> tuple[bool, str]:
    clean = (email or "").strip().lower()
    if not clean or "@" not in clean or "." not in clean.split("@")[-1]:
        return False, "invalid_email"
    _pin_state(db, admin_id).recovery_email = clean
    db.commit()
    return True, "recovery_email_updated"

def verify_admin_pin(db, *, admin_id: str, pin: str | None, now=None) -> tuple[bool, str]:
    cur = _utc(now)
    cfg = db.get(AdminSecuritySettings, admin_id)
    if cfg is None:
        return False, "admin_pin_not_configured"
    st = _pin_state(db, admin_id)
    if st.pin_locked_until is not None:
        if cur < _utc(st.pin_locked_until):
            db.commit()
            return False, "admin_pin_locked"
        st.pin_locked_until = None
        st.failed_pin_attempts = 0
    if not is_valid_pin(pin) or not verify_password(pin, cfg.pin_hash):
        st.failed_pin_attempts += 1
        locked = st.failed_pin_attempts >= PIN_MAX_FAILURES
        if locked:
            st.pin_locked_until = cur + timedelta(minutes=PIN_LOCK_MINUTES)
        db.commit()
        return False, ("admin_pin_locked" if locked else "invalid_admin_pin")
    st.failed_pin_attempts = 0
    st.pin_locked_until = None
    db.commit()
    return True, "pin_verified"

def configure_admin_pin(db, *, admin_id: str, current_password: str, new_pin: str, current_pin: str | None = None, now=None) -> tuple[bool, str]:
    cur, adm = _utc(now), db.get(User, admin_id)
    if not adm or adm.role != "admin" or adm.status != "active":
        return False, "invalid_admin_account"
    if not is_valid_pin(new_pin):
        return False, "pin_must_be_4_digits"
    if db.get(AdminSecuritySettings, adm.id) is not None:
        ok, rsn = verify_admin_pin(db, admin_id=adm.id, pin=current_pin, now=cur)
        if not ok:
            return False, rsn
    if not isinstance(current_password, str) or not verify_password(current_password, adm.password_hash):
        return False, "invalid_current_password"
    _save_pin(db, adm.id, new_pin, cur)
    db.commit()
    return True, "admin_pin_configured"

def recover_admin_pin_with_password(db, *, username: str, current_password: str, new_pin: str, now=None):
    cur, uname = _utc(now), (username or "").strip().lower()
    adm = db.scalar(select(User).where(User.role == "admin"))
    if not adm or adm.username.lower() != uname:
        return False, "recovery_denied"
    lst = db.get(LoginSecurityState, uname)
    if lst and lst.locked_until:
        if cur < _utc(lst.locked_until):
            return False, "account_locked"
        lst.locked_until, lst.failed_attempts = None, 0
    if not isinstance(current_password, str) or not verify_password(current_password, adm.password_hash):
        if not lst:
            lst = LoginSecurityState(username_key=uname, user_id=adm.id, failed_attempts=0)
            db.add(lst)
        lst.failed_attempts += 1
        if lst.failed_attempts >= MAX_FAILED_ATTEMPTS:
            lst.locked_until = cur + timedelta(minutes=LOCK_MINUTES)
        db.commit()
        return False, "recovery_denied"
    if not is_valid_pin(new_pin):
        return False, "pin_must_be_4_digits"
    _save_pin(db, adm.id, new_pin, cur)
    if lst:
        lst.failed_attempts, lst.locked_until = 0, None
    db.commit()
    return True, "admin_pin_recovered_via_password"

def issue_admin_email_recovery_code(db, *, email: str, now=None):
    cur, clean = _utc(now), (email or "").strip().lower()
    adm = db.scalar(select(User).where(User.role == "admin"))
    st = db.get(AdminPinSecurityState, adm.id) if adm else None
    if not st or not st.recovery_email or st.recovery_email != clean:
        return False, "recovery_denied", None
    code = f"{secrets.randbelow(1000000):06d}"
    st.recovery_code_hash = hash_password(code)
    st.recovery_code_expires_at = cur + timedelta(minutes=RECOVERY_CODE_MINUTES)
    st.failed_pin_attempts = 0
    db.commit()
    return True, "recovery_code_issued", code

def recover_admin_with_email_code(db, *, email: str, code: str, new_password: str | None = None, new_pin: str | None = None, now=None):
    cur, clean = _utc(now), (email or "").strip().lower()
    adm = db.scalar(select(User).where(User.role == "admin"))
    st = db.get(AdminPinSecurityState, adm.id) if adm else None
    if not st or st.recovery_email != clean or not st.recovery_code_hash or not st.recovery_code_expires_at or cur >= _utc(st.recovery_code_expires_at):
        return False, "recovery_code_invalid_or_expired"
    if not isinstance(code, str) or not verify_password(code, st.recovery_code_hash):
        st.failed_pin_attempts += 1
        if st.failed_pin_attempts >= PIN_MAX_FAILURES:
            st.recovery_code_hash, st.recovery_code_expires_at = None, None
        db.commit()
        return False, "recovery_code_invalid_or_expired"
    if new_password is None and new_pin is None:
        return False, "nothing_to_reset"
    if new_password is not None:
        if not isinstance(new_password, str) or len(new_password) < 8:
            return False, "weak_password"
        adm.password_hash, adm.password_changed_at = hash_password(new_password), cur
    if new_pin is not None:
        if not is_valid_pin(new_pin):
            return False, "pin_must_be_4_digits"
        _save_pin(db, adm.id, new_pin, cur)
    st.recovery_code_hash, st.recovery_code_expires_at = None, None
    st.failed_pin_attempts, st.pin_locked_until = 0, None
    lst = db.get(LoginSecurityState, adm.username.lower())
    if lst:
        lst.failed_attempts, lst.locked_until = 0, None
    _revoke_sessions(db, adm.id, "admin_recovery", cur)
    db.commit()
    return True, "admin_recovered_via_email"

def admin_reset_user_password(db, *, target_user_id: str, temp_password: str | None = None, now=None):
    cur, usr = _utc(now), db.get(User, target_user_id)
    if not usr or usr.role not in ("technician", "visitor") or usr.status == "deleted":
        return False, "invalid_target_account", None
    tmp = temp_password if isinstance(temp_password, str) and len(temp_password) >= 8 else f"Jade-{secrets.token_urlsafe(6)}9!"
    usr.password_hash = hash_password(tmp)
    usr.must_change_password = True
    usr.password_changed_at = cur
    lst = db.get(LoginSecurityState, usr.username.lower())
    if lst:
        lst.failed_attempts, lst.locked_until = 0, None
    _revoke_sessions(db, usr.id, "admin_password_reset", cur)
    db.commit()
    return True, "temporary_password_issued", tmp

def change_own_password(db, *, user_id: str, current_password: str, new_password: str, now=None):
    cur, usr = _utc(now), db.get(User, user_id)
    if not usr or usr.status != "active":
        return False, "account_not_active"
    if not isinstance(current_password, str) or not verify_password(current_password, usr.password_hash):
        return False, "invalid_current_password"
    if not isinstance(new_password, str) or len(new_password) < 8:
        return False, "weak_password"
    if new_password == current_password:
        return False, "password_must_differ"
    usr.password_hash = hash_password(new_password)
    usr.must_change_password = False
    usr.password_changed_at = cur
    db.commit()
    return True, "password_changed"
