"""Operations service for panels, inspections, faults, and preventive maintenance."""
from app.models.panels import (
    BREAKER_CONTROL_ALLOWED,
    ElectricalPanel,
    InspectionRecord,
    classify_breaker_temperature,
)
from app.security.permissions import ActorContext, authorize_action


def register_panel(
    db_session,
    actor: ActorContext,
    payload: dict,
) -> tuple[bool, int, dict]:
    """Create an electrical panel record after server-side permission checks."""
    if BREAKER_CONTROL_ALLOWED or payload.get("breaker_control") is True:
        return False, 400, {"error": "breaker_control_not_supported"}

    allowed, reason = authorize_action(actor, "add_panel")
    if not allowed:
        return False, 403, {"error": reason}

    panel_code = str(payload.get("panel_code", "")).strip()
    name = str(payload.get("name", "")).strip()
    panel_type = str(payload.get("panel_type", "distribution")).strip()
    department = str(payload.get("department", "")).strip()
    floor = str(payload.get("floor", "")).strip()
    hall = str(payload.get("hall", "")).strip()
    voltage_rating = str(payload.get("voltage_rating", "")).strip()
    main_breaker_rating = str(payload.get("main_breaker_rating", "")).strip()

    if not all([panel_code, name, department, floor, hall, voltage_rating, main_breaker_rating]):
        return False, 400, {"error": "missing_required_panel_fields"}

    existing = db_session.query(ElectricalPanel).filter_by(panel_code=panel_code).first()
    if existing is not None:
        return False, 409, {"error": "duplicate_panel_code"}

    transformer_num = payload.get("transformer_number")
    if transformer_num is not None:
        transformer_num = int(transformer_num)

    qr_value = str(payload.get("qr_code_value") or f"JADE-QR:{panel_code}").strip()

    panel = ElectricalPanel(
        panel_code=panel_code,
        qr_code_value=qr_value,
        name=name,
        panel_type=panel_type,
        transformer_number=transformer_num,
        fed_from_panel_code=payload.get("fed_from_panel_code"),
        department=department,
        floor=floor,
        hall=hall,
        voltage_rating=voltage_rating,
        main_breaker_rating=main_breaker_rating,
    )
    db_session.add(panel)
    db_session.commit()

    return True, 201, {
        "id": panel.id,
        "panel_code": panel.panel_code,
        "qr_code_value": panel.qr_code_value,
        "name": panel.name,
        "panel_type": panel.panel_type,
        "transformer_number": panel.transformer_number,
        "department": panel.department,
        "floor": panel.floor,
        "hall": panel.hall,
        "voltage_rating": panel.voltage_rating,
        "main_breaker_rating": panel.main_breaker_rating,
    }


def list_panels_for_actor(db_session, actor: ActorContext) -> tuple[bool, int, dict]:
    """List panels permitted by role and access scope."""
    allowed, reason = authorize_action(actor, "view_panels")
    if not allowed:
        return False, 403, {"error": reason}

    panels = db_session.query(ElectricalPanel).order_by(ElectricalPanel.panel_code.asc()).all()
    visible = []
    for p in panels:
        target = {
            "panel_id": p.panel_code,
            "department": p.department,
            "floor": p.floor,
            "hall": p.hall,
        }
        can_view, _ = authorize_action(actor, "view_panel_details", target_panel=target)
        if can_view:
            visible.append({
                "id": p.id,
                "panel_code": p.panel_code,
                "qr_code_value": p.qr_code_value,
                "name": p.name,
                "panel_type": p.panel_type,
                "transformer_number": p.transformer_number,
                "department": p.department,
                "floor": p.floor,
                "hall": p.hall,
                "voltage_rating": p.voltage_rating,
                "main_breaker_rating": p.main_breaker_rating,
            })

    return True, 200, {"panels": visible, "count": len(visible)}


def create_inspection_entry(
    db_session,
    actor: ActorContext,
    payload: dict,
) -> tuple[bool, int, dict]:
    """Record panel inspection readings, fault details, or maintenance notes."""
    panel_code = str(payload.get("panel_code", "")).strip()
    panel = db_session.query(ElectricalPanel).filter_by(panel_code=panel_code).first()
    if panel is None:
        return False, 404, {"error": "panel_not_found"}

    action = "report_fault" if payload.get("fault_summary") else "inspect_panel"
    target = {
        "panel_id": panel.panel_code,
        "department": panel.department,
        "floor": panel.floor,
        "hall": panel.hall,
    }
    allowed, reason = authorize_action(actor, action, target_panel=target)
    if not allowed:
        return False, 403, {"error": reason}

    temp_val = payload.get("breaker_temp_c")
    temp_float = float(temp_val) if temp_val is not None else None
    temp_status = (
        classify_breaker_temperature(temp_float) if temp_float is not None else "safe"
    )

    record = InspectionRecord(
        panel_id=panel.id,
        submitted_by_user_id=actor.user_id,
        breaker_temp_c=temp_float,
        temp_status=temp_status,
        phase_a_current=float(payload["phase_a_current"]) if payload.get("phase_a_current") is not None else None,
        phase_b_current=float(payload["phase_b_current"]) if payload.get("phase_b_current") is not None else None,
        phase_c_current=float(payload["phase_c_current"]) if payload.get("phase_c_current") is not None else None,
        voltage_220v=float(payload["voltage_220v"]) if payload.get("voltage_220v") is not None else None,
        earth_resistance_ohm=float(payload["earth_resistance_ohm"]) if payload.get("earth_resistance_ohm") is not None else None,
        fault_summary=payload.get("fault_summary"),
        maintenance_notes=payload.get("maintenance_notes"),
        approval_status="approved" if actor.role == "admin" else "pending",
    )
    db_session.add(record)
    db_session.commit()

    return True, 201, {
        "id": record.id,
        "panel_code": panel.panel_code,
        "breaker_temp_c": record.breaker_temp_c,
        "temp_status": record.temp_status,
        "approval_status": record.approval_status,
        "critical_alert": temp_status == "critical" or bool(record.fault_summary),
    }
