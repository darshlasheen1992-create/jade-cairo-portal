"""JADE_CAIRO_PANELS v104 (upgraded from v87/v97) - Smart Main-Breaker-Calibrated Thresholds & 5 Critical Operations Notifications.

Strictly manages ONLY the 5 critical operational notifications requested by Admin:
  1. panel_created          -> تم إنشاء لوحة جديدة
  2. panel_deleted          -> تم حذف لوحة
  3. panel_path_modified    -> تم تعديل مسار لوحة
  4. tr_diagram_modified    -> تم تعديل في مخطط مسار محول
  5. inspection_out_of_spec -> إنذار بفحص غير مناسب للمواصفات

v104 Engineering Upgrade:
- Automatically calibrates ALL 14 per-panel specification thresholds dynamically from each panel's
  Main Breaker specifications (`main_breaker_rating`, `rated_current_a`, `feeder_breaker_info`,
  `voltage_rating`, and `panel_type`):
    * 4 Earthing & Neutral limits (`earth_resistance_max_ohm`, `earthing_ne_max_v`,
      `earthing_le_min_v`–`earthing_le_max_v`, `neutral_unbalance_max_v`) per IEC 60364 TN-S loop rules
    * Line & Phase Voltage limits (`v380_min_v`–`v380_max_v`, `v220_min_v`–`v220_max_v`) calibrated by
      nominal voltage (`380/220V` vs `400/230V`) and panel hierarchy voltage-drop tier
    * Phase Current limits (`current_safe_max_a`, `current_alarm_max_a`) by breaker type (`ACB` / `MCCB` / `MCB`) & `In`
    * Breaker Thermal limits (`temp_safe_max_c`, `temp_alarm_max_c`, `temp_critical_c`) by breaker construction
- Preserves 100% manual editing & saving per panel (`customized: True`), plus 1-tap reset back to
  live automatic Main Breaker calibration at any time.
"""
from __future__ import annotations

from datetime import datetime, timezone
import json
import math
import os
from pathlib import Path
import re
from typing import Any
import uuid

from flask import current_app, jsonify, request
from sqlalchemy.orm.attributes import flag_modified

from app.models.accounts import User
from app.models.panels import ElectricalPanel
from app.security.permissions import authorize_action
from app.services.operations import _serialize_panel

CRITICAL_EVENT_CATALOG_V87 = [
    {
        "num": 1,
        "type": "panel_created",
        "title_ar": "تم إنشاء لوحة جديدة",
        "icon": "⚡",
        "severity": "info",
    },
    {
        "num": 2,
        "type": "panel_deleted",
        "title_ar": "تم حذف لوحة",
        "icon": "🗑️",
        "severity": "warning",
    },
    {
        "num": 3,
        "type": "panel_path_modified",
        "title_ar": "تم تعديل مسار لوحة",
        "icon": "🔌",
        "severity": "info",
    },
    {
        "num": 4,
        "type": "tr_diagram_modified",
        "title_ar": "تم تعديل في مخطط مسار محول",
        "icon": "⚡",
        "severity": "info",
    },
    {
        "num": 5,
        "type": "inspection_out_of_spec",
        "title_ar": "إنذار بفحص غير مناسب للمواصفات",
        "icon": "🚨",
        "severity": "critical",
    },
]

VALID_EVENT_TYPES_V87 = {x["type"] for x in CRITICAL_EVENT_CATALOG_V87}
EVENT_META_BY_TYPE_V87 = {x["type"]: x for x in CRITICAL_EVENT_CATALOG_V87}
AR_DIGITS_MAP_V104 = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")


def _norm_digits_v104(val: Any) -> str:
    return str(val or "").translate(AR_DIGITS_MAP_V104).strip()


def _round1_v104(val: float) -> float:
    return math.floor(float(val) * 10.0 + 0.5) / 10.0


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _now_ar_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M")


def read_json_body_safe_v87() -> dict[str, Any]:
    """Parse JSON body reliably even if Content-Type header was omitted by client fetch."""
    data = request.get_json(silent=True)
    if isinstance(data, dict):
        return data
    data = request.get_json(force=True, silent=True)
    if isinstance(data, dict):
        return data
    try:
        raw = request.get_data(as_text=True) or ""
        if raw.strip():
            parsed = json.loads(raw)
            if isinstance(parsed, dict):
                return parsed
    except Exception:
        pass
    return {}


def _project_root() -> Path:
    return Path(current_app.root_path).resolve().parent


def _store_file(root: Path | None = None) -> Path:
    r = root or _project_root()
    inst = r / "instance"
    inst.mkdir(parents=True, exist_ok=True)
    return inst / "ops_notifications_v87.json"


def load_ops_notifications_store_v87(root: Path | None = None) -> dict[str, Any]:
    fp = _store_file(root)
    default_enabled = {k: True for k in VALID_EVENT_TYPES_V87}
    base: dict[str, Any] = {
        "enabled_types": dict(default_enabled),
        "items": [],
    }
    if fp.is_file():
        try:
            raw = json.loads(fp.read_text(encoding="utf-8"))
            if isinstance(raw, dict):
                en = raw.get("enabled_types")
                if isinstance(en, dict):
                    for k in VALID_EVENT_TYPES_V87:
                        if k in en:
                            base["enabled_types"][k] = bool(en[k])
                its = raw.get("items")
                if isinstance(its, list):
                    base["items"] = [
                        dict(x)
                        for x in its
                        if isinstance(x, dict) and x.get("event_type") in VALID_EVENT_TYPES_V87
                    ][:250]
        except Exception:
            pass
    return base


def save_ops_notifications_store_v87(store: dict[str, Any], root: Path | None = None) -> None:
    fp = _store_file(root)
    tmp = fp.with_suffix(".json.tmp")
    payload = {
        "enabled_types": {
            k: bool((store.get("enabled_types") or {}).get(k, True))
            for k in VALID_EVENT_TYPES_V87
        },
        "items": list(store.get("items") or [])[:250],
    }
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, fp)


def resolve_actor_display_name_v87(db_session: Any, actor: Any) -> str:
    if actor is None:
        return "النظام"
    uid = getattr(actor, "user_id", None)
    if uid and hasattr(db_session, "get"):
        try:
            u = db_session.get(User, uid)
            if u is not None:
                dn = (getattr(u, "display_name", None) or getattr(u, "username", None) or "").strip()
                if dn:
                    return dn
        except Exception:
            pass
    return str(getattr(actor, "username", None) or getattr(actor, "role", None) or "مستخدم").strip()


