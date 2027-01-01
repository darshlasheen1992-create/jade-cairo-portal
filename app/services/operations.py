"""Core operational services: panels, 6-point inspections, preventive maintenance, faults, transformers, media, reports."""
from __future__ import annotations

import re
from urllib.parse import quote as _urlquote
from sqlalchemy import func as _sa_func, or_ as _sa_or

import hashlib
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.operations_extended import (
    ChangeRequest,
    FaultReport,
    MediaAsset,
    OperationalAuditLog,
    PreventiveMaintenanceRecord,
    TransformerRoomMap,
)
from app.models.panels import (
    BREAKER_CONTROL_ALLOWED,
    ElectricalPanel,
    InspectionRecord,
    classify_breaker_temperature,
)
from app.security.permissions import ActorContext, authorize_action
from app.services.thresholds import evaluate_electrical_readings
from app.services.lineage import build_panel_info_and_lineage, validate_feeder_isolation

ALLOWED_IMAGE_MIMES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/heic": ".heic",
    "image/heif": ".heif",
}


def _panel_target(panel: ElectricalPanel) -> dict:
    return {
        "panel_id": panel.panel_code,
        "department": panel.department,
        "floor": panel.floor,
        "hall": panel.hall,
        "warehouse": panel.warehouse,
    }



def _clean_opt_text_v66(val):
    if val is None:
        return None
    s = str(val).strip()
    if not s or s.lower() in ("none", "null", "undefined"):
        return None
    return s


def _ensure_json_val_v66(val, default):
    if val is None:
        return default
    if isinstance(val, type(default)):
        return val
    if isinstance(val, str):
        try:
            import json as _j
            parsed = _j.loads(val)
            if isinstance(parsed, type(default)):
                return parsed
        except Exception:
            pass
    return default

def _serialize_panel(p: ElectricalPanel) -> dict:
    return {
        "id": p.id,
        "panel_number": p.panel_number,
        "panel_code": p.panel_code,
        "qr_code_value": p.qr_code_value,
        "name": p.name,
        "panel_type": p.panel_type,
        "transformer_number": p.transformer_number,
        "fed_from_panel_code": _clean_opt_text_v66(p.fed_from_panel_code),
        "feeder_breaker_info": _clean_opt_text_v66(p.feeder_breaker_info),
        "rated_current_a": _clean_opt_text_v66(p.rated_current_a),
        "outgoing_breakers": _ensure_json_val_v66(p.outgoing_breakers, []),
        "feeder_photo_table": _ensure_json_val_v66(p.feeder_photo_table, []),
        "earthing_pit_data": _ensure_json_val_v66(p.earthing_pit_data, {"description": "", "photos": []}),
        "department": _clean_opt_text_v66(p.department) or "",
        "floor": _clean_opt_text_v66(p.floor) or "",
        "hall": _clean_opt_text_v66(p.hall) or "",
        "warehouse": _clean_opt_text_v66(p.warehouse),
        "voltage_rating": p.voltage_rating,
        "main_breaker_rating": p.main_breaker_rating,
        "sub_breakers_summary": _clean_opt_text_v66(p.sub_breakers_summary),
        "cable_and_description": _clean_opt_text_v66(p.cable_and_description),
        "stage_photos": _ensure_json_val_v66(p.stage_photos, {}),
        "approval_status": p.approval_status,
    }


