"""Admin user account lifecycle: create, edit permissions/scopes, suspend, reactivate, soft-delete."""
from __future__ import annotations

import secrets
from datetime import datetime, timezone

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models.accounts import User
from app.models.authorization import UserAccessScope, UserPermission
from app.models.operations_extended import OperationalAuditLog
from app.models.security import UserSession
from app.security.passwords import hash_password
from app.security.permissions import normalize_technician_permissions
from app.security.service import VALID_SCOPE_TYPES


def _clean_scopes(raw_scopes: list | None) -> tuple[bool, list[tuple[str, str]]]:
    if not raw_scopes:
        return (True, [])
    seen: set[tuple[str, str]] = set()
    entries: list[tuple[str, str]] = []
    for item in raw_scopes:
        if not isinstance(item, dict):
            return (False, [])
        stype = str(item.get("scope_type", "")).strip()
        sval = "*" if stype == "all_factory" else str(item.get("scope_value", "")).strip()
        if stype not in VALID_SCOPE_TYPES or not sval:
            return (False, [])
        if (stype, sval) not in seen:
            seen.add((stype, sval))
            entries.append((stype, sval))
    return (True, entries)


def list_managed_users(db_session: Session) -> list[dict]:
    """Return all users with permissions and access scopes."""
    users = db_session.scalars(select(User).order_by(User.created_at.asc())).all()
    out = []
    for u in users:
        perms = db_session.scalars(
            select(UserPermission.permission).where(UserPermission.user_id == u.id)
        ).all()
        scopes = db_session.scalars(
            select(UserAccessScope).where(UserAccessScope.user_id == u.id)
        ).all()
        out.append({
            "id": u.id,
            "username": u.username,
            "display_name": u.display_name,
            "role": u.role,
            "status": u.status,
            "must_change_password": u.must_change_password,
            "permissions": sorted(perms),
            "scopes": [{"scope_type": s.scope_type, "scope_value": s.scope_value} for s in scopes],
            "created_at": u.created_at.isoformat() if u.created_at else None,
        })
    return out


def create_managed_user(
    db_session: Session,
    *,
    admin_id: str,
    payload: dict,
) -> tuple[bool, int, dict]:
    """Create technician or visitor account with optional initial permissions and AccessScopes."""
    role = str(payload.get("role", "")).strip().lower()
    if role == "admin":
        return (False, 403, {"error": "second_admin_forbidden"})
    if role not in ("technician", "visitor"):
        return (False, 400, {"error": "invalid_role"})

    username = str(payload.get("username", "")).strip()
    display_name = str(payload.get("display_name", "")).strip()
    if len(username) < 3 or not display_name:
        return (False, 400, {"error": "missing_username_or_display_name"})

    existing = db_session.scalar(
        select(User).where(func.lower(User.username) == username.lower())
    )
    if existing is not None:
        err = "deleted_username_permanently_locked" if existing.status == "deleted" else "username_already_exists"
        return (False, 409, {"error": err})

    raw_pw = str(payload.get("temp_password") or "").strip()
    temp_password = raw_pw if raw_pw else f"Jade#{secrets.token_hex(3)}9!"
    if len(temp_password) < 8:
        return (False, 400, {"error": "weak_temporary_password"})

    raw_scopes = payload.get("scopes") if isinstance(payload.get("scopes"), list) else None
    ok_sc, scope_entries = _clean_scopes(raw_scopes)
    if not ok_sc:
        return (False, 400, {"error": "invalid_scope_entry"})

    user = User(
        username=username,
        display_name=display_name,
        role=role,
        status="active",
        password_hash=hash_password(temp_password),
        must_change_password=True,
        created_by_user_id=admin_id,
    )
    db_session.add(user)
    db_session.flush()

    saved_perms: list[str] = []
    if role == "technician" and isinstance(payload.get("permissions"), list):
        clean_p = sorted(normalize_technician_permissions(payload["permissions"]))
        for perm in clean_p:
            db_session.add(UserPermission(user_id=user.id, permission=perm, granted_by_user_id=admin_id))
        saved_perms = clean_p

    for stype, sval in scope_entries:
        db_session.add(
            UserAccessScope(
                user_id=user.id,
                scope_type=stype,
                scope_value=sval,
                granted_by_user_id=admin_id,
            )
        )

    db_session.add(
        OperationalAuditLog(
            actor_user_id=admin_id,
            action="create_user",
            entity_type="user",
            entity_id=user.id,
            details={
                "username": user.username,
                "role": user.role,
                "permissions": saved_perms,
                "scopes": [{"scope_type": a, "scope_value": b} for a, b in scope_entries],
            },
        )
    )
    db_session.commit()
    return (
        True,
        201,
        {
            "id": user.id,
            "username": user.username,
            "display_name": user.display_name,
            "role": user.role,
            "status": user.status,
            "must_change_password": True,
            "temporary_password": temp_password,
            "permissions": saved_perms,
            "scopes": [{"scope_type": a, "scope_value": b} for a, b in scope_entries],
        },
    )