def record_critical_event_v87(
    event_type: str,
    *,
    summary_ar: str,
    details_ar: str = "",
    panel_code: str = "",
    panel_name: str = "",
    tr_num: int | None = None,
    actor_name: str = "",
    violations: list[str] | None = None,
    is_simulation: bool = False,
    root: Path | None = None,
) -> dict[str, Any] | None:
    """Record one of the 5 critical operational events if enabled in settings."""
    if event_type not in VALID_EVENT_TYPES_V87:
        return None
    store = load_ops_notifications_store_v87(root)
    if not store["enabled_types"].get(event_type, True) and not is_simulation:
        return None

    meta = EVENT_META_BY_TYPE_V87[event_type]
    entry = {
        "id": f"ev87_{uuid.uuid4().hex[:12]}",
        "event_type": event_type,
        "event_num": meta["num"],
        "title_ar": meta["title_ar"] + (" (محاكاة تجريبية)" if is_simulation else ""),
        "icon": meta["icon"],
        "severity": "critical" if event_type == "inspection_out_of_spec" else meta["severity"],
        "summary_ar": str(summary_ar or meta["title_ar"]).strip(),
        "details_ar": str(details_ar or "").strip(),
        "panel_code": str(panel_code or "").strip(),
        "panel_name": str(panel_name or "").strip(),
        "tr_num": int(tr_num) if (tr_num is not None and str(tr_num).isdigit() and 1 <= int(tr_num) <= 6) else None,
        "actor_name": str(actor_name or "مستخدم").strip(),
        "violations": list(violations or []),
        "is_simulation": bool(is_simulation),
        "unread": True,
        "created_at": _now_iso(),
        "created_at_ar": _now_ar_str(),
    }
    store["items"].insert(0, entry)
    store["items"] = store["items"][:250]
    save_ops_notifications_store_v87(store, root)
    return entry


# ==============================================================================
# v104 SMART MAIN-BREAKER SPECIFICATION PARSER & AUTO-CALIBRATION ENGINE
# ==============================================================================
def extract_rated_amps_from_panel_v87(panel_obj: Any) -> float:
    """Extract numeric ampere rating prioritizing `main_breaker_rating` -> `rated_current_a` -> `feeder_breaker_info`."""
    attrs = ("main_breaker_rating", "rated_current_a", "feeder_breaker_info")
    # Pass 1: Explicit `<num> A / أمبير` token
    for attr in attrs:
        raw = _norm_digits_v104(getattr(panel_obj, attr, ""))
        if not raw:
            continue
        matches = [
            float(m.group(1))
            for m in re.finditer(r"(\d+(?:\.\d+)?)\s*(?:A|AMP|AMPS|أمبير|امبير)(?![A-Za-z])", raw, flags=re.I)
        ]
        valid = [v for v in matches if 5.0 <= v <= 10000.0]
        if valid:
            return max(valid)

    # Pass 2: Bare numeric rating (excluding standard voltages, frequencies, and pole numbers)
    excluded = {1.0, 2.0, 3.0, 4.0, 50.0, 60.0, 220.0, 230.0, 240.0, 380.0, 400.0, 415.0}
    for attr in attrs:
        raw = _norm_digits_v104(getattr(panel_obj, attr, ""))
        if not raw:
            continue
        # Remove `3P`, `4P`, `1P` tokens before scanning numbers
        cleaned = re.sub(r"\b[1-4]\s*P\b", " ", raw, flags=re.I)
        nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", cleaned)]
        big_nums = [n for n in nums if 6.0 <= n <= 6300.0 and n not in excluded]
        if big_nums:
            return max(big_nums)
    return 250.0


def analyze_panel_breaker_specs_v104(panel_obj: Any) -> dict[str, Any]:
    """Parse Main Breaker amperage, breaker type, poles, RCD presence, voltage system, and panel tier."""
    rated_a = extract_rated_amps_from_panel_v87(panel_obj)
    mbrk = _norm_digits_v104(getattr(panel_obj, "main_breaker_rating", ""))
    rcur = _norm_digits_v104(getattr(panel_obj, "rated_current_a", ""))
    fbrk = _norm_digits_v104(getattr(panel_obj, "feeder_breaker_info", ""))
    vrat = _norm_digits_v104(getattr(panel_obj, "voltage_rating", ""))
    ptype = _norm_digits_v104(getattr(panel_obj, "panel_type", ""))

    combined_brk = f"{mbrk} {rcur} {fbrk}".strip()
    up_brk = combined_brk.upper()

    has_rcd = bool(
        re.search(r"\b(?:ELCB|RCD|RCBO|RCCB)\b|EARTH\s*LEAKAGE|تسريب|ايلسب|إيرث\s*ليكدج", combined_brk, flags=re.I)
    )

    if re.search(r"\bACB\b|هوائي", combined_brk, flags=re.I):
        breaker_type = "ACB"
    elif re.search(r"\bMCCB\b|مقولب", combined_brk, flags=re.I):
        breaker_type = "MCCB"
    elif re.search(r"\bMCB\b|منمنم", combined_brk, flags=re.I):
        breaker_type = "MCB"
    elif re.search(r"\b(?:ELCB|RCBO|RCCB|RCD)\b", up_brk):
        breaker_type = "ELCB/RCD"
    elif re.search(r"\b(?:FUSE|NH\d*)\b|فيوز|مصهر", combined_brk, flags=re.I):
        breaker_type = "FUSE"
    else:
        if rated_a >= 1000.0:
            breaker_type = "ACB"
        elif rated_a >= 100.0:
            breaker_type = "MCCB"
        else:
            breaker_type = "MCB"

    if re.search(r"\b4\s*P\b|4\s*أقطاب|رباعي", combined_brk, flags=re.I):
        poles = "4P"
    elif re.search(r"\b2\s*P\b|ثنائي", combined_brk, flags=re.I):
        poles = "2P"
    elif re.search(r"\b1\s*P\b|أحادي|سنجل", combined_brk, flags=re.I) or (
        ("220" in vrat or "230" in vrat) and "380" not in vrat and "400" not in vrat and "3" not in vrat
    ):
        poles = "1P"
    else:
        poles = "3P"

    volt_mode = "380_220" if ("380" in vrat and "400" not in vrat) else "400_230"

    is_main_panel_type = ptype in ("main", "لوحة رئيسية للمحول", "لوحة عمومي المحول")
    is_dist_panel_type = ptype in (
        "distribution",
        "لوحة توزيع خارج غرفة المحول",
        "لوحة توزيع داخل غرفة المحول",
        "لوحة توزيع في غرفة المحول",
    )

    amp_disp = int(rated_a) if float(rated_a).is_integer() else round(rated_a, 1)
    if breaker_type == "ACB" or rated_a >= 1000.0 or is_main_panel_type:
        tier_key = "main_acb"
        tier_label_ar = "فئة لوحة محول رئيسية"
    elif rated_a >= 400.0 or (rated_a >= 250.0 and is_dist_panel_type):
        tier_key = "dist_mccb"
        tier_label_ar = "فئة لوحة توزيع رئيسية/وسيطة"
    elif rated_a >= 100.0:
        tier_key = "sub_mccb"
        tier_label_ar = "فئة لوحة قوى فرعية"
    else:
        tier_key = "light_mcb"
        tier_label_ar = "فئة لوحة إنارة وأحمال خفيفة"

    rcd_note = " + حماية تسريب أرضي" if has_rcd and breaker_type != "ELCB/RCD" else ""
    spec_summary = f"{poles} / {breaker_type}{rcd_note} / {amp_disp}A — {tier_label_ar}"

    return {
        "rated_a": round(float(rated_a), 1),
        "breaker_type": breaker_type,
        "poles": poles,
        "has_rcd": has_rcd,
        "volt_mode": volt_mode,
        "tier_key": tier_key,
        "tier_label_ar": tier_label_ar,
        "breaker_spec_summary_ar": spec_summary,
    }


