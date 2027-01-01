"""Bidirectional Feeder Path <-> Transformer SLD Tree Integration Service (v65).

All endpoints live under `/api/transformers/<int:tr_num>/diagram/...` so they pass
`routes.py`'s `before_request` diagram path whitelist automatically while enforcing
full `_actor(db)` authentication and transformer RBAC scopes.
"""
from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from flask import jsonify, request
from sqlalchemy.orm.attributes import flag_modified

from app.models.panels import ElectricalPanel
from app.services import tr_diagrams as _trd


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _make_admin_proxy(actor: Any) -> Any:
    class _Proxy:
        role = "admin"
        user_id = getattr(actor, "user_id", "system")
        permissions = ("add_panel", "view_panel_details")

        class scope:
            all_factory = True

    return _Proxy()



def _detect_panel_tr_from_saved_diagrams_or_paths(uploads_dir: Path, panel_obj: ElectricalPanel | None) -> int | None:
    if panel_obj is None:
        return None
    if getattr(panel_obj, "transformer_number", None) in (1, 2, 3, 4, 5, 6):
        return int(panel_obj.transformer_number)
    pcode = str(getattr(panel_obj, "panel_code", "") or "").strip()
    if pcode:
        for tn in range(1, 7):
            try:
                doc = _trd.load_saved_tr_layout(uploads_dir, tn)
                nodes_dict = doc.get("nodes") if isinstance(doc.get("nodes"), dict) else {}
                if pcode in nodes_dict:
                    return tn
                for k in nodes_dict.keys():
                    if str(k).strip().lower() == pcode.lower():
                        return tn
            except Exception:
                pass
    raw_sp = getattr(panel_obj, "stage_photos", None)
    if isinstance(raw_sp, str):
        try:
            import json as _j
            raw_sp = _j.loads(raw_sp)
        except Exception:
            raw_sp = {}
    if isinstance(raw_sp, dict):
        import re as _re
        for fp in (raw_sp.get("feeding_paths") or raw_sp.get("paths") or []):
            if not isinstance(fp, dict):
                continue
            tl = fp.get("tree_link")
            if isinstance(tl, dict) and tl.get("tr_num") in (1, 2, 3, 4, 5, 6):
                return int(tl["tr_num"])
            for st in (fp.get("steps") or []):
                if isinstance(st, dict) and st.get("element_type") in ("transformer", "tr_room"):
                    txt = f"{st.get('code') or ''} {st.get('title') or ''}"
                    txt_ascii = txt.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789"))
                    m = _re.search(r"[1-6]", txt_ascii)
                    if m:
                        return int(m.group(0))
    return None

def actor_has_add_panel_and_tree_perm(db_session: Any, actor: Any) -> bool:
    """Unified permission check: 'add_panel' governs BOTH Add New Panel AND Transformer Path Tree."""
    if actor is None:
        return False
    role = str(getattr(actor, "role", "") or "").lower()
    if role == "admin":
        return True
    if role != "technician":
        return False
    raw_perms = getattr(actor, "permissions", None)
    if raw_perms is not None:
        perms = set(raw_perms or ())
        return bool(perms & {"manage_tr_paths", "add_panel"})
    if hasattr(db_session, "scalars") and getattr(actor, "user_id", None):
        try:
            from sqlalchemy import select
            from app.models.authorization import UserPermission
            rows = list(
                db_session.scalars(
                    select(UserPermission.permission).where(UserPermission.user_id == actor.user_id)
                ).all()
            )
            return bool(set(rows) & {"manage_tr_paths", "add_panel"})
        except Exception:
            return False
    return False


def can_actor_manage_tr_tree(
    db_session: Any,
    actor: Any,
    tr_num: int,
    panel_obj: Any | None = None,
) -> tuple[bool, str, int]:
    """Strict server check unifying 'add_panel' + Transformer Path Tree + UserAccessScope."""
    if actor is None:
        return (False, "unauthenticated", 401)
    role = str(getattr(actor, "role", "") or "").lower()
    if role == "admin":
        return (True, "ok", 200)
    if role == "visitor":
        return (False, "visitor_read_only", 403)
    if not actor_has_add_panel_and_tree_perm(db_session, actor):
        return (False, "add_panel_and_tree_permission_required", 403)

    is_full, buckets = _trd._load_actor_scope_buckets(db_session, actor)
    if is_full:
        return (True, "ok", 200)
    if not buckets.get("_has_any_row"):
        return (False, "outside_access_scope", 403)

    tr_scopes = buckets.get("transformer") or set()
    if tr_scopes and str(int(tr_num)) not in tr_scopes:
        return (False, "outside_access_scope", 403)

    if panel_obj is not None:
        if _trd._is_panel_authorized_for_actor(panel_obj, int(tr_num), is_full, buckets):
            return (True, "ok", 200)
        return (False, "outside_access_scope", 403)

    has_sub_filters = bool(
        buckets.get("panel_code")
        or buckets.get("department")
        or buckets.get("floor")
        or buckets.get("hall")
        or buckets.get("warehouse")
    )
    if not has_sub_filters:
        return (True, "ok", 200) if tr_scopes else (False, "outside_access_scope", 403)

    try:
        panels = db_session.query(ElectricalPanel).filter(ElectricalPanel.transformer_number == int(tr_num)).all()
        if any(_trd._is_panel_authorized_for_actor(ep, int(tr_num), is_full, buckets) for ep in panels):
            return (True, "ok", 200)
    except Exception:
        pass
    if tr_scopes and str(int(tr_num)) in tr_scopes:
        return (True, "ok", 200)
    return (False, "outside_access_scope", 403)


def _can_edit_panel_for_tr(db_session: Any, actor: Any, tr_num: int, panel_obj: Any | None = None) -> bool:
    if actor is None:
        return False
    role = str(getattr(actor, "role", "") or "").lower()
    if role == "admin":
        return True
    if role != "technician":
        return False
    perms = set(getattr(actor, "permissions", ()) or ())
    if not (perms & {"edit_all_panels", "manage_tr_paths", "create_panel", "add_panel"}):
        return False
    is_full, buckets = _trd._load_actor_scope_buckets(db_session, actor)
    if is_full:
        return True
    if not buckets.get("_has_any_row"):
        return False
    tr_scopes = buckets.get("transformer") or set()
    if tr_scopes and str(int(tr_num)) not in tr_scopes:
        return False
    if panel_obj is not None:
        return bool(_trd._is_panel_authorized_for_actor(panel_obj, int(tr_num), is_full, buckets))
    return True


def _get_authorized_transformers(db_session: Any, actor: Any) -> list[int]:
    is_full, buckets = _trd._load_actor_scope_buckets(db_session, actor)
    if is_full or getattr(actor, "role", "") == "admin":
        return [1, 2, 3, 4, 5, 6]
    tr_scopes = buckets.get("transformer") or set()
    if tr_scopes:
        out = sorted(int(x) for x in tr_scopes if str(x).isdigit() and 1 <= int(x) <= 6)
        if out:
            return out
    panels = db_session.query(ElectricalPanel).all()
    found: set[int] = set()
    for p in panels:
        tn = getattr(p, "transformer_number", None)
        if tn and 1 <= int(tn) <= 6 and _trd._is_panel_authorized_for_actor(p, int(tn), is_full, buckets):
            found.add(int(tn))
    return sorted(found) if found else [1, 2, 3, 4, 5, 6]


def _extract_node_amp(node_dict: dict[str, Any], saved_entry: dict[str, Any] | None = None, panel_obj: Any | None = None) -> str:
    for k in ("branch_info", "branch_label", "feeder_breaker_info", "amp_label", "breaker_info"):
        v = str(node_dict.get(k) or "").strip()
        if v:
            return v
    if isinstance(saved_entry, dict):
        for k in ("branch_info", "branch_label", "feeder_breaker_info", "amp_label"):
            v = str(saved_entry.get(k) or "").strip()
            if v:
                return v
    if panel_obj is not None:
        for attr in ("feeder_breaker_info", "rated_current_a", "main_breaker_rating"):
            v = str(getattr(panel_obj, attr, "") or "").strip()
            if v and v != "قياسي":
                return v
    return ""


def _normalize_parent_code(raw_parent: Any, valid_codes: set[str], self_code: str = "") -> str:
    pc = str(raw_parent or "").strip()
    if not pc or pc.upper() in ("TR", "BUSBAR", "MAIN_BUSBAR", "NONE", "NULL") or pc == self_code:
        return "TR"
    if pc in valid_codes:
        return pc
    low_map = {c.lower(): c for c in valid_codes}
    if pc.lower() in low_map and low_map[pc.lower()] != self_code:
        return low_map[pc.lower()]
    return "TR"


