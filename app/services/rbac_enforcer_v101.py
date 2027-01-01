"""JADE v101 — Complete Backend RBAC Synchronization Across All 8 Permissions & 3 Account Types.

Aligns every API route and permission alias with the 8 operational permissions:
  1. manage_tr_paths    (1. إضافة أو تعديل أو حذف مسارات المحولات)
  2. create_panel       (2. إنشاء لوحة جديدة)
  3. edit_all_panels    (3. تعديل في جميع اللوح)
  4. delete_panel       (4. حذف أي لوحة)
  5. create_inspection  (5. تسجيل الفحص الدوري)
  6. edit_inspection    (6. تعديل الفحص الدوري)
  7. report_fault       (7. الإبلاغ عن الأعطال)
  8. add_note           (8. إضافة ملاحظات فنية)
plus strict Visitor read-only isolation and UserAccessScope enforcement.
"""
from __future__ import annotations

from typing import Any
from flask import jsonify, request


PERM_ALIASES_V101: dict[str, set[str]] = {
    "manage_tr_paths": {"manage_tr_paths", "add_panel"},
    "create_panel": {"create_panel", "add_panel"},
    "edit_all_panels": {"edit_all_panels", "add_panel"},
    "delete_panel": {"delete_panel"},
    "create_inspection": {"create_inspection", "inspect_panel", "submit_readings", "perform_maintenance"},
    "edit_inspection": {"edit_inspection", "inspect_panel"},
    "report_fault": {"report_fault"},
    "add_note": {"add_note"},
    # Legacy action names mapped cleanly onto the 8 granular permissions:
    "add_panel": {"manage_tr_paths", "create_panel", "edit_all_panels", "add_panel"},
    "photograph_panel": {"edit_all_panels", "create_panel", "manage_tr_paths", "photograph_panel", "add_panel"},
    "inspect_panel": {"create_inspection", "inspect_panel", "submit_readings"},
    "submit_readings": {"create_inspection", "inspect_panel", "submit_readings"},
    "perform_maintenance": {"create_inspection", "edit_all_panels", "perform_maintenance", "inspect_panel"},
}

READ_ONLY_ACTIONS_V101 = frozenset({"view_panels", "view_panel_details", "scan_qr"})


def _check_scope_for_actor_v101(actor: Any, target_panel: dict[str, Any] | None) -> bool:
    if target_panel is None:
        return True
    sc = getattr(actor, "scope", None)
    if sc is None:
        return False
    if getattr(sc, "all_factory", False):
        return True
    allows_fn = getattr(sc, "allows_panel", None)
    if callable(allows_fn):
        try:
            return bool(allows_fn(**target_panel))
        except TypeError:
            # Filter supported kwargs gracefully
            supported = {
                k: target_panel.get(k)
                for k in ("panel_id", "department", "floor", "hall", "warehouse", "transformer_number")
                if k in target_panel
            }
            return bool(allows_fn(**supported))
    return False


def install_authorize_action_aliases_v101() -> None:
    """Wrap authorize_action across loaded modules so all 8 permissions & scopes work uniformly."""
    import app.security.permissions as perm_mod

    orig_fn = getattr(perm_mod, "_orig_authorize_action_pre_v101", None) or perm_mod.authorize_action
    perm_mod._orig_authorize_action_pre_v101 = orig_fn

    def authorize_action_v101(actor: Any, action: str, target_panel: dict[str, Any] | None = None, **kwargs: Any):
        if actor is None:
            return (False, "unauthenticated")
        role = str(getattr(actor, "role", "") or "").lower()
        act = str(action or "").strip()

        if act == "approve_submissions":
            return orig_fn(actor, act, target_panel=target_panel, **kwargs)

        if role == "admin":
            return (True, "ok")

        if role == "visitor":
            if act in READ_ONLY_ACTIONS_V101:
                if not _check_scope_for_actor_v101(actor, target_panel):
                    return (False, "outside_access_scope")
                return (True, "ok")
            return (False, "visitor_read_only")

        if role != "technician":
            return (False, "permission_denied")

        # Must have at least one configured scope bucket
        sc = getattr(actor, "scope", None)
        has_any_scope = bool(
            sc and (
                getattr(sc, "all_factory", False)
                or getattr(sc, "transformers", None)
                or getattr(sc, "departments", None)
                or getattr(sc, "floors", None)
                or getattr(sc, "halls", None)
                or getattr(sc, "warehouses", None)
                or getattr(sc, "panel_ids", None)
            )
        )
        if not has_any_scope:
            return (False, "outside_access_scope")

        if act in READ_ONLY_ACTIONS_V101:
            if not _check_scope_for_actor_v101(actor, target_panel):
                return (False, "outside_access_scope")
            return (True, "ok")

        actor_perms = set(getattr(actor, "permissions", ()) or ())
        if "add_panel" in actor_perms:
            actor_perms.update({"create_panel", "edit_all_panels"})
        if "inspect_panel" in actor_perms:
            actor_perms.update({"create_inspection", "edit_inspection"})

        accepted = PERM_ALIASES_V101.get(act, {act})
        if not (actor_perms & accepted):
            return (False, "permission_denied")

        if not _check_scope_for_actor_v101(actor, target_panel):
            return (False, "outside_access_scope")

        return (True, "ok")

    perm_mod.authorize_action = authorize_action_v101
    for mod_name in (
        "app.api.routes",
        "app.services.operations",
        "app.services.workflows",
        "app.services.tr_busbar_v58",
        "app.services.panel_hierarchy_v86",
        "app.services.ops_notifications_v87",
    ):
        mod = sys.modules.get(mod_name) if "sys" in globals() else __import__("sys").modules.get(mod_name)
        if mod is not None and hasattr(mod, "authorize_action"):
            setattr(mod, "authorize_action", authorize_action_v101)