def compute_auto_calibrated_thresholds_v104(panel_obj: Any) -> dict[str, Any]:
    """Compute complete IEC-calibrated thermal, current, voltage, neutral, and earthing thresholds."""
    info = analyze_panel_breaker_specs_v104(panel_obj)
    rated_a = info["rated_a"]
    btype = info["breaker_type"]
    has_rcd = info["has_rcd"]
    vmode = info["volt_mode"]
    tier = info["tier_key"]

    # 1. Breaker Temperature (°C)
    if btype == "ACB" or rated_a >= 1000.0:
        t_safe, t_alarm, t_crit = 50.0, 60.0, 75.0
    elif btype == "MCB" or rated_a < 100.0:
        t_safe, t_alarm, t_crit = 42.0, 52.0, 65.0
    else:
        t_safe, t_alarm, t_crit = 45.0, 55.0, 70.0

    # 2. Phase Currents (A~)
    if btype == "ACB" or rated_a >= 1000.0:
        c_safe = _round1_v104(rated_a * 0.80)
        c_alarm = _round1_v104(rated_a * 0.92)
    elif btype in ("MCB", "ELCB/RCD") or rated_a < 100.0:
        c_safe = _round1_v104(rated_a * 0.75)
        c_alarm = _round1_v104(rated_a * 0.88)
    else:
        c_safe = _round1_v104(rated_a * 0.80)
        c_alarm = _round1_v104(rated_a * 0.90)

    # 3. Line-to-Line (380/400V) & Phase-to-Neutral (220/230V) Voltage Limits
    if tier == "main_acb":
        if vmode == "380_220":
            v380_min, v380_max, v220_min, v220_max = 362.0, 405.0, 208.0, 236.0
        else:
            v380_min, v380_max, v220_min, v220_max = 370.0, 415.0, 210.0, 240.0
    elif tier == "dist_mccb":
        if vmode == "380_220":
            v380_min, v380_max, v220_min, v220_max = 358.0, 408.0, 205.0, 238.0
        else:
            v380_min, v380_max, v220_min, v220_max = 365.0, 415.0, 205.0, 240.0
    elif tier == "sub_mccb":
        if vmode == "380_220":
            v380_min, v380_max, v220_min, v220_max = 352.0, 410.0, 200.0, 240.0
        else:
            v380_min, v380_max, v220_min, v220_max = 360.0, 415.0, 200.0, 242.0
    else:
        if vmode == "380_220":
            v380_min, v380_max, v220_min, v220_max = 348.0, 410.0, 198.0, 240.0
        else:
            v380_min, v380_max, v220_min, v220_max = 356.0, 415.0, 198.0, 242.0

    # 4. The 4 Earthing & Neutral Thresholds (L-N-E Loop Ohm, N-E V, L-E Min/Max V, Neutral Unbalance V)
    if tier == "main_acb":
        e_ohm = 0.35
        ne_max = 2.0
        le_min = 205.0 if vmode != "380_220" else 203.0
        le_max = 240.0 if vmode != "380_220" else 236.0
        n_unb = 12.0
    elif tier == "dist_mccb":
        e_ohm = 1.20 if has_rcd else 0.50
        ne_max = 3.0
        le_min = 205.0 if vmode != "380_220" else 202.0
        le_max = 240.0 if vmode != "380_220" else 238.0
        n_unb = 15.0
    elif tier == "sub_mccb":
        e_ohm = 1.50 if has_rcd else 0.80
        ne_max = 4.0
        le_min = 200.0
        le_max = 242.0 if vmode != "380_220" else 240.0
        n_unb = 15.0
    else:
        e_ohm = 2.50 if has_rcd else 1.50
        ne_max = 5.0
        le_min = 198.0
        le_max = 242.0 if vmode != "380_220" else 240.0
        n_unb = 18.0

    return {
        "alarm_enabled": True,
        "breaker_rated_a": rated_a,
        "breaker_type": btype,
        "breaker_poles": info["poles"],
        "breaker_tier_key": tier,
        "breaker_tier_ar": info["tier_label_ar"],
        "breaker_spec_summary_ar": info["breaker_spec_summary_ar"],
        "temp_safe_max_c": t_safe,
        "temp_alarm_max_c": t_alarm,
        "temp_critical_c": t_crit,
        "current_safe_max_a": c_safe,
        "current_alarm_max_a": c_alarm,
        "v380_min_v": v380_min,
        "v380_max_v": v380_max,
        "v220_min_v": v220_min,
        "v220_max_v": v220_max,
        "neutral_unbalance_max_v": n_unb,
        "earthing_le_min_v": le_min,
        "earthing_le_max_v": le_max,
        "earthing_ne_max_v": ne_max,
        "earth_resistance_max_ohm": e_ohm,
        "alarm_on_loose_bolts": True,
        "customized": False,
        "updated_at_ar": "",
        "updated_by": "",
    }


def is_manually_customized_thresholds_v104(saved: Any) -> bool:
    """Return True ONLY when Admin explicitly saved manual thresholds (not legacy auto-seeded dicts)."""
    if not isinstance(saved, dict):
        return False
    if saved.get("customized") is False:
        return False
    return bool(str(saved.get("updated_at_ar") or "").strip())