def _build_enriched_tr_tree(uploads_dir: Path, db_session: Any, actor: Any, tr_num: int, target_panel_code: str = "") -> dict[str, Any]:
    _ok, _status, payload = _trd.build_transformer_diagram_payload(uploads_dir, db_session, actor, int(tr_num))
    saved_doc = _trd.load_saved_tr_layout(uploads_dir, int(tr_num))
    saved_nodes_map = saved_doc.get("nodes") if isinstance(saved_doc.get("nodes"), dict) else {}

    raw_nodes = payload.get("nodes") if isinstance(payload, dict) and isinstance(payload.get("nodes"), list) else []
    busbar_label = str((payload or {}).get("busbar_label") or saved_doc.get("busbar_label") or "").strip()

    panels_by_code: dict[str, ElectricalPanel] = {}
    for ep in db_session.query(ElectricalPanel).all():
        if ep.panel_code:
            panels_by_code[str(ep.panel_code)] = ep

    node_map: dict[str, dict[str, Any]] = {}
    ordered_codes: list[str] = []
    for idx, rn in enumerate(raw_nodes):
        if not isinstance(rn, dict):
            continue
        code = str(rn.get("panel_code") or rn.get("id") or "").strip()
        if not code or code in node_map:
            continue
        ep = panels_by_code.get(code)
        saved_entry = saved_nodes_map.get(code) if isinstance(saved_nodes_map, dict) else None
        amp = _extract_node_amp(rn, saved_entry, ep)
        node_map[code] = {
            "code": code,
            "display_code": str(rn.get("display_code") or code),
            "name": str(rn.get("name") or (ep.name if ep else code) or code),
            "node_kind": str(rn.get("node_kind") or ("panel" if ep else "custom_box")),
            "panel_type": str(rn.get("panel_type") or (ep.panel_type if ep else "box") or "distribution"),
            "health": str(rn.get("health") or rn.get("status") or "normal"),
            "raw_parent": str(
                rn.get("parent_code")
                or (saved_entry or {}).get("parent_code")
                or (ep.fed_from_panel_code if ep else "")
                or "TR"
            ),
            "amp": amp,
            "order": int(rn.get("order", idx)),
            "department": str(getattr(ep, "department", "") or ""),
            "hall": str(getattr(ep, "hall", "") or ""),
        }
        ordered_codes.append(code)

    valid_codes = set(node_map.keys())
    for code, nd in node_map.items():
        nd["parent_code"] = _normalize_parent_code(nd["raw_parent"], valid_codes, self_code=code)

    # Break any accidental pre-existing cycles
    for code, nd in node_map.items():
        seen = {code}
        cur = nd["parent_code"]
        while cur != "TR" and cur in node_map:
            if cur in seen:
                nd["parent_code"] = "TR"
                break
            seen.add(cur)
            cur = node_map[cur]["parent_code"]

    target_clean = (target_panel_code or "").strip()
    descendants: set[str] = set()
    if target_clean and target_clean in node_map:
        descendants.add(target_clean)
        changed = True
        while changed:
            changed = False
            for c, nd in node_map.items():
                if c not in descendants and nd["parent_code"] in descendants:
                    descendants.add(c)
                    changed = True

    def build_chain_to(code: str) -> list[dict[str, Any]]:
        chain_rev: list[dict[str, Any]] = []
        cur = code
        guard: set[str] = set()
        while cur != "TR" and cur in node_map and cur not in guard:
            guard.add(cur)
            n = node_map[cur]
            chain_rev.append(
                {
                    "kind": n["node_kind"],
                    "code": n["code"],
                    "display_code": n["display_code"],
                    "name": n["name"],
                    "panel_type": n["panel_type"],
                    "amp": n["amp"],
                }
            )
            cur = n["parent_code"]
        chain_rev.reverse()
        root_item = {
            "kind": "tr",
            "code": f"TR {int(tr_num)}",
            "display_code": f"TR {int(tr_num)}",
            "name": f"البسبار الرئيسي لمحول {int(tr_num)}",
            "busbar_label": busbar_label,
            "amp": "",
        }
        return [root_item] + chain_rev

    children_by_parent: dict[str, list[str]] = {"TR": []}
    for c in ordered_codes:
        children_by_parent.setdefault(c, [])
    for c in ordered_codes:
        p = node_map[c]["parent_code"]
        children_by_parent.setdefault(p if p in node_map else "TR", []).append(c)

    tree_options: list[dict[str, Any]] = []
    visited_dfs: set[str] = set()

    def dfs(parent_key: str, depth: int) -> None:
        for child_code in children_by_parent.get(parent_key, []):
            if child_code in visited_dfs:
                continue
            visited_dfs.add(child_code)
            nd = node_map[child_code]
            chain = build_chain_to(child_code)
            tree_options.append(
                {
                    "code": nd["code"],
                    "display_code": nd["display_code"],
                    "name": nd["name"],
                    "node_kind": nd["node_kind"],
                    "panel_type": nd["panel_type"],
                    "health": nd["health"],
                    "parent_code": nd["parent_code"],
                    "amp": nd["amp"],
                    "depth": depth,
                    "chain": chain,
                    "chain_text": " ⬅ ".join(x["display_code"] for x in chain),
                    "disabled_cycle": child_code in descendants,
                    "is_self": child_code == target_clean,
                }
            )
            dfs(child_code, depth + 1)

    dfs("TR", 1)
    for c in ordered_codes:
        if c not in visited_dfs:
            dfs(node_map[c]["parent_code"], 1)

    target_node = node_map.get(target_clean)
    target_chain = build_chain_to(target_clean) if target_node else [
        {
            "kind": "tr",
            "code": f"TR {int(tr_num)}",
            "display_code": f"TR {int(tr_num)}",
            "name": f"البسبار الرئيسي لمحول {int(tr_num)}",
            "busbar_label": busbar_label,
            "amp": "",
        }
    ]

    return {
        "tr_num": int(tr_num),
        "busbar_label": busbar_label,
        "panels_count": sum(1 for n in node_map.values() if n["node_kind"] != "custom_box"),
        "boxes_count": sum(1 for n in node_map.values() if n["node_kind"] == "custom_box"),
        "options": tree_options,
        "target_in_tree": target_node is not None,
        "target_parent_code": target_node["parent_code"] if target_node else None,
        "target_amp": target_node["amp"] if target_node else "",
        "target_chain": target_chain,
    }


def _resolve_nearest_real_panel_ancestor(db_session: Any, tr_num: int, parent_code: str, uploads_dir: Path) -> ElectricalPanel | None:
    if not parent_code or parent_code == "TR":
        return None
    ep = db_session.query(ElectricalPanel).filter_by(panel_code=parent_code).first()
    if ep is not None:
        return ep
    doc = _trd.load_saved_tr_layout(uploads_dir, int(tr_num))
    cboxes = {str(b.get("id") or b.get("panel_code") or ""): b for b in (doc.get("custom_boxes") or []) if isinstance(b, dict)}
    nodes_map = doc.get("nodes") if isinstance(doc.get("nodes"), dict) else {}
    cur = parent_code
    seen: set[str] = set()
    while cur and cur != "TR" and cur not in seen:
        seen.add(cur)
        ep_try = db_session.query(ElectricalPanel).filter_by(panel_code=cur).first()
        if ep_try is not None:
            return ep_try
        nxt = ""
        if cur in nodes_map and isinstance(nodes_map[cur], dict):
            nxt = str(nodes_map[cur].get("parent_code") or "")
        elif cur in cboxes:
            nxt = str(cboxes[cur].get("parent_code") or "")
        cur = nxt
    return None


def sync_panel_into_tr_tree(
    uploads_dir: Path,
    db_session: Any,
    actor: Any,
    panel_obj: ElectricalPanel,
    *,
    tr_num: int,
    parent_code: str,
    branch_amp: str,
) -> dict[str, Any]:
    """Synchronize panel's feeder parent & breaker ampere pill directly into tr_<N>.json and ElectricalPanel."""
    old_tr = getattr(panel_obj, "transformer_number", None)
    new_tr = int(tr_num)
    clean_parent = str(parent_code or "TR").strip() or "TR"
    if clean_parent == panel_obj.panel_code:
        clean_parent = "TR"
    clean_amp = str(branch_amp or "").strip()[:80]

    if old_tr and int(old_tr) != new_tr:
        old_doc = _trd.load_saved_tr_layout(uploads_dir, int(old_tr))
        if isinstance(old_doc.get("nodes"), dict) and panel_obj.panel_code in old_doc["nodes"]:
            old_doc["nodes"].pop(panel_obj.panel_code, None)
            old_doc["updated_at"] = _now_iso()
            _trd._save_tr_layout_file(uploads_dir, int(old_tr), old_doc)

    upstream_ep = _resolve_nearest_real_panel_ancestor(db_session, new_tr, clean_parent, uploads_dir)
    panel_obj.transformer_number = new_tr
    panel_obj.fed_from_panel_code = upstream_ep.panel_code if upstream_ep is not None else None
    if hasattr(panel_obj, "upstream_panel_id"):
        try:
            panel_obj.upstream_panel_id = upstream_ep.id if upstream_ep is not None else None
        except Exception:
            pass
    if clean_amp:
        panel_obj.feeder_breaker_info = clean_amp

    db_session.flush()

    adm_proxy = _make_admin_proxy(actor)
    _ok, _st, diag_body = _trd.build_transformer_diagram_payload(uploads_dir, db_session, adm_proxy, new_tr)
    nodes_list = list(diag_body.get("nodes") or []) if isinstance(diag_body, dict) else []
    valid_codes = {str(n.get("panel_code") or "").strip() for n in nodes_list if isinstance(n, dict)}
    if clean_parent != "TR" and clean_parent not in valid_codes:
        clean_parent = "TR"

    found_in_list = False
    for n in nodes_list:
        if not isinstance(n, dict):
            continue
        if str(n.get("panel_code") or "") == str(panel_obj.panel_code):
            n["parent_code"] = clean_parent
            for k in ("branch_info", "branch_label", "feeder_breaker_info", "amp_label"):
                n[k] = clean_amp
            found_in_list = True
            break

    if not found_in_list:
        nodes_list.append(
            {
                "panel_code": str(panel_obj.panel_code),
                "display_code": str(panel_obj.panel_code),
                "name": str(panel_obj.name or panel_obj.panel_code),
                "node_kind": "panel",
                "panel_type": str(panel_obj.panel_type or "distribution"),
                "parent_code": clean_parent,
                "branch_info": clean_amp,
                "branch_label": clean_amp,
                "feeder_breaker_info": clean_amp,
                "order": len(nodes_list),
            }
        )

    try:
        _trd.save_transformer_diagram_layout(
            uploads_dir,
            db_session,
            adm_proxy,
            new_tr,
            {
                "busbar_label": (diag_body or {}).get("busbar_label", ""),
                "nodes": nodes_list,
            },
        )
    except Exception:
        pass

    saved_doc = _trd.load_saved_tr_layout(uploads_dir, new_tr)
    nodes_dict = dict(saved_doc.get("nodes") or {})
    cur_entry = dict(nodes_dict.get(panel_obj.panel_code) or {})
    cur_entry["parent_code"] = clean_parent
    cur_entry["branch_info"] = clean_amp
    cur_entry["branch_label"] = clean_amp
    cur_entry["feeder_breaker_info"] = clean_amp
    if "order" not in cur_entry:
        cur_entry["order"] = len(nodes_dict)
    nodes_dict[panel_obj.panel_code] = cur_entry
    saved_doc["nodes"] = nodes_dict
    saved_doc["updated_at"] = _now_iso()
    _trd._save_tr_layout_file(uploads_dir, new_tr, saved_doc)

    db_session.commit()

    enriched = _build_enriched_tr_tree(uploads_dir, db_session, actor, new_tr, target_panel_code=panel_obj.panel_code)
    return {
        "tr_num": new_tr,
        "parent_code": clean_parent,
        "branch_amp": clean_amp,
        "chain": enriched["target_chain"],
    }


