"""JADE_CAIRO_PANELS v58 - Editable Transformer Root Rectangle Text (TR 1..6)."""
from __future__ import annotations

from datetime import datetime, timezone
import uuid
from pathlib import Path

from flask import current_app, jsonify, request

from app.models.operations_extended import OperationalAuditLog
from app.security.permissions import authorize_action
from app.services.tr_diagrams import _save_tr_layout_file, load_saved_tr_layout


def _uploads_dir() -> Path:
    root = Path(current_app.root_path).resolve().parent
    d = root / "uploads"
    d.mkdir(parents=True, exist_ok=True)
    return d


def _can_edit_tr_box(actor, tr_num: int) -> bool:
    if actor is None:
        return False
    if getattr(actor, "role", "") == "admin":
        return True
    allowed, _reason = authorize_action(
        actor,
        "add_panel",
        target_panel={"transformer_number": int(tr_num)},
    )
    return bool(allowed)


def register_v58_tr_busbar_routes(api_bp, _db_fn, _actor_fn) -> None:
    if getattr(api_bp, "_jade_v58_tr_busbar_registered", False):
        return
    api_bp._jade_v58_tr_busbar_registered = True

    @api_bp.post("/transformers/<int:tr_num>/busbar-text-v58")
    def save_tr_root_box_text_v58(tr_num: int):
        db = _db_fn()
        actor, err = _actor_fn(db)
        if err:
            return err
        if not (1 <= int(tr_num) <= 6):
            return (jsonify({"error": "invalid_transformer_number"}), 400)
        if not _can_edit_tr_box(actor, int(tr_num)):
            return (jsonify({"error": "permission_denied"}), 403)

        payload = request.get_json(silent=True) or {}
        raw_txt = str(payload.get("busbar_label") or "")
        # Normalize up to 2 clean lines, max 240 chars
        lines = [ln.strip() for ln in raw_txt.replace("\r\n", "\n").replace("\r", "\n").split("\n")]
        lines = [ln for ln in lines if ln][:2]
        clean_txt = "\n".join(lines)[:240]

        up_dir = _uploads_dir()
        prev = load_saved_tr_layout(up_dir, int(tr_num))
        saved_doc = {
            "tr_num": int(tr_num),
            "busbar_label": clean_txt,
            "nodes": prev.get("nodes") if isinstance(prev.get("nodes"), dict) else {},
            "custom_boxes": prev.get("custom_boxes") if isinstance(prev.get("custom_boxes"), list) else [],
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "updated_by_user_id": actor.user_id,
        }
        _save_tr_layout_file(up_dir, int(tr_num), saved_doc)

        try:
            db.add(
                OperationalAuditLog(
                    id=str(uuid.uuid4()),
                    actor_user_id=actor.user_id,
                    action="update_tr_root_box_text",
                    entity_type="transformer",
                    entity_id=f"TR-{int(tr_num)}",
                    details=f"Updated TR {int(tr_num)} root box text to: {clean_txt or '(empty)'}",
                    ip_address=request.remote_addr,
                )
            )
            db.commit()
        except Exception:
            db.rollback()

        return (
            jsonify(
                {
                    "ok": True,
                    "tr_num": int(tr_num),
                    "busbar_label": clean_txt,
                }
            ),
            200,
        )
