"""Cross-platform API routes for JADE TEXTILE EGYPT Panels."""
from datetime import datetime, timezone
from flask import Blueprint, jsonify, request
from app import get_db_session
from app.auth.service import authenticate_user
from app.auth.sessions import validate_session
from app.security.admin_pin import (
    admin_reset_user_password, change_own_password, configure_admin_pin,
    issue_admin_email_recovery_code, recover_admin_pin_with_password,
    recover_admin_with_email_code, set_admin_recovery_email, verify_admin_pin,
)
from app.security.permissions import authorize_action
from app.security.service import (
    check_ip_rate_limit, clear_ip_login_failures, load_actor_context,
    record_ip_login_failure, set_user_permissions, set_user_scopes,
)
from app.services.operations import (
    create_inspection_entry, list_panels_for_actor, register_panel,
)
from app.services.workflows import approve_inspection_record, process_offline_sync_items

api_bp = Blueprint("api", __name__, url_prefix="/api")

def _token() -> str:
    h = request.headers.get("Authorization", "")
    return h[7:].strip() if h.startswith("Bearer ") else (request.headers.get("X-Session-Token") or "")

def _ip() -> str:
    return (request.remote_addr or "unknown").strip() or "unknown"

def _actor(db, allow_must_change: bool = False):
    res = validate_session(db, _token())
    if not res.authenticated or not res.user_id:
        return None, (jsonify({"error": "unauthenticated"}), 401)
    ctx = load_actor_context(db, res.user_id)
    if ctx is None:
        return None, (jsonify({"error": "unauthenticated"}), 401)
    if res.must_change_password and not allow_must_change:
        return None, (jsonify({"error": "password_change_required"}), 403)
    return ctx, None

def _admin_pin_guard(db, actor, payload: dict):
    if actor.role != "admin":
        return False, (jsonify({"error": "admin_privilege_required"}), 403)
    pin = payload.get("admin_pin") or request.headers.get("X-Admin-Pin")
    ok, rsn = verify_admin_pin(db, admin_id=actor.user_id, pin=pin)
    if not ok:
        return False, (jsonify({"error": rsn}), (423 if rsn == "admin_pin_locked" else 403))
    return True, None

@api_bp.get("/health")
def health():
    return jsonify({"app": "JADE TEXTILE EGYPT Panels", "status": "ok", "breaker_control": False, "offline_max_hours": 24}), 200

@api_bp.post("/auth/login")
def login():
    p, db, ip = request.get_json(silent=True) or {}, get_db_session(), _ip()
    if not check_ip_rate_limit(db, ip)[0]:
        return jsonify({"authenticated": False, "error": "ip_rate_limited"}), 429
    res = authenticate_user(db, p.get("username", ""), p.get("password", ""))
    if not res.authenticated:
        if record_ip_login_failure(db, ip):
            return jsonify({"authenticated": False, "error": "ip_rate_limited"}), 429
        return jsonify({"authenticated": False, "error": "invalid_credentials"}), 401
    clear_ip_login_failures(db, ip)
    return jsonify({"authenticated": True, "user_id": res.user_id, "role": res.role, "session_token": res.session_token, "must_change_password": res.must_change_password}), 200

@api_bp.post("/auth/password/change")
def update_own_password():
    db = get_db_session()
    actor, err = _actor(db, allow_must_change=True)
    if err:
        return err
    p = request.get_json(silent=True) or {}
    ok, rsn = change_own_password(db, user_id=actor.user_id, current_password=str(p.get("current_password", "")), new_password=str(p.get("new_password", "")))
    return jsonify({"ok": ok, "reason": rsn}), (200 if ok else 400)

@api_bp.post("/admin/pin/setup")
def admin_pin_setup():
    db, p = get_db_session(), request.get_json(silent=True) or {}
    actor, err = _actor(db)
    if err: return err
    if actor.role != "admin": return jsonify({"error": "admin_privilege_required"}), 403
    ok, rsn = configure_admin_pin(db, admin_id=actor.user_id, current_password=str(p.get("current_password", "")), new_pin=str(p.get("new_pin", "")), current_pin=p.get("current_pin"))
    return jsonify({"ok": ok, "reason": rsn}), (423 if rsn == "admin_pin_locked" else (200 if ok else 400))

@api_bp.post("/admin/recovery/email")
def admin_set_email():
    db, p = get_db_session(), request.get_json(silent=True) or {}
    actor, err = _actor(db)
    if err: return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin: return pin_err
    ok, rsn = set_admin_recovery_email(db, admin_id=actor.user_id, email=str(p.get("email", "")))
    return jsonify({"ok": ok, "reason": rsn}), (200 if ok else 400)

@api_bp.post("/admin/permissions")
def admin_assign_permissions():
    db, p = get_db_session(), request.get_json(silent=True) or {}
    actor, err = _actor(db)
    if err: return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin: return pin_err
    if not isinstance(p.get("permissions"), list): return jsonify({"error": "invalid_permissions_list"}), 400
    ok, rsn, saved = set_user_permissions(db, admin_id=actor.user_id, target_user_id=str(p.get("user_id", "")), permissions=p["permissions"])
    return jsonify({"ok": ok, "reason": rsn, "permissions": sorted(saved)}), (200 if ok else 400)