def _extract_panel_ext_photo(ep: ElectricalPanel | None) -> list[dict[str, Any]]:
    if ep is None:
        return []
    sp = getattr(ep, "stage_photos", None)
    if not isinstance(sp, dict):
        return []
    ext_list = sp.get("exterior_photos")
    if isinstance(ext_list, list) and ext_list:
        first = ext_list[0]
        if isinstance(first, dict) and (first.get("media_id") or first.get("inline_src")):
            return [
                {
                    "media_id": str(first.get("media_id") or ""),
                    "inline_src": str(first.get("inline_src") or ""),
                    "note": str(first.get("note") or first.get("description") or f"صورة اللوحة: {ep.name}"),
                }
            ]
    ext = sp.get("exterior")
    if isinstance(ext, dict) and (ext.get("media_id") or ext.get("inline_src")):
        return [
            {
                "media_id": str(ext.get("media_id") or ""),
                "inline_src": str(ext.get("inline_src") or ""),
                "note": str(ext.get("note") or ext.get("description") or f"صورة اللوحة: {ep.name}"),
            }
        ]
    return []



# ==============================================================================
# V93 SMART UNIFIED PATH & ZERO-DUPLICATE PHOTO ENGINE
#   - Merges 'غرفة لوحة توزيع المحول + لوحة توزيع المحول' into ONE unified step
#   - Merges 'غرفة المحول + المحول الرئيسي + Data Plate' into ONE unified step
#   - Deduplicates photos by MediaAsset.sha256_hex + media_id + inline_src across the entire path
#   - Enriches every step with structured electrical & location metadata ('step_meta_v93')
# ==============================================================================
import re


def _load_media_sha_map_v93(db_session: Any) -> dict[str, str]:
    """Map media_id -> sha256_hex so identical photos uploaded twice under different UUIDs never repeat!"""
    sha_map: dict[str, str] = {}
    try:
        from app.models.operations_extended import MediaAsset
        for row in db_session.query(MediaAsset).all():
            mid = str(getattr(row, "id", "") or "").strip()
            sha = str(getattr(row, "sha256_hex", "") or "").strip()
            if mid and sha:
                sha_map[mid] = f"sha:{sha}"
    except Exception:
        pass
    return sha_map


def _photo_fingerprint_v93(ph: dict[str, Any], sha_map: dict[str, str] | None = None) -> str:
    mid = str(ph.get("media_id") or ph.get("photo_id") or "").strip()
    if mid:
        if sha_map and mid in sha_map:
            return sha_map[mid]
        return f"mid:{mid}"
    inl = str(ph.get("inline_src") or "").strip()
    if inl:
        return f"inl:{inl[:120]}:{len(inl)}"
    return ""


def _clean_photo_entry_v93(raw: Any, fallback_note: str = "") -> dict[str, str] | None:
    if not isinstance(raw, dict):
        return None
    mid = str(raw.get("media_id") or raw.get("photo_id") or "").strip()
    inl = str(raw.get("inline_src") or "").strip()
    if not mid and not inl:
        return None
    raw_nt = raw.get("note")
    if raw_nt is None:
        raw_nt = raw.get("description")
    if raw_nt is None:
        raw_nt = raw.get("caption")
    note = str(raw_nt if raw_nt is not None else fallback_note).strip()
    return {
        "media_id": mid,
        "inline_src": inl,
        "note": note,
        "description": note,
    }


def _dedup_append_photos_v93(
    target_list: list[dict[str, str]],
    candidates: list[Any],
    sha_map: dict[str, str] | None = None,
    global_seen: set[str] | None = None,
    fallback_note: str = "",
) -> None:
    local_seen = {_photo_fingerprint_v93(p, sha_map) for p in target_list}
    local_seen.discard("")
    for cand in (candidates or []):
        c = _clean_photo_entry_v93(cand, fallback_note)
        if not c:
            continue
        fp_sig = _photo_fingerprint_v93(c, sha_map)
        if not fp_sig or fp_sig in local_seen:
            continue
        if global_seen is not None and fp_sig in global_seen:
            continue
        local_seen.add(fp_sig)
        if global_seen is not None:
            global_seen.add(fp_sig)
        target_list.append(c)


def _norm_ar_v93(txt: str | None) -> str:
    s = str(txt or "").strip().lower()
    s = re.sub(r"[أإآ]", "ا", s)
    s = s.replace("ة", "ه").replace("ى", "ي")
    return re.sub(r"\s+", " ", s)


def _is_main_tr_dist_panel_v93(ep: ElectricalPanel) -> bool:
    """True when `ep` is the Main Transformer Distribution Panel ('لوحة توزيع المحول' / 'لوحة رئيسية للمحول' / MDB / MDP / ROOT)."""
    raw_fed = str(getattr(ep, "fed_from_panel_code", "") or "").strip().upper()
    n_pt = _norm_ar_v93(getattr(ep, "panel_type", ""))
    p_code = str(getattr(ep, "panel_code", "") or "").strip().upper()
    if "خارج غرفه" in n_pt or "فرعيه" in n_pt or "-ODP-" in p_code or "-SDP-" in p_code:
        return False
    if not raw_fed or raw_fed == "TR":
        return True
    if any(k in n_pt for k in ("رئيسيه للمحول", "عمومي المحول", "لوحه توزيع المحول", "توزيع المحول")) or n_pt in ("main", "mdb", "mdp"):
        return True
    if "-MDP-" in p_code or p_code.startswith(("MDB", "MDP")):
        return True
    return False


def _is_self_load_step_v93(step: dict[str, Any], panel_obj: ElectricalPanel) -> bool:
    if not isinstance(step, dict) or panel_obj is None:
        return False
    p_code = str(panel_obj.panel_code or "").strip().upper()
    s_code = str(step.get("code") or "").strip().upper()
    s_title = str(step.get("title") or "").strip()
    e_type = str(step.get("element_type") or "").strip().lower()
    if p_code and s_code == p_code and e_type in ("panel", "main_tr_panel", "other", ""):
        return True
    if "لوحة الحمل" in s_title or "اللوحة المستهدفة" in s_title:
        return True
    return False


def _is_mdp_room_step_v93(st: dict[str, Any]) -> bool:
    """Detect separate 'غرفة لوحة توزيع المحول' / 'غرفة توزيع المحول' steps so they merge into the MDP panel step!"""
    n = _norm_ar_v93(f"{st.get('title', '')} {st.get('description', '')}")
    return ("غرفه لوحه توزيع" in n) or ("غرفه توزيع المحول" in n) or ("غرفه اللوحه الرئيسيه" in n)


def _is_any_transformer_or_room_or_dp_step_v93(st: dict[str, Any]) -> bool:
    """Detect ANY 'غرفة المحول', 'المحول الرئيسي', or 'Data Plate المحول' step so all 3 unify into ONE source card!"""
    if _is_mdp_room_step_v93(st):
        return False
    et = str(st.get("element_type") or "").strip().lower()
    if et in ("transformer", "tr_room", "dataplate", "transformer_unified"):
        return True
    code_up = str(st.get("code") or "").strip().upper()
    if re.match(r"^TR(?:[-\s]*(?:ROOM|DATAPLATE|[0-9]+))+$", code_up):
        return True
    n = _norm_ar_v93(f"{st.get('title', '')} {st.get('code', '')}")
    return any(k in n for k in ("غرفه المحول", "غرفه محول", "المحول الرئيسي", "data plate", "dataplate", "لوحه بيانات المحول"))


def _dedup_and_rescue_panel_own_photos_v93(panel_obj: ElectricalPanel, sha_map: dict[str, str]) -> None:
    """1) Rescue any self-step photos (or 'غرفة لوحة توزيع المحول' photos if this panel is MDP) into panel's own photos,
       2) Deduplicate exterior_photos & interior_photos by sha256_hex / media_id so Load Panel ('أولاً') has zero duplicates!
    """
    if panel_obj is None:
        return
    sp = dict(panel_obj.stage_photos or {}) if isinstance(panel_obj.stage_photos, dict) else {}
    paths = _read_paths_from_stage_photos(sp)
    is_mdp = _is_main_tr_dist_panel_v93(panel_obj)

    rescued: list[dict[str, str]] = []
    for fp in paths:
        for st in (fp.get("steps") or []):
            if not isinstance(st, dict):
                continue
            if _is_self_load_step_v93(st, panel_obj) or (is_mdp and _is_mdp_room_step_v93(st)):
                raw_phs = list(st.get("photos") or [])
                if not raw_phs and (st.get("media_id") or st.get("inline_src")):
                    raw_phs = [{"media_id": st.get("media_id"), "inline_src": st.get("inline_src"), "note": st.get("note", "")}]
                _dedup_append_photos_v93(rescued, raw_phs, sha_map=sha_map)

    seen_panel: set[str] = set()
    clean_ext: list[dict[str, str]] = []
    if isinstance(sp.get("exterior_photos"), list) and sp["exterior_photos"]:
        _dedup_append_photos_v93(clean_ext, sp["exterior_photos"], sha_map=sha_map, global_seen=seen_panel)
    elif isinstance(sp.get("exterior"), dict):
        _dedup_append_photos_v93(clean_ext, [sp["exterior"]], sha_map=sha_map, global_seen=seen_panel)

    clean_int: list[dict[str, str]] = []
    if isinstance(sp.get("interior_photos"), list) and sp["interior_photos"]:
        _dedup_append_photos_v93(clean_int, sp["interior_photos"], sha_map=sha_map, global_seen=seen_panel)
    elif isinstance(sp.get("interior"), dict):
        _dedup_append_photos_v93(clean_int, [sp["interior"]], sha_map=sha_map, global_seen=seen_panel)

    # Append any rescued self-step photos that weren't already in exterior or interior
    _dedup_append_photos_v93(clean_ext, rescued, sha_map=sha_map, global_seen=seen_panel)

    changed = False
    if clean_ext != (sp.get("exterior_photos") or []):
        sp["exterior_photos"] = clean_ext
        sp["exterior"] = dict(clean_ext[0]) if clean_ext else {}
        changed = True
    if clean_int != (sp.get("interior_photos") or []):
        sp["interior_photos"] = clean_int
        sp["interior"] = dict(clean_int[0]) if clean_int else {}
        changed = True
    if changed:
        panel_obj.stage_photos = sp
        flag_modified(panel_obj, "stage_photos")