def update_managed_user(
    db_session: Session,
    *,
    admin_id: str,
    target_user_id: str,
    payload: dict,
) -> tuple[bool, int, dict]:
    """Edit display_name/permissions/scopes, suspend, reactivate, or soft-delete technician/visitor."""
    target = db_session.get(User, target_user_id)
    if target is None:
        return (False, 404, {"error": "user_not_found"})
    if target.role == "admin":
        return (False, 403, {"error": "primary_admin_protected"})
    if target.status == "deleted":
        return (False, 400, {"error": "deleted_account_immutable"})

    now = datetime.now(timezone.utc)
    action = str(payload.get("action", "edit")).strip().lower()
    if payload.get("display_name"):
        target.display_name = str(payload["display_name"]).strip()

    if action in ("edit", "update_access"):
        if target.role == "technician" and isinstance(payload.get("permissions"), list):
            clean_p = sorted(normalize_technician_permissions(payload["permissions"]))
            db_session.execute(delete(UserPermission).where(UserPermission.user_id == target.id))
            for perm in clean_p:
                db_session.add(UserPermission(user_id=target.id, permission=perm, granted_by_user_id=admin_id))
        if isinstance(payload.get("scopes"), list):
            ok_sc, scope_entries = _clean_scopes(payload["scopes"])
            if not ok_sc:
                return (False, 400, {"error": "invalid_scope_entry"})
            db_session.execute(delete(UserAccessScope).where(UserAccessScope.user_id == target.id))
            for stype, sval in scope_entries:
                db_session.add(
                    UserAccessScope(
                        user_id=target.id,
                        scope_type=stype,
                        scope_value=sval,
                        granted_by_user_id=admin_id,
                    )
                )
    elif action == "suspend":
        target.status = "suspended"
        target.suspended_at = now
        for s in db_session.scalars(select(UserSession).where(UserSession.user_id == target.id, UserSession.revoked_at.is_(None))).all():
            s.revoked_at = now
            s.revocation_reason = "account_suspended"
    elif action == "reactivate":
        target.status = "active"
        target.suspended_at = None
    elif action == "soft_delete":
        target.status = "deleted"
        target.deleted_at = now
        for s in db_session.scalars(select(UserSession).where(UserSession.user_id == target.id, UserSession.revoked_at.is_(None))).all():
            s.revoked_at = now
            s.revocation_reason = "account_soft_deleted"
    else:
        return (False, 400, {"error": "invalid_user_action"})

    db_session.add(
        OperationalAuditLog(
            actor_user_id=admin_id,
            action=f"user_{action}",
            entity_type="user",
            entity_id=target.id,
            details={"username": target.username, "new_status": target.status},
        )
    )
    db_session.commit()
    return (
        True,
        200,
        {"id": target.id, "username": target.username, "status": target.status, "display_name": target.display_name},
    )