def resolve_account_role_title_v106(role: str | None, user_id: str | None, instance_dir: Any = None) -> dict[str, Any]:
    """Return authoritative role/supervisor title metadata for account owner display across AR / EN / TR."""
    import json as _json
    from pathlib import Path as _Path

    r_clean = str(role or "visitor").strip().lower()
    is_sup = False
    if r_clean == "technician" and user_id:
        try:
            inst_p = _Path(instance_dir) if instance_dir else None
            if inst_p is None:
                from flask import current_app
                inst_p = _Path(current_app.instance_path)
            pf = inst_p / "user_profiles.json"
            if pf.is_file():
                pmap = _json.loads(pf.read_text(encoding="utf-8"))
                ent = pmap.get(str(user_id)) if isinstance(pmap, dict) else None
                if isinstance(ent, dict) and bool(ent.get("is_supervisor")):
                    is_sup = True
        except Exception:
            is_sup = False

    if r_clean == "admin":
        key = "admin"
    elif r_clean == "visitor":
        key = "visitor"
    elif is_sup:
        key = "supervisor"
    else:
        key = "technician"

    titles = {
        "admin": ("مدير النظام", "System Admin", "Sistem Yöneticisi"),
        "supervisor": ("مشرف", "Supervisor", "Süpervizör"),
        "technician": ("فني", "Technician", "Teknisyen"),
        "visitor": ("زائر", "Visitor", "Ziyaretçi"),
    }[key]

    return {
        "is_supervisor": is_sup,
        "account_title_key": key,
        "job_title_ar": titles[0],
        "job_title_en": titles[1],
        "job_title_tr": titles[2],
    }