def _collect_all_panel_own_photos_ordered_v93(
    ep: ElectricalPanel | None,
    sha_map: dict[str, str],
    global_seen: set[str] | None = None,
) -> list[dict[str, str]]:
    """Collect ALL unique photos of `ep` in exact order (Room/Exterior -> Interior -> Main Breaker -> Gallery)."""
    if ep is None:
        return []
    sp = ep.stage_photos if isinstance(ep.stage_photos, dict) else {}
    ordered: list[dict[str, str]] = []
    is_mdp = _is_main_tr_dist_panel_v93(ep)

    s88 = sp.get("structured_photos_v88") if isinstance(sp.get("structured_photos_v88"), dict) else {}
    if is_mdp and isinstance(s88.get("room_exterior_photo"), dict):
        _dedup_append_photos_v93(ordered, [s88["room_exterior_photo"]], sha_map, global_seen)

    if isinstance(sp.get("exterior_photos"), list) and sp["exterior_photos"]:
        _dedup_append_photos_v93(ordered, sp["exterior_photos"], sha_map, global_seen)
    elif isinstance(sp.get("exterior"), dict):
        _dedup_append_photos_v93(ordered, [sp["exterior"]], sha_map, global_seen)

    if isinstance(sp.get("interior_photos"), list) and sp["interior_photos"]:
        _dedup_append_photos_v93(ordered, sp["interior_photos"], sha_map, global_seen)
    elif isinstance(sp.get("interior"), dict):
        _dedup_append_photos_v93(ordered, [sp["interior"]], sha_map, global_seen)

    for k_s88 in ("panel_exterior_photo", "panel_interior_photo", "main_breaker_photo", "room_exterior_photo", "dataplate_photo"):
        if isinstance(s88.get(k_s88), dict):
            _dedup_append_photos_v93(ordered, [s88[k_s88]], sha_map, global_seen)

    if isinstance(sp.get("extra_gallery"), list):
        for g in sp["extra_gallery"]:
            if isinstance(g, dict):
                lbl = str(g.get("description") or g.get("title") or "").strip()
                _dedup_append_photos_v93(ordered, [{"media_id": g.get("media_id"), "inline_src": g.get("inline_src"), "note": lbl}], sha_map, global_seen)

    return ordered


def _extract_breaker_code_clean_v93(raw_info: str | None) -> str:
    s = str(raw_info or "").strip()
    if not s:
        return ""
    for sep in ("/", "|", ":", "(", "—"):
        if sep in s:
            s = s.split(sep, 1)[0].strip()
    return s.strip()


def _find_feeding_breaker_details_v93(
    parent_ep: ElectricalPanel,
    child_ep: ElectricalPanel,
    sha_map: dict[str, str],
    global_seen: set[str],
) -> dict[str, Any] | None:
    """Return enriched breaker metadata + deduplicated breaker-only photos for the breaker in `parent_ep` feeding `child_ep`."""
    sp_c = child_ep.stage_photos if isinstance(child_ep.stage_photos, dict) else {}
    raw_fb = str(child_ep.feeder_breaker_info or "").strip()
    bcode = str(sp_c.get("parent_breaker_code_v86") or "").strip() or _extract_breaker_code_clean_v93(raw_fb)

    matched_brk: dict[str, Any] | None = None
    child_up = str(child_ep.panel_code or "").strip().upper()
    if isinstance(parent_ep.outgoing_breakers, list):
        for b in parent_ep.outgoing_breakers:
            if not isinstance(b, dict):
                continue
            c = str(b.get("code") or "").strip()
            t_list = [str(x).strip().upper() for x in (b.get("target_panel_codes") or []) if x]
            t_single = [x.strip().upper() for x in str(b.get("target_panel_code") or "").replace("،", ",").split(",") if x.strip()]
            if (bcode and c.upper() == bcode.upper()) or (child_up and child_up in (t_list + t_single)):
                matched_brk = b
                break

    brk_photos: list[dict[str, str]] = []
    shared_targets: list[str] = []
    cable_txt = ""
    label_txt = ""

    if matched_brk is not None:
        c = str(matched_brk.get("code") or bcode or "").strip()
        rat = str(matched_brk.get("rating") or "").strip()
        label_txt = str(matched_brk.get("label") or "").strip()
        cable_txt = str(matched_brk.get("cable") or "").strip()
        disp_code = f"{c} / {rat}" if (c and rat and rat not in c) else (raw_fb or c or rat)
        for tc in (matched_brk.get("target_panel_codes") or []):
            if tc and str(tc).strip() not in shared_targets:
                shared_targets.append(str(tc).strip())
        if isinstance(matched_brk.get("photos"), list):
            _dedup_append_photos_v93(brk_photos, matched_brk["photos"], sha_map, global_seen)
        if matched_brk.get("media_id") or matched_brk.get("inline_src"):
            _dedup_append_photos_v93(
                brk_photos,
                [{"media_id": matched_brk.get("media_id"), "inline_src": matched_brk.get("inline_src"), "note": matched_brk.get("photo_note") or ""}],
                sha_map,
                global_seen,
            )
    else:
        disp_code = raw_fb or bcode

    if not disp_code:
        return None

    # Also check any breaker step photos attached on child_ep's feeding_paths for this breaker
    for fp in _read_paths_from_stage_photos(sp_c):
        for st in (fp.get("steps") or []):
            if isinstance(st, dict) and str(st.get("element_type") or "").lower() == "breaker":
                st_c = str(st.get("code") or "").strip().upper()
                if not bcode or bcode.upper() in st_c or st_c in disp_code.upper():
                    raw_p = list(st.get("photos") or [])
                    if not raw_p and (st.get("media_id") or st.get("inline_src")):
                        raw_p = [{"media_id": st.get("media_id"), "inline_src": st.get("inline_src"), "note": st.get("note", "")}]
                    _dedup_append_photos_v93(brk_photos, raw_p, sha_map, global_seen)

    parent_is_mdp = _is_main_tr_dist_panel_v93(parent_ep)
    parent_role_lbl = f"غرفة ولوحة توزيع المحول ({parent_ep.panel_code})" if parent_is_mdp else f"{parent_ep.name} ({parent_ep.panel_code})"
    p0 = brk_photos[0] if brk_photos else {}
    return {
        "element_type": "breaker",
        "title": f"القاطع المغذي ({disp_code})",
        "code": disp_code,
        "parent_panel_code": parent_ep.panel_code,
        "description": f"داخل {parent_role_lbl} ⬅ يغذي ({child_ep.name} — {child_ep.panel_code})" + (f" | {label_txt}" if label_txt else ""),
        "step_meta_v93": {
            "kind": "breaker",
            "inside_panel": f"{parent_ep.panel_code} — {parent_ep.name}",
            "feeds_panel": f"{child_ep.panel_code} — {child_ep.name}",
            "shared_panels": shared_targets if len(shared_targets) > 1 else [],
            "cable": cable_txt,
            "circuit_label": label_txt,
        },
        "photos": brk_photos,
        "media_id": p0.get("media_id", ""),
        "inline_src": p0.get("inline_src", ""),
        "note": p0.get("note", ""),
    }


def _collect_unified_transformer_and_room_photos_v93(
    db_session: Any,
    tr_num: int,
    tr_panels: list[ElectricalPanel],
    sha_map: dict[str, str],
    uploads_dir: Path | None = None,
) -> list[dict[str, str]]:
    """Collect ALL unique photos of ('غرفة المحول' + 'المحول الرئيسي' + 'Data Plate المحول')
    into ONE deduplicated ordered list:
      1. غرفة المحول
      2. المحول الرئيسي
      3. Data Plate المحول
    """
    import json as _json

    unified_phs: list[dict[str, str]] = []
    seen_tr: set[str] = set()

    # If user explicitly edited the unified transformer step (`unified_tr_photos` in tr_shared_steps_v92.json), prioritize its exact order & list!
    if uploads_dir is not None:
        proj_root = Path(uploads_dir).resolve().parent
        v92_store = proj_root / "instance" / "tr_shared_steps_v92.json"
        if v92_store.is_file():
            try:
                d92 = _json.loads(v92_store.read_text(encoding="utf-8"))
                t92 = (d92.get(str(tr_num)) or {}) if isinstance(d92, dict) else {}
                if "unified_tr_photos_v93" in t92 and isinstance(t92["unified_tr_photos_v93"], list):
                    _dedup_append_photos_v93(unified_phs, t92["unified_tr_photos_v93"], sha_map, seen_tr)
                    return unified_phs
                # Otherwise merge legacy v92 buckets in exact order: Room -> Transformer -> Data Plate
                for k_b in ("tr_room_photos", "transformer_photos", "dataplate_photos"):
                    _dedup_append_photos_v93(unified_phs, t92.get(k_b) or [], sha_map, seen_tr)
            except Exception:
                pass

        v88_infra = proj_root / "instance" / "power_infra_v88.json"
        if v88_infra.is_file():
            try:
                d88 = _json.loads(v88_infra.read_text(encoding="utf-8"))
                t88 = ((d88.get("transformers") or {}).get(str(tr_num)) or {}) if isinstance(d88, dict) else {}
                phs88 = t88.get("photos") or {}
                if isinstance(phs88, dict):
                    for k88 in ("room_exterior_photo", "transformer_photo", "dataplate_photo"):
                        if phs88.get(k88):
                            _dedup_append_photos_v93(unified_phs, [phs88[k88]], sha_map, seen_tr)
            except Exception:
                pass

    # Harvest from any existing tr_room / transformer / dataplate steps on panels of this transformer (Root panels first!)
    sorted_panels = sorted(
        tr_panels,
        key=lambda p: (0 if _is_main_tr_dist_panel_v93(p) else 1, str(p.panel_code or "")),
    )
    bucket_room: list[dict[str, str]] = []
    bucket_tr: list[dict[str, str]] = []
    bucket_dp: list[dict[str, str]] = []

    for ep in sorted_panels:
        sp = ep.stage_photos if isinstance(ep.stage_photos, dict) else {}
        for fp in _read_paths_from_stage_photos(sp):
            for st in (fp.get("steps") or []):
                if not isinstance(st, dict) or not _is_any_transformer_or_room_or_dp_step_v93(st):
                    continue
                raw_p = list(st.get("photos") or [])
                if not raw_p and (st.get("media_id") or st.get("inline_src")):
                    raw_p = [{"media_id": st.get("media_id"), "inline_src": st.get("inline_src"), "note": st.get("note", "")}]
                if not raw_p:
                    continue
                et = str(st.get("element_type") or "").lower()
                nt = _norm_ar_v93(f"{st.get('title', '')} {st.get('code', '')}")
                if et == "dataplate" or "data plate" in nt or "dataplate" in nt or "بيانات المحول" in nt:
                    _dedup_append_photos_v93(bucket_dp, raw_p, sha_map)
                elif et == "tr_room" or "غرفه" in nt or "room" in nt:
                    _dedup_append_photos_v93(bucket_room, raw_p, sha_map)
                else:
                    _dedup_append_photos_v93(bucket_tr, raw_p, sha_map)

    _dedup_append_photos_v93(unified_phs, bucket_room, sha_map, seen_tr)
    _dedup_append_photos_v93(unified_phs, bucket_tr, sha_map, seen_tr)
    _dedup_append_photos_v93(unified_phs, bucket_dp, sha_map, seen_tr)

    # Also check SQLite TransformerRoomMap.media_asset_id if not already included
    try:
        from app.models.operations_extended import TransformerRoomMap
        rm = db_session.query(TransformerRoomMap).filter_by(room_number=int(tr_num)).first()
        if rm is not None and getattr(rm, "media_asset_id", None):
            _dedup_append_photos_v93(
                unified_phs,
                [{"media_id": str(rm.media_asset_id), "inline_src": "", "note": f"غرفة المحول رقم {tr_num}"}],
                sha_map,
                seen_tr,
            )
    except Exception:
        pass

    return unified_phs