def get_panel_spec_thresholds_v87(panel_obj: Any) -> dict[str, Any]:
    """Return effective per-panel thresholds (manual Admin override if saved, else live breaker-calibrated defaults)."""
    auto_defaults = compute_auto_calibrated_thresholds_v104(panel_obj)
    auto_snapshot = {
        k: v
        for k, v in auto_defaults.items()
        if k not in ("customized", "updated_at_ar", "updated_by")
    }

    sp = getattr(panel_obj, "stage_photos", None)
    saved = sp.get("panel_thresholds_v87") if isinstance(sp, dict) else None

    if is_manually_customized_thresholds_v104(saved):
        merged = dict(auto_defaults)
        numeric_or_bool_keys = (
            "alarm_enabled",
            "temp_safe_max_c",
            "temp_alarm_max_c",
            "temp_critical_c",
            "current_safe_max_a",
            "current_alarm_max_a",
            "v380_min_v",
            "v380_max_v",
            "v220_min_v",
            "v220_max_v",
            "neutral_unbalance_max_v",
            "earthing_le_min_v",
            "earthing_le_max_v",
            "earthing_ne_max_v",
            "earth_resistance_max_ohm",
            "alarm_on_loose_bolts",
            "updated_at_ar",
            "updated_by",
        )
        for k in numeric_or_bool_keys:
            def_v = auto_defaults[k]
            if k in saved and saved[k] is not None:
                if isinstance(def_v, bool):
                    merged[k] = bool(saved[k])
                elif isinstance(def_v, (int, float)):
                    try:
                        merged[k] = round(float(saved[k]), 2)
                    except (TypeError, ValueError):
                        pass
                else:
                    merged[k] = str(saved[k])
        merged["customized"] = True
        merged["auto_defaults"] = auto_snapshot
        return merged

    result = dict(auto_defaults)
    result["customized"] = False
    result["auto_defaults"] = auto_snapshot
    return result


def recalibrate_non_custom_panels_v104(db_session: Any) -> int:
    """Clean stale creation-time auto-seeded `panel_thresholds_v87` dicts so non-custom panels dynamically track Main Breaker specs."""
    cleaned = 0
    try:
        panels = db_session.query(ElectricalPanel).all()
        for ep in panels:
            sp = ep.stage_photos
            if not isinstance(sp, dict) or "panel_thresholds_v87" not in sp:
                continue
            saved = sp.get("panel_thresholds_v87")
            if not is_manually_customized_thresholds_v104(saved):
                new_sp = dict(sp)
                new_sp.pop("panel_thresholds_v87", None)
                ep.stage_photos = new_sp
                flag_modified(ep, "stage_photos")
                cleaned += 1
        if cleaned:
            db_session.commit()
    except Exception:
        try:
            db_session.rollback()
        except Exception:
            pass
    return cleaned


def _to_float_or_none(val: Any) -> float | None:
    if val is None:
        return None
    s = _norm_digits_v104(val)
    if not s:
        return None
    try:
        return float(s)
    except (TypeError, ValueError):
        return None


def evaluate_inspection_against_panel_specs_v87(
    panel_obj: Any,
    readings: dict[str, Any],
) -> dict[str, Any]:
    """Evaluate a 6-point or quick inspection dict against THIS panel's exact spec thresholds."""
    th = get_panel_spec_thresholds_v87(panel_obj)
    violations: list[str] = []
    severity = "safe"

    def bump(sev: str) -> None:
        nonlocal severity
        rank = {"safe": 0, "warning": 1, "critical": 2}
        if rank.get(sev, 0) > rank.get(severity, 0):
            severity = sev

    # 1. Breaker Temperature
    temp_c = _to_float_or_none(readings.get("temp_c") if "temp_c" in readings else readings.get("breaker_temp_c"))
    if temp_c is not None:
        if temp_c > th["temp_alarm_max_c"]:
            is_crit = temp_c >= th["temp_critical_c"]
            bump("critical" if is_crit else "warning")
            violations.append(
                f"حرارة القاطع ({temp_c}°C) تجاوزت الحد المسموح للوحة ({th['temp_alarm_max_c']}°C)"
            )

    # 2. Phase Currents (L1, L2, L3)
    amp_pairs = [
        ("L1", readings.get("amp_l1") if "amp_l1" in readings else (readings.get("phase_a_current") if "phase_a_current" in readings else readings.get("i_l1"))),
        ("L2", readings.get("amp_l2") if "amp_l2" in readings else (readings.get("phase_b_current") if "phase_b_current" in readings else readings.get("i_l2"))),
        ("L3", readings.get("amp_l3") if "amp_l3" in readings else (readings.get("phase_c_current") if "phase_c_current" in readings else readings.get("i_l3"))),
    ]
    for ph_lbl, raw_a in amp_pairs:
        a_val = _to_float_or_none(raw_a)
        if a_val is not None and a_val > th["current_alarm_max_a"]:
            bump("critical" if a_val > th["breaker_rated_a"] else "warning")
            violations.append(
                f"أمبير فاز {ph_lbl} ({a_val}A) تجاوز الحد المسموح للوحة ({th['current_alarm_max_a']}A)"
            )

    # 3. Line-to-Line Voltage 380/400V~
    vll_pairs = [
        ("L1-L2", readings.get("v_l12") if "v_l12" in readings else (readings.get("voltage_l1_l2") if "voltage_l1_l2" in readings else readings.get("v_ll"))),
        ("L1-L3", readings.get("v_l13") if "v_l13" in readings else readings.get("voltage_l1_l3")),
        ("L3-L2", readings.get("v_l32") if "v_l32" in readings else readings.get("voltage_l3_l2")),
    ]
    for v_lbl, raw_v in vll_pairs:
        v_val = _to_float_or_none(raw_v)
        if v_val is not None and (v_val < th["v380_min_v"] or v_val > th["v380_max_v"]):
            bump("warning")
            violations.append(
                f"جهد الخط {v_lbl} ({v_val}V) خارج النطاق المسموح ({th['v380_min_v']}V – {th['v380_max_v']}V)"
            )

    # 4. Phase-to-Neutral Voltage 220/230V~ & Neutral Unbalance
    vln_vals: list[float] = []
    for n_lbl, raw_vn in [
        ("L1-N", readings.get("v_l1n") if "v_l1n" in readings else readings.get("voltage_l1_n")),
        ("L2-N", readings.get("v_l2n") if "v_l2n" in readings else readings.get("voltage_l2_n")),
        ("L3-N", readings.get("v_l3n") if "v_l3n" in readings else readings.get("voltage_l3_n")),
    ]:
        vn = _to_float_or_none(raw_vn)
        if vn is not None:
            vln_vals.append(vn)
            if vn < th["v220_min_v"] or vn > th["v220_max_v"]:
                bump("critical" if (vn < 190 or vn > 250) else "warning")
                violations.append(
                    f"جهد النيوترال {n_lbl} ({vn}V) خارج النطاق المسموح ({th['v220_min_v']}V – {th['v220_max_v']}V)"
                )
    if len(vln_vals) >= 2 and (max(vln_vals) - min(vln_vals)) > th["neutral_unbalance_max_v"]:
        diff = round(max(vln_vals) - min(vln_vals), 1)
        bump("critical")
        violations.append(
            f"عدم اتزان جهد النيوترال ({diff}V فرق بين الفازات) تجاوز الحد ({th['neutral_unbalance_max_v']}V)"
        )

    # 5. Earthing (L-E, N-E, Earth Ohm)
    v_le = _to_float_or_none(readings.get("v_le") if "v_le" in readings else readings.get("voltage_l_e"))
    if v_le is not None and (v_le < th["earthing_le_min_v"] or v_le > th["earthing_le_max_v"]):
        bump("critical" if v_le < 185 else "warning")
        violations.append(
            f"جهد الأرضي L-E ({v_le}V) خارج النطاق المسموح ({th['earthing_le_min_v']}V – {th['earthing_le_max_v']}V)"
        )

    v_ne = _to_float_or_none(readings.get("v_ne") if "v_ne" in readings else readings.get("voltage_n_e"))
    if v_ne is not None and v_ne > th["earthing_ne_max_v"]:
        bump("warning")
        violations.append(
            f"جهد تسريب N-E ({v_ne}V) تجاوز الحد الأقصى المسموح ({th['earthing_ne_max_v']}V)"
        )

    e_ohm = _to_float_or_none(readings.get("earth_ohm") if "earth_ohm" in readings else readings.get("earth_resistance_ohm"))
    if e_ohm is not None and e_ohm > th["earth_resistance_max_ohm"]:
        bump("warning")
        violations.append(
            f"مقاومة الأرضي ({e_ohm} Ω) تجاوزت الحد الأقصى المسموح للقاطع ({th['earth_resistance_max_ohm']} Ω)"
        )

    # 6. Terminal & Busbar Bolts Tightness
    if th.get("alarm_on_loose_bolts", True):
        bolts = readings.get("bolts")
        loose_keys: list[str] = []
        if isinstance(bolts, dict):
            for bk in ("l1", "l2", "l3", "n", "pe"):
                if bolts.get(bk) is False:
                    loose_keys.append(bk.upper())
        elif readings.get("bolts_ok") == "يحتاج ربط":
            loose_keys.append("البسبار/المسامير")
        else:
            for bk, col in (("L1", "bolt_l1_ok"), ("L2", "bolt_l2_ok"), ("L3", "bolt_l3_ok"), ("N", "bolt_n_ok"), ("PE", "bolt_pe_ok")):
                if readings.get(col) is False:
                    loose_keys.append(bk)
        if loose_keys:
            bump("warning")
            violations.append(f"تربيط المسامير يحتاج مراجعة وإعادة ربط في: ({' ، '.join(loose_keys)})")

    out_of_spec = len(violations) > 0
    return {
        "out_of_spec": out_of_spec,
        "alarm_enabled": bool(th.get("alarm_enabled", True)),
        "should_notify_admin": bool(out_of_spec and th.get("alarm_enabled", True)),
        "severity": severity if out_of_spec else "safe",
        "violations": violations,
        "thresholds_used": th,
    }


