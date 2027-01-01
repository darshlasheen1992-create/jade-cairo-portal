"""Cross-platform REST API routes for Official Web UI and Native Flutter Client."""
from __future__ import annotations

import base64
from datetime import datetime, timezone
from pathlib import Path

from flask import Blueprint, Response, current_app, jsonify, request
from sqlalchemy import select

from app.auth.service import authenticate_user
from app.auth.sessions import validate_session
from app.models.security import UserSession
from app.models.accounts import User
from app.models.operations_extended import (
    ChangeRequest,
    FaultReport,
    MediaAsset,
    OperationalAuditLog,
    PreventiveMaintenanceRecord,
    TransformerRoomMap,
)
from app.models.panels import ElectricalPanel, InspectionRecord
from app.security.admin_pin import (
    admin_reset_user_password,
    change_own_password,
    configure_admin_pin,
    issue_admin_email_recovery_code,
    recover_admin_pin_with_password,
    recover_admin_with_email_code,
    set_admin_recovery_email,
    verify_admin_pin,
)
from app.security.permissions import authorize_action
from app.security.service import (
    check_ip_rate_limit,
    clear_ip_login_failures,
    load_actor_context,
    record_ip_login_failure,
    set_user_permissions,
    set_user_scopes,
)
from app.services.accounts_admin import (
    create_managed_user,
    list_managed_users,
    update_managed_user,
)
from app.services.lineage import build_transformer_network_tree
from app.services.operations import (
    build_monthly_comparison_report,
    create_fault_report,
    create_inspection_entry,
    create_preventive_maintenance,
    ensure_transformer_rooms,
    get_panel_details_or_qr,
    list_panels_for_actor,
    register_panel,
    update_panel_info,
    resolve_urgent_fault,
    save_uploaded_media,
)
from app.services.qr_label import (
    generate_panel_qr_png,
    generate_transformer_placeholder_png,
)
from app.services.thresholds import (
    SAFETY_WARNINGS,
    ensure_default_thresholds,
    update_threshold_version,
)
from app.services.workflows import (
    approve_inspection_record,
    decide_db_submission,
    process_offline_sync_items,
    submit_db_change_request,
)

api_bp = Blueprint("api", __name__, url_prefix="/api")


def _db():
    from app import get_db_session
    return get_db_session()


def _uploads_dir() -> Path:
    cfg_dir = current_app.config.get("UPLOAD_FOLDER")
    if cfg_dir:
        return Path(cfg_dir)
    return Path(current_app.root_path).resolve().parent / "uploads"


def _token() -> str:
    h = request.headers.get("Authorization", "")
    return (h[7:].strip() if h.startswith("Bearer ") else request.headers.get("X-Session-Token") or request.cookies.get("jade_session_token") or "").strip()


def _ip() -> str:
    remote = (request.remote_addr or "").strip()
    # Trust X-Forwarded-For / X-Real-IP strictly when traffic arrives via local reverse tunnel (ngrok on loopback)
    if remote in ("127.0.0.1", "::1", "localhost", ""):
        xff = (request.headers.get("X-Forwarded-For") or request.headers.get("X-Real-IP") or "").strip()
        if xff:
            client_ip = xff.split(",")[0].strip()
            if client_ip:
                return client_ip[:64]
    return (remote or "unknown")[:64]


def _actor(db, allow_must_change: bool = False):
    if db.in_transaction():
        db.rollback()
    _tk = _token()
    res = validate_session(db, _tk)
    if not res.authenticated or not res.user_id:
        return (None, (jsonify({"error": "unauthenticated", "auth_revoked": bool(_tk), "reason": getattr(res, "failure_reason", None) or "unauthenticated"}), 401))
    ctx = load_actor_context(db, res.user_id)
    if ctx is None:
        return (None, (jsonify({"error": "unauthenticated"}), 401))
    if res.must_change_password and not allow_must_change:
        return (None, (jsonify({"error": "password_change_required"}), 403))
    return (ctx, None)


def _admin_pin_guard(db, actor, payload: dict):
    if actor.role != "admin":
        return (False, (jsonify({"error": "admin_privilege_required"}), 403))
    pin = payload.get("admin_pin") or request.headers.get("X-Admin-Pin")
    ok, rsn = verify_admin_pin(db, admin_id=actor.user_id, pin=pin)
    if not ok:
        return (False, (jsonify({"error": rsn}), 423 if rsn == "admin_pin_locked" else 403))
    return (True, None)


@api_bp.get("/health")
def health():
    return (
        jsonify({
            "app": "JADE TEXTILE CAIRO. ELECTRICAL PANELS.",
            "official_name": "JADE TEXTILE CAIRO. ELECTRICAL PANELS.",
            "status": "ok",
            "breaker_control": False,
            "offline_max_hours": 87600,
        }),
        200,
    )


@api_bp.post("/auth/login")
def login():
    p, db, ip = (request.get_json(silent=True) or {}, _db(), _ip())
    if not check_ip_rate_limit(db, ip)[0]:
        return (jsonify({"authenticated": False, "error": "ip_rate_limited"}), 429)
    res = authenticate_user(db, p.get("username", ""), p.get("password", ""))
    if not res.authenticated:
        if record_ip_login_failure(db, ip):
            return (jsonify({"authenticated": False, "error": "ip_rate_limited"}), 429)
        return (jsonify({"authenticated": False, "error": "invalid_credentials"}), 401)
    clear_ip_login_failures(db, ip)
    _resp = jsonify({
        "authenticated": True,
        "user_id": res.user_id,
        "role": res.role,
        "session_token": res.session_token,
        "must_change_password": res.must_change_password,
        "server_time_utc": datetime.now(timezone.utc).isoformat(),
    })
    _is_sec = bool(request.is_secure or request.headers.get("X-Forwarded-Proto", "").lower() == "https")
    _resp.set_cookie("jade_session_token", res.session_token, max_age=315360000, httponly=True, secure=_is_sec, samesite="None" if _is_sec else "Lax", path="/")
    return (_resp, 200)


@api_bp.post("/auth/logout")
def logout():
    db = _db()
    tok = _token()
    if tok:
        res = validate_session(db, tok)
        if res.authenticated and res.session_id:
            now = datetime.now(timezone.utc)
            cur_s = db.get(UserSession, res.session_id)
            if cur_s is not None and cur_s.revoked_at is None:
                cur_s.revoked_at = now
                cur_s.revocation_reason = "user_logout"
                db.commit()
    _out = jsonify({"ok": True})
    _out.delete_cookie("jade_session_token", path="/")
    return (_out, 200)


def _base_current_user_profile_v35():
    db = _db()
    actor, err = _actor(db, allow_must_change=True)
    if err:
        return err
    user = db.get(User, actor.user_id)
    return (
        jsonify({
            "user_id": actor.user_id,
            "username": user.username if user else "",
            "display_name": user.display_name if user else "",
            "role": actor.role,
            "must_change_password": bool(user.must_change_password) if user else False,
            "permissions": sorted(actor.permissions),
            "scope": {
                "all_factory": actor.scope.all_factory,
                "departments": sorted(actor.scope.departments),
                "floors": sorted(actor.scope.floors),
                "halls": sorted(actor.scope.halls),
                "warehouses": sorted(actor.scope.warehouses),
                "panel_ids": sorted(actor.scope.panel_ids),
                "transformers": sorted(
                    str(x) for x in (
                        getattr(actor.scope, "transformers", None)
                        or [
                            s.scope_value
                            for s in (getattr(user, "access_scopes", None) or [])
                            if getattr(s, "scope_type", "") == "transformer" and getattr(s, "scope_value", None)
                        ]
                    )
                ),
            },
            "server_time_utc": datetime.now(timezone.utc).isoformat(),
        }),
        200,
    )

@api_bp.get("/auth/me")
def current_user_profile():
    return _enrich_auth_me_v35(_base_current_user_profile_v35())


@api_bp.post("/auth/password/change")
def update_own_password():
    db = _db()
    actor, err = _actor(db, allow_must_change=True)
    if err:
        return err
    p = request.get_json(silent=True) or {}
    ok, rsn = change_own_password(
        db,
        user_id=actor.user_id,
        current_password=str(p.get("current_password", "")),
        new_password=str(p.get("new_password", "")),
    )
    return (jsonify({"ok": ok, "reason": rsn}), 200 if ok else 400)


@api_bp.post("/admin/pin/setup")
def admin_pin_setup():
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_privilege_required"}), 403)
    ok, rsn = configure_admin_pin(
        db,
        admin_id=actor.user_id,
        current_password=str(p.get("current_password", "")),
        new_pin=str(p.get("new_pin", "")),
        current_pin=p.get("current_pin"),
    )
    return (jsonify({"ok": ok, "reason": rsn}), 423 if rsn == "admin_pin_locked" else 200 if ok else 400)


@api_bp.post("/admin/recovery/email")
def admin_set_email():
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err
    ok, rsn = set_admin_recovery_email(db, admin_id=actor.user_id, email=str(p.get("email", "")))
    return (jsonify({"ok": ok, "reason": rsn}), 200 if ok else 400)


def _load_user_profiles_map_v83() -> dict:
    import json as _j83
    from pathlib import Path as _P83
    pf = _P83(current_app.instance_path) / "user_profiles.json"
    if not pf.exists():
        return {}
    try:
        d = _j83.loads(pf.read_text(encoding="utf-8"))
        return d if isinstance(d, dict) else {}
    except Exception:
        return {}


def _save_user_profiles_map_v83(prof_map: dict) -> None:
    import json as _j83
    from pathlib import Path as _P83
    inst = _P83(current_app.instance_path)
    inst.mkdir(parents=True, exist_ok=True)
    pf = inst / "user_profiles.json"
    pf.write_text(_j83.dumps(prof_map, ensure_ascii=False, indent=2), encoding="utf-8")


@api_bp.get("/admin/users")
def admin_list_users():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_privilege_required"}), 403)
    users_list = list_managed_users(db)
    prof_map = _load_user_profiles_map_v83()
    try:
        from app.services.user_profiles import resolve_avatar_file as _res_av_v85
    except Exception:
        _res_av_v85 = None
    up_dir = _uploads_dir()
    for u in users_list:
        if isinstance(u, dict):
            uid_str = str(u.get("id") or "").strip()
            ent = prof_map.get(uid_str) if isinstance(prof_map, dict) else None
            is_sup = bool(isinstance(ent, dict) and ent.get("is_supervisor") and u.get("role") == "technician")
            u["is_supervisor"] = is_sup
            u["job_title_ar"] = "مشرف" if is_sup else ("فني" if u.get("role") == "technician" else "")
            av_url = ""
            if _res_av_v85 is not None and uid_str:
                try:
                    av_fp = _res_av_v85(up_dir, uid_str)
                    if av_fp is not None and av_fp.exists():
                        av_url = f"/api/auth/avatar/{uid_str}?t={int(av_fp.stat().st_mtime)}"
                except Exception:
                    av_url = ""
            if not av_url and isinstance(ent, dict) and ent.get("avatar_data_url"):
                av_url = str(ent["avatar_data_url"])
            u["avatar_url"] = av_url
    return (jsonify({"users": users_list}), 200)


@api_bp.post("/admin/users/<user_id>/supervisor-title")
def admin_toggle_supervisor_title_v83(user_id: str):
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_privilege_required"}), 403)
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err
    from app.models.accounts import User as _Usr83
    target_u = db.get(_Usr83, str(user_id).strip())
    if target_u is None:
        return (jsonify({"error": "user_not_found"}), 404)
    if getattr(target_u, "role", "") != "technician":
        return (jsonify({"error": "technician_role_required"}), 400)

    is_sup = bool(p.get("is_supervisor", True))
    prof_map = _load_user_profiles_map_v83()
    uid_key = str(target_u.id)
    ent = dict(prof_map.get(uid_key) or {})
    ent["is_supervisor"] = is_sup
    ent["job_title_ar"] = "مشرف" if is_sup else "فني"
    prof_map[uid_key] = ent
    _save_user_profiles_map_v83(prof_map)
    return (jsonify({
        "ok": True,
        "user_id": uid_key,
        "username": target_u.username,
        "is_supervisor": is_sup,
        "job_title_ar": ent["job_title_ar"],
    }), 200)


@api_bp.post("/admin/users")
def admin_create_user():
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err
    _, code, body = create_managed_user(db, admin_id=actor.user_id, payload=p)
    return (jsonify(body), code)


@api_bp.patch("/admin/users/<user_id>")
def admin_modify_user(user_id: str):
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err
    _, code, body = update_managed_user(db, admin_id=actor.user_id, target_user_id=user_id, payload=p)
    return (jsonify(body), code)


@api_bp.post("/admin/permissions")
def admin_assign_permissions():
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err
    if not isinstance(p.get("permissions"), list):
        return (jsonify({"error": "invalid_permissions_list"}), 400)
    ok, rsn, saved = set_user_permissions(
        db,
        admin_id=actor.user_id,
        target_user_id=str(p.get("user_id", "")),
        permissions=p["permissions"],
    )
    return (jsonify({"ok": ok, "reason": rsn, "permissions": sorted(saved)}), 200 if ok else 400)


@api_bp.post("/admin/scopes")
def admin_assign_scopes():
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err
    if not isinstance(p.get("scopes"), list):
        return (jsonify({"error": "invalid_scopes_list"}), 400)
    ok, rsn = set_user_scopes(
        db,
        admin_id=actor.user_id,
        target_user_id=str(p.get("user_id", "")),
        scopes=p["scopes"],
    )
    return (jsonify({"ok": ok, "reason": rsn}), 200 if ok else 400)