def build_smart_unified_steps_v93(
    db_session: Any,
    target_panel: ElectricalPanel,
    all_tr_panels: list[ElectricalPanel] | None = None,
    uploads_dir: Path | None = None,
    busbar_label: str = "",
    base_tr_photos: list[dict[str, str]] | None = None,
    sha_map: dict[str, str] | None = None,
) -> list[dict[str, Any]]:
    """Build intelligent, non-duplicated Bottom-Up path steps starting IMMEDIATELY AFTER `target_panel`:
      - Every photo already shown in 'أولاً: بيانات وصور لوحة الحمل' is registered in `global_seen` so it NEVER repeats in 'ثانياً'!
      - 'غرفة لوحة توزيع المحول + لوحة توزيع المحول' are unified into ONE card (`main_tr_panel`).
      - 'غرفة المحول + المحول الرئيسي + Data Plate' are unified into ONE terminal card (`transformer_unified`).
    """
    tr_num = int(target_panel.transformer_number or 1)
    if sha_map is None:
        sha_map = _load_media_sha_map_v93(db_session)
    if all_tr_panels is None:
        all_tr_panels = [
            p for p in db_session.query(ElectricalPanel).filter_by(transformer_number=tr_num).all()
            if not bool((p.stage_photos or {}).get("is_archived"))
        ]
    by_code = {str(p.panel_code).strip().upper(): p for p in all_tr_panels if getattr(p, "panel_code", None)}
    all_codes_up = set(by_code.keys())

    # Seed `global_seen` with Load Panel's own photos ('أولاً') AND Transformer's own photos (reserved for the final Transformer card!)
    # Reserving Transformer photos for the final Transformer card ensures that if a Transformer photo leaked into an intermediate step,
    # it appears cleanly in its rightful home ('غرفة المحول والمحول الرئيسي') and nowhere else!
    tr_raw_photos = (
        list(base_tr_photos)
        if base_tr_photos is not None
        else _collect_unified_transformer_and_room_photos_v93(db_session, tr_num, all_tr_panels, sha_map, uploads_dir)
    )

    load_own_photos = _collect_all_panel_own_photos_ordered_v93(target_panel, sha_map, global_seen=None)
    global_seen: set[str] = {_photo_fingerprint_v93(p, sha_map) for p in load_own_photos}
    global_seen.discard("")

    # Reserve Transformer photos that do NOT belong to Load Panel's own exterior/interior
    reserved_tr_sigs: set[str] = set()
    final_tr_photos: list[dict[str, str]] = []
    for tph in tr_raw_photos:
        sig = _photo_fingerprint_v93(tph, sha_map)
        if sig and sig not in global_seen and sig not in reserved_tr_sigs:
            reserved_tr_sigs.add(sig)
            final_tr_photos.append(dict(tph))

    intermediate_seen = set(global_seen) | reserved_tr_sigs

    steps_out: list[dict[str, Any]] = []
    visited: set[str] = {str(target_panel.panel_code or "").strip().upper()}
    cur_child: ElectricalPanel = target_panel

    # Fallback map from tree_link.chain if fed_from_panel_code was empty
    sp_target = target_panel.stage_photos if isinstance(target_panel.stage_photos, dict) else {}
    chain_parent_fallback: dict[str, str] = {}
    for fp in _read_paths_from_stage_photos(sp_target):
        tl = fp.get("tree_link")
        if isinstance(tl, dict) and isinstance(tl.get("chain"), list):
            p_nodes = [n for n in tl["chain"] if isinstance(n, dict) and n.get("kind") == "panel" and n.get("code")]
            for i_n in range(1, len(p_nodes)):
                c_up = str(p_nodes[i_n]["code"]).strip().upper()
                par_up = str(p_nodes[i_n - 1]["code"]).strip().upper()
                if c_up and par_up and c_up != par_up:
                    chain_parent_fallback[c_up] = par_up

    root_mdp_panel: ElectricalPanel | None = target_panel if _is_main_tr_dist_panel_v93(target_panel) else None

    while True:
        raw_fed = str(getattr(cur_child, "fed_from_panel_code", "") or "").strip()
        if "(" in raw_fed:
            raw_fed = raw_fed.split("(", 1)[0].strip()
        par_code_up = raw_fed.upper()
        if not par_code_up or par_code_up == "TR":
            cur_up = str(cur_child.panel_code or "").strip().upper()
            par_code_up = chain_parent_fallback.get(cur_up, "")
        if not par_code_up or par_code_up == "TR" or par_code_up in visited:
            break

        parent_ep = by_code.get(par_code_up)
        if parent_ep is None:
            parent_ep = db_session.query(ElectricalPanel).filter_by(panel_code=raw_fed).first()
            if parent_ep is None:
                break

        visited.add(par_code_up)
        is_mdp = _is_main_tr_dist_panel_v93(parent_ep)
        if is_mdp:
            root_mdp_panel = parent_ep

        # 1. Feeding Breaker Step inside `parent_ep` feeding `cur_child`
        brk_step = _find_feeding_breaker_details_v93(parent_ep, cur_child, sha_map, intermediate_seen)
        if brk_step is not None:
            steps_out.append(brk_step)

        # 2. Unified Upstream Panel Step (if `is_mdp`, merges 'غرفة لوحة توزيع المحول + لوحة توزيع المحول' into ONE card!)
        par_photos = _collect_all_panel_own_photos_ordered_v93(parent_ep, sha_map, intermediate_seen)
        # If `is_mdp`, also harvest any photos from any old 'غرفة لوحة توزيع المحول' step on `parent_ep` or `target_panel`
        if is_mdp:
            for scan_ep in (parent_ep, target_panel):
                sp_s = scan_ep.stage_photos if isinstance(scan_ep.stage_photos, dict) else {}
                for fp_s in _read_paths_from_stage_photos(sp_s):
                    for st_s in (fp_s.get("steps") or []):
                        if isinstance(st_s, dict) and _is_mdp_room_step_v93(st_s):
                            _dedup_append_photos_v93(par_photos, st_s.get("photos") or [], sha_map, intermediate_seen)

        pp0 = par_photos[0] if par_photos else {}
        loc_str = " | ".join(
            str(x).strip()
            for x in (parent_ep.hall, parent_ep.floor, parent_ep.department)
            if x and str(x).strip().lower() not in ("none", "null")
        )
        elec_str = " | ".join(
            str(x).strip()
            for x in (parent_ep.main_breaker_rating, getattr(parent_ep, "voltage_rating", None))
            if x and str(x).strip().lower() not in ("none", "null")
        )
        step_title = (
            f"غرفة ولوحة توزيع المحول — {parent_ep.name}"
            if is_mdp
            else f"{parent_ep.name}"
        )
        brk_summary = brk_step["code"] if brk_step else (cur_child.feeder_breaker_info or "-")
        steps_out.append({
            "element_type": "main_tr_panel" if is_mdp else "panel",
            "title": step_title,
            "code": parent_ep.panel_code,
            "description": " | ".join(p for p in (parent_ep.panel_type, elec_str, loc_str) if p),
            "step_meta_v93": {
                "kind": "main_tr_panel" if is_mdp else "panel",
                "panel_type": "غرفة ولوحة توزيع المحول" if is_mdp else (parent_ep.panel_type or "لوحة توزيع"),
                "main_breaker": elec_str or "-",
                "location": loc_str or f"غرفة محول {tr_num}",
                "feeds_downstream": f"تغذي ({cur_child.panel_code}) عبر القاطع ({brk_summary})",
            },
            "photos": par_photos,
            "media_id": pp0.get("media_id", ""),
            "inline_src": pp0.get("inline_src", ""),
            "note": pp0.get("note", ""),
        })

        cur_child = parent_ep

    # 3. ONE Unified Source Card at the end of every path: 'غرفة المحول والمحول الرئيسي رقم <N>' (includes Room + Transformer + Data Plate!)
    if root_mdp_panel is None:
        root_mdp_panel = next((p for p in all_tr_panels if _is_main_tr_dist_panel_v93(p)), None)

    tr_specs = str(busbar_label or "").replace("\n", " | ").strip()
    if not tr_specs:
        try:
            from app.services.lineage import TR_SCHEMATIC_TITLES
            tr_specs = TR_SCHEMATIC_TITLES.get(tr_num, (f"محول رقم {tr_num}", "", ""))[0]
        except Exception:
            tr_specs = f"مصدر التغذية الرئيسي — محول رقم {tr_num}"

    tp0 = final_tr_photos[0] if final_tr_photos else {}
    feeds_root_txt = (
        f"{root_mdp_panel.panel_code} — {root_mdp_panel.name}"
        if root_mdp_panel is not None
        else f"لوحات محول رقم {tr_num}"
    )
    steps_out.append({
        "element_type": "transformer_unified",
        "title": f"غرفة المحول والمحول الرئيسي رقم {tr_num}",
        "code": f"TR {tr_num}",
        "description": tr_specs,
        "step_meta_v93": {
            "kind": "transformer_unified",
            "room_and_tr": f"غرفة المحول رقم {tr_num} — المحول رقم {tr_num} (TR {tr_num})",
            "electrical_specs": tr_specs,
            "feeds_main_panel": feeds_root_txt,
            "includes_note": "شامل صور غرفة المحول + المحول الرئيسي + لوحة البيانات (Data Plate) بدون تكرار",
        },
        "photos": final_tr_photos,
        "media_id": tp0.get("media_id", ""),
        "inline_src": tp0.get("inline_src", ""),
        "note": tp0.get("note", ""),
    })

    return steps_out