def register_v101_rbac_enforcer(api_bp: Any, _db: Any, _actor: Any) -> None:
    if getattr(api_bp, "_jade_v101_rbac_registered", False):
        return
    api_bp._jade_v101_rbac_registered = True

    try:
        install_authorize_action_aliases_v101()
    except Exception:
        pass

    def _pre_guard_granular_rbac_v101():
        try:
            install_authorize_action_aliases_v101()
        except Exception:
            pass

        path = (request.path or "").rstrip("/")
        method = (request.method or "GET").upper()

        # 1. Granular Create vs Edit check on POST /api/panels/<code>/monthly-inspections
        if method == "POST" and path.startswith("/api/panels/") and path.endswith("/monthly-inspections"):
            from urllib.parse import unquote
            from app.models.accounts import User
            from app.models.panels import ElectricalPanel
            from app.security.permissions import authorize_action

            db = _db()
            actor, err = _actor(db)
            if err:
                return err
            raw_code = (request.view_args or {}).get("panel_code")
            if not raw_code:
                raw_code = unquote(path[len("/api/panels/"):-len("/monthly-inspections")].strip("/"))
            panel = db.query(ElectricalPanel).filter_by(panel_code=str(raw_code).strip()).first() if raw_code else None
            if panel is None:
                return (jsonify({"error": "panel_not_found"}), 404)

            body_in = request.get_json(silent=True) or {}
            edit_idx = body_in.get("edit_index", -1)
            is_edit = isinstance(edit_idx, int) and edit_idx >= 0
            req_perm = "edit_inspection" if is_edit else "create_inspection"
            tp = {
                "panel_id": panel.panel_code,
                "department": panel.department,
                "floor": panel.floor,
                "hall": panel.hall,
                "warehouse": getattr(panel, "warehouse", None),
                "transformer_number": str(panel.transformer_number) if panel.transformer_number is not None else "",
            }
            ok, reason = authorize_action(actor, req_perm, target_panel=tp)
            if not ok:
                return (jsonify({"error": reason, "required_permission": req_perm}), 403)

            if is_edit:
                sp = dict(panel.stage_photos or {})
                logs = list(sp.get("monthly_inspections") or [])
                if 0 <= edit_idx < len(logs) and isinstance(logs[edit_idx], dict):
                    prev_rec = logs[edit_idx]
                    u_obj = db.get(User, actor.user_id)
                    uname = str(getattr(u_obj, "username", None) or getattr(actor, "username", "") or "").strip().lower()
                    owner_id = str(prev_rec.get("recorded_by_user_id") or "").strip()
                    owner_un = str(prev_rec.get("recorded_by_username") or "").strip().lower()
                    is_owner = (owner_id == str(actor.user_id)) if owner_id else (bool(owner_un and uname and owner_un == uname))
                    if not is_owner:
                        return (jsonify({
                            "error": "not_record_owner",
                            "message": "لا يمكن تعديل الفحص الدوري إلا بواسطة الحساب الذي قام بتسجيله",
                        }), 403)
            return None

        # 2. Transformer Room Image Upload -> requires manage_tr_paths (Permission #1) + scope on TR
        if method == "POST" and path.startswith("/api/transformers/") and path.endswith("/image"):
            parts = path.strip("/").split("/")
            if len(parts) >= 3 and parts[2].isdigit():
                from app.security.permissions import authorize_action
                tr_n = int(parts[2])
                db = _db()
                actor, err = _actor(db)
                if err:
                    return err
                ok, reason = authorize_action(actor, "manage_tr_paths", target_panel={"transformer_number": str(tr_n)})
                if not ok:
                    return (jsonify({"error": reason, "required_permission": "manage_tr_paths"}), 403)
            return None

        return None

    # Prepend at index 0 of api_bp.before_request_funcs[None] so it executes BEFORE legacy V4 guard!
    funcs = api_bp.before_request_funcs.setdefault(None, [])
    funcs.insert(0, _pre_guard_granular_rbac_v101)

    @api_bp.after_request
    def _enrich_auth_me_account_title_v106(response):
        try:
            path = (request.path or "").rstrip("/")
            if path in ("/api/auth/me", "/api/auth/profile") and response.status_code == 200:
                import json as _json106
                data = response.get_json(silent=True)
                if isinstance(data, dict):
                    uid = str(data.get("user_id") or data.get("id") or "").strip()
                    role = str(data.get("role") or "").strip()
                    if not uid or not role:
                        db = _db()
                        actor, err = _actor(db, allow_must_change=True)
                        if not err and actor is not None:
                            uid = uid or str(getattr(actor, "user_id", "") or "")
                            role = role or str(getattr(actor, "role", "") or "")
                    if uid and role:
                        t_info = resolve_account_role_title_v106(role, uid)
                        data.update(t_info)
                        if isinstance(data.get("user"), dict):
                            data["user"].update(t_info)
                        response.set_data(_json106.dumps(data, ensure_ascii=False))
                        response.mimetype = "application/json"
        except Exception:
            pass
        return response

    @api_bp.after_request
    def _post_audit_delete_panel_v101(response):
        try:
            path = (request.path or "").rstrip("/")
            if request.method == "DELETE" and path.startswith("/api/admin/panels/") and response.status_code == 200:
                data = response.get_json(silent=True) or {}
                del_code = str(data.get("deleted_panel_code") or path.split("/")[-1]).strip()
                if del_code:
                    from app.services.ops_notifications_v87 import record_critical_event_v87, resolve_actor_display_name_v87
                    db = _db()
                    actor, err = _actor(db)
                    who = resolve_actor_display_name_v87(db, actor) if (not err and actor) else "مستخدم"
                    record_critical_event_v87(
                        "panel_deleted",
                        summary_ar=f"تم حذف اللوحة ({del_code}) نهائياً",
                        details_ar=f"تم تنفيذ الحذف بواسطة الحساب: {who}",
                        panel_code=del_code,
                        actor_name=who,
                    )
        except Exception:
            pass
        return response
