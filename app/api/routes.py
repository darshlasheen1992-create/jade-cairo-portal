"""Cross-platform API routes for JADE TEXTILE EGYPT Panels (Android, iOS, Desktop/Web)."""
from datetime import datetime, timezone
from flask import Blueprint, jsonify, request

from app import get_db_session
from app.auth.service import authenticate_user
from app.auth.sessions import validate_session
from app.models.accounts import User
from app.security.permissions import AccessScope, ActorContext, authorize_action
from app.services.operations import (
    create_inspection_entry,
    list_panels_for_actor,
    register_panel,
)
from app.services.workflows import approve_inspection_record, process_offline_sync_items

api_bp = Blueprint("api", __name__, url_prefix="/api")


def _extract_token() -> str | None:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:].strip()
    return request.headers.get("X-Session-Token")


def _current_actor(db_session):
    token = _extract_token()
    res = validate_session(db_session, token or "")
    if not res.authenticated or not res.user_id:
        return None
    user = db_session.get(User, res.user_id)
    if user is None or user.status != "active":
        return None
    scope = AccessScope(all_factory=(user.role == "admin"))
    perms = frozenset({
        "add_panel",
        "photograph_panel",
        "inspect_panel",
        "submit_readings",
        "report_fault",
        "add_note",
        "perform_maintenance",
    }) if user.role == "technician" else frozenset()
    return ActorContext(
        user_id=user.id,
        role=user.role,
        status=user.status,
        permissions=perms,
        scope=scope,
    )


@api_bp.get("/health")
def health():
    return jsonify({
        "app": "JADE TEXTILE EGYPT Panels",
        "status": "ok",
        "breaker_control": False,
        "offline_max_hours": 24,
    }), 200


@api_bp.post("/auth/login")
def login():
    payload = request.get_json(silent=True) or {}
    username = payload.get("username", "")
    password = payload.get("password", "")
    db_session = get_db_session()
    auth_res = authenticate_user(db_session, username, password)
    if not auth_res.authenticated:
        return jsonify({"authenticated": False, "error": "invalid_credentials"}), 401
    return jsonify({
        "authenticated": True,
        "user_id": auth_res.user_id,
        "role": auth_res.role,
        "session_token": auth_res.session_token,
        "must_change_password": auth_res.must_change_password,
    }), 200


@api_bp.post("/authorize")
def check_authorization():
    db_session = get_db_session()
    actor = _current_actor(db_session)
    if actor is None:
        return jsonify({"allowed": False, "reason": "unauthenticated"}), 401
    payload = request.get_json(silent=True) or {}
    action = str(payload.get("action", ""))
    target_panel = payload.get("target_panel")
    allowed, reason = authorize_action(
        actor,
        action,
        target_panel=target_panel if isinstance(target_panel, dict) else None,
    )
    return jsonify({"allowed": allowed, "reason": reason}), 200 if allowed else 403


@api_bp.get("/panels")
def get_panels():
    db_session = get_db_session()
    actor = _current_actor(db_session)
    if actor is None:
        return jsonify({"error": "unauthenticated"}), 401
    ok, code, body = list_panels_for_actor(db_session, actor)
    return jsonify(body), code


@api_bp.post("/panels")
def post_panel():
    db_session = get_db_session()
    actor = _current_actor(db_session)
    if actor is None:
        return jsonify({"error": "unauthenticated"}), 401
    payload = request.get_json(silent=True) or {}
    ok, code, body = register_panel(db_session, actor, payload)
    return jsonify(body), code


@api_bp.post("/inspections")
def post_inspection():
    db_session = get_db_session()
    actor = _current_actor(db_session)
    if actor is None:
        return jsonify({"error": "unauthenticated"}), 401
    payload = request.get_json(silent=True) or {}
    ok, code, body = create_inspection_entry(db_session, actor, payload)
    return jsonify(body), code


@api_bp.post("/approvals/decide")
def decide_approval():
    db_session = get_db_session()
    actor = _current_actor(db_session)
    if actor is None:
        return jsonify({"error": "unauthenticated"}), 401
    payload = request.get_json(silent=True) or {}
    ok, reason, status = approve_inspection_record(
        actor,
        record_id=str(payload.get("record_id", "")),
        submitted_by_user_id=str(payload.get("submitted_by_user_id", "")),
        current_status=str(payload.get("current_status", "pending")),
    )
    code = 200 if ok else 403
    return jsonify({"approved": ok, "reason": reason, "status": status}), code


@api_bp.post("/sync")
def sync_offline():
    db_session = get_db_session()
    actor = _current_actor(db_session)
    if actor is None:
        return jsonify({"error": "unauthenticated"}), 401
    payload = request.get_json(silent=True) or {}
    last_sync_raw = payload.get("last_server_sync_at")
    last_sync = datetime.fromisoformat(last_sync_raw) if last_sync_raw else None
    items = payload.get("items") or []
    results = process_offline_sync_items(
        actor,
        last_server_sync_at=last_sync,
        items=items if isinstance(items, list) else [],
        now=datetime.now(timezone.utc),
    )
    return jsonify({
        "results": [
            {
                "item_id": r.item_id,
                "accepted": r.accepted,
                "reason": r.reason,
                "resulting_status": r.resulting_status,
            }
            for r in results
        ]
    }), 200