def evaluate_and_notify_inspection_v87(
    db_session: Any,
    actor: Any,
    panel_obj: ElectricalPanel,
    readings: dict[str, Any],
    *,
    root: Path | None = None,
) -> dict[str, Any]:
    """Evaluate inspection readings, annotate dict in-place, and emit Event #5 if out of spec."""
    eval_res = evaluate_inspection_against_panel_specs_v87(panel_obj, readings)
    if isinstance(readings, dict):
        readings["spec_alarm"] = eval_res["out_of_spec"]
        readings["spec_severity"] = eval_res["severity"]
        readings["spec_violations"] = eval_res["violations"]

    if eval_res["should_notify_admin"]:
        who = str(readings.get("inspector") or readings.get("recorded_by_name") or "").strip() or resolve_actor_display_name_v87(db_session, actor)
        tr_txt = f"محول {panel_obj.transformer_number}" if panel_obj.transformer_number else "بدون محول"
        record_critical_event_v87(
            "inspection_out_of_spec",
            summary_ar=f"إنذار فحص غير مطابق للمواصفات في لوحة ({panel_obj.panel_code} — {panel_obj.name}) [{tr_txt}]",
            details_ar=" | ".join(eval_res["violations"]),
            panel_code=panel_obj.panel_code,
            panel_name=panel_obj.name,
            tr_num=panel_obj.transformer_number,
            actor_name=who,
            violations=eval_res["violations"],
            is_simulation=False,
            root=root,
        )
    return eval_res