@api_bp.post("/admin/users/reset-password")
def admin_reset_password():
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err
    ok, rsn, tmp = admin_reset_user_password(
        db,
        target_user_id=str(p.get("user_id", "")),
        temp_password=p.get("temp_password"),
    )
    return (jsonify({"ok": ok, "reason": rsn, "temporary_password": tmp}), 200 if ok else 400)


@api_bp.post("/auth/admin-recovery/password")
def admin_recover_pin_by_password():
    db, p, ip = (_db(), request.get_json(silent=True) or {}, _ip())
    if not check_ip_rate_limit(db, ip)[0]:
        return (jsonify({"ok": False, "error": "ip_rate_limited"}), 429)
    ok, rsn = recover_admin_pin_with_password(
        db,
        username=str(p.get("username", "")),
        current_password=str(p.get("current_password", "")),
        new_pin=str(p.get("new_pin", "")),
    )
    if not ok and rsn == "recovery_denied" and record_ip_login_failure(db, ip):
        return (jsonify({"ok": False, "error": "ip_rate_limited"}), 429)
    return (jsonify({"ok": ok, "reason": rsn}), 200 if ok else 403)


@api_bp.post("/auth/admin-recovery/email/request")
def admin_recover_email_req():
    db, p, ip = (_db(), request.get_json(silent=True) or {}, _ip())
    if not check_ip_rate_limit(db, ip)[0]:
        return (jsonify({"ok": False, "error": "ip_rate_limited"}), 429)
    issue_admin_email_recovery_code(db, email=str(p.get("email", "")))
    return (jsonify({"ok": True, "reason": "if_registered_code_issued"}), 200)


@api_bp.post("/auth/admin-recovery/email/confirm")
def admin_recover_email_cfm():
    db, p, ip = (_db(), request.get_json(silent=True) or {}, _ip())
    if not check_ip_rate_limit(db, ip)[0]:
        return (jsonify({"ok": False, "error": "ip_rate_limited"}), 429)
    ok, rsn = recover_admin_with_email_code(
        db,
        email=str(p.get("email", "")),
        code=str(p.get("code", "")),
        new_password=p.get("new_password"),
        new_pin=p.get("new_pin"),
    )
    if not ok and rsn == "recovery_code_invalid_or_expired" and record_ip_login_failure(db, ip):
        return (jsonify({"ok": False, "error": "ip_rate_limited"}), 429)
    return (jsonify({"ok": ok, "reason": rsn}), 200 if ok else 403)


@api_bp.post("/authorize")
def check_authorization():
    db = _db()
    actor, err = _actor(db)
    if err:
        return (jsonify({"allowed": False, "reason": "unauthenticated" if err[1] == 401 else "password_change_required"}), err[1])
    p = request.get_json(silent=True) or {}
    tp = p.get("target_panel")
    allowed, rsn = authorize_action(actor, str(p.get("action", "")), target_panel=tp if isinstance(tp, dict) else None)
    return (jsonify({"allowed": allowed, "reason": rsn}), 200 if allowed else 403)


@api_bp.get("/thresholds")
def get_thresholds():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    active_map = ensure_default_thresholds(db)
    db.commit()
    return (
        jsonify({
            "thresholds": {
                k: {
                    "version": r.version,
                    "unit": r.unit,
                    "safe_min": r.safe_min,
                    "safe_max": r.safe_max,
                    "normal_min": r.normal_min,
                    "normal_max": r.normal_max,
                    "high_min": r.high_min,
                    "high_max": r.high_max,
                }
                for k, r in active_map.items()
            },
            "safety_warnings": SAFETY_WARNINGS,
        }),
        200,
    )


@api_bp.post("/admin/thresholds")
def admin_configure_threshold():
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err
    ok, rsn, saved = update_threshold_version(
        db,
        admin_id=actor.user_id,
        metric_key=str(p.get("metric_key", "")),
        payload=p,
    )
    return (jsonify({"ok": ok, "reason": rsn, "threshold": saved}), 200 if ok else 400)


@api_bp.get("/transformers")
def list_transformer_cards():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    rooms = ensure_transformer_rooms(db)
    return (
        jsonify({
            "transformers": [
                {
                    "room_number": r.room_number,
                    "title_ar": r.title_ar,
                    "title_tr": r.title_tr,
                    "title_en": r.title_en,
                    "has_custom_image": r.media_asset_id is not None,
                    "image_url": f"/api/transformers/{r.room_number}/image",
                    "notes": r.notes,
                }
                for r in rooms
            ]
        }),
        200,
    )


@api_bp.get("/transformers/<int:room_number>/image")
def get_transformer_room_image(room_number: int):
    if not (1 <= room_number <= 6):
        return (jsonify({"error": "invalid_room_number"}), 404)
    db = _db()
    tok = _token() or request.args.get("token", "")
    res = validate_session(db, tok)
    if not res.authenticated:
        return (jsonify({"error": "unauthenticated"}), 401)
    ensure_transformer_rooms(db)
    room = db.get(TransformerRoomMap, room_number)
    if room and room.media_asset_id:
        asset = db.get(MediaAsset, room.media_asset_id)
        if asset:
            fp = _uploads_dir() / asset.stored_rel_path
            if fp.exists():
                return Response(fp.read_bytes(), mimetype=asset.mime_type)
    png_bytes = generate_transformer_placeholder_png(room_number)
    return Response(png_bytes, mimetype="image/png")


@api_bp.post("/admin/transformers/<int:room_number>/image")
def admin_set_transformer_image(room_number: int):
    if not (1 <= room_number <= 6):
        return (jsonify({"error": "invalid_room_number"}), 400)
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    p = request.get_json(silent=True) or {}
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err

    if "file" in request.files:
        fobj = request.files["file"]
        raw = fobj.read()
        fname = fobj.filename or f"tr_{room_number}.jpg"
        mime = fobj.mimetype or "image/jpeg"
    else:
        b64 = str(p.get("image_base64", "")).strip()
        if "," in b64:
            b64 = b64.split(",", 1)[1]
        raw = base64.b64decode(b64) if b64 else b""
        fname = str(p.get("filename") or f"tr_{room_number}.png")
        mime = str(p.get("mime_type") or "image/png")

    ok_m, code_m, media_info = save_uploaded_media(
        db,
        actor_user_id=actor.user_id,
        uploads_dir=_uploads_dir(),
        raw_bytes=raw,
        original_filename=fname,
        mime_type=mime,
        category="transformer_room",
        entity_type="transformer_room",
        entity_id=f"TR-{room_number}",
        caption=p.get("notes"),
    )
    if not ok_m:
        return (jsonify(media_info), code_m)
    ensure_transformer_rooms(db)
    room = db.get(TransformerRoomMap, room_number)
    room.media_asset_id = media_info["id"]
    if p.get("notes") is not None:
        room.notes = str(p["notes"])
    room.updated_by_user_id = actor.user_id
    db.commit()
    return (jsonify({"ok": True, "room_number": room_number, "media_id": media_info["id"], "image_url": f"/api/transformers/{room_number}/image"}), 200)


@api_bp.post("/media/upload")
def upload_media():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role == "visitor":
        return (jsonify({"error": "visitor_read_only"}), 403)
    if "file" in request.files:
        fobj = request.files["file"]
        raw = fobj.read()
        fname = fobj.filename or "photo.jpg"
        mime = fobj.mimetype or "image/jpeg"
        category = request.form.get("category", "inspection_photo")
        entity_type = request.form.get("entity_type", "inspection")
        entity_id = request.form.get("entity_id", "pending")
        caption = request.form.get("caption")
    else:
        p = request.get_json(silent=True) or {}
        b64 = str(p.get("image_base64", "")).strip()
        if "," in b64:
            b64 = b64.split(",", 1)[1]
        raw = base64.b64decode(b64) if b64 else b""
        fname = str(p.get("filename", "photo.png"))
        mime = str(p.get("mime_type", "image/png"))
        category = str(p.get("category", "inspection_photo"))
        entity_type = str(p.get("entity_type", "inspection"))
        entity_id = str(p.get("entity_id", "pending"))
        caption = p.get("caption")

    _, code, body = save_uploaded_media(
        db,
        actor_user_id=actor.user_id,
        uploads_dir=_uploads_dir(),
        raw_bytes=raw,
        original_filename=fname,
        mime_type=mime,
        category=category,
        entity_type=entity_type,
        entity_id=entity_id,
        caption=caption,
    )
    return (jsonify(body), code)


@api_bp.get("/media/<media_id>")
def serve_media(media_id: str):
    db = _db()
    tok = (_token() or request.args.get("token", "") or "").strip()
    if not validate_session(db, tok).authenticated:
        r401 = jsonify({"error": "unauthenticated"})
        r401.headers["Cache-Control"] = "no-store, max-age=0"
        return (r401, 401)
    asset = db.get(MediaAsset, (media_id or "").strip())
    if asset is None:
        r404 = jsonify({"error": "media_not_found"})
        r404.headers["Cache-Control"] = "no-store, max-age=0"
        return (r404, 404)
    up_dir = _uploads_dir()
    want_thumb = str(request.args.get("thumb", "")).lower() in ("1", "true", "yes")
    fp = up_dir / asset.stored_rel_path
    serve_mime = asset.mime_type
    if want_thumb:
        thumb_cand = fp.with_name(f"{fp.stem}_thumb.webp")
        if thumb_cand.exists():
            fp = thumb_cand
            serve_mime = "image/webp"
    if not fp.exists():
        r404m = jsonify({"error": "media_file_missing"})
        r404m.headers["Cache-Control"] = "no-store, max-age=0"
        return (r404m, 404)
    resp = Response(fp.read_bytes(), mimetype=serve_mime)
    resp.headers["Cache-Control"] = "private, max-age=3600"
    resp.headers["Vary"] = "Authorization"
    return resp


@api_bp.get("/panels")
def get_panels():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    _, code, body = list_panels_for_actor(db, actor)
    return (jsonify(body), code)


@api_bp.post("/panels")
def post_panel():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    _payload = request.get_json(silent=True) or {}
    _, code, body = register_panel(db, actor, _payload)
    if code in (200, 201):
        _persist_wizard_panel_extras(db, _payload.get("panel_code", ""), _payload, body)
    return (jsonify(body), code)


@api_bp.get("/transformers/<int:room_number>/network")
def get_transformer_network(room_number: int):
    if not (1 <= room_number <= 6):
        return (jsonify({"error": "invalid_room_number"}), 404)
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    return (jsonify(build_transformer_network_tree(db, room_number)), 200)


@api_bp.patch("/panels/<panel_code>")
def patch_panel_info(panel_code: str):
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    _payload = request.get_json(silent=True) or {}
    _, code, body = update_panel_info(db, actor, panel_code, _payload)
    if code in (200, 201):
        _persist_wizard_panel_extras(db, panel_code, _payload, body)
    return (jsonify(body), code)


@api_bp.get("/panels/<path:panel_code>")
def get_single_panel(panel_code: str):
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    _, code, body = get_panel_details_or_qr(db, actor, panel_code=panel_code)
    return (jsonify(body), code)


@api_bp.get("/panels/scan/<path:qr_value>")
def scan_panel_qr(qr_value: str):
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    _, code, body = get_panel_details_or_qr(db, actor, qr_value=qr_value)
    return (jsonify(body), code)


@api_bp.get("/qr-preview.png")
def get_live_qr_preview_png():
    code_raw = (request.args.get("code") or "PANEL").strip()
    qr_val = (request.args.get("qr") or f"JADE-QR:{code_raw}").strip()
    name_raw = (request.args.get("name") or code_raw).strip()
    dept_raw = (request.args.get("dept") or "JADE").strip()
    png_bytes = generate_panel_qr_png(
        qr_value=qr_val,
        panel_code=code_raw,
        panel_name=name_raw,
        department=dept_raw,
    )
    resp = Response(png_bytes, mimetype="image/png")
    resp.headers["Cache-Control"] = "no-store, max-age=0"
    return resp


@api_bp.get("/panels/<path:panel_code>/qr.png")
def get_panel_qr_png(panel_code: str):
    db = _db()
    tok = _token() or request.args.get("token", "")
    res = validate_session(db, tok)
    if not res.authenticated or not res.user_id:
        return (jsonify({"error": "unauthenticated"}), 401)
    actor = load_actor_context(db, res.user_id)
    if actor is None:
        return (jsonify({"error": "unauthenticated"}), 401)
    ok, code, body = get_panel_details_or_qr(db, actor, panel_code=panel_code)
    if not ok:
        return (jsonify(body), code)
    png_bytes = generate_panel_qr_png(
        qr_value=body["qr_code_value"],
        panel_code=body["panel_code"],
        panel_name=body["name"],
        department=body["department"],
    )
    return Response(png_bytes, mimetype="image/png")


@api_bp.get("/inspections")
def list_inspections():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    rows = db.query(InspectionRecord).order_by(InspectionRecord.created_at.desc()).limit(100).all()
    items = []
    for r in rows:
        p = db.get(ElectricalPanel, r.panel_id)
        if not p:
            continue
        can_v, _ = authorize_action(actor, "view_panel_details", target_panel={"panel_id": p.panel_code, "department": p.department, "floor": p.floor, "hall": p.hall, "warehouse": p.warehouse})
        if can_v:
            items.append({
                "id": r.id,
                "panel_code": p.panel_code,
                "breaker_temp_c": r.breaker_temp_c,
                "overall_level": r.overall_level,
                "neutral_warning": r.neutral_warning,
                "approval_status": r.approval_status,
                "submitted_by_user_id": r.submitted_by_user_id,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            })
    return (jsonify({"inspections": items}), 200)