def sync_edited_step_photos_upstream_v93(
    db_session: Any,
    edited_panel: ElectricalPanel,
    step_obj: dict[str, Any],
    new_photos: list[dict[str, str]],
    uploads_dir: Path | None = None,
) -> None:
    """Persist photo edits made on ANY unified step in Card 2 back to its authoritative source!"""
    import json as _json

    if not isinstance(step_obj, dict):
        return
    sha_map = _load_media_sha_map_v93(db_session)
    tr_num = int(edited_panel.transformer_number or 1)
    cleaned_phs: list[dict[str, str]] = []
    _dedup_append_photos_v93(cleaned_phs, new_photos, sha_map=sha_map)

    # 1. Unified 'غرفة المحول والمحول الرئيسي' step -> persist cleanly as `unified_tr_photos_v93`!
    if _is_any_transformer_or_room_or_dp_step_v93(step_obj) and uploads_dir is not None:
        proj_root = Path(uploads_dir).resolve().parent
        inst_dir = proj_root / "instance"
        inst_dir.mkdir(parents=True, exist_ok=True)
        store_f = inst_dir / "tr_shared_steps_v92.json"
        doc: dict[str, Any] = {}
        if store_f.is_file():
            try:
                doc = _json.loads(store_f.read_text(encoding="utf-8"))
                if not isinstance(doc, dict):
                    doc = {}
            except Exception:
                doc = {}
        t_entry = dict(doc.get(str(tr_num)) or {})
        t_entry["unified_tr_photos_v93"] = cleaned_phs
        doc[str(tr_num)] = t_entry
        store_f.write_text(_json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")
        return

    # 2. Breaker step -> sync onto parent_ep.outgoing_breakers
    et = str(step_obj.get("element_type") or "").strip().lower()
    if et == "breaker":
        par_code = str(step_obj.get("parent_panel_code") or "").strip()
        bcode = _extract_breaker_code_clean_v93(step_obj.get("code"))
        if par_code and bcode:
            par_ep = db_session.query(ElectricalPanel).filter_by(panel_code=par_code).first()
            if par_ep is not None and isinstance(par_ep.outgoing_breakers, list):
                ob_list = [dict(x) if isinstance(x, dict) else x for x in par_ep.outgoing_breakers]
                changed = False
                for idx_b, b_it in enumerate(ob_list):
                    if isinstance(b_it, dict) and str(b_it.get("code") or "").strip().upper() == bcode.upper():
                        b_it["photos"] = cleaned_phs
                        p0 = cleaned_phs[0] if cleaned_phs else {}
                        b_it["media_id"] = p0.get("media_id", "")
                        b_it["inline_src"] = p0.get("inline_src", "")
                        b_it["photo_note"] = p0.get("note", "")
                        ob_list[idx_b] = b_it
                        changed = True
                        break
                if changed:
                    par_ep.outgoing_breakers = ob_list
                    flag_modified(par_ep, "outgoing_breakers")
        return

    # 3. Upstream Panel / 'غرفة ولوحة توزيع المحول' step -> sync onto that upstream panel!
    scode = str(step_obj.get("code") or "").strip()
    if et in ("panel", "main_tr_panel") and scode and scode.upper() != str(edited_panel.panel_code or "").strip().upper():
        up_ep = db_session.query(ElectricalPanel).filter_by(panel_code=scode).first()
        if up_ep is not None:
            sp_u = dict(up_ep.stage_photos or {}) if isinstance(up_ep.stage_photos, dict) else {}
            int_sigs = {
                _photo_fingerprint_v93(x, sha_map)
                for x in (sp_u.get("interior_photos") or [])
                if isinstance(x, dict)
            }
            int_sigs.discard("")
            new_ext = [x for x in cleaned_phs if _photo_fingerprint_v93(x, sha_map) not in int_sigs]
            sp_u["exterior_photos"] = new_ext
            sp_u["exterior"] = dict(new_ext[0]) if new_ext else {}
            up_ep.stage_photos = sp_u
            flag_modified(up_ep, "stage_photos")


def cascade_sync_all_panels_paths_v92(
    db_session: Any,
    uploads_dir: Path | None = None,
    target_tr: int | None = None,
) -> int:
    """Smart v93 cascade: unifies 'غرفة ولوحة توزيع المحول' and 'غرفة المحول والمحول الرئيسي',
    eliminates ALL photo duplicates via SHA-256 + media_id, and populates structured path data!
    """
    all_panels = db_session.query(ElectricalPanel).all()
    if not all_panels:
        return 0

    sha_map = _load_media_sha_map_v93(db_session)

    if uploads_dir is not None:
        for p in all_panels:
            if getattr(p, "transformer_number", None) is None:
                det = _detect_panel_tr_from_saved_diagrams_or_paths(uploads_dir, p)
                if det in range(1, 100):
                    p.transformer_number = int(det)

    # First pass: rescue self-step & MDP-room photos and deduplicate each panel's own photos
    for p in all_panels:
        _dedup_and_rescue_panel_own_photos_v93(p, sha_map)

    trs_to_process = (
        [int(target_tr)]
        if target_tr is not None
        else sorted({int(p.transformer_number) for p in all_panels if getattr(p, "transformer_number", None)})
    )

    updated_count = 0
    for tn in trs_to_process:
        tr_panels = [
            p for p in all_panels
            if p.transformer_number == tn and not bool((p.stage_photos or {}).get("is_archived"))
        ]
        if not tr_panels:
            continue

        busbar_lbl = ""
        if uploads_dir is not None:
            try:
                saved_doc = _trd.load_saved_tr_layout(uploads_dir, tn)
                busbar_lbl = str(saved_doc.get("busbar_label") or "").strip()
            except Exception:
                pass

        unified_tr_photos = _collect_unified_transformer_and_room_photos_v93(
            db_session, tn, tr_panels, sha_map, uploads_dir
        )
        by_code = {str(p.panel_code).strip().upper(): p for p in tr_panels if p.panel_code}

        for ep in tr_panels:
            smart_steps = build_smart_unified_steps_v93(
                db_session,
                ep,
                all_tr_panels=tr_panels,
                uploads_dir=uploads_dir,
                busbar_label=busbar_lbl,
                base_tr_photos=unified_tr_photos,
                sha_map=sha_map,
            )

            sp = dict(ep.stage_photos or {}) if isinstance(ep.stage_photos, dict) else {}
            existing_paths = _read_paths_from_stage_photos(sp)

            tl_existing = None
            path_name = f"مسار التغذية الذكي — محول {tn}"
            path_note = ""
            backup_paths: list[dict[str, Any]] = []
            for old_fp in existing_paths:
                if old_fp.get("role") == "backup":
                    b_steps = [s for s in (old_fp.get("steps") or []) if not _is_self_load_step_v93(s, ep)]
                    backup_paths.append(dict(old_fp, steps=b_steps, cascade_v92=True, unified_v93=True))
                elif tl_existing is None:
                    tl_existing = old_fp.get("tree_link") if isinstance(old_fp.get("tree_link"), dict) else None
                    if old_fp.get("name"):
                        path_name = str(old_fp["name"])
                    if old_fp.get("note"):
                        path_note = str(old_fp["note"])

            if not tl_existing:
                chain_nodes = []
                cur_c: ElectricalPanel | None = ep
                seen_c: set[str] = set()
                while cur_c is not None and cur_c.panel_code.upper() not in seen_c:
                    seen_c.add(cur_c.panel_code.upper())
                    chain_nodes.append({
                        "kind": "panel",
                        "code": cur_c.panel_code,
                        "display_code": cur_c.panel_code,
                        "name": cur_c.name or cur_c.panel_code,
                        "panel_type": cur_c.panel_type,
                        "amp": str(cur_c.feeder_breaker_info or cur_c.main_breaker_rating or "").strip(),
                    })
                    nxt = str(cur_c.fed_from_panel_code or "").split("(", 1)[0].strip().upper()
                    cur_c = by_code.get(nxt) if nxt else None
                chain_nodes.reverse()
                full_chain = [{"kind": "tr", "code": f"TR {tn}", "display_code": f"TR {tn}", "name": f"محول {tn}", "amp": ""}] + chain_nodes
                tl_existing = {
                    "linked": True,
                    "tr_num": tn,
                    "parent_code": ep.fed_from_panel_code or "TR",
                    "branch_amp": str(ep.feeder_breaker_info or ""),
                    "chain": full_chain,
                    "chain_text": " ⬅ ".join(x["display_code"] for x in full_chain),
                    "updated_at": _now_iso(),
                }

            new_paths = [
                {
                    "name": path_name,
                    "role": "main",
                    "cascade_v92": True,
                    "unified_v93": True,
                    "note": path_note,
                    "tree_link": tl_existing,
                    "steps": smart_steps,
                }
            ] + backup_paths

            _write_paths_to_stage_photos(ep, new_paths)

            flat_tbl = []
            for pi, fp_item in enumerate(new_paths):
                for si, st_item in enumerate(fp_item.get("steps") or []):
                    phs = st_item.get("photos") if isinstance(st_item.get("photos"), list) else []
                    first_mid = phs[0].get("media_id", "") if phs and isinstance(phs[0], dict) else str(st_item.get("media_id") or "")
                    flat_tbl.append({
                        "path_index": pi + 1,
                        "path_role": fp_item.get("role") or "main",
                        "step_order": si + 1,
                        "element_type": st_item.get("element_type") or "other",
                        "label": f"{fp_item.get('name') or ''} - {st_item.get('title') or ''}",
                        "title": st_item.get("title") or "",
                        "code": st_item.get("code") or "",
                        "description": st_item.get("description") or "",
                        "photo_id": first_mid,
                        "media_id": first_mid,
                        "photos": phs,
                    })
            ep.feeder_photo_table = flat_tbl
            flag_modified(ep, "feeder_photo_table")
            updated_count += 1

    db_session.commit()
    return updated_count


def _build_auto_steps_from_chain(
    db_session: Any,
    chain_up_to_parent: list[dict[str, Any]],
    target_panel: ElectricalPanel,
    branch_amp: str,
) -> list[dict[str, Any]]:
    sha_map = _load_media_sha_map_v93(db_session)
    _dedup_and_rescue_panel_own_photos_v93(target_panel, sha_map)
    bus_lbl = ""
    for item in (chain_up_to_parent or []):
        if isinstance(item, dict) and item.get("kind") == "tr":
            bus_lbl = str(item.get("busbar_label") or "")
            break
    return build_smart_unified_steps_v93(
        db_session,
        target_panel,
        uploads_dir=None,
        busbar_label=bus_lbl,
        sha_map=sha_map,
    )


def _read_paths_from_stage_photos(sp: dict[str, Any]) -> list[dict[str, Any]]:
    for key in ("paths", "feeding_paths", "feeder_paths"):
        val = sp.get(key)
        if isinstance(val, list) and len(val) > 0:
            return [dict(x) for x in val if isinstance(x, dict)]
    for key in ("paths", "feeding_paths", "feeder_paths"):
        val = sp.get(key)
        if isinstance(val, list):
            return []
    return []


def _write_paths_to_stage_photos(panel_obj: ElectricalPanel, paths_list: list[dict[str, Any]]) -> dict[str, Any]:
    raw_sp = getattr(panel_obj, "stage_photos", None)
    sp = dict(raw_sp) if isinstance(raw_sp, dict) else {}
    sp["paths"] = paths_list
    sp["feeding_paths"] = paths_list
    panel_obj.stage_photos = sp
    flag_modified(panel_obj, "stage_photos")
    return sp


def sync_tr_tree_changes_back_to_panels(uploads_dir: Path, db_session: Any, actor: Any, tr_num: int) -> None:
    """Reverse sync: when SLD tree is edited directly, update each panel's fed_from & main path tree_link."""
    try:
        adm_proxy = _make_admin_proxy(actor)
        enriched = _build_enriched_tr_tree(uploads_dir, db_session, adm_proxy, int(tr_num))
        opts_by_code = {o["code"]: o for o in enriched.get("options", [])}
        panels = db_session.query(ElectricalPanel).filter_by(transformer_number=int(tr_num)).all()
        dirty = False
        for ep in panels:
            opt = opts_by_code.get(str(ep.panel_code))
            if not opt:
                continue
            p_code = opt["parent_code"]
            amp = opt["amp"]
            upstream_ep = _resolve_nearest_real_panel_ancestor(db_session, int(tr_num), p_code, uploads_dir)
            desired_fed = upstream_ep.panel_code if upstream_ep is not None else None
            if ep.fed_from_panel_code != desired_fed:
                ep.fed_from_panel_code = desired_fed
                dirty = True
            if amp and ep.feeder_breaker_info != amp:
                ep.feeder_breaker_info = amp
                dirty = True

            raw_sp = getattr(ep, "stage_photos", None)
            sp = dict(raw_sp) if isinstance(raw_sp, dict) else {}
            paths = _read_paths_from_stage_photos(sp)
            parent_label = f"TR {int(tr_num)}" if p_code == "TR" else p_code
            chain_list = opt["chain"]
            tree_link = {
                "linked": True,
                "tr_num": int(tr_num),
                "parent_code": p_code,
                "parent_label": parent_label,
                "branch_amp": amp,
                "chain": chain_list,
                "chain_text": " ⬅ ".join(x["display_code"] for x in chain_list),
                "updated_at": _now_iso(),
            }
            main_idx = next((i for i, x in enumerate(paths) if x.get("role") == "main"), None)
            if main_idx is not None:
                cur_tl = paths[main_idx].get("tree_link") or {}
                if (
                    cur_tl.get("tr_num") != int(tr_num)
                    or cur_tl.get("parent_code") != p_code
                    or cur_tl.get("branch_amp") != amp
                ):
                    paths[main_idx] = dict(paths[main_idx])
                    paths[main_idx]["tree_link"] = tree_link
                    if str(paths[main_idx].get("name") or "").startswith(("المسار رقم", "مسار رئيسي:", "مسار مباشر")):
                        paths[main_idx]["name"] = (
                            f"مسار رئيسي مباشر: TR {int(tr_num)}"
                            if p_code == "TR"
                            else f"مسار رئيسي: TR {int(tr_num)} ⬅ {parent_label}"
                        )
                    _write_paths_to_stage_photos(ep, paths)
                    dirty = True
        if dirty:
            db_session.commit()
    except Exception:
        db_session.rollback()


def register_v65_feeder_tree_routes(api_bp: Any, _db: Any, _actor: Any, _uploads_dir: Any) -> None:
    if getattr(api_bp, "_jade_v65_feeder_tree_registered", False):
        return
    api_bp._jade_v65_feeder_tree_registered = True

    @api_bp.get("/transformers/<int:tr_num>/diagram/feeder-options")
    def get_feeder_tree_options_v65(tr_num: int):
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        if str(getattr(actor, "role", "") or "").lower() == "visitor":
            return (jsonify({"ok": False, "error": "visitor_read_only"}), 403)
        uploads_dir = _uploads_dir()
        panel_code = str(request.args.get("panel_code") or "").strip()

        panel_obj = db.query(ElectricalPanel).filter_by(panel_code=panel_code).first() if panel_code else None
        detected_tr = _detect_panel_tr_from_saved_diagrams_or_paths(uploads_dir, panel_obj)
        if panel_obj is not None and panel_obj.transformer_number is None and detected_tr in (1, 2, 3, 4, 5, 6):
            panel_obj.transformer_number = detected_tr
            try:
                db.commit()
            except Exception:
                db.rollback()

        if panel_obj is not None and str(getattr(actor, "role", "") or "").lower() != "admin":
            is_full, buckets = _trd._load_actor_scope_buckets(db, actor)
            eff_check_tr = int(panel_obj.transformer_number or detected_tr or tr_num or 1)
            if not _trd._is_panel_authorized_for_actor(panel_obj, eff_check_tr, is_full, buckets):
                return (jsonify({"ok": False, "error": "outside_access_scope"}), 403)

        auth_trs = _get_authorized_transformers(db, actor)
        pref_panel_tr = int(panel_obj.transformer_number or detected_tr) if (panel_obj and (panel_obj.transformer_number or detected_tr)) else None
        if pref_panel_tr and pref_panel_tr in auth_trs:
            default_tr = pref_panel_tr
        elif 1 <= int(tr_num) <= 6 and int(tr_num) in auth_trs:
            default_tr = int(tr_num)
        else:
            default_tr = auth_trs[0] if auth_trs else 1

        trees: dict[str, Any] = {}
        for tn in auth_trs:
            trees[str(tn)] = _build_enriched_tr_tree(uploads_dir, db, actor, tn, target_panel_code=panel_code)

        existing_paths: list[dict[str, Any]] = []
        panel_info: dict[str, Any] | None = None
        if panel_obj is not None:
            sp = panel_obj.stage_photos if isinstance(panel_obj.stage_photos, dict) else {}
            existing_paths = _read_paths_from_stage_photos(sp)
            cur_tr_key = str(panel_obj.transformer_number or default_tr)
            cur_tree = trees.get(cur_tr_key) or _build_enriched_tr_tree(
                uploads_dir, db, actor, int(panel_obj.transformer_number or default_tr), target_panel_code=panel_code
            )
            panel_info = {
                "panel_code": panel_obj.panel_code,
                "name": panel_obj.name,
                "panel_type": panel_obj.panel_type,
                "transformer_number": panel_obj.transformer_number,
                "fed_from_panel_code": panel_obj.fed_from_panel_code,
                "feeder_breaker_info": panel_obj.feeder_breaker_info or "",
                "rated_current_a": panel_obj.rated_current_a or "",
                "main_breaker_rating": panel_obj.main_breaker_rating or "",
                "target_parent_code": cur_tree.get("target_parent_code") or (panel_obj.fed_from_panel_code or "TR"),
                "target_amp": cur_tree.get("target_amp") or panel_obj.feeder_breaker_info or "",
                "live_chain": cur_tree.get("target_chain") or [],
            }

        return (
            jsonify(
                {
                    "ok": True,
                    "authorized_transformers": auth_trs,
                    "default_tr": default_tr,
                    "trees": trees,
                    "panel": panel_info,
                    "paths": existing_paths,
                    "can_edit": _can_edit_panel_for_tr(db, actor, default_tr, panel_obj),
                }
            ),
            200,
        )

    @api_bp.post("/transformers/<int:tr_num>/diagram/save-panel-path")
    def save_panel_feeder_tree_path_v65(tr_num: int):
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        uploads_dir = _uploads_dir()
        body = request.get_json(silent=True) or {}

        panel_code = str(body.get("panel_code") or "").strip()
        if not panel_code:
            return (jsonify({"ok": False, "error": "missing_panel_code"}), 400)

        panel_obj = db.query(ElectricalPanel).filter_by(panel_code=panel_code).first()
        if panel_obj is None:
            return (jsonify({"ok": False, "error": "panel_not_found"}), 404)

        eff_tr = int(body.get("tr_num") or tr_num or panel_obj.transformer_number or 1)
        if not (1 <= eff_tr <= 6):
            return (jsonify({"ok": False, "error": "invalid_transformer_number"}), 400)

        if not _can_edit_panel_for_tr(db, actor, eff_tr, panel_obj):
            return (jsonify({"ok": False, "error": "forbidden_scope_or_permission"}), 403)

        parent_code = str(body.get("parent_code") or "TR").strip() or "TR"
        branch_amp = str(body.get("branch_amp") or "").strip()[:80]
        path_role = "main" if str(body.get("path_role") or "main").lower() == "main" else "backup"
        auto_steps = bool(body.get("auto_generate_steps", True))
        path_idx = body.get("path_idx")

        enriched_before = _build_enriched_tr_tree(uploads_dir, db, actor, eff_tr, target_panel_code=panel_code)
        opts_map = {o["code"]: o for o in enriched_before.get("options", [])}
        if parent_code != "TR":
            cand = opts_map.get(parent_code)
            if cand is None:
                return (jsonify({"ok": False, "error": "parent_node_not_in_transformer_tree"}), 400)
            if cand.get("disabled_cycle"):
                return (jsonify({"ok": False, "error": "circular_feeding_loop_blocked"}), 400)
            chain_up_to_parent = cand["chain"]
            parent_display = f"{cand['display_code']} ({cand['name']})"
        else:
            chain_up_to_parent = [
                {
                    "kind": "tr",
                    "code": f"TR {eff_tr}",
                    "display_code": f"TR {eff_tr}",
                    "name": f"البسبار الرئيسي لمحول {eff_tr}",
                    "busbar_label": enriched_before.get("busbar_label", ""),
                    "amp": "",
                }
            ]
            parent_display = f"البسبار الرئيسي لمحول TR {eff_tr}"

        full_chain = list(chain_up_to_parent) + [
            {
                "kind": "panel",
                "code": panel_obj.panel_code,
                "display_code": panel_obj.panel_code,
                "name": panel_obj.name,
                "panel_type": panel_obj.panel_type,
                "amp": branch_amp,
            }
        ]
        chain_text = " ⬅ ".join(x["display_code"] for x in full_chain)

        default_name = (
            (f"مسار رئيسي مباشر: TR {eff_tr}" if parent_code == "TR" else f"مسار رئيسي: TR {eff_tr} ⬅ {parent_code}")
            if path_role == "main"
            else (f"مسار احتياطي: TR {eff_tr}" if parent_code == "TR" else f"مسار احتياطي: TR {eff_tr} ⬅ {parent_code}")
        )
        custom_name = str(body.get("path_name") or "").strip() or default_name
        path_note = str(body.get("path_note") or "").strip()

        tree_link = {
            "linked": True,
            "tr_num": eff_tr,
            "parent_code": parent_code,
            "parent_display": parent_display,
            "branch_amp": branch_amp,
            "chain": full_chain,
            "chain_text": chain_text,
            "updated_at": _now_iso(),
        }

        sp = panel_obj.stage_photos if isinstance(panel_obj.stage_photos, dict) else {}
        paths = _read_paths_from_stage_photos(sp)

        if path_role == "main":
            for i, existing in enumerate(paths):
                if existing.get("role") == "main" and (path_idx is None or int(path_idx) != i):
                    paths[i] = dict(existing)
                    paths[i]["role"] = "backup"

        if isinstance(path_idx, int) and 0 <= path_idx < len(paths):
            updated_entry = dict(paths[path_idx])
            updated_entry["name"] = custom_name
            updated_entry["role"] = path_role
            if path_note or "note" not in updated_entry:
                updated_entry["note"] = path_note
            updated_entry["tree_link"] = tree_link
            if auto_steps and not updated_entry.get("steps"):
                updated_entry["steps"] = _build_auto_steps_from_chain(db, chain_up_to_parent, panel_obj, branch_amp)
            paths[path_idx] = updated_entry
            active_idx = path_idx
        else:
            steps = _build_auto_steps_from_chain(db, chain_up_to_parent, panel_obj, branch_amp) if auto_steps else []
            new_entry = {
                "name": custom_name,
                "role": path_role,
                "note": path_note,
                "tree_link": tree_link,
                "steps": steps,
            }
            paths.append(new_entry)
            active_idx = len(paths) - 1

        _write_paths_to_stage_photos(panel_obj, paths)
        if str(getattr(actor, "role", "") or "").lower() != "admin":
            panel_obj.approval_status = "pending"

        sync_result = None
        if path_role == "main":
            sync_result = sync_panel_into_tr_tree(
                uploads_dir,
                db,
                actor,
                panel_obj,
                tr_num=eff_tr,
                parent_code=parent_code,
                branch_amp=branch_amp,
            )
        else:
            db.commit()

        return (
            jsonify(
                {
                    "ok": True,
                    "panel_code": panel_obj.panel_code,
                    "active_path_idx": active_idx,
                    "tree_link": tree_link,
                    "synced_tree": sync_result,
                    "paths": paths,
                }
            ),
            200,
        )

    @api_bp.post("/transformers/<int:tr_num>/diagram/activate-panel-path")
    def activate_saved_feeder_path_in_tree_v65(tr_num: int):
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        uploads_dir = _uploads_dir()
        body = request.get_json(silent=True) or {}
        panel_code = str(body.get("panel_code") or "").strip()
        path_idx = body.get("path_idx")

        panel_obj = db.query(ElectricalPanel).filter_by(panel_code=panel_code).first()
        if panel_obj is None:
            return (jsonify({"ok": False, "error": "panel_not_found"}), 404)

        sp = panel_obj.stage_photos if isinstance(panel_obj.stage_photos, dict) else {}
        paths = _read_paths_from_stage_photos(sp)
        if not isinstance(path_idx, int) or not (0 <= path_idx < len(paths)):
            return (jsonify({"ok": False, "error": "invalid_path_idx"}), 400)

        chosen = dict(paths[path_idx])
        tl = chosen.get("tree_link") if isinstance(chosen.get("tree_link"), dict) else {}
        eff_tr = int(tl.get("tr_num") or panel_obj.transformer_number or tr_num or 1)

        if not _can_edit_panel_for_tr(db, actor, eff_tr, panel_obj):
            return (jsonify({"ok": False, "error": "forbidden_scope_or_permission"}), 403)

        parent_code = str(tl.get("parent_code") or "TR").strip() or "TR"
        branch_amp = str(tl.get("branch_amp") or panel_obj.feeder_breaker_info or "").strip()

        for i in range(len(paths)):
            paths[i] = dict(paths[i])
            paths[i]["role"] = "main" if i == path_idx else "backup"

        _write_paths_to_stage_photos(panel_obj, paths)
        sync_res = sync_panel_into_tr_tree(
            uploads_dir,
            db,
            actor,
            panel_obj,
            tr_num=eff_tr,
            parent_code=parent_code,
            branch_amp=branch_amp,
        )
        return (
            jsonify(
                {
                    "ok": True,
                    "panel_code": panel_obj.panel_code,
                    "active_path_idx": path_idx,
                    "synced_tree": sync_res,
                    "paths": paths,
                }
            ),
            200,
        )

    _v93_boot_synced = {"done": False}

    @api_bp.before_app_request
    def _ensure_v93_initial_smart_cascade_sync():
        if _v93_boot_synced["done"]:
            return None
        path = (request.path or "").rstrip("/")
        if path.startswith("/api/panels") or path.startswith("/api/transformers"):
            try:
                db = _db()
                cascade_sync_all_panels_paths_v92(db, uploads_dir=_uploads_dir())
                _v93_boot_synced["done"] = True
            except Exception:
                pass
        return None

    @api_bp.after_app_request
    def _auto_bidirectional_tree_sync_v65(response):
        try:
            if response.status_code not in (200, 201):
                return response
            method = request.method.upper()
            if method not in ("POST", "PUT", "PATCH"):
                return response
            path = (request.path or "").rstrip("/")

            # Skip our own v65 endpoints so we don't double-run
            if path.endswith(("/feeder-options", "/register-parent-breaker-v86", "/hierarchy-options-v86", "/spec-thresholds-v87", "/simulate-spec-alarm-v87")):
                return response

            # 1. Reverse Sync: SLD Diagram edited directly (/api/transformers/<N>/diagram or /add-box)
            if path.startswith("/api/transformers/") and ("/diagram" in path):
                parts = path.strip("/").split("/")
                if len(parts) >= 3 and parts[2].isdigit():
                    db = _db()
                    actor, err = _actor(db)
                    if not err and actor is not None:
                        sync_tr_tree_changes_back_to_panels(_uploads_dir(), db, actor, int(parts[2]))
                return response

            # 2. Forward Sync: Panel created or updated via Wizard (POST /api/panels or PATCH /api/panels/<code>)
            if (path == "/api/panels" or (path.startswith("/api/panels/") and path.count("/") == 3)) and not path.endswith("/create-hierarchical-v86"):
                req_json = request.get_json(silent=True) or {}
                p_code = str(req_json.get("panel_code") or (path.split("/")[3] if path.count("/") == 3 else "")).strip()
                if not p_code:
                    return response
                db = _db()
                actor, err = _actor(db)
                if err or actor is None:
                    return response
                ep = db.query(ElectricalPanel).filter_by(panel_code=p_code).first()
                if ep is None:
                    return response
                sp = ep.stage_photos if isinstance(ep.stage_photos, dict) else {}
                paths = _read_paths_from_stage_photos(sp)
                main_p = next((x for x in paths if x.get("role") == "main" and isinstance(x.get("tree_link"), dict)), None)
                if main_p is not None:
                    tl = main_p["tree_link"]
                    tr_n = int(tl.get("tr_num") or ep.transformer_number or 1)
                    par_c = str(tl.get("parent_code") or ep.fed_from_panel_code or "TR")
                    b_amp = str(tl.get("branch_amp") or ep.feeder_breaker_info or "")
                    sync_panel_into_tr_tree(_uploads_dir(), db, actor, ep, tr_num=tr_n, parent_code=par_c, branch_amp=b_amp)
                elif ep.transformer_number:
                    sync_panel_into_tr_tree(
                        _uploads_dir(),
                        db,
                        actor,
                        ep,
                        tr_num=int(ep.transformer_number),
                        parent_code=str(ep.fed_from_panel_code or "TR"),
                        branch_amp=str(ep.feeder_breaker_info or ""),
                    )
            # 3. V93 Live Smart Unified Path & Deduplicated Photo Sync
            if (
                path.startswith("/api/panels")
                or ("/transformers/" in path and "/image" in path)
                or path.endswith(("/save-panel-path", "/activate-panel-path", "/create-hierarchical-v86"))
            ):
                import json as _json_resp
                db = _db()
                u_dir = _uploads_dir()
                req_j = request.get_json(silent=True) or {}
                if path.endswith("/card-record") and isinstance(req_j, dict) and req_j.get("record_type") == "feeder_step_photos":
                    parts_cr = path.strip("/").split("/")
                    if len(parts_cr) >= 3:
                        from urllib.parse import unquote as _unq
                        pcode_cr = _unq(parts_cr[2]).strip()
                        ep_cr = db.query(ElectricalPanel).filter_by(panel_code=pcode_cr).first()
                        item_cr = req_j.get("item") if isinstance(req_j.get("item"), dict) else {}
                        if ep_cr is not None:
                            sp_cr = ep_cr.stage_photos if isinstance(ep_cr.stage_photos, dict) else {}
                            p_list_cr = _read_paths_from_stage_photos(sp_cr)
                            pi_cr = int(item_cr.get("path_idx") or 0)
                            si_cr = int(item_cr.get("step_idx") or 0)
                            if 0 <= pi_cr < len(p_list_cr):
                                st_list_cr = p_list_cr[pi_cr].get("steps") or []
                                if 0 <= si_cr < len(st_list_cr):
                                    sync_edited_step_photos_upstream_v93(
                                        db,
                                        ep_cr,
                                        st_list_cr[si_cr],
                                        item_cr.get("photos") or [],
                                        uploads_dir=u_dir,
                                    )
                cascade_sync_all_panels_paths_v92(db, uploads_dir=u_dir)

                if response.mimetype == "application/json":
                    raw_txt = response.get_data(as_text=True)
                    if raw_txt and '"panel"' in raw_txt:
                        resp_obj = _json_resp.loads(raw_txt)
                        if isinstance(resp_obj, dict) and isinstance(resp_obj.get("panel"), dict):
                            ret_code = resp_obj["panel"].get("panel_code")
                            if ret_code:
                                from app.services.operations import _serialize_panel as _ser_p93
                                fresh_ep = db.query(ElectricalPanel).filter_by(panel_code=ret_code).first()
                                if fresh_ep is not None:
                                    resp_obj["panel"] = _ser_p93(fresh_ep)
                                    response.set_data(_json_resp.dumps(resp_obj, ensure_ascii=False))
        except Exception:
            pass
        return response