# === JADE_RBAC_ROLE_SWITCH_V4 ===
VALID_SCOPE_TYPES = frozenset(set(VALID_SCOPE_TYPES) | {"transformer"})
_orig_update_managed_user_v4 = update_managed_user


def update_managed_user(db_session, *, admin_id: str, target_user_id: str, payload: dict):
    import secrets as _secrets
    from datetime import datetime as _dt, timezone as _tz
    from app.models.accounts import User as _User
    from app.models.authorization import UserPermission as _UP, UserAccessScope as _UAS
    from app.models.security import UserSession as _US
    from app.models.operations_extended import OperationalAuditLog as _OAL
    from app.security.passwords import hash_password as _hash_pw

    act = str((payload or {}).get("action") or "").strip()
    req_role = str((payload or {}).get("role") or "").strip()
    patched_payload = dict(payload or {})

    if act == "reset_password":
        target_u = db_session.get(_User, target_user_id)
        if target_u is None or target_u.status == "deleted":
            return (False, 404, {"error": "user_not_found"})
        if target_u.role == "admin":
            return (False, 403, {"error": "cannot_reset_primary_admin_here"})
        raw_pw = str(patched_payload.get("temp_password") or "").strip()
        temp_pw = raw_pw if raw_pw else f"Jade#{_secrets.token_hex(3)}9!"
        if len(temp_pw) < 8:
            return (False, 400, {"error": "weak_temporary_password"})
        target_u.password_hash = _hash_pw(temp_pw)
        target_u.must_change_password = True
        now_utc = _dt.now(_tz.utc)
        for sess in db_session.query(_US).filter(_US.user_id == target_u.id, _US.revoked_at.is_(None)).all():
            sess.revoked_at = now_utc
            sess.revocation_reason = "admin_password_reset"
        db_session.add(_OAL(
            actor_user_id=admin_id,
            action="admin_reset_user_password",
            entity_type="user",
            entity_id=target_u.id,
            details={"username": target_u.username, "role": target_u.role},
        ))
        db_session.commit()
        return (True, 200, {
            "ok": True,
            "id": target_u.id,
            "username": target_u.username,
            "role": target_u.role,
            "must_change_password": True,
            "temporary_password": temp_pw,
        })

    if act == "update_access" and req_role in ("technician", "visitor"):
        target_u = db_session.get(_User, target_user_id)
        if target_u is not None and target_u.role != "admin":
            if target_u.role != req_role:
                target_u.role = req_role
                db_session.flush()
            if req_role == "visitor":
                patched_payload["permissions"] = []
                db_session.query(_UP).filter(_UP.user_id == target_user_id).delete(synchronize_session=False)
                db_session.flush()

    res = _orig_update_managed_user_v4(
        db_session,
        admin_id=admin_id,
        target_user_id=target_user_id,
        payload=patched_payload,
    )

    if act == "update_access":
        target_u = db_session.get(_User, target_user_id)
        if target_u is not None and target_u.role == "visitor":
            db_session.query(_UP).filter(_UP.user_id == target_user_id).delete(synchronize_session=False)
            db_session.commit()

        def _enrich(d):
            if isinstance(d, dict) and "error" not in d and target_u is not None:
                perms_now = [
                    r.permission
                    for r in db_session.query(_UP).filter(_UP.user_id == target_user_id).all()
                ]
                scopes_now = [
                    {"scope_type": r.scope_type, "scope_value": r.scope_value}
                    for r in db_session.query(_UAS).filter(_UAS.user_id == target_user_id).all()
                ]
                d["role"] = target_u.role
                d["permissions"] = sorted(set(perms_now))
                d["scopes"] = scopes_now
            return d

        if isinstance(res, tuple) and len(res) == 3 and isinstance(res[2], dict):
            return (res[0], res[1], _enrich(dict(res[2])))
        if isinstance(res, tuple) and len(res) == 2 and isinstance(res[1], dict):
            return (res[0], _enrich(dict(res[1])))
        if isinstance(res, dict):
            return _enrich(dict(res))
    return res