@api_bp.post("/inspections")
def post_inspection():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    _, code, body = create_inspection_entry(db, actor, request.get_json(silent=True) or {})
    return (jsonify(body), code)


@api_bp.get("/maintenance")
def list_maintenance():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    rows = db.query(PreventiveMaintenanceRecord).order_by(PreventiveMaintenanceRecord.created_at.desc()).limit(100).all()
    return (
        jsonify({
            "maintenance_records": [
                {
                    "id": r.id,
                    "panel_id": r.panel_id,
                    "schedule_type": r.schedule_type,
                    "overall_level": r.overall_level,
                    "approval_status": r.approval_status,
                    "created_at": r.created_at.isoformat() if r.created_at else None,
                }
                for r in rows
            ]
        }),
        200,
    )


@api_bp.post("/maintenance")
def post_maintenance():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    _, code, body = create_preventive_maintenance(db, actor, request.get_json(silent=True) or {})
    return (jsonify(body), code)


@api_bp.get("/faults")
def list_faults():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    rows = db.query(FaultReport).order_by(FaultReport.created_at.desc()).limit(100).all()
    return (
        jsonify({
            "faults": [
                {
                    "id": f.id,
                    "panel_id": f.panel_id,
                    "title": f.title,
                    "severity": f.severity,
                    "urgent_active": f.urgent_active,
                    "previous_fault_id": f.previous_fault_id,
                    "resolution_status": f.resolution_status,
                    "approval_status": f.approval_status,
                    "created_at": f.created_at.isoformat() if f.created_at else None,
                }
                for f in rows
            ]
        }),
        200,
    )


@api_bp.post("/faults")
def post_fault():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    _, code, body = create_fault_report(db, actor, request.get_json(silent=True) or {})
    return (jsonify(body), code)


@api_bp.post("/admin/faults/<fault_id>/resolve")
def admin_resolve_fault(fault_id: str):
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err
    _, code, body = resolve_urgent_fault(db, admin_id=actor.user_id, fault_id=fault_id, note=p.get("note"))
    return (jsonify(body), code)


@api_bp.get("/approvals/pending")
def list_pending_approvals():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_privilege_required"}), 403)
    insp = db.scalars(select(InspectionRecord).where(InspectionRecord.approval_status == "pending")).all()
    pms = db.scalars(select(PreventiveMaintenanceRecord).where(PreventiveMaintenanceRecord.approval_status == "pending")).all()
    flts = db.scalars(select(FaultReport).where(FaultReport.approval_status == "pending")).all()
    pnls = db.scalars(select(ElectricalPanel).where(ElectricalPanel.approval_status == "pending")).all()
    crs = db.scalars(select(ChangeRequest).where(ChangeRequest.status == "pending")).all()
    p_codes = {p.id: p.panel_code for p in db.scalars(select(ElectricalPanel)).all()}
    return (
        jsonify({
            "pending_inspections": [{"id": x.id, "panel_id": x.panel_id, "panel_code": p_codes.get(x.panel_id, ""), "breaker_temp_c": x.breaker_temp_c, "submitted_by_user_id": x.submitted_by_user_id, "overall_level": x.overall_level} for x in insp],
            "pending_maintenance": [{"id": x.id, "panel_id": x.panel_id, "submitted_by_user_id": x.submitted_by_user_id, "schedule_type": x.schedule_type} for x in pms],
            "pending_faults": [{"id": x.id, "panel_id": x.panel_id, "reported_by_user_id": x.reported_by_user_id, "title": x.title, "severity": x.severity} for x in flts],
            "pending_panels": [{"id": x.id, "panel_code": x.panel_code, "created_by_user_id": x.created_by_user_id} for x in pnls],
            "pending_change_requests": [{"id": x.id, "target_type": x.target_type, "target_record_id": x.target_record_id, "requested_by_user_id": x.requested_by_user_id, "reason": x.reason} for x in crs],
        }),
        200,
    )


@api_bp.post("/approvals/decide")
def decide_approval():
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    ok_pin, pin_err = _admin_pin_guard(db, actor, p)
    if not ok_pin:
        return pin_err
    rec_type = p.get("record_type")
    rec_id = str(p.get("record_id", ""))
    decision = str(p.get("decision", "approved"))
    if rec_type:
        _, code, body = decide_db_submission(
            db,
            actor,
            record_type=str(rec_type),
            record_id=rec_id,
            decision=decision,
            note=p.get("note"),
        )
        return (jsonify(body), code)

    existing_insp = db.get(InspectionRecord, rec_id) if rec_id else None
    if existing_insp is not None:
        _, code, body = decide_db_submission(
            db,
            actor,
            record_type="inspection",
            record_id=rec_id,
            decision=decision,
            note=p.get("note"),
        )
        return (jsonify(body), code)

    ok, rsn, st = approve_inspection_record(
        actor,
        record_id=rec_id,
        submitted_by_user_id=str(p.get("submitted_by_user_id", "")),
        current_status=str(p.get("current_status", "pending")),
        decision=decision,
    )
    return (jsonify({"approved": ok, "reason": rsn, "status": st}), 200 if ok else 403)


@api_bp.post("/change-requests")
def post_change_request():
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    _, code, body = submit_db_change_request(
        db,
        actor,
        target_type=str(p.get("target_type", "inspection")),
        target_record_id=str(p.get("target_record_id", "")),
        reason_text=str(p.get("reason", "")),
        proposed_changes=p.get("proposed_changes") if isinstance(p.get("proposed_changes"), dict) else {},
    )
    return (jsonify(body), code)


@api_bp.post("/sync")
def sync_offline():
    db, p = (_db(), request.get_json(silent=True) or {})
    actor, err = _actor(db)
    if err:
        return err
    ls_raw = p.get("last_server_sync_at")
    ls = datetime.fromisoformat(ls_raw) if ls_raw else None
    items = p.get("items") or []
    results = process_offline_sync_items(
        actor,
        last_server_sync_at=ls,
        items=items if isinstance(items, list) else [],
        now=datetime.now(timezone.utc),
    )
    return (
        jsonify({
            "server_sync_at": datetime.now(timezone.utc).isoformat(),
            "results": [
                {
                    "item_id": r.item_id,
                    "accepted": r.accepted,
                    "reason": r.reason,
                    "resulting_status": r.resulting_status,
                }
                for r in results
            ],
        }),
        200,
    )


@api_bp.get("/admin/audit-logs")
def admin_audit_logs():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_privilege_required"}), 403)
    rows = db.query(OperationalAuditLog).order_by(OperationalAuditLog.created_at.desc()).limit(200).all()
    return (
        jsonify({
            "audit_logs": [
                {
                    "id": a.id,
                    "actor_user_id": a.actor_user_id,
                    "action": a.action,
                    "entity_type": a.entity_type,
                    "entity_id": a.entity_id,
                    "details": a.details,
                    "created_at": a.created_at.isoformat() if a.created_at else None,
                }
                for a in rows
            ]
        }),
        200,
    )


@api_bp.get("/admin/reports/monthly")
def admin_monthly_report():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_privilege_required"}), 403)
    return (jsonify(build_monthly_comparison_report(db)), 200)

# JADE_WIZARD_PERSIST_HELPER
def _persist_wizard_panel_extras(db, panel_code: str, payload: dict, body: dict) -> None:
    if not panel_code or not isinstance(payload, dict):
        return
    if not any(k in payload for k in ('stage_photos', 'feeder_photo_table', 'rated_current_a', 'outgoing_breakers', 'earthing_pit_data')):
        return
    from app.models.panels import ElectricalPanel
    from app.services.operations import _serialize_panel
    from sqlalchemy.orm.attributes import flag_modified
    p_obj = db.query(ElectricalPanel).filter_by(panel_code=str(panel_code).strip()).first()
    if p_obj is None:
        return
    changed = False
    if isinstance(payload.get('stage_photos'), dict):
        merged = dict(p_obj.stage_photos or {})
        merged.update(payload['stage_photos'])
        p_obj.stage_photos = merged
        flag_modified(p_obj, 'stage_photos')
        changed = True
    if isinstance(payload.get('feeder_photo_table'), list):
        p_obj.feeder_photo_table = payload['feeder_photo_table']
        flag_modified(p_obj, 'feeder_photo_table')
        changed = True
    if isinstance(payload.get('outgoing_breakers'), list):
        p_obj.outgoing_breakers = payload['outgoing_breakers']
        flag_modified(p_obj, 'outgoing_breakers')
        changed = True
    if isinstance(payload.get('earthing_pit_data'), dict):
        p_obj.earthing_pit_data = payload['earthing_pit_data']
        flag_modified(p_obj, 'earthing_pit_data')
        changed = True
    if payload.get('rated_current_a') is not None:
        p_obj.rated_current_a = str(payload['rated_current_a']).strip()
        changed = True
    if changed:
        db.commit()
        ser = _serialize_panel(p_obj)
        if isinstance(body, dict):
            if 'panel' in body and isinstance(body['panel'], dict):
                body['panel'].update(ser)
            elif 'panel_code' in body:
                body.update(ser)


# JADE_ADMIN_PANEL_ARCHIVE_DELETE_ROUTES
@api_bp.after_request
def _filter_archived_panels_for_non_admin(resp):
    try:
        if request.method == "GET" and request.path.rstrip("/") == "/api/panels" and resp.status_code == 200:
            data = resp.get_json(silent=True)
            if isinstance(data, dict) and isinstance(data.get("panels"), list):
                db = _db()
                actor, err = _actor(db)
                is_adm = (not err) and (actor is not None) and (actor.role == "admin")
                out_panels = []
                for item in data["panels"]:
                    sp = (item.get("stage_photos") or {}) if isinstance(item, dict) else {}
                    arch = bool(sp.get("is_archived", False))
                    if isinstance(item, dict):
                        item["is_archived"] = arch
                        item["archived_at"] = sp.get("archived_at")
                    if is_adm or not arch:
                        out_panels.append(item)
                data["panels"] = out_panels
                resp.set_data(jsonify(data).get_data())
    except Exception:
        pass
    return resp


@api_bp.post("/admin/panels/<path:panel_code>/archive")
def admin_archive_or_restore_panel(panel_code: str):
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_only"}), 403)
    from datetime import datetime, timezone
    from sqlalchemy.orm.attributes import flag_modified
    from app.models.panels import ElectricalPanel
    from app.models.operations_extended import OperationalAuditLog
    from app.services.operations import _serialize_panel

    panel = db.query(ElectricalPanel).filter_by(panel_code=panel_code.strip()).first()
    if panel is None:
        return (jsonify({"error": "panel_not_found"}), 404)

    payload = request.get_json(silent=True) or {}
    arch_flag = bool(payload.get("archived", True))

    sp = dict(panel.stage_photos or {})
    sp["is_archived"] = arch_flag
    sp["archived_at"] = datetime.now(timezone.utc).isoformat() if arch_flag else None
    sp["archived_by"] = actor.user_id if arch_flag else None
    panel.stage_photos = sp
    flag_modified(panel, "stage_photos")

    db.add(OperationalAuditLog(
        actor_user_id=actor.user_id,
        action="archive_panel" if arch_flag else "restore_panel",
        entity_type="panel",
        entity_id=panel.panel_code,
        details={"archived": arch_flag, "name": panel.name},
        ip_address=request.remote_addr,
    ))
    db.commit()
    ser = _serialize_panel(panel)
    ser["is_archived"] = arch_flag
    return (jsonify({"ok": True, "archived": arch_flag, "panel": ser}), 200)


@api_bp.delete("/admin/panels/<panel_code>")
def admin_delete_panel_permanently(panel_code: str):
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    from app.models.panels import ElectricalPanel, InspectionRecord
    from app.models.operations_extended import (
        PreventiveMaintenanceRecord,
        FaultReport,
        ChangeRequest,
        OperationalAuditLog,
    )

    panel = db.query(ElectricalPanel).filter_by(panel_code=panel_code.strip()).first()
    if panel is None:
        return (jsonify({"error": "panel_not_found"}), 404)
    if actor.role != "admin":
        _tp_del = {
            "panel_id": panel.panel_code,
            "department": panel.department,
            "floor": panel.floor,
            "hall": panel.hall,
            "warehouse": getattr(panel, "warehouse", None),
            "transformer_number": panel.transformer_number,
        }
        _ok_del, _rsn_del = authorize_action(actor, "delete_panel", target_panel=_tp_del)
        if not _ok_del:
            return (jsonify({"error": _rsn_del}), 403)

    p_id = panel.id
    p_code = panel.panel_code
    p_name = panel.name

    # Unlink downstream panels fed from this panel, detach from shared upstream breakers, & remove child records
    try:
        from app.services.panel_hierarchy_v86 import detach_panel_from_all_breakers_v86
        detach_panel_from_all_breakers_v86(db, p_code)
    except Exception:
        pass
    db.query(ElectricalPanel).filter_by(fed_from_panel_code=p_code).update({"fed_from_panel_code": None})
    db.query(FaultReport).filter_by(panel_id=p_id).update({"previous_fault_id": None})
    db.query(FaultReport).filter_by(panel_id=p_id).delete()
    db.query(PreventiveMaintenanceRecord).filter_by(panel_id=p_id).delete()
    db.query(InspectionRecord).filter_by(panel_id=p_id).delete()
    db.query(ChangeRequest).filter_by(target_record_id=p_id).delete()

    db.delete(panel)
    db.add(OperationalAuditLog(
        actor_user_id=actor.user_id,
        action="delete_panel",
        entity_type="panel",
        entity_id=p_code,
        details={"deleted_panel_name": p_name},
        ip_address=request.remote_addr,
    ))
    db.commit()
    return (jsonify({"ok": True, "deleted_panel_code": p_code}), 200)