@api_bp.post("/admin/scopes")
def admin_assign_scopes():
    db, p = get_db_session(), request.get_json(silent=True) or {}
    actor, err = _actor(db)
    if err: return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin: return pin_err
    if not isinstance(p.get("scopes"), list): return jsonify({"error": "invalid_scopes_list"}), 400
    ok, rsn = set_user_scopes(db, admin_id=actor.user_id, target_user_id=str(p.get("user_id", "")), scopes=p["scopes"])
    return jsonify({"ok": ok, "reason": rsn}), (200 if ok else 400)

@api_bp.post("/admin/users/reset-password")
def admin_reset_password():
    db, p = get_db_session(), request.get_json(silent=True) or {}
    actor, err = _actor(db)
    if err: return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin: return pin_err
    ok, rsn, tmp = admin_reset_user_password(db, target_user_id=str(p.get("user_id", "")), temp_password=p.get("temp_password"))
    return jsonify({"ok": ok, "reason": rsn, "temporary_password": tmp}), (200 if ok else 400)

@api_bp.post("/auth/admin-recovery/password")
def admin_recover_pin_by_password():
    db, p, ip = get_db_session(), request.get_json(silent=True) or {}, _ip()
    if not check_ip_rate_limit(db, ip)[0]: return jsonify({"ok": False, "error": "ip_rate_limited"}), 429
    ok, rsn = recover_admin_pin_with_password(db, username=str(p.get("username", "")), current_password=str(p.get("current_password", "")), new_pin=str(p.get("new_pin", "")))
    if not ok and rsn == "recovery_denied" and record_ip_login_failure(db, ip):
        return jsonify({"ok": False, "error": "ip_rate_limited"}), 429
    return jsonify({"ok": ok, "reason": rsn}), (200 if ok else 403)

@api_bp.post("/auth/admin-recovery/email/request")
def admin_recover_email_req():
    db, p, ip = get_db_session(), request.get_json(silent=True) or {}, _ip()
    if not check_ip_rate_limit(db, ip)[0]: return jsonify({"ok": False, "error": "ip_rate_limited"}), 429
    issue_admin_email_recovery_code(db, email=str(p.get("email", "")))
    return jsonify({"ok": True, "reason": "if_registered_code_issued"}), 200

@api_bp.post("/auth/admin-recovery/email/confirm")
def admin_recover_email_cfm():
    db, p, ip = get_db_session(), request.get_json(silent=True) or {}, _ip()
    if not check_ip_rate_limit(db, ip)[0]: return jsonify({"ok": False, "error": "ip_rate_limited"}), 429
    ok, rsn = recover_admin_with_email_code(db, email=str(p.get("email", "")), code=str(p.get("code", "")), new_password=p.get("new_password"), new_pin=p.get("new_pin"))
    if not ok and rsn == "recovery_code_invalid_or_expired" and record_ip_login_failure(db, ip):
        return jsonify({"ok": False, "error": "ip_rate_limited"}), 429
    return jsonify({"ok": ok, "reason": rsn}), (200 if ok else 403)

@api_bp.post("/authorize")
def check_authorization():
    db = get_db_session()
    actor, err = _actor(db)
    if err: return jsonify({"allowed": False, "reason": "unauthenticated" if err[1] == 401 else "password_change_required"}), err[1]
    p = request.get_json(silent=True) or {}
    tp = p.get("target_panel")
    allowed, rsn = authorize_action(actor, str(p.get("action", "")), target_panel=tp if isinstance(tp, dict) else None)
    return jsonify({"allowed": allowed, "reason": rsn}), (200 if allowed else 403)

@api_bp.get("/panels")
def get_panels():
    db = get_db_session()
    actor, err = _actor(db)
    if err: return err
    _, code, body = list_panels_for_actor(db, actor)
    return jsonify(body), code

@api_bp.post("/panels")
def post_panel():
    db = get_db_session()
    actor, err = _actor(db)
    if err: return err
    _, code, body = register_panel(db, actor, request.get_json(silent=True) or {})
    return jsonify(body), code

@api_bp.post("/inspections")
def post_inspection():
    db = get_db_session()
    actor, err = _actor(db)
    if err: return err
    _, code, body = create_inspection_entry(db, actor, request.get_json(silent=True) or {})
    return jsonify(body), code

@api_bp.post("/approvals/decide")
def decide_approval():
    db, p = get_db_session(), request.get_json(silent=True) or {}
    actor, err = _actor(db)
    if err: return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin: return pin_err
    ok, rsn, st = approve_inspection_record(actor, record_id=str(p.get("record_id", "")), submitted_by_user_id=str(p.get("submitted_by_user_id", "")), current_status=str(p.get("current_status", "pending")))
    return jsonify({"approved": ok, "reason": rsn, "status": st}), (200 if ok else 403)

@api_bp.post("/sync")
def sync_offline():
    db, p = get_db_session(), request.get_json(silent=True) or {}
    actor, err = _actor(db)
    if err: return err
    ls_raw = p.get("last_server_sync_at")
    ls = datetime.fromisoformat(ls_raw) if ls_raw else None
    items = p.get("items") or []
    results = process_offline_sync_items(actor, last_server_sync_at=ls, items=items if isinstance(items, list) else [], now=datetime.now(timezone.utc))
    return jsonify({"results": [{"item_id": r.item_id, "accepted": r.accepted, "reason": r.reason, "resulting_status": r.resulting_status} for r in results]}), 200