# ==============================================================================
# FLASK ROUTES & AUTOMATIC EVENT HOOKS
# ==============================================================================
def register_v87_ops_notifications_routes(api_bp: Any, _db: Any, _actor: Any) -> None:
    if getattr(api_bp, "_jade_v87_ops_notifications_registered", False):
        return
    api_bp._jade_v87_ops_notifications_registered = True

    @api_bp.get("/panels/<path:panel_code>/spec-thresholds-v87")
    def get_panel_specs_route_v87(panel_code: str):
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        panel = db.query(ElectricalPanel).filter_by(panel_code=panel_code.strip()).first()
        if panel is None:
            return (jsonify({"ok": False, "error": "panel_not_found"}), 404)
        th = get_panel_spec_thresholds_v87(panel)
        can_edit = getattr(actor, "role", "") == "admin"
        return (
            jsonify({
                "ok": True,
                "panel_code": panel.panel_code,
                "panel_name": panel.name,
                "transformer_number": panel.transformer_number,
                "can_edit": can_edit,
                "thresholds": th,
            }),
            200,
        )

    @api_bp.post("/panels/<path:panel_code>/spec-thresholds-v87")
    def save_panel_specs_route_v87(panel_code: str):
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        if getattr(actor, "role", "") != "admin":
            return (jsonify({"ok": False, "error": "ضبط حدود مواصفات الإنذار للوحة مخصص لمدير النظام (الأدمن) فقط"}), 403)
        panel = db.query(ElectricalPanel).filter_by(panel_code=panel_code.strip()).first()
        if panel is None:
            return (jsonify({"ok": False, "error": "panel_not_found"}), 404)

        body = read_json_body_safe_v87()
        if body.get("reset_defaults") is True:
            sp = dict(panel.stage_photos or {})
            sp.pop("panel_thresholds_v87", None)
            panel.stage_photos = sp
            flag_modified(panel, "stage_photos")
            db.commit()
            return (
                jsonify({
                    "ok": True,
                    "thresholds": get_panel_spec_thresholds_v87(panel),
                    "panel": _serialize_panel(panel),
                }),
                200,
            )

        cur = get_panel_spec_thresholds_v87(panel)
        numeric_keys = (
            "temp_safe_max_c",
            "temp_alarm_max_c",
            "temp_critical_c",
            "current_safe_max_a",
            "current_alarm_max_a",
            "v380_min_v",
            "v380_max_v",
            "v220_min_v",
            "v220_max_v",
            "neutral_unbalance_max_v",
            "earthing_le_min_v",
            "earthing_le_max_v",
            "earthing_ne_max_v",
            "earth_resistance_max_ohm",
        )
        new_cfg: dict[str, Any] = {
            "customized": True,
            "alarm_enabled": bool(body.get("alarm_enabled", cur["alarm_enabled"])),
            "alarm_on_loose_bolts": bool(body.get("alarm_on_loose_bolts", cur["alarm_on_loose_bolts"])),
            "breaker_rated_a": cur["breaker_rated_a"],
            "updated_at_ar": _now_ar_str(),
            "updated_by": resolve_actor_display_name_v87(db, actor),
        }
        for nk in numeric_keys:
            if nk in body and body[nk] is not None and str(body[nk]).strip() != "":
                try:
                    new_cfg[nk] = round(float(_norm_digits_v104(body[nk])), 2)
                except (TypeError, ValueError):
                    return (jsonify({"ok": False, "error": f"قيمة رقمية غير صالحة في الحقل: {nk}"}), 400)
            else:
                new_cfg[nk] = cur[nk]

        sp = dict(panel.stage_photos or {})
        sp["panel_thresholds_v87"] = new_cfg
        panel.stage_photos = sp
        flag_modified(panel, "stage_photos")
        db.commit()

        return (
            jsonify({
                "ok": True,
                "thresholds": get_panel_spec_thresholds_v87(panel),
                "panel": _serialize_panel(panel),
            }),
            200,
        )

    @api_bp.post("/panels/<path:panel_code>/simulate-spec-alarm-v87")
    def simulate_panel_spec_alarm_route_v87(panel_code: str):
        """Simulate firing Notification #5 ('إنذار بفحص غير مناسب للمواصفات') from inside this panel."""
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        if getattr(actor, "role", "") != "admin":
            ok_i, _ = authorize_action(actor, "create_inspection")
            if not ok_i:
                return (jsonify({"ok": False, "error": "admin_only"}), 403)

        panel = db.query(ElectricalPanel).filter_by(panel_code=panel_code.strip()).first()
        if panel is None:
            return (jsonify({"ok": False, "error": "panel_not_found"}), 404)

        body = read_json_body_safe_v87()
        th = get_panel_spec_thresholds_v87(panel)
        sim_readings = body.get("test_readings") if isinstance(body.get("test_readings"), dict) else {
            "temp_c": round(th["temp_alarm_max_c"] + 9.5, 1),
            "amp_l1": round(th["current_alarm_max_a"] + max(10.0, round(th["breaker_rated_a"] * 0.08, 1)), 1),
            "earth_ohm": round(th["earth_resistance_max_ohm"] + 0.65, 2),
        }
        eval_res = evaluate_inspection_against_panel_specs_v87(panel, sim_readings)
        violations = eval_res["violations"] or [
            f"اختبار محاكاة تجاوز الحرارة ({round(th['temp_alarm_max_c'] + 9.5, 1)}°C > {th['temp_alarm_max_c']}°C)"
        ]
        who = resolve_actor_display_name_v87(db, actor)
        tr_txt = f"محول {panel.transformer_number}" if panel.transformer_number else "بدون محول"
        ev = record_critical_event_v87(
            "inspection_out_of_spec",
            summary_ar=f"إنذار بفحص غير مناسب للمواصفات — لوحة ({panel.panel_code} — {panel.name}) [{tr_txt}]",
            details_ar=" | ".join(violations),
            panel_code=panel.panel_code,
            panel_name=panel.name,
            tr_num=panel.transformer_number,
            actor_name=who,
            violations=violations,
            is_simulation=True,
        )
        return (
            jsonify({
                "ok": True,
                "event": ev,
                "violations": violations,
            }),
            200,
        )

    @api_bp.get("/admin/ops-notifications-v87")
    def get_admin_ops_notifications_v87():
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        if getattr(actor, "role", "") != "admin":
            return (jsonify({"ok": False, "error": "admin_privilege_required"}), 403)

        store = load_ops_notifications_store_v87()
        enabled_map = store["enabled_types"]
        items = store["items"]
        visible_items = [x for x in items if enabled_map.get(x.get("event_type"), True) or x.get("is_simulation")]

        counts_by_type = {k: 0 for k in VALID_EVENT_TYPES_V87}
        unread_by_type = {k: 0 for k in VALID_EVENT_TYPES_V87}
        for it in items:
            et = it.get("event_type")
            if et in counts_by_type:
                counts_by_type[et] += 1
                if it.get("unread"):
                    unread_by_type[et] += 1

        unread_enabled = sum(1 for it in visible_items if it.get("unread"))

        return (
            jsonify({
                "ok": True,
                "catalog": CRITICAL_EVENT_CATALOG_V87,
                "enabled_types": enabled_map,
                "counts_by_type": counts_by_type,
                "unread_by_type": unread_by_type,
                "unread_total": unread_enabled,
                "items": visible_items[:120],
            }),
            200,
        )

    @api_bp.post("/admin/ops-notifications-v87/settings")
    def save_admin_ops_notifications_settings_v87():
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        if getattr(actor, "role", "") != "admin":
            return (jsonify({"ok": False, "error": "admin_privilege_required"}), 403)

        body = read_json_body_safe_v87()
        store = load_ops_notifications_store_v87()
        in_en = body.get("enabled_types") if isinstance(body.get("enabled_types"), dict) else {}
        for k in VALID_EVENT_TYPES_V87:
            if k in in_en:
                store["enabled_types"][k] = bool(in_en[k])
        save_ops_notifications_store_v87(store)
        return (jsonify({"ok": True, "enabled_types": store["enabled_types"]}), 200)

    @api_bp.post("/admin/ops-notifications-v87/mark-read")
    def mark_admin_ops_notifications_read_v87():
        db = _db()
        actor, err = _actor(db)
        if err:
            return err
        if getattr(actor, "role", "") != "admin":
            return (jsonify({"ok": False, "error": "admin_privilege_required"}), 403)

        body = read_json_body_safe_v87()
        action = str(body.get("action") or "mark_one").strip().lower()
        target_id = str(body.get("id") or "").strip()

        store = load_ops_notifications_store_v87()
        if action == "mark_all_read":
            for it in store["items"]:
                it["unread"] = False
        elif action == "clear_read":
            store["items"] = [it for it in store["items"] if it.get("unread")]
        elif action == "clear_all":
            store["items"] = []
        elif target_id:
            for it in store["items"]:
                if it.get("id") == target_id:
                    it["unread"] = False
                    break

        save_ops_notifications_store_v87(store)
        unread_now = sum(
            1 for it in store["items"]
            if it.get("unread") and (store["enabled_types"].get(it.get("event_type"), True) or it.get("is_simulation"))
        )
        return (jsonify({"ok": True, "unread_total": unread_now}), 200)

    @api_bp.after_app_request
    def _auto_capture_5_critical_events_v87(response):
        """Automatically log Events #1, #3, #4, and #5 + keep non-custom panel thresholds live-calibrated."""
        try:
            if response.status_code not in (200, 201):
                return response
            method = (request.method or "GET").upper()
            path = (request.path or "").rstrip("/")

            if method == "GET" and path == "/api/approvals/live-summary":
                resp_json = response.get_json(silent=True)
                if isinstance(resp_json, dict) and resp_json.get("is_admin") is True:
                    store = load_ops_notifications_store_v87()
                    _jade_sync_cr_to_bell_v123(store)
                    en_map = store.get("enabled_types") or {}
                    all_visible_ev = [
                        ev for ev in (store.get("items") or [])
                        if (en_map.get(ev.get("event_type"), True) or ev.get("is_simulation"))
                    ]
                    unread_ev = [ev for ev in all_visible_ev if ev.get("unread")]
                    unread_alarms = [ev for ev in unread_ev if ev.get("event_type") == "inspection_out_of_spec"]
                    unread_notifs = [ev for ev in unread_ev if ev.get("event_type") != "inspection_out_of_spec"]
                    recent_alarms = [ev for ev in all_visible_ev if ev.get("event_type") == "inspection_out_of_spec"][:20]
                    recent_notifs = [ev for ev in all_visible_ev if ev.get("event_type") != "inspection_out_of_spec"][:25]

                    cur_items = list(resp_json.get("items") or [])
                    raw_db_total = int(resp_json.get("total_pending") or 0)
                    db_faults = [it for it in cur_items if it.get("type") == "fault"]
                    db_non_faults = [it for it in cur_items if it.get("type") != "fault"]

                    resp_json["db_approvals_count"] = raw_db_total
                    resp_json["db_fault_approvals_count"] = len(db_faults)
                    resp_json["db_non_fault_approvals_count"] = max(0, raw_db_total - len(db_faults))
                    resp_json["db_approvals_items"] = cur_items[:30]
                    resp_json["ops_unread_alarms_count"] = len(unread_alarms)
                    resp_json["ops_unread_notifs_count"] = len(unread_notifs)
                    resp_json["ops_recent_alarms"] = recent_alarms
                    resp_json["ops_recent_notifs"] = recent_notifs

                    if unread_ev:
                        prepend = [
                            {
                                "type": ev.get("event_type") or "ops_alarm",
                                "id": ev.get("id") or "",
                                "panel_code": ev.get("panel_code") or "",
                                "by": ev.get("actor_name") or "النظام",
                                "summary": f"🚨 {ev.get('summary_ar') or ''}" + (f" ({ev.get('details_ar')})" if ev.get("details_ar") else ""),
                            }
                            for ev in unread_ev[:15]
                        ]
                        merged = prepend + cur_items
                        resp_json["items"] = merged[:35]
                        resp_json["total_pending"] = raw_db_total + len(unread_ev)
                        resp_json["signature"] = "|".join(f"{it.get('type')}:{it.get('id')}" for it in merged[:35])
                    response.set_data(json.dumps(resp_json, ensure_ascii=False))
                return response

            if method not in ("POST", "PUT", "PATCH", "DELETE"):
                return response

            if any(
                path.endswith(s)
                for s in (
                    "/create-hierarchical-v86",
                    "/register-parent-breaker-v86",
                    "/spec-thresholds-v87",
                    "/simulate-spec-alarm-v87",
                    "/ops-notifications-v87/settings",
                    "/ops-notifications-v87/mark-read",
                    "/editing-status",
                )
            ):
                return response

            db = _db()
            actor, err = _actor(db)
            if err or actor is None:
                return response
            who = resolve_actor_display_name_v87(db, actor)

            if method == "POST" and path == "/api/panels":
                body = read_json_body_safe_v87()
                pcode = str(body.get("panel_code") or "").strip()
                ep = db.query(ElectricalPanel).filter_by(panel_code=pcode).first() if pcode else None
                if ep is not None:
                    record_critical_event_v87(
                        "panel_created",
                        summary_ar=f"تم إنشاء لوحة جديدة ({ep.panel_code} — {ep.name}) على محول {ep.transformer_number or '-'}",
                        details_ar=f"النوع: {ep.panel_type} | الموقع: {ep.hall or '-'}",
                        panel_code=ep.panel_code,
                        panel_name=ep.name,
                        tr_num=ep.transformer_number,
                        actor_name=who,
                    )
                return response

            if method == "POST" and path.endswith(("/save-panel-path", "/activate-panel-path")):
                body = read_json_body_safe_v87()
                pcode = str(body.get("panel_code") or "").strip()
                ep = db.query(ElectricalPanel).filter_by(panel_code=pcode).first() if pcode else None
                if ep is not None:
                    par = str(body.get("parent_code") or ep.fed_from_panel_code or "TR").strip()
                    amp = str(body.get("branch_amp") or ep.feeder_breaker_info or "").strip()
                    record_critical_event_v87(
                        "panel_path_modified",
                        summary_ar=f"تم تعديل مسار تغذية اللوحة ({ep.panel_code} — {ep.name})",
                        details_ar=f"المصدر الجديد: {par}" + (f" | القاطع: {amp}" if amp else ""),
                        panel_code=ep.panel_code,
                        panel_name=ep.name,
                        tr_num=ep.transformer_number,
                        actor_name=who,
                    )
                return response

            if method in ("PATCH", "PUT") and path.startswith("/api/panels/") and path.count("/") == 3:
                from urllib.parse import unquote

                body = read_json_body_safe_v87()
                pcode = unquote(path.split("/")[3]).strip()
                ep = db.query(ElectricalPanel).filter_by(panel_code=pcode).first()
                if ep is not None and isinstance(ep.stage_photos, dict) and "panel_thresholds_v87" in ep.stage_photos:
                    if not is_manually_customized_thresholds_v104(ep.stage_photos.get("panel_thresholds_v87")):
                        clean_sp = dict(ep.stage_photos)
                        clean_sp.pop("panel_thresholds_v87", None)
                        ep.stage_photos = clean_sp
                        flag_modified(ep, "stage_photos")
                        db.commit()

                has_path_keys = any(
                    k in body for k in ("fed_from_panel_code", "feeder_breaker_info", "transformer_number", "feeder_photo_table")
                ) or (
                    isinstance(body.get("stage_photos"), dict)
                    and ("paths" in body["stage_photos"] or "feeding_paths" in body["stage_photos"])
                    and not ("custom_specs" in body["stage_photos"] or "card_inspections" in body["stage_photos"])
                )
                if has_path_keys and ep is not None:
                    record_critical_event_v87(
                        "panel_path_modified",
                        summary_ar=f"تم تعديل مسار وبيانات ربط اللوحة ({ep.panel_code} — {ep.name})",
                        details_ar=f"محول {ep.transformer_number or '-'} | تتغذى من: {ep.fed_from_panel_code or 'مباشر'} ({ep.feeder_breaker_info or '-'})",
                        panel_code=ep.panel_code,
                        panel_name=ep.name,
                        tr_num=ep.transformer_number,
                        actor_name=who,
                    )
                return response

            m_tr = re.match(r"^/api/transformers/([1-6])/(diagram(?:/add-box|/box/[^/]+)?|busbar-text)$", path)
            if m_tr:
                tr_n = int(m_tr.group(1))
                sub_op = m_tr.group(2)
                if "add-box" in sub_op:
                    act_desc = "إضافة عنصر / ربط لوحة في مخطط المسار"
                elif "/box/" in sub_op and method == "DELETE":
                    act_desc = "حذف عنصر من مخطط المسار"
                elif "busbar-text" in sub_op:
                    act_desc = "تعديل بيانات البسبار الرئيسي للمحول"
                else:
                    act_desc = "تعديل ترتيب أو تفرعات مخطط مسار المحول"
                record_critical_event_v87(
                    "tr_diagram_modified",
                    summary_ar=f"تم تعديل في مخطط مسار محول {tr_n}",
                    details_ar=act_desc,
                    tr_num=tr_n,
                    actor_name=who,
                )
                return response

            if method == "POST" and path.startswith("/api/panels/") and path.endswith("/monthly-inspections"):
                from urllib.parse import unquote

                pcode = unquote(path.split("/")[3]).strip() if len(path.split("/")) > 3 else ""
                ep = db.query(ElectricalPanel).filter_by(panel_code=pcode).first() if pcode else None
                if ep is not None:
                    body = read_json_body_safe_v87()
                    edit_idx = body.get("edit_index", -1)
                    sp = dict(ep.stage_photos or {})
                    logs = list(sp.get("monthly_inspections") or [])
                    target_idx = edit_idx if (isinstance(edit_idx, int) and 0 <= edit_idx < len(logs)) else 0
                    if 0 <= target_idx < len(logs) and isinstance(logs[target_idx], dict):
                        rec_copy = dict(logs[target_idx])
                        eval_res = evaluate_and_notify_inspection_v87(db, actor, ep, rec_copy)
                        logs[target_idx] = rec_copy
                        sp["monthly_inspections"] = logs
                        ep.stage_photos = sp
                        flag_modified(ep, "stage_photos")
                        db.commit()
                        resp_json = response.get_json(silent=True)
                        if isinstance(resp_json, dict):
                            resp_json["panel"] = _serialize_panel(ep)
                            resp_json["spec_evaluation"] = eval_res
                            response.set_data(json.dumps(resp_json, ensure_ascii=False))
                return response

            if method == "POST" and path.startswith("/api/panels/") and path.endswith("/card-record"):
                from urllib.parse import unquote

                body = read_json_body_safe_v87()
                if str(body.get("record_type") or "").strip().lower() == "inspection":
                    pcode = unquote(path.split("/")[3]).strip() if len(path.split("/")) > 3 else ""
                    ep = db.query(ElectricalPanel).filter_by(panel_code=pcode).first() if pcode else None
                    item = body.get("item") if isinstance(body.get("item"), dict) else {}
                    if ep is not None and item:
                        evaluate_and_notify_inspection_v87(db, actor, ep, dict(item))
                return response

            if method == "POST" and path == "/api/inspections":
                body = read_json_body_safe_v87()
                pcode = str(body.get("panel_code") or "").strip()
                ep = db.query(ElectricalPanel).filter_by(panel_code=pcode).first() if pcode else None
                if ep is not None:
                    evaluate_and_notify_inspection_v87(db, actor, ep, body)
                return response
        except Exception:
            pass
        return response