# JADE_4CARDS_RECORD_SYNC_ROUTE
@api_bp.post("/panels/<path:panel_code>/card-record")
def add_panel_card_record_sync(panel_code: str):
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role == "visitor":
        return (jsonify({"error": "visitor_read_only"}), 403)
    import uuid as _u
    from app.models.panels import ElectricalPanel, InspectionRecord
    from app.models.operations_extended import PreventiveMaintenanceRecord, FaultReport

    panel = db.query(ElectricalPanel).filter_by(panel_code=panel_code.strip()).first()
    if panel is None:
        return (jsonify({"error": "panel_not_found"}), 404)

    data = request.get_json(silent=True) or {}
    rtype = data.get("record_type")
    item = data.get("item") or {}
    appr = "approved" if actor.role == "admin" else "pending"
    appr_by = actor.user_id if actor.role == "admin" else None

    def _fnum(v):
        try:
            return float(v) if str(v).strip() != "" else None
        except Exception:
            return None

    try:
        if rtype == "inspection":
            rec = InspectionRecord(
                id=str(_u.uuid4()),
                panel_id=panel.id,
                submitted_by_user_id=actor.user_id,
                approved_by_user_id=appr_by,
                breaker_temp_c=_fnum(item.get("temp_c")),
                temp_status="normal",
                overall_level="normal",
                phase_a_current=_fnum(item.get("i_l1")),
                phase_b_current=_fnum(item.get("i_l2")),
                phase_c_current=_fnum(item.get("i_l3")),
                voltage_l1_l2=_fnum(item.get("v_ll")),
                earth_resistance_ohm=_fnum(item.get("earth_ohm")),
                bolt_l1_ok=(item.get("bolts_ok") != "يحتاج ربط"),
                photo_ids=[item["media_id"]] if item.get("media_id") and not str(item["media_id"]).startswith("data:") else [],
                threshold_snapshot={},
                maintenance_notes=item.get("notes") or None,
                approval_status=appr,
            )
            db.add(rec)
            db.commit()
        elif rtype == "maintenance":
            rec = PreventiveMaintenanceRecord(
                id=str(_u.uuid4()),
                panel_id=panel.id,
                schedule_type="monthly",
                submitted_by_user_id=actor.user_id,
                approved_by_user_id=appr_by,
                overall_level="normal",
                threshold_snapshot={},
                photo_ids=[item["media_id"]] if item.get("media_id") and not str(item["media_id"]).startswith("data:") else [],
                notes=f"{item.get('title', '')}: {item.get('details', '')}".strip(),
                approval_status=appr,
            )
            db.add(rec)
            db.commit()
        elif rtype == "fault":
            rec = FaultReport(
                id=str(_u.uuid4()),
                panel_id=panel.id,
                reported_by_user_id=actor.user_id,
                approved_by_user_id=appr_by,
                title=str(item.get("title") or "تقرير فني")[:175],
                description=str(item.get("details") or "-"),
                severity="high" if item.get("sub_type") == "عاجل" else "normal",
                urgent_active=(item.get("sub_type") == "عاجل"),
                resolution_status="resolved" if item.get("status") in ("مكتملة", "تم الإصلاح") else "open",
                approval_status=appr,
                photo_ids=[item["media_id"]] if item.get("media_id") and not str(item["media_id"]).startswith("data:") else [],
            )
            db.add(rec)
            db.commit()
    except Exception:
        db.rollback()
    return (jsonify({"ok": True}), 200)


# JADE_MONTHLY_6PT_INSPECTIONS_ROUTES
@api_bp.post("/panels/<path:panel_code>/monthly-inspections")
def save_monthly_6pt_inspection(panel_code: str):
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role == "visitor":
        return (jsonify({"error": "visitor_read_only"}), 403)
    import uuid as _u
    from sqlalchemy.orm.attributes import flag_modified
    from app.models.panels import ElectricalPanel, InspectionRecord
    from app.services.operations import _serialize_panel

    panel = db.query(ElectricalPanel).filter_by(panel_code=panel_code.strip()).first()
    if panel is None:
        return (jsonify({"error": "panel_not_found"}), 404)

    body_in = request.get_json(silent=True) or {}
    rec = body_in.get("record") or {}
    edit_idx = body_in.get("edit_index", -1)

    _tp_mi = {
        "panel_id": panel.panel_code,
        "department": panel.department,
        "floor": panel.floor,
        "hall": panel.hall,
        "warehouse": getattr(panel, "warehouse", None),
        "transformer_number": panel.transformer_number,
    }
    _req_mi_perm = "edit_inspection" if (isinstance(edit_idx, int) and edit_idx >= 0) else "create_inspection"
    _ok_mi, _rsn_mi = authorize_action(actor, _req_mi_perm, target_panel=_tp_mi)
    if not _ok_mi:
        return (jsonify({"error": _rsn_mi, "required_permission": _req_mi_perm}), 403)

    from app.models.accounts import User as _InspUsr
    _iu_obj = db.get(_InspUsr, actor.user_id)
    _i_uname = (getattr(_iu_obj, "username", None) or actor.username or "").strip()
    _i_dname = (getattr(_iu_obj, "display_name", None) or _i_uname or "فني").strip()

    def _is_strict_author_insp(rec_dict):
        if not isinstance(rec_dict, dict):
            return False
        owner_id = str(rec_dict.get("recorded_by_user_id") or "").strip()
        owner_un = str(rec_dict.get("recorded_by_username") or "").strip().lower()
        if owner_id:
            return owner_id == str(actor.user_id)
        if owner_un and _i_uname:
            return owner_un == _i_uname.lower()
        return False

    sp = dict(panel.stage_photos or {})
    logs = list(sp.get("monthly_inspections") or [])

    if isinstance(edit_idx, int) and 0 <= edit_idx < len(logs):
        prev_insp = logs[edit_idx] if isinstance(logs[edit_idx], dict) else {}
        if not _is_strict_author_insp(prev_insp):
            return (jsonify({"error": "not_record_owner", "message": "لا يمكن تعديل الفحص الشهري إلا بواسطة الحساب الذي قام بتسجيله"}), 403)
        rec["recorded_by_user_id"] = prev_insp.get("recorded_by_user_id") or actor.user_id
        rec["recorded_by_username"] = prev_insp.get("recorded_by_username") or _i_uname
        rec["recorded_by_name"] = prev_insp.get("recorded_by_name") or _i_dname
        logs[edit_idx] = rec
    else:
        rec["recorded_by_user_id"] = actor.user_id
        rec["recorded_by_username"] = _i_uname
        rec["recorded_by_name"] = _i_dname
        logs.insert(0, rec)

    sp["monthly_inspections"] = logs
    panel.stage_photos = sp
    flag_modified(panel, "stage_photos")
    db.commit()

    # Also record a structured row in inspection_records table on new creation
    if not (isinstance(edit_idx, int) and edit_idx >= 0):
        def _fn(v):
            try:
                return float(v) if str(v).strip() != "" else None
            except Exception:
                return None
        try:
            phs = rec.get("photos") or {}
            pids = [
                phs[k]["media_id"]
                for k in ("temp", "ampere", "voltage", "neutral", "earth", "bolts")
                if isinstance(phs.get(k), dict) and phs[k].get("media_id") and not str(phs[k]["media_id"]).startswith("data:")
            ]
            bolts = rec.get("bolts") or {}
            v1n, v2n, v3n = _fn(rec.get("v_l1n")), _fn(rec.get("v_l2n")), _fn(rec.get("v_l3n"))
            vn_vals = [x for x in (v1n, v2n, v3n) if x is not None]
            n_warn = any(x < 195 or x > 250 for x in vn_vals) or (len(vn_vals) >= 2 and (max(vn_vals) - min(vn_vals) > 18))

            db_rec = InspectionRecord(
                id=str(_u.uuid4()),
                panel_id=panel.id,
                submitted_by_user_id=actor.user_id,
                approved_by_user_id=actor.user_id if actor.role == "admin" else None,
                breaker_temp_c=_fn(rec.get("temp_c")),
                temp_status="normal",
                overall_level="normal",
                phase_a_current=_fn(rec.get("amp_l1")),
                phase_b_current=_fn(rec.get("amp_l2")),
                phase_c_current=_fn(rec.get("amp_l3")),
                voltage_l1_l2=_fn(rec.get("v_l12")),
                voltage_l1_l3=_fn(rec.get("v_l13")),
                voltage_l3_l2=_fn(rec.get("v_l32")),
                voltage_l1_n=v1n,
                voltage_l2_n=v2n,
                voltage_l3_n=v3n,
                neutral_warning=bool(n_warn),
                voltage_l_e=_fn(rec.get("v_le")),
                voltage_n_e=_fn(rec.get("v_ne")),
                earth_resistance_ohm=_fn(rec.get("earth_ohm")),
                bolt_l1_ok=(bolts.get("l1") is not False),
                bolt_l2_ok=(bolts.get("l2") is not False),
                bolt_l3_ok=(bolts.get("l3") is not False),
                bolt_n_ok=(bolts.get("n") is not False),
                bolt_pe_ok=(bolts.get("pe") is not False),
                photo_ids=pids,
                threshold_snapshot={},
                maintenance_notes=f"[{rec.get('month_label', '')}] {rec.get('notes', '')}".strip() or None,
                approval_status="approved" if actor.role == "admin" else "pending",
            )
            db.add(db_rec)
            db.commit()
        except Exception:
            db.rollback()

    ser = _serialize_panel(panel)
    ser["is_archived"] = bool(sp.get("is_archived", False))
    return (jsonify({"ok": True, "panel": ser}), 200)


@api_bp.post("/panels/<path:panel_code>/monthly-inspections/delete")
def delete_monthly_6pt_inspection(panel_code: str):
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_only"}), 403)
    from sqlalchemy.orm.attributes import flag_modified
    from app.models.panels import ElectricalPanel
    from app.services.operations import _serialize_panel

    panel = db.query(ElectricalPanel).filter_by(panel_code=panel_code.strip()).first()
    if panel is None:
        return (jsonify({"error": "panel_not_found"}), 404)

    body_in = request.get_json(silent=True) or {}
    rec_id = body_in.get("id")
    idx = body_in.get("index", -1)

    sp = dict(panel.stage_photos or {})
    logs = list(sp.get("monthly_inspections") or [])
    if rec_id:
        new_logs = [x for x in logs if x.get("id") != rec_id]
        if len(new_logs) == len(logs) and isinstance(idx, int) and 0 <= idx < len(logs):
            new_logs.pop(idx)
        logs = new_logs
    elif isinstance(idx, int) and 0 <= idx < len(logs):
        logs.pop(idx)

    sp["monthly_inspections"] = logs
    panel.stage_photos = sp
    flag_modified(panel, "stage_photos")
    db.commit()
    return (jsonify({"ok": True, "panel": _serialize_panel(panel)}), 200)


# === JADE_SYSTEM_MAINTENANCE_ROUTES_V1 ===
def _scan_orphan_uploads(db):
    import json as _json
    from pathlib import Path as _Path
    from flask import current_app as _cur_app
    from app.models.panels import ElectricalPanel
    from app.models.operations_extended import MediaAsset

    root_dir = _Path(_cur_app.root_path).resolve().parent
    uploads_dir = root_dir / "uploads"
    if not uploads_dir.exists():
        return uploads_dir, [], 0, 0

    mrows = db.query(MediaAsset).all()
    referenced_names = {".gitkeep"}
    referenced_rels = set()
    for m in mrows:
        sp = str(getattr(m, "stored_rel_path", "") or "").lstrip("/")
        if sp:
            referenced_rels.add(sp)
            _p = _Path(sp)
            referenced_names.add(_p.name)
            _th = str(_p.with_name(f"{_p.stem}_thumb.webp")).lstrip("/")
            referenced_rels.add(_th)
            referenced_names.add(f"{_p.stem}_thumb.webp")

    for p in db.query(ElectricalPanel).all():
        blob = _json.dumps({
            "sp": p.stage_photos,
            "fp": p.feeder_photo_table,
            "ep": p.earthing_pit_data,
        }, ensure_ascii=False)
        for cand in uploads_dir.rglob("*"):
            if cand.is_file() and cand.name in blob:
                referenced_names.add(cand.name)

    all_upload_files = [f for f in uploads_dir.rglob("*") if f.is_file() and f.name != ".gitkeep"]
    total_bytes = sum(f.stat().st_size for f in all_upload_files)
    orphans = []
    for f in sorted(all_upload_files):
        rel_root = str(f.relative_to(root_dir)).lstrip("/")
        rel_up = str(f.relative_to(uploads_dir)).lstrip("/")
        if f.name not in referenced_names and rel_root not in referenced_rels and rel_up not in referenced_rels:
            orphans.append(f)

    return uploads_dir, orphans, len(all_upload_files), total_bytes


