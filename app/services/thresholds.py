"""4-level threshold management and 6-point safety evaluation."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.operations_extended import MeasurementThreshold

DEFAULT_THRESHOLDS = {
    "breaker_temp_c": {
        "unit": "deg C",
        "safe_min": 0.0, "safe_max": 45.0,
        "normal_min": 45.0, "normal_max": 55.0,
        "high_min": 55.0, "high_max": 70.0,
    },
    "phase_current_a": {
        "unit": "A~",
        "safe_min": 0.0, "safe_max": 160.0,
        "normal_min": 160.0, "normal_max": 220.0,
        "high_min": 220.0, "high_max": 280.0,
    },
    "line_voltage_380v": {
        "unit": "V~",
        "safe_min": 370.0, "safe_max": 392.0,
        "normal_min": 360.0, "normal_max": 400.0,
        "high_min": 342.0, "high_max": 418.0,
    },
    "phase_voltage_220v": {
        "unit": "V~",
        "safe_min": 214.0, "safe_max": 226.0,
        "normal_min": 207.0, "normal_max": 233.0,
        "high_min": 198.0, "high_max": 242.0,
    },
    "earthing_l_e_v": {
        "unit": "V~",
        "safe_min": 212.0, "safe_max": 228.0,
        "normal_min": 204.0, "normal_max": 236.0,
        "high_min": 195.0, "high_max": 245.0,
    },
    "earthing_n_e_v": {
        "unit": "V~",
        "safe_min": 0.0, "safe_max": 2.0,
        "normal_min": 2.0, "normal_max": 5.0,
        "high_min": 5.0, "high_max": 10.0,
    },
}

SAFETY_WARNINGS = {
    "neutral_unbalance": {
        "ar": "\u062a\u062d\u0630\u064a\u0631 \u0647\u0627\u0645: \u0639\u062f\u0645 \u0627\u062a\u0632\u0627\u0646 \u062c\u0647\u062f (220V~) - \u0627\u062d\u062a\u0645\u0627\u0644 \u0636\u0639\u0641 \u0623\u0648 \u0627\u0646\u0642\u0637\u0627\u0639 \u062e\u0637 \u0627\u0644\u062a\u0639\u0627\u062f\u0644 \u0627\u0644\u0631\u0626\u064a\u0633\u064a (N)",
        "tr": "KRITIK UYARI: Dengesiz faz gerilimi (220V~) - Ana Notr (N) hattinda zayiflik veya kopukluk riski!",
        "en": "CRITICAL WARNING: Unbalanced 220V~ phase voltage indicates a weak or broken main Neutral (N) conductor!",
    },
    "earthing_live_prohibition": {
        "ar": "\u062a\u062d\u0630\u064a\u0631 \u0633\u0644\u0627\u0645\u0629: \u064a\u0645\u0646\u0639 \u0627\u0633\u062a\u062e\u062f\u0627\u0645 \u0648\u0636\u0639 \u0627\u0644\u0623\u0648\u0645 (Ohm) \u0623\u0648 \u0627\u0644\u062c\u0631\u0633 (Buzzer) \u0639\u0644\u0649 \u0627\u0644\u062f\u0648\u0627\u0626\u0631 \u0627\u0644\u062d\u064a\u0629 (L1/L2/L3)",
        "tr": "GUVENLIK UYARISI: Enerjili (L1/L2/L3) devrelerde ASLA Ohm veya Buzzer kademesi kullanmayin!",
        "en": "SAFETY WARNING: NEVER use Ohm or Buzzer mode on live L1/L2/L3 circuits; measure AC Voltage (~) only!",
    },
}

_SEVERITY_RANK = {"safe": 0, "normal": 1, "high": 2, "critical": 3}


def ensure_default_thresholds(db_session: Session) -> dict[str, MeasurementThreshold]:
    """Ensure active default 4-level thresholds exist in DB."""
    rows = db_session.scalars(
        select(MeasurementThreshold).where(MeasurementThreshold.is_active.is_(True))
    ).all()
    active_map = {r.metric_key: r for r in rows}
    created = False
    for key, spec in DEFAULT_THRESHOLDS.items():
        if key not in active_map:
            row = MeasurementThreshold(
                metric_key=key,
                unit=spec["unit"],
                version=1,
                is_active=True,
                safe_min=spec["safe_min"],
                safe_max=spec["safe_max"],
                normal_min=spec["normal_min"],
                normal_max=spec["normal_max"],
                high_min=spec["high_min"],
                high_max=spec["high_max"],
            )
            db_session.add(row)
            active_map[key] = row
            created = True
    if created:
        db_session.flush()
    return active_map


def update_threshold_version(
    db_session: Session,
    *,
    admin_id: str,
    metric_key: str,
    payload: dict,
) -> tuple[bool, str, dict]:
    """Archive previous active threshold and insert new version (preserving history)."""
    if metric_key not in DEFAULT_THRESHOLDS:
        return (False, "invalid_metric_key", {})
    active_map = ensure_default_thresholds(db_session)
    prev = active_map.get(metric_key)
    next_ver = 1
    unit = DEFAULT_THRESHOLDS[metric_key]["unit"]
    if prev is not None:
        prev.is_active = False
        next_ver = prev.version + 1
        unit = prev.unit

    new_row = MeasurementThreshold(
        metric_key=metric_key,
        unit=str(payload.get("unit") or unit),
        version=next_ver,
        is_active=True,
        safe_min=float(payload["safe_min"]) if payload.get("safe_min") is not None else DEFAULT_THRESHOLDS[metric_key]["safe_min"],
        safe_max=float(payload["safe_max"]) if payload.get("safe_max") is not None else DEFAULT_THRESHOLDS[metric_key]["safe_max"],
        normal_min=float(payload["normal_min"]) if payload.get("normal_min") is not None else DEFAULT_THRESHOLDS[metric_key]["normal_min"],
        normal_max=float(payload["normal_max"]) if payload.get("normal_max") is not None else DEFAULT_THRESHOLDS[metric_key]["normal_max"],
        high_min=float(payload["high_min"]) if payload.get("high_min") is not None else DEFAULT_THRESHOLDS[metric_key]["high_min"],
        high_max=float(payload["high_max"]) if payload.get("high_max") is not None else DEFAULT_THRESHOLDS[metric_key]["high_max"],
        configured_by_user_id=admin_id,
    )
    db_session.add(new_row)
    db_session.commit()
    return (
        True,
        "threshold_version_created",
        {
            "metric_key": new_row.metric_key,
            "version": new_row.version,
            "unit": new_row.unit,
            "safe_min": new_row.safe_min,
            "safe_max": new_row.safe_max,
            "normal_min": new_row.normal_min,
            "normal_max": new_row.normal_max,
            "high_min": new_row.high_min,
            "high_max": new_row.high_max,
        },
    )


def classify_metric_value(val: float | None, row: MeasurementThreshold) -> str:
    """Classify a numeric reading into safe / normal / high / critical."""
    if val is None:
        return "safe"
    if row.safe_min is not None and row.safe_max is not None and row.safe_min <= val <= row.safe_max:
        return "safe"
    if row.normal_min is not None and row.normal_max is not None and row.normal_min <= val <= row.normal_max:
        return "normal"
    if row.high_min is not None and row.high_max is not None and row.high_min <= val <= row.high_max:
        return "high"
    return "critical"


def evaluate_electrical_readings(db_session: Session, payload: dict) -> dict:
    """Evaluate 6-point readings against active 4-level thresholds without mutating past records."""
    active_map = ensure_default_thresholds(db_session)
    snapshot = {
        k: {
            "version": r.version,
            "safe": [r.safe_min, r.safe_max],
            "normal": [r.normal_min, r.normal_max],
            "high": [r.high_min, r.high_max],
        }
        for k, r in active_map.items()
    }

    levels: list[str] = ["safe"]
    f = lambda key: float(payload[key]) if payload.get(key) is not None else None

    temp = f("breaker_temp_c")
    if temp is not None:
        levels.append(classify_metric_value(temp, active_map["breaker_temp_c"]))

    for ck in ("phase_a_current", "phase_b_current", "phase_c_current"):
        cv = f(ck)
        if cv is not None:
            levels.append(classify_metric_value(cv, active_map["phase_current_a"]))

    for lk in ("voltage_l1_l2", "voltage_l1_l3", "voltage_l3_l2"):
        lv = f(lk)
        if lv is not None:
            levels.append(classify_metric_value(lv, active_map["line_voltage_380v"]))

    phase_ns = [v for v in (f("voltage_l1_n"), f("voltage_l2_n"), f("voltage_l3_n"), f("voltage_220v")) if v is not None]
    for pv in phase_ns:
        levels.append(classify_metric_value(pv, active_map["phase_voltage_220v"]))

    neutral_warning = False
    l_ns = [v for v in (f("voltage_l1_n"), f("voltage_l2_n"), f("voltage_l3_n")) if v is not None]
    if len(l_ns) >= 2 and (max(l_ns) - min(l_ns) >= 12.0):
        neutral_warning = True
        levels.append("high")
    elif any(v < 198.0 or v > 242.0 for v in phase_ns):
        neutral_warning = True

    v_le = f("voltage_l_e")
    if v_le is not None:
        levels.append(classify_metric_value(v_le, active_map["earthing_l_e_v"]))
    v_ne = f("voltage_n_e")
    if v_ne is not None:
        levels.append(classify_metric_value(v_ne, active_map["earthing_n_e_v"]))

    for bk in ("bolt_l1_ok", "bolt_l2_ok", "bolt_l3_ok", "bolt_n_ok", "bolt_pe_ok"):
        if payload.get(bk) is False:
            levels.append("high")

    overall = max(levels, key=lambda s: _SEVERITY_RANK.get(s, 0))
    return {
        "overall_level": overall,
        "neutral_warning": neutral_warning,
        "threshold_snapshot": snapshot,
        "warnings": SAFETY_WARNINGS,
    }