def _jade_sync_cr_to_bell_v123(store):
    try:
        import os as _os, sqlite3 as _sq3, json as _js
        _db_fp = _os.path.join(_os.getcwd(), 'instance', 'jade_cairo_panels.db')
        if not _os.path.exists(_db_fp):
            return
        _c = _sq3.connect(_db_fp)
        _c.row_factory = _sq3.Row
        _u_map = {r['id']: (r['display_name'] or r['username'] or 'فني') for r in _c.execute('SELECT id, username, display_name FROM users').fetchall()}
        _p_map = {r['id']: r['panel_code'] for r in _c.execute('SELECT id, panel_code FROM electrical_panels').fetchall()}
        _crs = _c.execute('SELECT id, target_record_id, requested_by_user_id, reason, proposed_changes, status, created_at FROM change_requests ORDER BY created_at DESC LIMIT 20').fetchall()
        _c.close()
        _existing_ids = {str(x.get('id')) for x in (store.get('items') or [])}
        _added_any = False
        for _cr in reversed(_crs):
            _ev_id = 'cr-' + str(_cr['id'])
            if _ev_id in _existing_ids:
                continue
            _pc = ''
            try:
                _pc = (_js.loads(_cr['proposed_changes'] or '{}') or {}).get('panel_code') or ''
            except Exception:
                pass
            if not _pc:
                _pc = _p_map.get(_cr['target_record_id'], '')
            _who = _u_map.get(_cr['requested_by_user_id'], 'مستخدم')
            _item = {
                'id': _ev_id,
                'event_type': 'panel_created' if 'إنشاء لوحة' in str(_cr['reason'] or '') else 'panel_updated',
                'title_ar': str(_cr['reason'] or 'عملية على لوحة كهربائية'),
                'summary_ar': f"بواسطة {_who} — الحالة: {'معتمد' if _cr['status']=='approved' else 'قيد المراجعة'}",
                'panel_code': _pc,
                'actor_name': _who,
                'created_at': str(_cr['created_at'] or ''),
                'created_at_ar': str(_cr['created_at'] or '')[:16],
                'unread': True,
            }
            store.setdefault('items', []).insert(0, _item)
            _existing_ids.add(_ev_id)
            _added_any = True
        if _added_any and 'save_ops_notifications_store_v87' in globals():
            globals()['save_ops_notifications_store_v87'](store)
    except Exception:
        pass