@api_bp.get("/admin/system/maintenance-status")
def admin_system_maintenance_status():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_only"}), 403)

    from pathlib import Path as _Path
    from flask import current_app as _cur_app
    from app.models.panels import ElectricalPanel
    from app.models.operations_extended import MediaAsset

    root_dir = _Path(_cur_app.root_path).resolve().parent
    db_file = root_dir / "instance" / "jade_cairo_panels.db"
    db_kb = round(db_file.stat().st_size / 1024.0, 1) if db_file.exists() else 0.0

    panels = db.query(ElectricalPanel).all()
    unassigned = [
        {"panel_code": p.panel_code, "name": p.name}
        for p in panels
        if p.transformer_number is None and not bool((p.stage_photos or {}).get("is_archived"))
    ]
    reg_media_cnt = db.query(MediaAsset).count()
    _, orphans, up_cnt, up_bytes = _scan_orphan_uploads(db)
    orphan_kb = round(sum(f.stat().st_size for f in orphans) / 1024.0, 1)

    return (jsonify({
        "ok": True,
        "db_size_kb": db_kb,
        "total_panels": len(panels),
        "unassigned_panels": unassigned,
        "registered_media_count": reg_media_cnt,
        "uploads_file_count": up_cnt,
        "uploads_size_mb": round(up_bytes / 1048576.0, 2),
        "orphan_count": len(orphans),
        "orphan_size_kb": orphan_kb,
        "orphan_files": [f.name for f in orphans[:20]],
    }), 200)


@api_bp.post("/admin/system/cleanup-orphan-media")
def admin_cleanup_orphan_media():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_only"}), 403)

    import uuid as _u
    from app.security.service import verify_admin_pin
    from app.models.operations_extended import OperationalAuditLog

    payload = request.get_json(silent=True) or {}
    pin = (str(payload.get("admin_pin") or request.headers.get("X-Admin-Pin") or "")).strip()
    pin_res = verify_admin_pin(db, admin_id=actor.user_id, pin=pin)
    pin_ok = pin_res[0] if isinstance(pin_res, tuple) else bool(pin_res)
    if not pin_ok:
        pin_err = pin_res[1] if (isinstance(pin_res, tuple) and len(pin_res) > 1) else "invalid_admin_pin"
        return (jsonify({"error": str(pin_err)}), 403)

    _, orphans, _, _ = _scan_orphan_uploads(db)
    freed_bytes = 0
    deleted_names = []
    for f in orphans:
        try:
            sz = f.stat().st_size
            f.unlink()
            freed_bytes += sz
            deleted_names.append(f.name)
        except Exception:
            pass

    db.add(OperationalAuditLog(
        id=str(_u.uuid4()),
        actor_user_id=actor.user_id,
        action="cleanup_orphan_media",
        entity_type="system",
        entity_id="uploads",
        details=f"Deleted {len(deleted_names)} orphan file(s), freed {freed_bytes} bytes",
        ip_address=request.remote_addr,
    ))
    db.commit()

    return (jsonify({
        "ok": True,
        "deleted_count": len(deleted_names),
        "deleted_files": deleted_names,
        "freed_kb": round(freed_bytes / 1024.0, 1),
    }), 200)


@api_bp.post("/admin/system/backup-now")
def admin_trigger_instant_backup():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"error": "admin_only"}), 403)

    import datetime as _dt
    import uuid as _u
    import zipfile as _zf
    from pathlib import Path as _Path
    from flask import current_app as _cur_app
    from app.models.operations_extended import OperationalAuditLog

    root_dir = _Path(_cur_app.root_path).resolve().parent
    sd_target = _Path("/sdcard/Download/JADE_PROJECT_BACKUPS")
    target_dir = sd_target if _Path("/sdcard/Download").exists() else (root_dir / "backups")
    target_dir.mkdir(parents=True, exist_ok=True)

    ts = _dt.datetime.now().strftime("%Y%m%d_%H%M%S")
    out_zip = target_dir / f"JADE_ADMIN_BACKUP_{ts}.zip"
    skip_parts = {"backups", ".git", "__pycache__", ".pytest_cache", ".dart_tool", "build"}

    with _zf.ZipFile(out_zip, "w", _zf.ZIP_DEFLATED) as zf:
        for p in root_dir.rglob("*"):
            if p.is_file():
                rel = p.relative_to(root_dir)
                if not any(part in skip_parts for part in rel.parts):
                    zf.write(p, arcname=str(rel))

    sz_mb = round(out_zip.stat().st_size / 1048576.0, 2)
    db.add(OperationalAuditLog(
        id=str(_u.uuid4()),
        actor_user_id=actor.user_id,
        action="instant_system_backup",
        entity_type="system",
        entity_id=out_zip.name,
        details=f"Saved backup {out_zip} ({sz_mb} MB)",
        ip_address=request.remote_addr,
    ))
    db.commit()

    return (jsonify({
        "ok": True,
        "backup_path": str(out_zip),
        "filename": out_zip.name,
        "size_mb": sz_mb,
    }), 200)


# === JADE_RBAC_STRICT_ROUTE_ENFORCEMENT_V4 ===
def _rbac_panel_dict_v4(panel) -> dict:
    tr = getattr(panel, "transformer_number", None)
    return {
        "panel_id": getattr(panel, "panel_code", None),
        "department": getattr(panel, "department", None),
        "floor": getattr(panel, "floor", None),
        "hall": getattr(panel, "hall", None),
        "warehouse": getattr(panel, "warehouse", None),
        "transformer_number": str(tr).strip() if tr is not None and str(tr).strip() != "" else None,
    }


def _rbac_actor_has_any_scope_v4(actor) -> bool:
    sc = actor.scope
    return bool(
        sc.all_factory
        or sc.departments
        or sc.floors
        or sc.halls
        or sc.warehouses
        or sc.panel_ids
        or getattr(sc, "transformers", frozenset())
    )