def register_panel(db_session: Session, actor: ActorContext, payload: dict) -> tuple[bool, int, dict]:
    """Register electrical panel (strictly no breaker control)."""
    if BREAKER_CONTROL_ALLOWED or payload.get("breaker_control") is True:
        return (False, 400, {"error": "breaker_control_not_supported"})

    panel_code = str(payload.get("panel_code", "")).strip()
    name = str(payload.get("name", "")).strip()
    panel_type = str(payload.get("panel_type", "distribution")).strip()
    department = str(payload.get("department", "")).strip()
    floor = str(payload.get("floor", "")).strip()
    hall = str(payload.get("hall", "")).strip()
    warehouse = _clean_opt_text_v66(payload.get("warehouse"))
    voltage_rating = str(payload.get("voltage_rating", "")).strip()
    main_breaker_rating = str(payload.get("main_breaker_rating", "")).strip()

    target = {"panel_id": panel_code, "department": department, "floor": floor, "hall": hall, "warehouse": warehouse} if actor.role != "admin" and any([department, floor, hall, warehouse]) else None
    allowed, reason = authorize_action(actor, "create_panel", target_panel=target)
    if not allowed:
        return (False, 403, {"error": reason})

    if not all([panel_code, name, department, floor, hall, voltage_rating, main_breaker_rating]):
        return (False, 400, {"error": "missing_required_panel_fields"})
    if not panel_type or len(panel_type.strip()) > 120 or panel_type.strip().lower() in ("invalid", "invalid_type", "unknown", "__custom__"):
        return (False, 400, {"error": "invalid_panel_type"})

    existing = db_session.query(ElectricalPanel).filter_by(panel_code=panel_code).first()
    if existing is not None:
        return (False, 409, {"error": "duplicate_panel_code"})

    transformer_num = payload.get("transformer_number")
    if transformer_num is not None and str(transformer_num).strip() != "":
        try:
            transformer_num = int(str(transformer_num).strip())
        except (TypeError, ValueError):
            return (False, 400, {"error": "invalid_transformer_number"})
        if not (1 <= transformer_num <= 6):
            return (False, 400, {"error": "invalid_transformer_number"})
    else:
        if payload.get("strict_transformer") is True:
            return (False, 400, {"error": "transformer_number_required"})
        transformer_num = None

    count_existing = db_session.query(ElectricalPanel).count()
    panel_number = str(payload.get("panel_number") or f"P-{count_existing + 1:03d}").strip()
    qr_value = f"JADE-QR:{panel_code}"
    approval = "approved" if actor.role == "admin" else "pending"

    ok_iso, iso_err = validate_feeder_isolation(
        db_session,
        panel_code=panel_code,
        transformer_number=transformer_num,
        fed_from_panel_code=payload.get("fed_from_panel_code") or None,
        feeder_breaker_info=payload.get("feeder_breaker_info") or None,
        rated_current_a=payload.get("rated_current_a") or None,
        outgoing_breakers=payload.get("outgoing_breakers") if isinstance(payload.get("outgoing_breakers"), list) else [],
        feeder_photo_table=payload.get("feeder_photo_table") if isinstance(payload.get("feeder_photo_table"), list) else [],
        earthing_pit_data=payload.get("earthing_pit_data") if isinstance(payload.get("earthing_pit_data"), dict) else {"description": "", "photos": []},
    )
    if not ok_iso:
        return (False, 400, {"error": iso_err})

    panel = ElectricalPanel(
        panel_number=panel_number,
        panel_code=panel_code,
        qr_code_value=qr_value,
        name=name,
        panel_type=panel_type,
        transformer_number=transformer_num,
        fed_from_panel_code=payload.get("fed_from_panel_code"),
        department=department,
        floor=floor,
        hall=hall,
        warehouse=warehouse,
        voltage_rating=voltage_rating,
        main_breaker_rating=main_breaker_rating,
        sub_breakers_summary=payload.get("sub_breakers_summary"),
        cable_and_description=payload.get("cable_and_description"),
        stage_photos=payload.get("stage_photos") if isinstance(payload.get("stage_photos"), dict) else {},
        approval_status=approval,
        created_by_user_id=actor.user_id,
        approved_by_user_id=actor.user_id if approval == "approved" else None,
    )
    db_session.add(panel)
    db_session.flush()
    db_session.add(
        OperationalAuditLog(
            actor_user_id=actor.user_id,
            action="register_panel",
            entity_type="panel",
            entity_id=panel.id,
            details={"panel_code": panel.panel_code, "approval_status": approval},
        )
    )
    db_session.commit()
    return (True, 201, _serialize_panel(panel))


def list_panels_for_actor(db_session: Session, actor: ActorContext) -> tuple[bool, int, dict]:
    """List all panels within actor's AccessScope."""
    allowed, reason = authorize_action(actor, "view_panels")
    if not allowed:
        return (False, 403, {"error": reason})
    panels = db_session.query(ElectricalPanel).order_by(ElectricalPanel.panel_code.asc()).all()
    visible = []
    for p in panels:
        can_view, _ = authorize_action(actor, "view_panel_details", target_panel=_panel_target(p))
        if can_view:
            visible.append(_serialize_panel(p))
    return (True, 200, {"panels": visible, "count": len(visible)})


