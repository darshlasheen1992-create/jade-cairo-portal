"""Interactive Transformer Single-Line Diagram (SLD) service with custom feeder boxes, direct RBAC scope evaluation & Admin layout."""
from __future__ import annotations

from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
from typing import Any
import uuid

from app.models.operations_extended import OperationalAuditLog
from app.models.panels import ElectricalPanel


def _diagrams_dir(uploads_dir: Path) -> Path:
    d = Path(uploads_dir).resolve() / "tr_diagrams"
    d.mkdir(parents=True, exist_ok=True)
    return d


def _diagram_file(uploads_dir: Path, tr_num: int) -> Path:
    return _diagrams_dir(uploads_dir) / f"tr_{int(tr_num)}.json"


def load_saved_tr_layout(uploads_dir: Path, tr_num: int) -> dict[str, Any]:
    fp = _diagram_file(uploads_dir, tr_num)
    default_doc = {
        "tr_num": int(tr_num),
        "busbar_label": "",
        "nodes": {},
        "custom_boxes": [],
    }
    if not fp.is_file():
        return default_doc
    try:
        raw = json.loads(fp.read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            nodes = raw.get("nodes") if isinstance(raw.get("nodes"), dict) else {}
            cboxes = raw.get("custom_boxes") if isinstance(raw.get("custom_boxes"), list) else []
            return {
                "tr_num": int(tr_num),
                "busbar_label": str(raw.get("busbar_label") if raw.get("busbar_label") is not None else "").strip()[:240],
                "nodes": nodes,
                "custom_boxes": cboxes,
                "updated_at": raw.get("updated_at"),
            }
    except Exception:
        pass
    return default_doc


def _save_tr_layout_file(uploads_dir: Path, tr_num: int, layout_data: dict[str, Any]) -> None:
    fp = _diagram_file(uploads_dir, tr_num)
    tmp = fp.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(layout_data, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, fp)


def _is_panel_authorized_for_actor(ep: Any, tr_num: int, is_full_access: bool, scope_buckets: dict[str, set[str]]) -> bool:
    if is_full_access:
        return True
    if not scope_buckets.get("_has_any_row"):
        return False

    code = str(getattr(ep, "panel_code", "") or "").strip()
    pid = str(getattr(ep, "id", "") or "").strip()
    panel_scopes = scope_buckets["panel_code"]
    tr_scopes = scope_buckets["transformer"]
    dept_scopes = scope_buckets["department"]
    floor_scopes = scope_buckets["floor"]
    hall_scopes = scope_buckets["hall"]
    wh_scopes = scope_buckets["warehouse"]

    # Explicit panel_code grant always authorizes that specific panel
    if panel_scopes and (code in panel_scopes or pid in panel_scopes):
        return True

    # If user has transformer scope(s), panel's transformer must be in tr_scopes
    if tr_scopes and str(tr_num) not in tr_scopes:
        return False

    has_sub_filters = bool(panel_scopes or dept_scopes or floor_scopes or hall_scopes or wh_scopes)
    if not has_sub_filters:
        # User was granted transformer scope without sub-department restriction
        return bool(tr_scopes)

    dept = str(getattr(ep, "department", "") or "").strip()
    floor = str(getattr(ep, "floor", "") or "").strip()
    hall = str(getattr(ep, "hall", "") or "").strip()
    wh = str(getattr(ep, "warehouse", "") or "").strip()

    if dept_scopes and dept in dept_scopes:
        return True
    if floor_scopes and floor in floor_scopes:
        return True
    if hall_scopes and hall in hall_scopes:
        return True
    if wh_scopes and wh in wh_scopes:
        return True
    return False


def _load_actor_scope_buckets(db_session, actor) -> tuple[bool, dict[str, Any]]:
    buckets: dict[str, Any] = {
        "_has_any_row": False,
        "transformer": set(),
        "department": set(),
        "floor": set(),
        "hall": set(),
        "warehouse": set(),
        "panel_code": set(),
    }
    if getattr(actor, "role", "") == "admin":
        return (True, buckets)
    if getattr(getattr(actor, "scope", None), "all_factory", False):
        return (True, buckets)

    if hasattr(db_session, "scalars"):
        try:
            from sqlalchemy import select
            from app.models.authorization import UserAccessScope
            rows = list(
                db_session.scalars(
                    select(UserAccessScope).where(UserAccessScope.user_id == actor.user_id)
                ).all()
            )
            for r in rows:
                st = str(getattr(r, "scope_type", "") or "").strip()
                sv = str(getattr(r, "scope_value", "") or "").strip()
                if not st:
                    continue
                buckets["_has_any_row"] = True
                if st == "all_factory":
                    return (True, buckets)
                if st in buckets and sv:
                    buckets[st].add(sv)
        except Exception:
            pass
    return (False, buckets)


def _compute_panel_health_map(db_session, panel_ids: set[str]) -> dict[str, str]:
    health_by_id: dict[str, str] = {}
    if not panel_ids or not hasattr(db_session, "scalars"):
        return health_by_id
    try:
        from sqlalchemy import select
        from app.models.operations_extended import FaultReport
        faults = list(db_session.scalars(select(FaultReport)).all())
        for f in faults:
            pid = str(getattr(f, "panel_id", "") or "")
            if pid not in panel_ids:
                continue
            st = str(getattr(f, "status", "") or "").lower()
            sev = str(getattr(f, "severity", "") or "").lower()
            if st not in ("resolved", "closed", "approved_closed"):
                if "urgent" in sev or "crit" in sev or getattr(f, "is_urgent", False):
                    health_by_id[pid] = "critical"
                elif health_by_id.get(pid) != "critical":
                    health_by_id[pid] = "warning"
    except Exception:
        pass
    return health_by_id


def _list_authorized_tr_panels(db_session, actor, tr_num: int) -> tuple[list[dict[str, Any]], set[str]]:
    is_full, buckets = _load_actor_scope_buckets(db_session, actor)

    all_eps: list[Any] = []
    if hasattr(db_session, "scalars"):
        from sqlalchemy import select
        all_eps = list(db_session.scalars(select(ElectricalPanel)).all())

    id_to_code: dict[str, str] = {}
    all_authorized_codes: set[str] = set()
    tr_authorized_eps: list[Any] = []

    for ep in all_eps:
        code = str(getattr(ep, "panel_code", "") or "").strip()
        if not code:
            continue
        ep_status = str(getattr(ep, "approval_status", "approved") or "approved").lower()
        if ep_status in ("deleted", "archived"):
            continue
        id_to_code[str(getattr(ep, "id", ""))] = code
        ep_tr = getattr(ep, "transformer_number", None)
        ep_tr_int = int(ep_tr) if ep_tr is not None else 0

        if _is_panel_authorized_for_actor(ep, ep_tr_int, is_full, buckets):
            all_authorized_codes.add(code)
            if ep_tr is not None and ep_tr_int == int(tr_num):
                tr_authorized_eps.append(ep)

    health_by_id = _compute_panel_health_map(db_session, {str(getattr(e, "id", "")) for e in tr_authorized_eps})

    out: list[dict[str, Any]] = []
    for ep in tr_authorized_eps:
        code = str(getattr(ep, "panel_code", "") or "").strip()
        pid = str(getattr(ep, "id", "") or "")
        fed_code = str(getattr(ep, "fed_from_panel_code", "") or "").strip()
        if not fed_code and getattr(ep, "fed_from_panel_id", None):
            fed_code = id_to_code.get(str(getattr(ep, "fed_from_panel_id")), "")
        out.append({
            "node_kind": "panel",
            "id": pid,
            "panel_code": code,
            "open_panel_code": code,
            "panel_number": str(getattr(ep, "panel_number", "") or code).strip(),
            "name": str(getattr(ep, "name", "") or code).strip(),
            "panel_type": str(getattr(ep, "panel_type", "sub") or "sub").strip(),
            "department": str(getattr(ep, "department", "") or ""),
            "hall": str(getattr(ep, "hall", "") or ""),
            "floor": str(getattr(ep, "floor", "") or ""),
            "transformer_number": int(tr_num),
            "rated_current_a": str(getattr(ep, "rated_current_a", "") or getattr(ep, "main_breaker_rating", "") or "").strip(),
            "voltage_rating": str(getattr(ep, "voltage_rating", "380V") or "380V").strip(),
            "fed_from_panel_code": fed_code,
            "feeder_breaker_info": str(getattr(ep, "feeder_breaker_info", "") or "").strip(),
            "health_status": health_by_id.get(pid, "safe"),
        })

    return (out, all_authorized_codes)


def _merge_panels_and_custom_boxes(
    panels: list[dict[str, Any]],
    saved_nodes: dict[str, Any],
    custom_boxes: list[dict[str, Any]],
    all_authorized_codes: set[str],
    is_admin: bool,
) -> list[dict[str, Any]]:
    """Combine authorized panels + custom distribution/breaker boxes into one cycle-free tree."""
    type_rank = {"custom_box": -1, "main": 0, "generator": 1, "ups": 2, "distribution": 3, "sub": 4}

    combined_raw: list[dict[str, Any]] = []
    panel_codes_on_tr = {p["panel_code"] for p in panels}

    for idx, cb in enumerate(custom_boxes):
        if not isinstance(cb, dict):
            continue
        box_id = str(cb.get("box_id") or cb.get("panel_code") or "").strip()
        if not box_id or box_id in panel_codes_on_tr:
            continue
        linked_panel = str(cb.get("linked_panel_code") or "").strip()
        # JADE_V70: Keep custom feeder boxes visible in tree for all roles viewing this TR
        sv = saved_nodes.get(box_id) if isinstance(saved_nodes.get(box_id), dict) else {}
        combined_raw.append({
            "node_kind": "custom_box",
            "id": box_id,
            "panel_code": box_id,
            "display_code": str(cb.get("code_label") or "BOX").strip()[:24],
            "open_panel_code": linked_panel if (linked_panel and linked_panel in all_authorized_codes) else "",
            "name": str(cb.get("title") or "مربع توزيع").strip()[:80],
            "panel_type": str(cb.get("box_type") or "distribution").strip(),
            "rated_current_a": str(cb.get("rating_a") or "").strip()[:30],
            "fed_from_panel_code": str(sv.get("parent_code") or cb.get("parent_code") or "TR").strip() or "TR",
            "feeder_breaker_info": str(sv.get("branch_label") if "branch_label" in sv else (cb.get("branch_label") or "")).strip()[:60],
            "health_status": "safe",
            "_raw_order": sv.get("order", cb.get("order", idx)),
        })

    for idx, p in enumerate(panels):
        code = p["panel_code"]
        sv = saved_nodes.get(code) if isinstance(saved_nodes.get(code), dict) else {}
        raw_parent = str(sv.get("parent_code") if ("parent_code" in sv and sv["parent_code"]) else (p.get("fed_from_panel_code") or "TR")).strip() or "TR"
        branch_lbl = str(
            sv.get("branch_label")
            if "branch_label" in sv
            else (p.get("feeder_breaker_info") or p.get("rated_current_a") or "")
        ).strip()[:60]
        default_ord = type_rank.get(p.get("panel_type", "sub"), 5) * 100 + idx + 10
        combined_raw.append({
            **p,
            "display_code": code,
            "fed_from_panel_code": raw_parent,
            "feeder_breaker_info": branch_lbl,
            "_raw_order": sv.get("order", default_ord),
        })

    visible_ids = {item["panel_code"] for item in combined_raw}

    enriched: list[dict[str, Any]] = []
    for idx, item in enumerate(combined_raw):
        cid = item["panel_code"]
        par = item["fed_from_panel_code"]
        if par == cid or par not in visible_ids:
            par = "TR"
        ord_val = item.get("_raw_order")
        sort_order = int(ord_val) if isinstance(ord_val, (int, float)) else (idx * 10)
        clean_item = {k: v for k, v in item.items() if k != "_raw_order"}
        clean_item["parent_code"] = par
        clean_item["order"] = sort_order
        clean_item["branch_label"] = item["feeder_breaker_info"]
        enriched.append(clean_item)

    parent_map = {n["panel_code"]: n["parent_code"] for n in enriched}
    for n in enriched:
        cid = n["panel_code"]
        seen = {cid}
        cur = parent_map.get(cid, "TR")
        while cur != "TR":
            if cur in seen:
                n["parent_code"] = "TR"
                parent_map[cid] = "TR"
                break
            seen.add(cur)
            cur = parent_map.get(cur, "TR")

    # JADE_V70: Keep all feeder boxes on this TR visible to Technician & Visitor so tree matches Admin

    enriched.sort(key=lambda x: (x["order"], x["panel_code"]))
    return enriched


def _list_all_attachable_panels_for_admin(db_session, tr_num: int) -> list[dict[str, Any]]:
    if not hasattr(db_session, "scalars"):
        return []
    from sqlalchemy import select
    rows = list(db_session.scalars(select(ElectricalPanel)).all())
    out = []
    for ep in rows:
        code = str(getattr(ep, "panel_code", "") or "").strip()
        if not code:
            continue
        cur_tr = getattr(ep, "transformer_number", None)
        out.append({
            "panel_code": code,
            "name": str(getattr(ep, "name", "") or code).strip(),
            "current_tr": int(cur_tr) if cur_tr is not None else None,
            "on_this_tr": (cur_tr is not None and int(cur_tr) == int(tr_num)),
            "rated_current_a": str(getattr(ep, "rated_current_a", "") or getattr(ep, "main_breaker_rating", "") or "").strip(),
        })
    out.sort(key=lambda x: (x["on_this_tr"], x["panel_code"]))
    return out


def build_transformer_diagram_payload(
    uploads_dir: Path,
    db_session,
    actor,
    tr_num: int,
) -> tuple[bool, int, dict[str, Any]]:
    if not (1 <= int(tr_num) <= 6):
        return (False, 400, {"error": "invalid_transformer_number"})

    is_admin = getattr(actor, "role", "") == "admin"
    can_add_panel = is_admin  # JADE_V71: Inside SLD tree, only admin can add/edit/delete boxes
    saved = load_saved_tr_layout(uploads_dir, tr_num)
    auth_panels, all_auth_codes = _list_authorized_tr_panels(db_session, actor, int(tr_num))
    diagram_nodes = _merge_panels_and_custom_boxes(
        auth_panels,
        saved.get("nodes") or {},
        saved.get("custom_boxes") or [],
        all_auth_codes,
        is_admin=is_admin,
    )

    resp: dict[str, Any] = {
        "ok": True,
        "tr_num": int(tr_num),
        "can_edit_diagram": is_admin,
        "can_add_panel": can_add_panel,
        "viewer_role": getattr(actor, "role", "visitor"),
        "busbar_label": str(saved.get("busbar_label") or ""),
        "panel_count": sum(1 for n in diagram_nodes if n.get("node_kind") == "panel"),
        "node_count": len(diagram_nodes),
        "nodes": diagram_nodes,
    }
    if is_admin:
        resp["attachable_panels"] = _list_all_attachable_panels_for_admin(db_session, int(tr_num))
    return (True, 200, resp)


def add_box_or_attach_panel_to_tr(
    uploads_dir: Path,
    db_session,
    actor,
    tr_num: int,
    payload: dict[str, Any],
) -> tuple[bool, int, dict[str, Any]]:
    if getattr(actor, "role", "") != "admin":
        return (False, 403, {"error": "admin_privilege_required"})
    if not (1 <= int(tr_num) <= 6):
        return (False, 400, {"error": "invalid_transformer_number"})

    mode = str(payload.get("mode") or "custom_box").strip()
    parent_code = str(payload.get("parent_code") or "TR").strip() or "TR"
    branch_label = str(payload.get("branch_label") or "").strip()[:60]
    saved = load_saved_tr_layout(uploads_dir, int(tr_num))
    nodes_map = dict(saved.get("nodes") or {})
    cboxes = list(saved.get("custom_boxes") or [])
    next_order = max([int(v.get("order", 0)) for v in nodes_map.values() if isinstance(v, dict)] + [len(nodes_map) + len(cboxes)]) + 1

    if mode == "attach_panel":
        target_code = str(payload.get("panel_code") or "").strip()
        if not target_code:
            return (False, 400, {"error": "panel_code_required"})
        if hasattr(db_session, "scalars"):
            from sqlalchemy import select
            ep = db_session.scalar(select(ElectricalPanel).where(ElectricalPanel.panel_code == target_code))
            if ep is None:
                return (False, 404, {"error": "panel_not_found"})
            ep.transformer_number = int(tr_num)
            if hasattr(ep, "fed_from_panel_code"):
                par_ep = db_session.scalar(select(ElectricalPanel).where(ElectricalPanel.panel_code == parent_code)) if parent_code != "TR" else None
                ep.fed_from_panel_code = par_ep.panel_code if (par_ep and par_ep.panel_code != target_code) else None
            if hasattr(ep, "feeder_breaker_info") and branch_label:
                ep.feeder_breaker_info = branch_label[:120]
            db_session.commit()

        nodes_map[target_code] = {
            "parent_code": "TR" if parent_code == target_code else parent_code,
            "order": next_order,
            "branch_label": branch_label,
        }
        saved["nodes"] = nodes_map
        saved["updated_at"] = datetime.now(timezone.utc).isoformat()
        _save_tr_layout_file(uploads_dir, int(tr_num), saved)
        return build_transformer_diagram_payload(uploads_dir, db_session, actor, int(tr_num))

    title = str(payload.get("title") or "").strip()[:80]
    if len(title) < 2:
        return (False, 400, {"error": "box_title_required"})
    code_label = str(payload.get("code_label") or "BOX").strip()[:24] or "BOX"
    rating_a = str(payload.get("rating_a") or "").strip()[:30]
    linked_panel_code = str(payload.get("linked_panel_code") or "").strip()[:64]
    box_id = f"BOX-{uuid.uuid4().hex[:8].upper()}"

    cboxes.append({
        "box_id": box_id,
        "title": title,
        "code_label": code_label,
        "rating_a": rating_a,
        "box_type": str(payload.get("box_type") or "distribution").strip()[:24],
        "parent_code": parent_code,
        "branch_label": branch_label or rating_a,
        "linked_panel_code": linked_panel_code,
        "order": next_order,
    })
    nodes_map[box_id] = {
        "parent_code": parent_code,
        "order": next_order,
        "branch_label": branch_label or rating_a,
    }
    saved["custom_boxes"] = cboxes
    saved["nodes"] = nodes_map
    saved["updated_at"] = datetime.now(timezone.utc).isoformat()
    _save_tr_layout_file(uploads_dir, int(tr_num), saved)
    return build_transformer_diagram_payload(uploads_dir, db_session, actor, int(tr_num))


def delete_custom_box_from_tr(
    uploads_dir: Path,
    db_session,
    actor,
    tr_num: int,
    box_id: str,
) -> tuple[bool, int, dict[str, Any]]:
    if getattr(actor, "role", "") != "admin":
        return (False, 403, {"error": "admin_privilege_required"})
    if not (1 <= int(tr_num) <= 6):
        return (False, 400, {"error": "invalid_transformer_number"})
    bid = str(box_id or "").strip()
    saved = load_saved_tr_layout(uploads_dir, int(tr_num))
    cboxes = [b for b in (saved.get("custom_boxes") or []) if isinstance(b, dict) and b.get("box_id") != bid]
    nodes_map = dict(saved.get("nodes") or {})
    nodes_map.pop(bid, None)
    for cfg in nodes_map.values():
        if isinstance(cfg, dict) and cfg.get("parent_code") == bid:
            cfg["parent_code"] = "TR"
    for b in cboxes:
        if b.get("parent_code") == bid:
            b["parent_code"] = "TR"
    saved["custom_boxes"] = cboxes
    saved["nodes"] = nodes_map
    saved["updated_at"] = datetime.now(timezone.utc).isoformat()
    _save_tr_layout_file(uploads_dir, int(tr_num), saved)
    return build_transformer_diagram_payload(uploads_dir, db_session, actor, int(tr_num))


def save_transformer_diagram_layout(
    uploads_dir: Path,
    db_session,
    actor,
    tr_num: int,
    payload: dict[str, Any],
) -> tuple[bool, int, dict[str, Any]]:
    if getattr(actor, "role", "") != "admin":
        return (False, 403, {"error": "admin_privilege_required"})
    if not (1 <= int(tr_num) <= 6):
        return (False, 400, {"error": "invalid_transformer_number"})

    prev_saved = load_saved_tr_layout(uploads_dir, int(tr_num))
    busbar_label = (str(payload.get("busbar_label") or "").strip()[:240] if "busbar_label" in payload else str(prev_saved.get("busbar_label") or "").strip()[:240])
    incoming_nodes = payload.get("nodes")
    cboxes = list(prev_saved.get("custom_boxes") or [])
    cbox_by_id = {str(b.get("box_id")): b for b in cboxes if isinstance(b, dict) and b.get("box_id")}

    clean_nodes_map: dict[str, dict[str, Any]] = dict(prev_saved.get("nodes") or {})
    if isinstance(incoming_nodes, list):
        for idx, item in enumerate(incoming_nodes):
            if not isinstance(item, dict):
                continue
            code = str(item.get("panel_code") or "").strip()
            if not code:
                continue
            p_code = str(item.get("parent_code") or "TR").strip() or "TR"
            if p_code == code:
                p_code = "TR"
            b_lbl = str(item.get("branch_label") or "").strip()[:60]
            clean_nodes_map[code] = {
                "parent_code": p_code,
                "order": int(item.get("order", idx)),
                "branch_label": b_lbl,
            }
            if code in cbox_by_id:
                cbox_by_id[code]["parent_code"] = p_code
                cbox_by_id[code]["order"] = int(item.get("order", idx))
                cbox_by_id[code]["branch_label"] = b_lbl

    saved_doc = {
        "tr_num": int(tr_num),
        "busbar_label": busbar_label,
        "nodes": clean_nodes_map,
        "custom_boxes": cboxes,
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "updated_by_user_id": actor.user_id,
    }
    _save_tr_layout_file(uploads_dir, int(tr_num), saved_doc)

    if hasattr(db_session, "scalars") and clean_nodes_map:
        try:
            from sqlalchemy import select
            tr_panels = list(
                db_session.scalars(
                    select(ElectricalPanel).where(ElectricalPanel.transformer_number == int(tr_num))
                ).all()
            )
            code_to_panel = {str(p.panel_code): p for p in tr_panels}
            for code, cfg in clean_nodes_map.items():
                ep = code_to_panel.get(code)
                if ep is None:
                    continue
                par = cfg["parent_code"]
                valid_parent_ep = code_to_panel.get(par) if par != "TR" else None
                if hasattr(ep, "fed_from_panel_code"):
                    setattr(ep, "fed_from_panel_code", valid_parent_ep.panel_code if valid_parent_ep else None)
                if hasattr(ep, "fed_from_panel_id"):
                    setattr(ep, "fed_from_panel_id", valid_parent_ep.id if valid_parent_ep else None)
                if hasattr(ep, "feeder_breaker_info") and cfg.get("branch_label"):
                    setattr(ep, "feeder_breaker_info", cfg["branch_label"][:120])
        except Exception:
            pass

    try:
        db_session.add(
            OperationalAuditLog(
                actor_user_id=actor.user_id,
                action="update_transformer_diagram",
                entity_type="transformer",
                entity_id=f"TR-{int(tr_num)}",
                details={"tr_num": int(tr_num), "node_count": len(clean_nodes_map)},
            )
        )
        db_session.commit()
    except Exception:
        pass

    return build_transformer_diagram_payload(uploads_dir, db_session, actor, int(tr_num))

# === JADE_TR_DIAGRAM_AUTO_QR_V43_START ===
def _jade_install_v43_add_box_qr_enricher():
    import functools as _ft
    from urllib.parse import quote as _urlquote

    g = globals()
    try:
        from app.models import ElectricalPanel as _EP
    except Exception:
        try:
            from app.models.entities import ElectricalPanel as _EP
        except Exception:
            _EP = g.get("ElectricalPanel")
    if _EP is None:
        return

    def _detect_qr_prefix(db_sess):
        try:
            sample = (
                db_sess.query(_EP.panel_code, _EP.qr_code_value)
                .filter(_EP.qr_code_value.isnot(None))
                .limit(20)
                .all()
            )
            for p_code, q_val in sample:
                if p_code and q_val and ":" in q_val and q_val.endswith(p_code):
                    return q_val[: len(q_val) - len(p_code)]
        except Exception:
            pass
        return ""

    for _fname, _fn in list(g.items()):
        if not callable(_fn) or _fname.startswith("_") or getattr(_fn, "_jade_v43_qr_wrapped", False):
            continue
        if "add" not in _fname.lower() or "box" not in _fname.lower():
            continue

        @_ft.wraps(_fn)
        def _wrapped(*args, __orig=_fn, **kwargs):
            db_sess = kwargs.get("db_session") or kwargs.get("session") or kwargs.get("db")
            if db_sess is None and args:
                first = args[0]
                if hasattr(first, "query"):
                    db_sess = first

            pre_codes = set()
            if db_sess is not None:
                try:
                    pre_codes = {r[0] for r in db_sess.query(_EP.panel_code).all() if r[0]}
                except Exception:
                    pre_codes = set()

            result = __orig(*args, **kwargs)

            if db_sess is not None:
                try:
                    post_panels = db_sess.query(_EP).all()
                    created = [p for p in post_panels if p.panel_code and p.panel_code not in pre_codes]
                    if created:
                        new_p = created[0]
                        prefix = _detect_qr_prefix(db_sess)
                        if not (new_p.qr_code_value or "").strip():
                            new_p.qr_code_value = f"{prefix}{new_p.panel_code}" if prefix else new_p.panel_code
                            db_sess.commit()

                        cp_info = {
                            "panel_code": new_p.panel_code,
                            "name": getattr(new_p, "name", None) or new_p.panel_code,
                            "transformer_number": getattr(new_p, "transformer_number", None),
                            "panel_type": getattr(new_p, "panel_type", None),
                            "main_breaker_rating": getattr(new_p, "main_breaker_rating", None),
                            "qr_code_value": new_p.qr_code_value,
                            "qr_png_url": f"/api/panels/{_urlquote(str(new_p.panel_code), safe='')}/qr.png",
                        }

                        if isinstance(result, dict):
                            result["created_panel"] = cp_info
                            result.setdefault("created_panel_code", new_p.panel_code)
                        elif (
                            isinstance(result, tuple)
                            and len(result) == 3
                            and isinstance(result[2], dict)
                        ):
                            result[2]["created_panel"] = cp_info
                            result[2].setdefault("created_panel_code", new_p.panel_code)
                except Exception:
                    pass

            return result

        _wrapped._jade_v43_qr_wrapped = True
        g[_fname] = _wrapped


_jade_install_v43_add_box_qr_enricher()
# === JADE_TR_DIAGRAM_AUTO_QR_V43_END ===

# === JADE_TR_DIAGRAM_DELETE_V44_START ===
def _jade_install_v44_universal_box_deleter():
    import functools as _ft
    import inspect as _insp
    from sqlalchemy import text as _sql_text

    g = globals()
    try:
        from app.models import ElectricalPanel as _EP
    except Exception:
        try:
            from app.models.entities import ElectricalPanel as _EP
        except Exception:
            _EP = g.get("ElectricalPanel")

    def _quote_ident(name: str) -> str:
        return '"' + str(name).replace('"', '""') + '"'

    def _cascade_delete_panel_sqlite(db_sess, panel_obj) -> None:
        p_id = str(panel_obj.id)
        p_code = str(panel_obj.panel_code)
        conn = db_sess.connection()

        # Clear upstream references on any child panels fed from this panel
        conn.execute(
            _sql_text("UPDATE electrical_panels SET fed_from_panel_code = NULL WHERE fed_from_panel_code = :c"),
            {"c": p_code},
        )

        tables = [
            r[0]
            for r in conn.execute(
                _sql_text("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
            ).fetchall()
        ]

        # Build foreign-key map: parent_table -> [(child_table, child_col, parent_col)]
        fk_children = {}
        for tbl in tables:
            rows = conn.execute(_sql_text(f"PRAGMA foreign_key_list({_quote_ident(tbl)})")).fetchall()
            for row in rows:
                # row: (id, seq, table, from, to, on_update, on_delete, match)
                parent_tbl, from_col, to_col = row[2], row[3], (row[4] or "id")
                fk_children.setdefault(parent_tbl, []).append((tbl, from_col, to_col))

        def _purge_dependents(target_tbl: str, target_col: str, values: list[str], depth: int = 0):
            if not values or depth > 6:
                return
            for child_tbl, child_col, parent_col in fk_children.get(target_tbl, []):
                if child_col != child_col or (parent_col and parent_col != target_col):
                    continue
                if child_tbl == "electrical_panels":
                    continue
                # Check if child_tbl itself has children referencing its primary key 'id'
                if child_tbl in fk_children:
                    c_cols = [
                        r[1]
                        for r in conn.execute(_sql_text(f"PRAGMA table_info({_quote_ident(child_tbl)})")).fetchall()
                    ]
                    if "id" in c_cols:
                        child_ids = []
                        for v in values:
                            found = conn.execute(
                                _sql_text(
                                    f"SELECT id FROM {_quote_ident(child_tbl)} WHERE {_quote_ident(child_col)} = :v"
                                ),
                                {"v": v},
                            ).fetchall()
                            child_ids.extend([ str(x[0]) for x in found if x[0] is not None ])
                        if child_ids:
                            _purge_dependents(child_tbl, "id", child_ids, depth + 1)

                for v in values:
                    conn.execute(
                        _sql_text(f"DELETE FROM {_quote_ident(child_tbl)} WHERE {_quote_ident(child_col)} = :v"),
                        {"v": v},
                    )

        _purge_dependents("electrical_panels", "id", [p_id])
        _purge_dependents("electrical_panels", "panel_code", [p_code])

        if "media_assets" in tables:
            conn.execute(
                _sql_text(
                    "DELETE FROM media_assets WHERE entity_type = 'panel' AND entity_id IN (:pid, :pcode)"
                ),
                {"pid": p_id, "pcode": p_code},
            )
        if "user_access_scopes" in tables:
            conn.execute(
                _sql_text(
                    "DELETE FROM user_access_scopes WHERE scope_type = 'panel_code' AND scope_value = :pcode"
                ),
                {"pcode": p_code},
            )

        conn.execute(_sql_text("DELETE FROM electrical_panels WHERE id = :pid"), {"pid": p_id})
        db_sess.commit()
        db_sess.expire_all()

    def _unlink_panel_from_tr(db_sess, panel_obj) -> str:
        conn = db_sess.connection()
        cols = conn.execute(_sql_text("PRAGMA table_info(electrical_panels)")).fetchall()
        tr_notnull = any(r[1] == "transformer_number" and int(r[3] or 0) == 1 for r in cols)
        p_code = str(panel_obj.panel_code)
        conn.execute(
            _sql_text("UPDATE electrical_panels SET fed_from_panel_code = NULL WHERE fed_from_panel_code = :c"),
            {"c": p_code},
        )
        if not tr_notnull:
            conn.execute(
                _sql_text(
                    "UPDATE electrical_panels SET transformer_number = NULL, fed_from_panel_code = NULL WHERE id = :pid"
                ),
                {"pid": str(panel_obj.id)},
            )
            db_sess.commit()
            db_sess.expire_all()
            return "unlinked"
        _cascade_delete_panel_sqlite(db_sess, panel_obj)
        return "deleted_panel"

    for _fname, _fn in list(g.items()):
        if not callable(_fn) or _fname.startswith("_") or getattr(_fn, "_jade_v44_del_wrapped", False):
            continue
        low = _fname.lower()
        if not (("delete" in low or "remove" in low) and ("box" in low or "node" in low)):
            continue

        try:
            _src = _insp.getsource(_fn)
        except Exception:
            _src = ""
        _returns_tuple = bool(re.search(r"return\s*\(?\s*(?:True|False)\s*,\s*\d{3}\s*,", _src))

        @_ft.wraps(_fn)
        def _wrapped(*args, __orig=_fn, __ret_tuple=_returns_tuple, **kwargs):
            sig = _insp.signature(__orig)
            bound = sig.bind_partial(*args, **kwargs)

            db_sess = None
            box_param = None
            raw_box_id = None
            for pname, pval in bound.arguments.items():
                if db_sess is None and hasattr(pval, "query"):
                    db_sess = pval
                elif isinstance(pval, str) and any(k in pname.lower() for k in ("box", "node", "id", "code")):
                    box_param = pname
                    raw_box_id = pval

            req_target = None
            req_alt = None
            node_kind = ""
            panel_action = "delete_panel"
            try:
                import flask as _fl
                if _fl.has_request_context():
                    req_target = _fl.request.args.get("target_id")
                    req_alt = _fl.request.args.get("alt_id")
                    node_kind = (_fl.request.args.get("node_kind") or "").lower()
                    panel_action = (_fl.request.args.get("panel_action") or "delete_panel").lower()
            except Exception:
                pass

            effective_id = (req_target or raw_box_id or "").strip()
            if box_param and effective_id:
                bound.arguments[box_param] = effective_id

            def _make_ok_response(payload_dict: dict):
                if __ret_tuple:
                    return (True, 200, payload_dict)
                return payload_dict

            def _is_err_result(res) -> bool:
                if isinstance(res, tuple) and len(res) >= 2:
                    return (not bool(res[0])) or int(res[1]) >= 400
                if isinstance(res, dict):
                    return bool(res.get("error")) or (res.get("ok") is False)
                return False

            # 1. Explicit or detected Panel Box deletion / unlinking
            clean_code = effective_id
            for pref in ("panel:", "pnl:", "node:"):
                if clean_code.lower().startswith(pref):
                    clean_code = clean_code[len(pref) :].strip()

            panel_obj = None
            if db_sess is not None and _EP is not None and node_kind != "custom":
                try:
                    panel_obj = (
                        db_sess.query(_EP)
                        .filter((_EP.panel_code == clean_code) | (_EP.id == clean_code))
                        .first()
                    )
                except Exception:
                    panel_obj = None

            if panel_obj is not None and (node_kind == "panel" or node_kind == ""):
                # Also let __orig clean any saved layout coordinates for this node if present
                for cand_id in {effective_id, clean_code, req_alt or ""}:
                    if not cand_id or not box_param:
                        continue
                    try:
                        bound.arguments[box_param] = cand_id
                        __orig(*bound.args, **bound.kwargs)
                    except Exception:
                        pass

                act = _unlink_panel_from_tr(db_sess, panel_obj) if panel_action == "unlink" else (
                    _cascade_delete_panel_sqlite(db_sess, panel_obj) or "deleted_panel"
                )
                return _make_ok_response({"ok": True, "deleted_id": clean_code, "action": act})

            # 2. Custom Box deletion (trying exact ID, alt ID, and stripped prefix ID)
            candidates = []
            for cid in (
                effective_id,
                req_alt or "",
                effective_id.split(":", 1)[1] if ":" in effective_id else "",
                (req_alt or "").split(":", 1)[1] if ":" in (req_alt or "") else "",
            ):
                cid = cid.strip()
                if cid and cid not in candidates:
                    candidates.append(cid)

            last_res = None
            for cid in (candidates or [effective_id]):
                if box_param:
                    bound.arguments[box_param] = cid
                last_res = __orig(*bound.args, **bound.kwargs)
                if not _is_err_result(last_res):
                    return last_res

            return last_res

        _wrapped._jade_v44_del_wrapped = True
        g[_fname] = _wrapped


import re
_jade_install_v44_universal_box_deleter()
# === JADE_TR_DIAGRAM_DELETE_V44_END ===


# === JADE_UNIFIED_TREE_PERM_V67_START ===
def _jade_install_v67_unified_add_panel_tree_perm() -> None:
    import functools as _ft67
    g = globals()
    orig_build = g.get("build_transformer_diagram_payload")
    orig_save = g.get("save_transformer_diagram_layout")
    orig_add = g.get("add_box_or_attach_panel_to_tr")
    orig_del = g.get("delete_custom_box_from_tr")

    def _check_v67(db_session, actor, tr_num):
        # JADE_V71: Strictly restrict SLD diagram box add/reorder/delete to Admin account only
        from app.services.feeder_tree_link_v65 import _make_admin_proxy
        is_adm = (getattr(actor, "role", "") == "admin")
        if not is_adm:
            return False, "admin_privilege_required", 403, None
        return True, "ok", 200, _make_admin_proxy(actor)

    if callable(orig_build) and not getattr(orig_build, "_v67_wrapped", False):
        @_ft67.wraps(orig_build)
        def _build_v67(uploads_dir, db_session, actor, tr_num, *a, **kw):
            ok_b, code_b, body_b = orig_build(uploads_dir, db_session, actor, tr_num, *a, **kw)
            if isinstance(body_b, dict) and code_b == 200:
                can_t, _, _, _ = _check_v67(db_session, actor, tr_num)
                body_b["can_edit_diagram"] = bool(can_t)
                body_b["can_add_panel"] = bool(can_t)
                body_b["can_manage_tree"] = bool(can_t)
            return (ok_b, code_b, body_b)
        _build_v67._v67_wrapped = True
        g["build_transformer_diagram_payload"] = _build_v67

    for fn_name, orig_fn in (
        ("save_transformer_diagram_layout", orig_save),
        ("add_box_or_attach_panel_to_tr", orig_add),
        ("delete_custom_box_from_tr", orig_del),
    ):
        if callable(orig_fn) and not getattr(orig_fn, "_v67_wrapped", False):
            @_ft67.wraps(orig_fn)
            def _write_v67(uploads_dir, db_session, actor, tr_num, *a, __f=orig_fn, **kw):
                can_t, reason_t, code_t, proxy_t = _check_v67(db_session, actor, tr_num)
                if not can_t:
                    return (False, code_t, {"ok": False, "error": reason_t})
                eff = actor if getattr(actor, "role", "") == "admin" else proxy_t
                return __f(uploads_dir, db_session, eff, tr_num, *a, **kw)
            _write_v67._v67_wrapped = True
            g[fn_name] = _write_v67


_jade_install_v67_unified_add_panel_tree_perm()
# === JADE_UNIFIED_TREE_PERM_V67_END ===