@api_bp.before_request
def _jade_enforce_strict_rbac_v4():
    from app.models.panels import ElectricalPanel
    from app.security.permissions import authorize_action as _auth_act

    path = request.path or ""
    method = (request.method or "GET").upper()

    # 0. Self-Service Account Profile Settings (GET/POST /api/auth/profile) for ALL roles (V14)
    if path.startswith("/api/transformers/") and "/busbar-text" in path:
        if method in ("POST", "PUT", "PATCH"):
            import re as _re_bus67
            m_tr = _re_bus67.match(r"^/api/transformers/(\d+)/busbar-text", path)
            if m_tr:
                tr_num_b = int(m_tr.group(1))
                if not (1 <= tr_num_b <= 6):
                    return (jsonify({"ok": False, "error": "invalid_transformer_number"}), 400)
                db = _db()
                actor, err = _actor(db)
                if err:
                    return err
                from app.services.feeder_tree_link_v65 import can_actor_manage_tr_tree
                from app.services import tr_diagrams as _trd67
                can_tree, reason, st_code = can_actor_manage_tr_tree(db, actor, tr_num_b)
                if not can_tree:
                    return (jsonify({"ok": False, "error": reason}), st_code)
                payload_b = request.get_json(silent=True) or {}
                new_lbl = str(payload_b.get("busbar_label") if payload_b.get("busbar_label") is not None else "").strip()[:240]
                doc_b = _trd67.load_saved_tr_layout(_uploads_dir(), tr_num_b)
                doc_b["busbar_label"] = new_lbl
                _trd67._save_tr_layout_file(_uploads_dir(), tr_num_b, doc_b)
                return (jsonify({"ok": True, "tr_num": tr_num_b, "busbar_label": new_lbl}), 200)
        return None
    if path.startswith("/api/auth/profile") or path.startswith("/api/auth/avatar/") or (path.startswith("/api/transformers/") and ("/diagram" in path)):
        return None
    if False and path == "/api/auth/profile" and method in ("GET", "POST"):
        import json as _json
        from pathlib import Path as _Path
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        from app.models.accounts import User as _User
        user_obj = db.query(_User).filter_by(id=actor.user_id).first()
        if user_obj is None:
            return (jsonify({"error": "user_not_found"}), 404)

        prof_file = _Path(current_app.instance_path) / "user_profiles.json"
        try:
            prof_map = _json.loads(prof_file.read_text(encoding="utf-8")) if prof_file.exists() else {}
            if not isinstance(prof_map, dict):
                prof_map = {}
        except Exception:
            prof_map = {}

        uid_key = str(user_obj.id)
        entry = dict(prof_map.get(uid_key) or {})

        if method == "GET":
            return (jsonify({
                "ok": True,
                "username": user_obj.username,
                "full_name": getattr(user_obj, "full_name", None) or user_obj.username,
                "recovery_email": entry.get("recovery_email") or getattr(user_obj, "recovery_email", "") or "",
                "avatar_data_url": entry.get("avatar_data_url") or "",
            }), 200)

        body_in = request.get_json(silent=True) or {}
        if "full_name" in body_in:
            new_name = str(body_in.get("full_name") or "").strip()
            if len(new_name) < 2 or len(new_name) > 80:
                return (jsonify({"error": "invalid_full_name"}), 400)
            user_obj.full_name = new_name

        if "recovery_email" in body_in:
            remail = str(body_in.get("recovery_email") or "").strip()
            if remail and not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", remail):
                return (jsonify({"error": "invalid_recovery_email"}), 400)
            entry["recovery_email"] = remail
            if hasattr(user_obj, "recovery_email"):
                try:
                    setattr(user_obj, "recovery_email", remail or None)
                except Exception:
                    pass

        if "avatar_data_url" in body_in:
            av = str(body_in.get("avatar_data_url") or "").strip()
            if av:
                if not av.startswith("data:image/") or len(av) > 350_000:
                    return (jsonify({"error": "invalid_avatar_image"}), 400)
                entry["avatar_data_url"] = av
            else:
                entry["avatar_data_url"] = ""

        try:
            db.commit()
            prof_file.parent.mkdir(parents=True, exist_ok=True)
            prof_map[uid_key] = entry
            prof_file.write_text(_json.dumps(prof_map, ensure_ascii=False), encoding="utf-8")
        except Exception as exc:
            db.rollback()
            return (jsonify({"error": f"profile_save_failed: {exc}"}), 500)

        return (jsonify({
            "ok": True,
            "username": user_obj.username,
            "full_name": getattr(user_obj, "full_name", None) or user_obj.username,
            "recovery_email": entry.get("recovery_email") or getattr(user_obj, "recovery_email", "") or "",
            "avatar_data_url": entry.get("avatar_data_url") or "",
        }), 200)

    # 1. Handle & guard POST /api/panels/<panel_code>/monthly-inspections directly (V11)
    if method == "POST" and path.startswith("/api/panels/") and path.endswith("/monthly-inspections"):
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        pcode = (request.view_args or {}).get("panel_code")
        if not pcode:
            try:
                from urllib.parse import unquote as _unq
                pcode = _unq(path[len("/api/panels/"):-len("/monthly-inspections")].strip("/"))
            except Exception:
                pcode = None
        panel = db.query(ElectricalPanel).filter_by(panel_code=str(pcode).strip()).first() if pcode else None
        if panel is None:
            return (jsonify({"error": "panel_not_found"}), 404)
        tp = _rbac_panel_dict_v4(panel)
        ok_insp, r_insp = _auth_act(actor, "inspect_panel", target_panel=tp)
        ok_read, _ = _auth_act(actor, "submit_readings", target_panel=tp)
        if not (ok_insp or ok_read):
            err_code = "outside_access_scope" if r_insp == "outside_access_scope" else (
                "visitor_read_only" if actor.role == "visitor" else "permission_denied"
            )
            return (jsonify({"error": err_code, "required_permission": "inspect_panel"}), 403)

        import uuid as _u
        from sqlalchemy.orm.attributes import flag_modified
        from app.models.panels import InspectionRecord
        from app.services.operations import _serialize_panel

        body_in = request.get_json(silent=True) or {}
        rec = dict(body_in.get("record") or {})
        if not rec.get("recorded_by_name"):
            rec["recorded_by_name"] = getattr(actor, "full_name", None) or getattr(actor, "username", "")
        if not rec.get("recorded_by_username"):
            rec["recorded_by_username"] = getattr(actor, "username", "")
        edit_idx = body_in.get("edit_index", -1)

        try:
            sp = dict(panel.stage_photos or {})
            logs = list(sp.get("monthly_inspections") or [])
            if isinstance(edit_idx, int) and 0 <= edit_idx < len(logs):
                logs[edit_idx] = rec
            else:
                logs.insert(0, rec)
            sp["monthly_inspections"] = logs
            panel.stage_photos = sp
            flag_modified(panel, "stage_photos")
            db.commit()
        except Exception as exc:
            db.rollback()
            return (jsonify({"error": f"monthly_save_failed: {type(exc).__name__}: {exc}"}), 500)

        if not (isinstance(edit_idx, int) and edit_idx >= 0):
            def _fn(v):
                try:
                    return float(v) if str(v).strip() != "" else None
                except Exception:
                    return None
            try:
                phs = rec.get("photos") or {}
                pids = []
                if isinstance(phs, dict):
                    for _pk, _pv in phs.items():
                        if isinstance(_pv, dict) and _pv.get("media_id") and not str(_pv["media_id"]).startswith("data:"):
                            if _pv["media_id"] not in pids:
                                pids.append(_pv["media_id"])
                bolts = rec.get("bolts") or {}
                v1n, v2n, v3n = _fn(rec.get("v_l1n")), _fn(rec.get("v_l2n")), _fn(rec.get("v_l3n"))
                vn_vals = [x for x in (v1n, v2n, v3n) if x is not None]
                n_warn = any(x < 195 or x > 250 for x in vn_vals) or (len(vn_vals) >= 2 and (max(vn_vals) - min(vn_vals) > 18))
                db_rec = InspectionRecord(
                    id=str(_u.uuid4()),
                    panel_id=panel.id,
                    submitted_by_user_id=actor.user_id,
                    approved_by_user_id=actor.user_id if actor.role == "admin" else None,
                    breaker_temp_c=_fn(rec.get("temp_c")),
                    temp_status="normal",
                    overall_level="normal",
                    phase_a_current=_fn(rec.get("amp_l1")),
                    phase_b_current=_fn(rec.get("amp_l2")),
                    phase_c_current=_fn(rec.get("amp_l3")),
                    voltage_l1_l2=_fn(rec.get("v_l12")),
                    voltage_l1_l3=_fn(rec.get("v_l13")),
                    voltage_l3_l2=_fn(rec.get("v_l32")),
                    voltage_l1_n=v1n,
                    voltage_l2_n=v2n,
                    voltage_l3_n=v3n,
                    neutral_warning=bool(n_warn),
                    voltage_l_e=_fn(rec.get("v_le")),
                    voltage_n_e=_fn(rec.get("v_ne")),
                    earth_resistance_ohm=_fn(rec.get("earth_ohm")),
                    bolt_l1_ok=(bolts.get("l1") is not False),
                    bolt_l2_ok=(bolts.get("l2") is not False),
                    bolt_l3_ok=(bolts.get("l3") is not False),
                    bolt_n_ok=(bolts.get("n") is not False),
                    bolt_pe_ok=(bolts.get("pe") is not False),
                    photo_ids=pids,
                    threshold_snapshot={},
                    maintenance_notes=f"[{rec.get('month_label', '')}] {rec.get('notes', '')}".strip() or None,
                    approval_status="approved" if actor.role == "admin" else "pending",
                )
                db.add(db_rec)
                db.commit()
            except Exception:
                db.rollback()
                panel = db.query(ElectricalPanel).filter_by(panel_code=str(pcode).strip()).first()

        ser = _serialize_panel(panel)
        ser["is_archived"] = bool((panel.stage_photos or {}).get("is_archived", False))
        return (jsonify({"ok": True, "panel": ser}), 200)

    # 2. Close bypass & handle granular Card-4 mutations on POST /api/panels/<panel_code>/card-record (V5)
    if method == "POST" and path.startswith("/api/panels/") and path.endswith("/card-record"):
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        pcode = (request.view_args or {}).get("panel_code")
        panel = db.query(ElectricalPanel).filter_by(panel_code=pcode).first() if pcode else None
        if panel is None:
            return None
        tp = _rbac_panel_dict_v4(panel)
        payload = request.get_json(silent=True) or {}
        rtype = str(payload.get("record_type") or "").strip().lower()
        if rtype == "inspection":
            ok1, reason = _auth_act(actor, "inspect_panel", target_panel=tp)
            ok2, _ = _auth_act(actor, "submit_readings", target_panel=tp)
            ok = ok1 or ok2
        elif rtype == "maintenance":
            ok, reason = _auth_act(actor, "perform_maintenance", target_panel=tp)
        elif rtype == "fault":
            ok, reason = _auth_act(actor, "report_fault", target_panel=tp)
        elif rtype in ("extra_photo", "panel_photos", "feeder_step_photos"):
            ok, reason = _auth_act(actor, "photograph_panel", target_panel=tp)
        else:
            ok, reason = _auth_act(actor, "add_note", target_panel=tp)
        if not ok:
            err_code = "outside_access_scope" if reason == "outside_access_scope" else (
                "visitor_read_only" if actor.role == "visitor" else "permission_denied"
            )
            return (jsonify({"error": err_code, "record_type": rtype}), 403)

        op_mode = str(payload.get("op") or "").strip().lower()
        if op_mode in ("add", "edit", "delete") or rtype in ("note", "extra_photo", "panel_photos", "feeder_step_photos"):
            from sqlalchemy.orm.attributes import flag_modified
            from app.services.operations import _serialize_panel
            item = payload.get("item") if isinstance(payload.get("item"), dict) else {}
            edit_idx = payload.get("edit_index", -1)
            sp = dict(panel.stage_photos or {})

            if rtype == "feeder_step_photos":
                def _clean_step_phs(raw_arr):
                    out_p = []
                    if isinstance(raw_arr, list):
                        for _el in raw_arr:
                            if isinstance(_el, dict):
                                _mid = str(_el.get("media_id") or _el.get("photo_id") or "").strip()
                                _inl = str(_el.get("inline_src") or "").strip()
                                _nt = str(_el.get("note") if _el.get("note") is not None else (_el.get("description") or "")).strip()
                                if _mid or _inl:
                                    out_p.append({"media_id": _mid, "inline_src": _inl, "note": _nt, "description": _nt})
                    return out_p

                p_idx = item.get("path_idx")
                s_idx = item.get("step_idx")
                new_phs = _clean_step_phs(item.get("photos"))
                # === JADE_V150_FEEDER_STEP_SAVE_START ===
                _step_key_v150 = str(item.get('step_key') or '').strip()
                if _step_key_v150:
                    _kmap_v150 = dict(sp.get('step_photos_by_key_v150') or {})
                    _kmap_v150[_step_key_v150] = new_phs
                    if _step_key_v150.startswith('breaker:'):
                        _kmap_v150['breaker:primary'] = new_phs
                    sp['step_photos_by_key_v150'] = _kmap_v150
                if isinstance(item.get('full_feeding_paths'), list) and item.get('full_feeding_paths'):
                    sp['feeding_paths'] = item.get('full_feeding_paths')
                # === JADE_V150_FEEDER_STEP_SAVE_END ===
                paths_list = list(sp.get("feeding_paths") or sp.get("paths") or [])
                if not paths_list and isinstance(panel.feeder_photo_table, list) and panel.feeder_photo_table:
                    paths_list = [{
                        "name": "المسار رقم 1",
                        "role": "main",
                        "role_label": "المسار الرئيسي",
                        "note": "",
                        "steps": [
                            {
                                "step_order": i + 1,
                                "element_type": r.get("element_type") or "other",
                                "title": r.get("title") or r.get("label") or f"خطوة {i + 1}",
                                "code": r.get("code") or "",
                                "description": r.get("description") or "",
                                "media_id": r.get("media_id") or r.get("photo_id") or "",
                                "inline_src": "",
                                "photos": _clean_step_phs(r.get("photos")) or (
                                    [{"media_id": str(r.get("media_id") or r.get("photo_id")), "inline_src": "", "note": "", "description": ""}]
                                    if (r.get("media_id") or r.get("photo_id")) else []
                                ),
                            }
                            for i, r in enumerate(panel.feeder_photo_table) if isinstance(r, dict)
                        ],
                    }]
                if not isinstance(p_idx, int) or not (0 <= p_idx < len(paths_list)):
                    return (jsonify({"error": "invalid_path_index"}), 400)
                target_path = dict(paths_list[p_idx] or {})
                steps_list = list(target_path.get("steps") or [])
                if not isinstance(s_idx, int) or not (0 <= s_idx < len(steps_list)):
                    return (jsonify({"error": "invalid_step_index"}), 400)
                target_step = dict(steps_list[s_idx] or {})
                target_step["photos"] = new_phs
                p0 = new_phs[0] if new_phs else {}
                target_step["media_id"] = p0.get("media_id", "")
                target_step["inline_src"] = p0.get("inline_src", "")
                steps_list[s_idx] = target_step
                target_path["steps"] = steps_list
                paths_list[p_idx] = target_path
                sp["feeding_paths"] = paths_list
                sp["paths"] = paths_list
                panel.stage_photos = sp
                flag_modified(panel, "stage_photos")

                # Keep feeder_photo_table synchronized
                flat_tbl = []
                for _pi, _fp in enumerate(paths_list):
                    for _si, _st in enumerate((_fp or {}).get("steps") or []):
                        _phs = _clean_step_phs(_st.get("photos"))
                        _first_mid = (_phs[0]["media_id"] if _phs else str(_st.get("media_id") or ""))
                        flat_tbl.append({
                            "path_index": _pi + 1,
                            "path_role": (_fp or {}).get("role") or "main",
                            "step_order": _si + 1,
                            "element_type": _st.get("element_type") or "other",
                            "label": f"{(_fp or {}).get('name') or ('المسار رقم ' + str(_pi + 1))} - {_st.get('title') or ''}",
                            "title": _st.get("title") or "",
                            "code": _st.get("code") or "",
                            "description": _st.get("description") or "",
                            "photo_id": _first_mid,
                            "media_id": _first_mid,
                            "photos": _phs,
                        })
                panel.feeder_photo_table = flat_tbl
                flag_modified(panel, "feeder_photo_table")
                # JADE_V76: Keep approved panel active for all users while logging a pending ChangeRequest for Admin review
                if actor.role != "admin":
                    try:
                        import uuid as _cr_uuid
                        db.add(ChangeRequest(
                            id=str(_cr_uuid.uuid4()),
                            target_type="panel",
                            target_record_id=panel.id,
                            requested_by_user_id=actor.user_id,
                            reason=f"تحديث مسار التغذية/الربط للوحة {panel.panel_code}",
                            proposed_changes={"card": "feeder_paths", "panel_code": panel.panel_code},
                            status="pending",
                        ))
                    except Exception:
                        pass
                db.commit()
                return (jsonify({"ok": True, "record_type": rtype, "panel": _serialize_panel(panel)}), 200)

            if rtype == "panel_photos":
                def _clean_photo_arr(raw_arr):
                    cleaned = []
                    if isinstance(raw_arr, list):
                        for _el in raw_arr:
                            if isinstance(_el, dict):
                                _mid = str(_el.get("media_id") or "").strip()
                                _inl = str(_el.get("inline_src") or "").strip()
                                _nt = str(_el.get("note") if _el.get("note") is not None else (_el.get("description") or "")).strip()
                                if _mid or _inl:
                                    cleaned.append({"media_id": _mid, "inline_src": _inl, "note": _nt, "description": _nt})
                    return cleaned

                if item.get("op_sub") == "append_slot" and item.get("slot") in ("exterior", "interior"):
                    sl = str(item["slot"])
                    lk = f"{sl}_photos"
                    cur_list = _clean_photo_arr(sp.get(lk))
                    if not cur_list and isinstance(sp.get(sl), dict):
                        cur_list = _clean_photo_arr([sp.get(sl)])
                    _nt = str(item.get("note") if item.get("note") is not None else (item.get("description") or "")).strip()
                    _entry = {
                        "media_id": str(item.get("media_id") or "").strip(),
                        "inline_src": str(item.get("inline_src") or "").strip(),
                        "note": _nt,
                        "description": _nt,
                    }
                    if _entry["media_id"] or _entry["inline_src"]:
                        cur_list.append(_entry)
                    sp[lk] = cur_list
                    sp[sl] = cur_list[0] if cur_list else {"media_id": "", "inline_src": "", "note": "", "description": ""}
                elif "exterior_photos" in item or "interior_photos" in item:
                    for sl in ("exterior", "interior"):
                        lk = f"{sl}_photos"
                        if lk in item:
                            arr = _clean_photo_arr(item.get(lk))
                            sp[lk] = arr
                            sp[sl] = arr[0] if arr else {"media_id": "", "inline_src": "", "note": "", "description": ""}
                elif "slot" in item:
                    sl = str(item.get("slot") or "").strip()
                    if sl in ("exterior", "interior", "schematic"):
                        _nt = str(item.get("note") if item.get("note") is not None else (item.get("description") or "")).strip()
                        sp[sl] = {
                            "media_id": str(item.get("media_id") or ""),
                            "inline_src": str(item.get("inline_src") or ""),
                            "note": _nt,
                            "description": _nt,
                        }
                else:
                    for sl in ("exterior", "interior", "schematic"):
                        if isinstance(item.get(sl), dict):
                            _nt = str(item[sl].get("note") if item[sl].get("note") is not None else (item[sl].get("description") or "")).strip()
                            sp[sl] = {
                                "media_id": str(item[sl].get("media_id") or ""),
                                "inline_src": str(item[sl].get("inline_src") or ""),
                                "note": _nt,
                                "description": _nt,
                            }
                panel.stage_photos = sp
                flag_modified(panel, "stage_photos")
                if actor.role != "admin":
                    try:
                        import uuid as _cr_uuid2
                        db.add(ChangeRequest(
                            id=str(_cr_uuid2.uuid4()),
                            target_type="panel",
                            target_record_id=panel.id,
                            requested_by_user_id=actor.user_id,
                            reason=f"تحديث صور اللوحة {panel.panel_code}",
                            proposed_changes={"card": "panel_photos", "panel_code": panel.panel_code},
                            status="pending",
                        ))
                    except Exception:
                        pass
                db.commit()
                return (jsonify({"ok": True, "record_type": rtype, "panel": _serialize_panel(panel)}), 200)

            key_map = {
                "maintenance": "card_maintenance",
                "fault": "card_reports",
                "note": "card_notes",
                "extra_photo": "extra_gallery",
            }
            sp_key = key_map.get(rtype)
            if sp_key:
                from app.models.accounts import User as _CardUsr
                _u_obj = db.get(_CardUsr, actor.user_id)
                _actor_uname = (getattr(_u_obj, "username", None) or actor.username or "").strip()
                _actor_dname = (getattr(_u_obj, "display_name", None) or _actor_uname or "مستخدم").strip()

                def _is_strict_author(rec_dict):
                    # التعديل حصري لصاحب السجل نفسه فقط (حتى الأدمن لا يعدل سجل حساب آخر)
                    if not isinstance(rec_dict, dict):
                        return False
                    owner_id = str(rec_dict.get("recorded_by_user_id") or "").strip()
                    owner_un = str(rec_dict.get("recorded_by_username") or "").strip().lower()
                    if owner_id:
                        return owner_id == str(actor.user_id)
                    if owner_un and _actor_uname:
                        return owner_un == _actor_uname.lower()
                    return False

                def _can_delete_rec(rec_dict):
                    # الحذف متاح للأدمن أو لصاحب السجل نفسه فقط
                    return actor.role == "admin" or _is_strict_author(rec_dict)

                arr = list(sp.get(sp_key) or [])
                if op_mode == "delete":
                    if not (isinstance(edit_idx, int) and 0 <= edit_idx < len(arr)):
                        return (jsonify({"error": "invalid_record_index"}), 400)
                    if not _can_delete_rec(arr[edit_idx]):
                        return (jsonify({"error": "not_record_owner", "message": "لا يمكن حذف السجل إلا بواسطة صاحبه أو الأدمن"}), 403)
                    arr.pop(edit_idx)
                elif op_mode == "edit" and isinstance(edit_idx, int) and 0 <= edit_idx < len(arr):
                    prev_rec = arr[edit_idx] if isinstance(arr[edit_idx], dict) else {}
                    if not _is_strict_author(prev_rec):
                        return (jsonify({"error": "not_record_owner", "message": "لا يمكن تعديل السجل إلا بواسطة الحساب الذي قام به"}), 403)
                    item["recorded_by_user_id"] = prev_rec.get("recorded_by_user_id") or actor.user_id
                    item["recorded_by_username"] = prev_rec.get("recorded_by_username") or _actor_uname
                    item["recorded_by_name"] = prev_rec.get("recorded_by_name") or _actor_dname
                    item["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M")
                    arr[edit_idx] = item
                else:
                    item["recorded_by_user_id"] = actor.user_id
                    item["recorded_by_username"] = _actor_uname
                    item["recorded_by_name"] = _actor_dname
                    arr.insert(0, item)
                sp[sp_key] = arr
                panel.stage_photos = sp
                flag_modified(panel, "stage_photos")
                if actor.role != "admin" and rtype in ("note", "extra_photo"):
                    try:
                        import uuid as _cr_uuid3
                        _lbl_ar = "ملاحظة فنية" if rtype == "note" else "صورة إضافية"
                        db.add(ChangeRequest(
                            id=str(_cr_uuid3.uuid4()),
                            target_type="panel",
                            target_record_id=panel.id,
                            requested_by_user_id=actor.user_id,
                            reason=f"إضافة {_lbl_ar} على اللوحة {panel.panel_code}",
                            proposed_changes={"card": rtype, "panel_code": panel.panel_code},
                            status="pending",
                        ))
                    except Exception:
                        pass
                db.commit()
                if op_mode in ("", "add") and rtype in ("maintenance", "fault"):
                    # Let original route also insert PreventiveMaintenanceRecord / FaultReport if op was not edit/delete,
                    # or return serialized panel directly after best-effort relational record insert:
                    try:
                        import uuid as _u
                        from app.models.operations_extended import PreventiveMaintenanceRecord, FaultReport
                        appr = "approved" if actor.role == "admin" else "pending"
                        appr_by = actor.user_id if actor.role == "admin" else None
                        if rtype == "maintenance":
                            db.add(PreventiveMaintenanceRecord(
                                id=str(_u.uuid4()),
                                panel_id=panel.id,
                                submitted_by_user_id=actor.user_id,
                                schedule_type="monthly",
                                overall_level="normal",
                                notes=str(item.get("details") or item.get("title") or ""),
                                approval_status=appr,
                                approved_by_user_id=appr_by,
                            ))
                        elif rtype == "fault":
                            sev_raw = str(item.get("sub_type") or "medium").lower()
                            sev = "high" if ("عاجل" in sev_raw or "high" in sev_raw or "critical" in sev_raw) else "medium"
                            db.add(FaultReport(
                                id=str(_u.uuid4()),
                                panel_id=panel.id,
                                reported_by_user_id=actor.user_id,
                                title=str(item.get("title") or "بلاغ عطل")[:200],
                                description=str(item.get("details") or ""),
                                severity=sev,
                                urgent_active=(sev == "high"),
                                resolution_status="open",
                                approval_status=appr,
                                approved_by_user_id=appr_by,
                            ))
                        db.commit()
                    except Exception:
                        db.rollback()
                        panel = db.query(ElectricalPanel).filter_by(panel_code=pcode).first()
                return (jsonify({"ok": True, "record_type": rtype, "panel": _serialize_panel(panel)}), 200)
        return None

    # 3. Close bypass on POST /api/media/upload
    if method == "POST" and path == "/api/media/upload":
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        if actor.role != "admin":
            if actor.role == "visitor":
                return (jsonify({"error": "visitor_read_only"}), 403)
            upload_perms = {
                "photograph_panel",
                "add_panel",
                "create_panel",
                "edit_all_panels",
                "manage_tr_paths",
                "create_inspection",
                "edit_inspection",
                "inspect_panel",
                "submit_readings",
                "perform_maintenance",
                "report_fault",
            }
            if not (actor.permissions & upload_perms):
                return (jsonify({"error": "permission_denied", "required_permission": "photograph_panel"}), 403)
            if not _rbac_actor_has_any_scope_v4(actor):
                return (jsonify({"error": "outside_access_scope"}), 403)
            ent_id = ""
            if request.mimetype and "multipart/form-data" in request.mimetype:
                ent_id = str(request.form.get("entity_id") or "").strip()
            else:
                body = request.get_json(silent=True) or {}
                ent_id = str(body.get("entity_id") or "").strip()
            if ent_id:
                panel = (
                    db.query(ElectricalPanel).filter_by(panel_code=ent_id).first()
                    or db.query(ElectricalPanel).filter_by(id=ent_id).first()
                )
                if panel is not None:
                    tp = _rbac_panel_dict_v4(panel)
                    if not actor.scope.allows_panel(
                        panel_id=tp["panel_id"],
                        department=tp["department"],
                        floor=tp["floor"],
                        hall=tp["hall"],
                        warehouse=tp["warehouse"],
                        transformer_number=tp["transformer_number"],
                    ):
                        return (jsonify({"error": "outside_access_scope"}), 403)
        return None

    # 4. Isolate Transformer Network diagram endpoint GET /api/transformers/<room>/network
    if method == "GET" and path.startswith("/api/transformers/") and path.endswith("/network"):
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        if actor.role != "admin" and not actor.scope.all_factory:
            if not _rbac_actor_has_any_scope_v4(actor):
                return (jsonify({"error": "outside_access_scope"}), 403)
            trs = getattr(actor.scope, "transformers", frozenset())
            room_val = str((request.view_args or {}).get("room_number") or "").strip()
            if trs and room_val not in trs:
                return (jsonify({"error": "outside_access_scope"}), 403)
        return None

    return None