def get_panel_details_or_qr(
    db_session: Session,
    actor: ActorContext,
    *,
    panel_code: str | None = None,
    qr_value: str | None = None,
) -> tuple[bool, int, dict]:
    """Resolve panel by code or QR scan while enforcing AccessScope."""
    q = db_session.query(ElectricalPanel)
    token_raw = (qr_value if qr_value is not None else (panel_code or "")).strip()
    if not token_raw:
        return (False, 404, {"error": "panel_not_found"})
    stripped_code = re.sub(r"^jade-qr:", "", token_raw, flags=re.IGNORECASE).strip() if "re" in globals() else (
        token_raw[8:].strip() if token_raw.lower().startswith("jade-qr:") else token_raw
    )
    prefixed_qr = f"JADE-QR:{stripped_code}"
    panel = (
        q.filter(
            _sa_or(
                _sa_func.lower(ElectricalPanel.qr_code_value) == token_raw.lower(),
                _sa_func.lower(ElectricalPanel.qr_code_value) == prefixed_qr.lower(),
                _sa_func.lower(ElectricalPanel.panel_code) == stripped_code.lower(),
                _sa_func.lower(ElectricalPanel.panel_code) == token_raw.lower(),
            )
        ).first()
    )
    if panel is None:
        return (False, 404, {"error": "panel_not_found"})
    action = "scan_qr" if qr_value else "view_panel_details"
    allowed, reason = authorize_action(actor, action, target_panel=_panel_target(panel))
    if not allowed:
        return (False, 403, {"error": reason})
    recent_insp = (
        db_session.query(InspectionRecord)
        .filter_by(panel_id=panel.id)
        .order_by(InspectionRecord.created_at.desc())
        .limit(10)
        .all()
    )
    data = _serialize_panel(panel)
    data["qr_png_url"] = f"/api/panels/{_urlquote(panel.panel_code, safe='')}/qr.png"
    data["lineage"] = build_panel_info_and_lineage(db_session, panel)
    data["recent_inspections"] = [
        {
            "id": r.id,
            "breaker_temp_c": r.breaker_temp_c,
            "temp_status": r.temp_status,
            "overall_level": r.overall_level,
            "neutral_warning": r.neutral_warning,
            "approval_status": r.approval_status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in recent_insp
    ]
    recent_pm = (
        db_session.query(PreventiveMaintenanceRecord)
        .filter_by(panel_id=panel.id)
        .order_by(PreventiveMaintenanceRecord.created_at.desc())
        .limit(10)
        .all()
    )
    recent_flts = (
        db_session.query(FaultReport)
        .filter_by(panel_id=panel.id)
        .order_by(FaultReport.created_at.desc())
        .limit(10)
        .all()
    )
    media_rows = (
        db_session.query(MediaAsset)
        .filter_by(entity_id=panel.panel_code)
        .order_by(MediaAsset.created_at.desc())
        .limit(12)
        .all()
    )
    data["recent_maintenance"] = [
        {
            "id": m.id,
            "schedule_type": m.schedule_type,
            "breaker_temp_c": m.breaker_temp_c,
            "overall_level": m.overall_level,
            "approval_status": m.approval_status,
            "notes": m.notes,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in recent_pm
    ]
    data["recent_faults"] = [
        {
            "id": f.id,
            "title": f.title,
            "description": f.description,
            "severity": f.severity,
            "urgent_active": f.urgent_active,
            "resolution_status": f.resolution_status,
            "approval_status": f.approval_status,
            "created_at": f.created_at.isoformat() if f.created_at else None,
        }
        for f in recent_flts
    ]
    data["panel_photos"] = [
        {
            "id": a.id,
            "category": a.category,
            "caption": a.caption,
            "url": f"/api/media/{a.id}",
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in media_rows
    ]
    return (True, 200, data)


def create_inspection_entry(db_session: Session, actor: ActorContext, payload: dict) -> tuple[bool, int, dict]:
    """Create 6-point inspection record with 4-level threshold evaluation and safety warnings."""
    panel_code = str(payload.get("panel_code", "")).strip()
    panel = db_session.query(ElectricalPanel).filter_by(panel_code=panel_code).first()
    if panel is None:
        return (False, 404, {"error": "panel_not_found"})
    action = "report_fault" if payload.get("fault_summary") else "inspect_panel"
    allowed, reason = authorize_action(actor, action, target_panel=_panel_target(panel))
    if not allowed:
        return (False, 403, {"error": reason})

    f = lambda k: float(payload[k]) if payload.get(k) is not None else None
    b = lambda k: bool(payload[k]) if payload.get(k) is not None else None
    temp_float = f("breaker_temp_c")
    temp_status = classify_breaker_temperature(temp_float) if temp_float is not None else "safe"
    eval_res = evaluate_electrical_readings(db_session, payload)
    approval = "approved" if actor.role == "admin" else "pending"

    record = InspectionRecord(
        panel_id=panel.id,
        submitted_by_user_id=actor.user_id,
        approved_by_user_id=actor.user_id if approval == "approved" else None,
        breaker_temp_c=temp_float,
        temp_status=temp_status,
        overall_level=eval_res["overall_level"],
        phase_a_current=f("phase_a_current"),
        phase_b_current=f("phase_b_current"),
        phase_c_current=f("phase_c_current"),
        voltage_l1_l2=f("voltage_l1_l2"),
        voltage_l1_l3=f("voltage_l1_l3"),
        voltage_l3_l2=f("voltage_l3_l2"),
        voltage_220v=f("voltage_220v"),
        voltage_l1_n=f("voltage_l1_n"),
        voltage_l2_n=f("voltage_l2_n"),
        voltage_l3_n=f("voltage_l3_n"),
        neutral_warning=eval_res["neutral_warning"],
        voltage_l_e=f("voltage_l_e"),
        voltage_n_e=f("voltage_n_e"),
        earth_resistance_ohm=f("earth_resistance_ohm"),
        bolt_l1_ok=b("bolt_l1_ok"),
        bolt_l2_ok=b("bolt_l2_ok"),
        bolt_l3_ok=b("bolt_l3_ok"),
        bolt_n_ok=b("bolt_n_ok"),
        bolt_pe_ok=b("bolt_pe_ok"),
        photo_ids=payload.get("photo_ids") if isinstance(payload.get("photo_ids"), list) else [],
        threshold_snapshot=eval_res["threshold_snapshot"],
        fault_summary=payload.get("fault_summary"),
        maintenance_notes=payload.get("maintenance_notes"),
        approval_status=approval,
    )
    db_session.add(record)
    db_session.flush()
    db_session.add(
        OperationalAuditLog(
            actor_user_id=actor.user_id,
            action="submit_inspection",
            entity_type="inspection",
            entity_id=record.id,
            details={"panel_code": panel.panel_code, "overall_level": record.overall_level},
        )
    )
    db_session.commit()
    return (
        True,
        201,
        {
            "id": record.id,
            "panel_code": panel.panel_code,
            "breaker_temp_c": record.breaker_temp_c,
            "temp_status": record.temp_status,
            "overall_level": record.overall_level,
            "neutral_warning": record.neutral_warning,
            "safety_warnings": eval_res["warnings"],
            "approval_status": record.approval_status,
            "critical_alert": temp_status == "critical" or record.overall_level == "critical" or bool(record.fault_summary),
        },
    )


def create_preventive_maintenance(db_session: Session, actor: ActorContext, payload: dict) -> tuple[bool, int, dict]:
    """Record weekly or monthly preventive maintenance."""
    panel_code = str(payload.get("panel_code", "")).strip()
    panel = db_session.query(ElectricalPanel).filter_by(panel_code=panel_code).first()
    if panel is None:
        return (False, 404, {"error": "panel_not_found"})
    allowed, reason = authorize_action(actor, "perform_maintenance", target_panel=_panel_target(panel))
    if not allowed:
        return (False, 403, {"error": reason})
    schedule_type = str(payload.get("schedule_type", "weekly")).strip().lower()
    if schedule_type not in ("weekly", "monthly"):
        return (False, 400, {"error": "invalid_schedule_type"})

    f = lambda k: float(payload[k]) if payload.get(k) is not None else None
    b = lambda k: bool(payload[k]) if payload.get(k) is not None else None
    eval_res = evaluate_electrical_readings(db_session, payload)
    approval = "approved" if actor.role == "admin" else "pending"

    pm = PreventiveMaintenanceRecord(
        panel_id=panel.id,
        schedule_type=schedule_type,
        submitted_by_user_id=actor.user_id,
        approved_by_user_id=actor.user_id if approval == "approved" else None,
        breaker_temp_c=f("breaker_temp_c"),
        phase_a_current=f("phase_a_current"),
        phase_b_current=f("phase_b_current"),
        phase_c_current=f("phase_c_current"),
        voltage_l1_l2=f("voltage_l1_l2"),
        voltage_l1_l3=f("voltage_l1_l3"),
        voltage_l3_l2=f("voltage_l3_l2"),
        voltage_l1_n=f("voltage_l1_n"),
        voltage_l2_n=f("voltage_l2_n"),
        voltage_l3_n=f("voltage_l3_n"),
        neutral_warning=eval_res["neutral_warning"],
        voltage_l_e=f("voltage_l_e"),
        voltage_n_e=f("voltage_n_e"),
        bolt_l1_ok=b("bolt_l1_ok"),
        bolt_l2_ok=b("bolt_l2_ok"),
        bolt_l3_ok=b("bolt_l3_ok"),
        bolt_n_ok=b("bolt_n_ok"),
        bolt_pe_ok=b("bolt_pe_ok"),
        overall_level=eval_res["overall_level"],
        threshold_snapshot=eval_res["threshold_snapshot"],
        photo_ids=payload.get("photo_ids") if isinstance(payload.get("photo_ids"), list) else [],
        notes=payload.get("notes"),
        approval_status=approval,
    )
    db_session.add(pm)
    db_session.commit()
    return (
        True,
        201,
        {
            "id": pm.id,
            "panel_code": panel.panel_code,
            "schedule_type": pm.schedule_type,
            "overall_level": pm.overall_level,
            "neutral_warning": pm.neutral_warning,
            "safety_warnings": eval_res["warnings"],
            "approval_status": pm.approval_status,
        },
    )


def create_fault_report(db_session: Session, actor: ActorContext, payload: dict) -> tuple[bool, int, dict]:
    """Create fault report, automatically linking repeated faults on the same panel."""
    panel_code = str(payload.get("panel_code", "")).strip()
    panel = db_session.query(ElectricalPanel).filter_by(panel_code=panel_code).first()
    if panel is None:
        return (False, 404, {"error": "panel_not_found"})
    allowed, reason = authorize_action(actor, "report_fault", target_panel=_panel_target(panel))
    if not allowed:
        return (False, 403, {"error": reason})

    title = str(payload.get("title", "")).strip()
    description = str(payload.get("description", "")).strip()
    severity = str(payload.get("severity", "high")).strip().lower()
    if not title or not description or severity not in ("normal", "high", "critical"):
        return (False, 400, {"error": "invalid_fault_payload"})

    prior = (
        db_session.query(FaultReport)
        .filter_by(panel_id=panel.id)
        .order_by(FaultReport.created_at.desc())
        .first()
    )
    approval = "approved" if actor.role == "admin" else "pending"
    fault = FaultReport(
        panel_id=panel.id,
        reported_by_user_id=actor.user_id,
        approved_by_user_id=actor.user_id if approval == "approved" else None,
        previous_fault_id=prior.id if prior else None,
        title=title,
        description=description,
        severity=severity,
        urgent_active=severity in ("high", "critical"),
        resolution_status="open",
        approval_status=approval,
        photo_ids=payload.get("photo_ids") if isinstance(payload.get("photo_ids"), list) else [],
    )
    db_session.add(fault)
    db_session.commit()
    return (
        True,
        201,
        {
            "id": fault.id,
            "panel_code": panel.panel_code,
            "severity": fault.severity,
            "urgent_active": fault.urgent_active,
            "previous_fault_id": fault.previous_fault_id,
            "repeated_fault": fault.previous_fault_id is not None,
            "approval_status": fault.approval_status,
        },
    )


def resolve_urgent_fault(
    db_session: Session,
    *,
    admin_id: str,
    fault_id: str,
    note: str | None = None,
) -> tuple[bool, int, dict]:
    """Admin action clearing active urgent fault alert."""
    fault = db_session.get(FaultReport, fault_id)
    if fault is None:
        return (False, 404, {"error": "fault_not_found"})
    fault.urgent_active = False
    fault.resolution_status = "resolved"
    fault.resolved_by_user_id = admin_id
    fault.resolved_at = datetime.now(timezone.utc)
    if note:
        fault.admin_action_note = note
    db_session.commit()
    return (True, 200, {"id": fault.id, "urgent_active": False, "resolution_status": "resolved"})


def ensure_transformer_rooms(db_session: Session) -> list[TransformerRoomMap]:
    """Seed Transformer Rooms 1..6 for Home Dashboard image cards."""
    rows = db_session.scalars(
        select(TransformerRoomMap).order_by(TransformerRoomMap.room_number.asc())
    ).all()
    by_num = {r.room_number: r for r in rows}
    added = False
    for num in range(1, 7):
        if num not in by_num:
            r = TransformerRoomMap(
                room_number=num,
                title_ar=f"\u063a\u0631\u0641\u0629 \u0645\u062d\u0648\u0644 {num}",
                title_tr=f"Trafo Odasi {num}",
                title_en=f"Transformer Room {num}",
            )
            db_session.add(r)
            by_num[num] = r
            added = True
    if added:
        db_session.commit()
    return [by_num[n] for n in range(1, 7)]


def save_uploaded_media(
    db_session: Session,
    *,
    actor_user_id: str,
    uploads_dir: Path,
    raw_bytes: bytes,
    original_filename: str,
    mime_type: str,
    category: str,
    entity_type: str,
    entity_id: str,
    caption: str | None = None,
) -> tuple[bool, int, dict]:
    """Validate and persist an image upload in uploads/ directory."""
    ext = ALLOWED_IMAGE_MIMES.get((mime_type or "").lower())
    if not ext or not raw_bytes:
        return (False, 400, {"error": "unsupported_or_empty_image"})
    from app.services.image_compressor import compress_image_and_make_thumb

    comp = compress_image_and_make_thumb(
        raw_bytes,
        fallback_ext=ext,
        fallback_mime=mime_type.lower(),
    )
    final_bytes = comp["full_bytes"]
    final_ext = comp["ext"]
    final_mime = comp["mime_type"]

    media_id = str(uuid.uuid4())
    sub = uploads_dir / category
    sub.mkdir(parents=True, exist_ok=True)
    rel_path = f"{category}/{media_id}{final_ext}"
    (uploads_dir / rel_path).write_bytes(final_bytes)

    if comp["thumb_bytes"]:
        thumb_rel_path = f"{category}/{media_id}_thumb.webp"
        (uploads_dir / thumb_rel_path).write_bytes(comp["thumb_bytes"])

    sha = hashlib.sha256(final_bytes).hexdigest()

    asset = MediaAsset(
        id=media_id,
        category=category,
        entity_type=entity_type,
        entity_id=entity_id,
        original_filename=(original_filename or f"upload{final_ext}")[:255],
        stored_rel_path=rel_path,
        mime_type=final_mime,
        size_bytes=len(final_bytes),
        sha256_hex=sha,
        caption=caption,
        uploaded_by_user_id=actor_user_id,
    )
    db_session.add(asset)
    db_session.commit()
    return (
        True,
        201,
        {
            "id": asset.id,
            "url": f"/api/media/{asset.id}",
            "thumb_url": f"/api/media/{asset.id}?thumb=1",
            "category": asset.category,
            "size_bytes": asset.size_bytes,
            "compressed": comp["compressed"],
        },
    )


def build_monthly_comparison_report(db_session: Session) -> dict:
    """Admin-only monthly summary comparing inspections, faults, and critical levels."""
    inspections = db_session.query(InspectionRecord).all()
    faults = db_session.query(FaultReport).all()
    by_month: dict[str, dict] = {}

    for rec in inspections:
        m = rec.created_at.strftime("%Y-%m") if rec.created_at else "unknown"
        bucket = by_month.setdefault(m, {"inspections": 0, "critical_readings": 0, "neutral_warnings": 0, "faults": 0})
        bucket["inspections"] += 1
        if rec.overall_level == "critical" or rec.temp_status == "critical":
            bucket["critical_readings"] += 1
        if rec.neutral_warning:
            bucket["neutral_warnings"] += 1

    for flt in faults:
        m = flt.created_at.strftime("%Y-%m") if flt.created_at else "unknown"
        bucket = by_month.setdefault(m, {"inspections": 0, "critical_readings": 0, "neutral_warnings": 0, "faults": 0})
        bucket["faults"] += 1

    active_urgent = db_session.query(FaultReport).filter_by(urgent_active=True).count()
    return {"months": dict(sorted(by_month.items())), "active_urgent_faults": active_urgent}



def update_panel_info(
    db_session: Session,
    actor: ActorContext,
    panel_code: str,
    payload: dict,
) -> tuple[bool, int, dict]:
    """Update panel info, feeder path, and outgoing breakers while enforcing transformer isolation."""
    panel = db_session.query(ElectricalPanel).filter_by(panel_code=panel_code.strip()).first()
    if panel is None:
        return (False, 404, {"error": "panel_not_found"})
    allowed, reason = authorize_action(actor, "edit_all_panels", target_panel=_panel_target(panel))
    if not allowed:
        return (False, 403, {"error": reason})

    new_tr = panel.transformer_number
    if "transformer_number" in payload:
        raw_tr = payload.get("transformer_number")
        if raw_tr not in (None, "") and str(raw_tr).strip() != "":
            try:
                new_tr = int(str(raw_tr).strip())
            except (TypeError, ValueError):
                return (False, 400, {"error": "invalid_transformer_number"})
        else:
            if payload.get("strict_transformer") is True:
                return (False, 400, {"error": "transformer_number_required"})
            new_tr = None
        if new_tr is not None and not (1 <= new_tr <= 6):
            return (False, 400, {"error": "invalid_transformer_number"})

    new_fed = payload.get("fed_from_panel_code", panel.fed_from_panel_code) or None
    ok_iso, iso_err = validate_feeder_isolation(
        db_session,
        panel_code=panel.panel_code,
        transformer_number=new_tr,
        fed_from_panel_code=new_fed,
    )
    if not ok_iso:
        return (False, 400, {"error": iso_err})

    panel.transformer_number = new_tr
    panel.fed_from_panel_code = new_fed
    for attr in (
        "panel_number", "name", "panel_type", "feeder_breaker_info",
        "department", "floor", "hall", "warehouse",
        "voltage_rating", "rated_current_a", "main_breaker_rating",
        "sub_breakers_summary", "cable_and_description",
    ):
        if attr in payload:
            val = _clean_opt_text_v66(payload[attr])
            if attr in ("name", "panel_type", "department", "floor", "hall", "voltage_rating", "main_breaker_rating") and val is None:
                continue
            setattr(panel, attr, val)
    if isinstance(payload.get("outgoing_breakers"), list):
        panel.outgoing_breakers = payload["outgoing_breakers"]
    if isinstance(payload.get("feeder_photo_table"), list):
        panel.feeder_photo_table = payload["feeder_photo_table"]
    if isinstance(payload.get("earthing_pit_data"), dict):
        ep = dict(payload["earthing_pit_data"])
        if isinstance(ep.get("photos"), list):
            ep["photos"] = ep["photos"][:2]
        panel.earthing_pit_data = ep

    db_session.commit()
    res = _serialize_panel(panel)
    res["lineage"] = build_panel_info_and_lineage(db_session, panel)
    return (True, 200, res)

# === JADE_PANEL_TARGET_TR_V4 ===
if "_panel_target" in globals():
    _orig_panel_target_v4 = _panel_target
    def _panel_target(panel):
        d = dict(_orig_panel_target_v4(panel) or {})
        tr = getattr(panel, "transformer_number", None)
        d["transformer_number"] = str(tr).strip() if tr is not None and str(tr).strip() != "" else None
        return d