@api_bp.after_request
def _jade_enrich_auth_me_scope_v4(response):
    if (request.path or "") == "/api/auth/me":  # _v37_skip_me
        return response
    import json as _json

    try:
        if request.path == "/api/auth/me" and response.status_code == 200 and response.is_json:
            data = response.get_json(silent=True)
            if isinstance(data, dict) and isinstance(data.get("scope"), dict):
                if "transformers" not in data["scope"]:
                    db = _db()
                    actor, err = _actor(db, allow_must_change=True)
                    if actor is not None:
                        data["scope"]["transformers"] = sorted(
                            getattr(actor.scope, "transformers", frozenset())
                        )
                        try:
                            from pathlib import Path as _Path
                            from app.models.accounts import User as _User
                            u_obj = db.query(_User).filter_by(id=actor.user_id).first()
                            if u_obj is not None:
                                fn = getattr(u_obj, "full_name", None) or u_obj.username
                                data["full_name"] = fn
                                data["display_name"] = fn
                            prof_file = _Path(current_app.instance_path) / "user_profiles.json"
                            if prof_file.exists():
                                prof_map = _json.loads(prof_file.read_text(encoding="utf-8"))
                                ent = prof_map.get(str(actor.user_id)) if isinstance(prof_map, dict) else None
                                if isinstance(ent, dict):
                                    if ent.get("recovery_email"):
                                        data["recovery_email"] = ent["recovery_email"]
                                    elif u_obj is not None and getattr(u_obj, "recovery_email", None):
                                        data["recovery_email"] = getattr(u_obj, "recovery_email")
                                    if ent.get("avatar_data_url"):
                                        data["avatar_data_url"] = ent["avatar_data_url"]
                                    if data.get("role") == "technician" and bool(ent.get("is_supervisor")):
                                        data["is_supervisor"] = True
                                        data["job_title_ar"] = "مشرف"
                        except Exception:
                            pass
                        response.set_data(_json.dumps(data))
    except Exception:
        pass
    return response


# === JADE_USER_PROFILE_ROUTES_V35 ===
def _instance_dir_v37() -> Path | None:
    try:
        return Path(current_app.instance_path)
    except Exception:
        return None


def _enrich_auth_me_v35(resp_tuple):
    return resp_tuple


@api_bp.after_request
def _jade_enrich_auth_me_after_v37(response):
    try:
        if (request.path or "") == "/api/auth/me" and response.status_code == 200:
            import json as _json_v37
            from app.services.user_profiles import get_user_profile_extras
            data = response.get_json(silent=True)
            if isinstance(data, dict) and data.get("user_id"):
                db = _db()
                user = db.get(User, data["user_id"])
                if user is not None:
                    extras = get_user_profile_extras(
                        _uploads_dir(),
                        db,
                        user,
                        instance_dir=_instance_dir_v37(),
                    )
                    data.update(extras)
                    response.set_data(_json_v37.dumps(data, ensure_ascii=False))
                    response.mimetype = "application/json"
    except Exception:
        pass
    return response


@api_bp.route("/auth/profile", methods=["GET", "POST", "PUT", "PATCH"])
def manage_own_user_profile_v35():
    from app.services.user_profiles import get_user_profile_extras, update_user_profile
    db = _db()
    actor, err = _actor(db, allow_must_change=True)
    if err:
        return err
    user = db.get(User, actor.user_id)
    if user is None:
        return (jsonify({"error": "unauthenticated"}), 401)
    if request.method == "GET":
        extras = get_user_profile_extras(_uploads_dir(), db, user, instance_dir=_instance_dir_v37())
        return (
            jsonify({
                "ok": True,
                "id": user.id,
                "user_id": user.id,
                "username": user.username,
                "role": actor.role,
                **extras,
            }),
            200,
        )
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        payload = request.form.to_dict() if request.form else {}
    _ok, code, body = update_user_profile(
        _uploads_dir(),
        db,
        user,
        payload,
        files=request.files,
        instance_dir=_instance_dir_v37(),
    )
    return (jsonify(body), code)


@api_bp.get("/auth/avatar/<user_id>")
def serve_user_avatar_v35(user_id: str):
    from app.services.user_profiles import resolve_avatar_file
    av_path = resolve_avatar_file(_uploads_dir(), user_id)
    if av_path is None:
        return (jsonify({"error": "avatar_not_found"}), 404)
    return Response(
        av_path.read_bytes(),
        status=200,
        mimetype="image/webp",
        headers={"Cache-Control": "public, max-age=86400"},
    )


# === JADE_TR_DIAGRAM_ROUTES_V38 ===
@api_bp.route("/transformers/<int:tr_num>/diagram", methods=["GET", "POST", "PUT", "PATCH"])
def manage_transformer_diagram_v38(tr_num: int):
    from app.services import tr_diagrams as _trd
    from app.services.feeder_tree_link_v65 import _make_admin_proxy, can_actor_manage_tr_tree
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    is_admin_actor = (getattr(actor, "role", "") == "admin")
    can_tree, reason, st_code = can_actor_manage_tr_tree(db, actor, tr_num)
    if request.method == "GET":
        _ok, code, body = _trd.build_transformer_diagram_payload(_uploads_dir(), db, actor, tr_num)
        if isinstance(body, dict) and code == 200:
            has_create_pnl, _ = authorize_action(actor, "create_panel", target_panel={"transformer_number": tr_num})
            body["can_edit_diagram"] = bool(can_tree)
            body["can_add_panel"] = bool(can_tree or has_create_pnl)
            body["can_manage_tree"] = bool(can_tree)
        return (jsonify(body), code)

    if not can_tree:
        return (jsonify({"ok": False, "error": reason}), st_code)

    payload = request.get_json(silent=True) or {}
    # Preserve out-of-scope nodes in tr_<N>.json if a partial-scope technician edits layout
    prev_doc = _trd.load_saved_tr_layout(_uploads_dir(), tr_num)
    prev_nodes = dict(prev_doc.get("nodes") or {}) if isinstance(prev_doc.get("nodes"), dict) else {}
    _vis_ok, _vis_code, vis_body = _trd.build_transformer_diagram_payload(_uploads_dir(), db, actor, tr_num)
    vis_codes = {str(n.get("panel_code") or "").strip() for n in (vis_body.get("nodes") or []) if isinstance(n, dict)}

    eff_actor = actor if getattr(actor, "role", "") == "admin" else _make_admin_proxy(actor)
    _ok, code, body = _trd.save_transformer_diagram_layout(_uploads_dir(), db, eff_actor, tr_num, payload)

    if getattr(actor, "role", "") != "admin" and code < 400:
        cur_doc = _trd.load_saved_tr_layout(_uploads_dir(), tr_num)
        cur_nodes = dict(cur_doc.get("nodes") or {}) if isinstance(cur_doc.get("nodes"), dict) else {}
        restored = False
        for k, v in prev_nodes.items():
            if k not in vis_codes and k not in cur_nodes:
                cur_nodes[k] = v
                restored = True
        if restored:
            cur_doc["nodes"] = cur_nodes
            _trd._save_tr_layout_file(_uploads_dir(), tr_num, cur_doc)
        _ok2, code2, scoped_body = _trd.build_transformer_diagram_payload(_uploads_dir(), db, actor, tr_num)
        if isinstance(scoped_body, dict) and code2 == 200:
            body = scoped_body
    if isinstance(body, dict) and code < 400:
        body["can_edit_diagram"] = True
        body["can_add_panel"] = True
        body["can_manage_tree"] = True
    return (jsonify(body), code)


@api_bp.post("/transformers/<int:tr_num>/diagram/add-box")
def add_transformer_diagram_box_v41(tr_num: int):
    from app.services import tr_diagrams as _trd
    from app.services.feeder_tree_link_v65 import _make_admin_proxy, can_actor_manage_tr_tree
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    can_tree, reason, st_code = can_actor_manage_tr_tree(db, actor, tr_num)
    if not can_tree:
        return (jsonify({"ok": False, "error": reason}), st_code)
    payload = request.get_json(silent=True) or {}
    eff_actor = actor if getattr(actor, "role", "") == "admin" else _make_admin_proxy(actor)
    _ok, code, body = _trd.add_box_or_attach_panel_to_tr(_uploads_dir(), db, eff_actor, tr_num, payload)
    if getattr(actor, "role", "") != "admin" and code < 400:
        _ok2, code2, scoped_body = _trd.build_transformer_diagram_payload(_uploads_dir(), db, actor, tr_num)
        if isinstance(scoped_body, dict) and code2 == 200 and isinstance(body, dict):
            body["nodes"] = scoped_body.get("nodes", body.get("nodes", []))
            body["attachable_panels"] = scoped_body.get("attachable_panels", body.get("attachable_panels", []))
    if isinstance(body, dict) and code < 400:
        body["can_edit_diagram"] = True
        body["can_add_panel"] = True
        body["can_manage_tree"] = True
    return (jsonify(body), code)


@api_bp.delete("/transformers/<int:tr_num>/diagram/box/<box_id>")
def delete_transformer_diagram_box_v41(tr_num: int, box_id: str):
    from app.models.panels import ElectricalPanel
    from app.services import tr_diagrams as _trd
    from app.services.feeder_tree_link_v65 import _make_admin_proxy, can_actor_manage_tr_tree
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    can_tree, reason, st_code = can_actor_manage_tr_tree(db, actor, tr_num)
    if not can_tree:
        return (jsonify({"ok": False, "error": reason}), st_code)

    target_raw = (request.args.get("target_id") or box_id or "").strip()
    clean_code = target_raw
    for pref in ("panel:", "pnl:", "node:"):
        if clean_code.lower().startswith(pref):
            clean_code = clean_code[len(pref):].strip()
    if not can_tree and getattr(actor, "role", "") != "admin" and (request.args.get("node_kind") or "").lower() != "custom":
        ep = db.query(ElectricalPanel).filter(
            (ElectricalPanel.panel_code == clean_code) | (ElectricalPanel.id == clean_code)
        ).first()
        if ep is not None:
            can_ep, ep_reason, ep_code = can_actor_manage_tr_tree(db, actor, tr_num, panel_obj=ep)
            if not can_ep:
                return (jsonify({"ok": False, "error": ep_reason}), ep_code)

    eff_actor = actor if getattr(actor, "role", "") == "admin" else _make_admin_proxy(actor)
    _ok, code, body = _trd.delete_custom_box_from_tr(_uploads_dir(), db, eff_actor, tr_num, box_id)
    if getattr(actor, "role", "") != "admin" and code < 400 and isinstance(body, dict):
        _ok2, code2, scoped_body = _trd.build_transformer_diagram_payload(_uploads_dir(), db, actor, tr_num)
        if isinstance(scoped_body, dict) and code2 == 200:
            body["nodes"] = scoped_body.get("nodes", body.get("nodes", []))
            body["attachable_panels"] = scoped_body.get("attachable_panels", body.get("attachable_panels", []))
    if isinstance(body, dict) and code < 400:
        body["can_edit_diagram"] = True
        body["can_add_panel"] = True
        body["can_manage_tree"] = True
    return (jsonify(body), code)

# === JADE_SYS_MAINT_V53_ROUTES_START ===
from app.services.system_maintenance_v53 import register_v53_maintenance_routes as _reg_v53_maint
_reg_v53_maint(api_bp, _db, _actor, _scan_orphan_uploads)
# === JADE_SYS_MAINT_V53_ROUTES_END ===

# === JADE_EMAIL_RECOVERY_V54_ROUTES_START ===
from app.services.email_recovery_v54 import register_v54_email_recovery_routes as _reg_v54_email_rec
_reg_v54_email_rec(api_bp, _db, _actor, _ip)
# === JADE_EMAIL_RECOVERY_V54_ROUTES_END ===

# === JADE_PANEL_LOOKUPS_V57_ROUTES_START ===
from app.services.panel_lookups_v57 import register_v57_lookup_routes as _reg_v57_lookups
_reg_v57_lookups(api_bp)
# === JADE_PANEL_LOOKUPS_V57_ROUTES_END ===

# === JADE_TR_BUSBAR_V58_ROUTES_START ===
from app.services.tr_busbar_v58 import register_v58_tr_busbar_routes as _reg_v58_tr_bus
_reg_v58_tr_bus(api_bp, _db, _actor)
# === JADE_TR_BUSBAR_V58_ROUTES_END ===

@api_bp.after_request
def _jade_sync_qr_value_on_panel_patch(response):
    try:
        if request.method in ("PATCH", "PUT") and (request.path or "").startswith("/api/panels/") and response.status_code == 200:
            db = _db()
            from app.models.panels import ElectricalPanel
            dirty = False
            for ep in db.query(ElectricalPanel).all():
                expected_qr = f"JADE-QR:{ep.panel_code}"
                if ep.panel_code and ep.qr_code_value != expected_qr:
                    ep.qr_code_value = expected_qr
                    dirty = True
            if dirty:
                db.commit()
    except Exception:
        pass
    return response

# === JADE_FEEDER_TREE_V65_ROUTES_START ===
from app.services.feeder_tree_link_v65 import register_v65_feeder_tree_routes as _reg_v65_feeder_tree
_reg_v65_feeder_tree(api_bp, _db, _actor, _uploads_dir)
# === JADE_FEEDER_TREE_V65_ROUTES_END ===


# === JADE_V70_TR_EDITING_LIVE_STATUS ===
import time as _jade_v70_time
_JADE_TR_EDIT_LOCKS_V70: dict[int, dict] = {}
_JADE_TR_EDIT_TTL_SEC = 45.0

def _jade_v70_prune_locks() -> dict[str, dict]:
    now_ts = _jade_v70_time.time()
    expired = [k for k, v in _JADE_TR_EDIT_LOCKS_V70.items() if now_ts - float(v.get("ts", 0)) > _JADE_TR_EDIT_TTL_SEC]
    for k in expired:
        _JADE_TR_EDIT_LOCKS_V70.pop(k, None)
    return {
        str(k): {
            "tr_num": int(k),
            "user_id": v.get("user_id", ""),
            "display_name": v.get("display_name", ""),
            "role": v.get("role", ""),
            "action": v.get("action", "editing"),
            "updated_at_ts": v.get("ts", now_ts),
        }
        for k, v in _JADE_TR_EDIT_LOCKS_V70.items()
    }

@api_bp.get("/transformers/editing-status")
def get_tr_editing_status_v70():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    up_dir = _uploads_dir()
    versions = {}
    for n in range(1, 7):
        fp = up_dir / "tr_diagrams" / f"tr_{n}.json"
        versions[str(n)] = round(fp.stat().st_mtime, 3) if fp.is_file() else 0
    return (jsonify({
        "ok": True,
        "viewer_user_id": actor.user_id,
        "active_locks": _jade_v70_prune_locks(),
        "diagram_versions": versions,
    }), 200)

@api_bp.post("/transformers/<int:tr_num>/editing-status")
def set_tr_editing_status_v70(tr_num: int):
    if not (1 <= int(tr_num) <= 6):
        return (jsonify({"error": "invalid_tr_num"}), 400)
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    from app.services.feeder_tree_link_v65 import can_actor_manage_tr_tree as _can_tr_v81
    _ok_tr_lock, _rsn_lock, _code_lock = _can_tr_v81(db, actor, tr_num)
    if not _ok_tr_lock:
        return (jsonify({"error": _rsn_lock}), _code_lock)

    body = request.get_json(silent=True) or {}
    is_active = bool(body.get("active", False))
    action_lbl = str(body.get("action") or "editing").strip()[:40]

    from app.models.accounts import User as _User
    u_obj = db.get(_User, actor.user_id)
    disp = (getattr(u_obj, "display_name", None) or getattr(u_obj, "username", None) or "Admin").strip()

    if is_active:
        _JADE_TR_EDIT_LOCKS_V70[int(tr_num)] = {
            "user_id": actor.user_id,
            "display_name": disp,
            "role": actor.role,
            "action": action_lbl,
            "ts": _jade_v70_time.time(),
        }
    else:
        cur_lk = _JADE_TR_EDIT_LOCKS_V70.get(int(tr_num))
        if cur_lk and cur_lk.get("user_id") == actor.user_id:
            _JADE_TR_EDIT_LOCKS_V70.pop(int(tr_num), None)

    return (jsonify({
        "ok": True,
        "active_locks": _jade_v70_prune_locks(),
    }), 200)


# === JADE_V76_LIVE_ADMIN_APPROVALS_SUMMARY ===
@api_bp.get("/approvals/live-summary")
def get_live_approvals_summary_v76():
    db = _db()
    actor, err = _actor(db)
    if err:
        return err
    if actor.role != "admin":
        return (jsonify({"ok": True, "is_admin": False, "total_pending": 0, "items": []}), 200)

    from app.models.accounts import User as _Usr
    users_map = {}
    for u in db.scalars(select(_Usr)).all():
        users_map[u.id] = (getattr(u, "display_name", None) or getattr(u, "username", None) or "فني").strip()
    p_codes = {p.id: p.panel_code for p in db.scalars(select(ElectricalPanel)).all()}

    insp = db.scalars(select(InspectionRecord).where(InspectionRecord.approval_status == "pending")).all()
    pms = db.scalars(select(PreventiveMaintenanceRecord).where(PreventiveMaintenanceRecord.approval_status == "pending")).all()
    flts = db.scalars(select(FaultReport).where(FaultReport.approval_status == "pending")).all()
    pnls = db.scalars(select(ElectricalPanel).where(ElectricalPanel.approval_status == "pending")).all()
    crs = db.scalars(select(ChangeRequest).where(ChangeRequest.status == "pending")).all()

    items = []
    for x in insp:
        who = users_map.get(getattr(x, "inspector_user_id", "") or getattr(x, "submitted_by_user_id", ""), "فني")
        items.append({"type": "inspection", "id": x.id, "panel_code": p_codes.get(x.panel_id, ""), "by": who, "summary": f"فحص لوحة ({p_codes.get(x.panel_id, '-')}) بواسطة {who}"})
    for x in pms:
        who = users_map.get(getattr(x, "performed_by_user_id", "") or getattr(x, "submitted_by_user_id", ""), "فني")
        items.append({"type": "maintenance", "id": x.id, "panel_code": p_codes.get(x.panel_id, ""), "by": who, "summary": f"صيانة وقائية ({p_codes.get(x.panel_id, '-')}) بواسطة {who}"})
    for x in flts:
        who = users_map.get(getattr(x, "reported_by_user_id", ""), "فني")
        items.append({"type": "fault", "id": x.id, "panel_code": p_codes.get(x.panel_id, ""), "by": who, "summary": f"بلاغ عطل: {x.title} ({p_codes.get(x.panel_id, '-')}) بواسطة {who}"})
    for x in pnls:
        who = users_map.get(getattr(x, "created_by_user_id", ""), "فني")
        items.append({"type": "panel", "id": x.id, "panel_code": x.panel_code, "by": who, "summary": f"لوحة جديدة ({x.panel_code}) بواسطة {who}"})
    for x in crs:
        who = users_map.get(getattr(x, "requested_by_user_id", ""), "فني")
        items.append({"type": "change_request", "id": x.id, "panel_code": p_codes.get(x.target_record_id, ""), "by": who, "summary": f"{x.reason} — بواسطة {who}"})

    sig = "|".join(f"{it['type']}:{it['id']}" for it in items)
    return (jsonify({
        "ok": True,
        "is_admin": True,
        "total_pending": len(items),
        "signature": sig,
        "items": items[:30],
    }), 200)


# === JADE_PANEL_HIERARCHY_V86_ROUTES_START ===
from app.services.panel_hierarchy_v86 import register_v86_panel_hierarchy_routes as _reg_v86_panel_hierarchy
_reg_v86_panel_hierarchy(api_bp, _db, _actor, _uploads_dir)
# === JADE_PANEL_HIERARCHY_V86_ROUTES_END ===
