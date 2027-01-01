# -*- coding: utf-8 -*-
"""JADE TEXTILE EGYPT PANELS - v70 Standard Panel Types, QR Serial & 5-Event Alerts"""
import io
import os
import re
import base64
import sqlite3
from flask import Blueprint, jsonify, request, current_app

panel_v70_bp = Blueprint("panel_v70_bp", __name__)

STANDARD_PANEL_TYPES = [
    {"code": "MDB",   "ar": "لوحة توزيع رئيسية (MDB)",             "en": "Main Distribution Board (MDB)",           "tr": "Ana Dağıtım Panosu (MDB)",             "tier": 1},
    {"code": "ODP",   "ar": "لوحة توزيع خارجية (ODP)",             "en": "Outdoor Distribution Panel (ODP)",        "tr": "Harici Dağıtım Panosu (ODP)",          "tier": 2},
    {"code": "EMDB",  "ar": "لوحة طوارئ رئيسية (EMDB)",            "en": "Emergency Main Distribution Board (EMDB)","tr": "Acil Durum Ana Dağıtım Panosu (EMDB)", "tier": 1},
    {"code": "ATS",   "ar": "لوحة تحويل أوتوماتيكي (ATS)",         "en": "Automatic Transfer Switch (ATS)",         "tr": "Otomatik Transfer Panosu (ATS)",       "tier": 1},
    {"code": "SYNC",  "ar": "لوحة تزامن مولدات (SYNC)",            "en": "Synchronization Panel (SYNC)",            "tr": "Senkronizasyon Panosu (SYNC)",         "tier": 1},
    {"code": "SMDB",  "ar": "لوحة توزيع فرعية رئيسية (SMDB)",      "en": "Sub-Main Distribution Board (SMDB)",      "tr": "Tali Ana Dağıtım Panosu (SMDB)",       "tier": 2},
    {"code": "DB",    "ar": "لوحة توزيع فرعية / نهائية (DB/SDB)",  "en": "Distribution Board (DB/SDB)",             "tr": "Dağıtım Panosu (DB/SDB)",              "tier": 3},
    {"code": "LP_PP", "ar": "لوحة إنارة / قوى (LP / PP)",          "en": "Lighting / Power Panel (LP / PP)",        "tr": "Aydınlatma / Güç Panosu (LP / PP)",    "tier": 3},
    {"code": "MCC",   "ar": "لوحة تحكم محركات (MCC)",              "en": "Motor Control Center (MCC)",              "tr": "Motor Kontrol Panosu (MCC)",           "tier": 2},
    {"code": "APFC",  "ar": "لوحة تحسين معامل القدرة (APFC)",      "en": "Capacitor Bank / APFC",                   "tr": "Kompanzasyon Panosu (APFC)",           "tier": 1},
    {"code": "UPS",   "ar": "لوحة تغذية UPS",                      "en": "UPS Distribution Panel",                  "tr": "UPS Dağıtım Panosu",                   "tier": 3},
    {"code": "HVAC",  "ar": "لوحة تكييف وتهوية (HVAC)",            "en": "HVAC Panel",                              "tr": "İklimlendirme (HVAC) Panosu",          "tier": 2},
    {"code": "OTHER", "ar": "أخرى (إدخال مخصص)",                  "en": "Other (Custom)",                          "tr": "Diğer (Özel)",                         "tier": 3},
]

ALLOWED_OPERATIONAL_ALERT_EVENTS = {
    "PANEL_CREATED",
    "PANEL_DELETED",
    "PANEL_PATH_UPDATED",
    "TRANSFORMER_DIAGRAM_UPDATED",
    "INSPECTION_OUT_OF_SPEC",
}

DEFAULT_PANEL_THRESHOLDS = {
    "max_temp_c": 65.0,
    "max_amp_a": 250.0,
    "voltage_3ph_min": 360.0,
    "voltage_3ph_max": 400.0,
    "voltage_1ph_min": 205.0,
    "voltage_1ph_max": 235.0,
    "max_earth_ohm": 5.0,
}

def _get_db_path():
    try:
        uri = current_app.config.get("SQLALCHEMY_DATABASE_URI", "")
        if uri.startswith("sqlite:///"):
            p = uri.replace("sqlite:///", "", 1)
            if os.path.exists(p):
                return p
    except Exception:
        pass
    root = os.path.abspath(".")
    p1 = os.path.join(root, "instance", "jade_cairo_panels.db")
    return p1 if os.path.exists(p1) else os.path.join(root, "jade_cairo_panels.db")

def format_lv_qr_serial(num: int) -> str:
    return f"{int(num):03d} LV PANEL"

def peek_next_qr_serial() -> str:
    db_path = _get_db_path()
    conn = sqlite3.connect(db_path)
    try:
        cur = conn.cursor()
        cur.execute("CREATE TABLE IF NOT EXISTS qr_serial_counter (id INTEGER PRIMARY KEY CHECK (id = 1), last_serial INTEGER NOT NULL DEFAULT 0)")
        cur.execute("INSERT OR IGNORE INTO qr_serial_counter (id, last_serial) VALUES (1, 0)")
        cur.execute("SELECT last_serial FROM qr_serial_counter WHERE id = 1")
        last_num = cur.fetchone()[0] or 0

        cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='electrical_panels'")
        if cur.fetchone():
            cur.execute("SELECT qr_serial_code FROM electrical_panels WHERE qr_serial_code IS NOT NULL")
            for (val,) in cur.fetchall():
                m = re.match(r"^\s*(\d+)\s+LV\s+PANEL", str(val or ""), re.I)
                if m:
                    last_num = max(last_num, int(m.group(1)))
        conn.commit()
        return format_lv_qr_serial(last_num + 1)
    finally:
        conn.close()

def reserve_next_qr_serial() -> str:
    db_path = _get_db_path()
    conn = sqlite3.connect(db_path)
    try:
        cur = conn.cursor()
        cur.execute("CREATE TABLE IF NOT EXISTS qr_serial_counter (id INTEGER PRIMARY KEY CHECK (id = 1), last_serial INTEGER NOT NULL DEFAULT 0)")
        cur.execute("INSERT OR IGNORE INTO qr_serial_counter (id, last_serial) VALUES (1, 0)")
        cur.execute("UPDATE qr_serial_counter SET last_serial = last_serial + 1 WHERE id = 1")
        cur.execute("SELECT last_serial FROM qr_serial_counter WHERE id = 1")
        nxt = cur.fetchone()[0]
        conn.commit()
        return format_lv_qr_serial(nxt)
    finally:
        conn.close()

def generate_qr_png_data_uri(payload_text: str) -> str:
    payload_text = (payload_text or "").strip()
    if not payload_text:
        return ""
    try:
        import segno
        qr = segno.make(payload_text, error="m")
        buf = io.BytesIO()
        qr.save(buf, kind="png", scale=6, border=2)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        return f"data:image/png;base64,{b64}"
    except Exception:
        pass
    try:
        import qrcode
        img = qrcode.make(payload_text)
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        return f"data:image/png;base64,{b64}"
    except Exception:
        return ""

@panel_v70_bp.route("/api/panels/standard-types", methods=["GET"])
def api_standard_panel_types():
    return jsonify({
        "ok": True,
        "types": STANDARD_PANEL_TYPES,
        "default_thresholds": DEFAULT_PANEL_THRESHOLDS,
        "allowed_alert_events": sorted(list(ALLOWED_OPERATIONAL_ALERT_EVENTS)),
    })

@panel_v70_bp.route("/api/panels/next-qr-serial", methods=["GET", "POST"])
def api_next_qr_serial():
    reserve = request.method == "POST" and bool((request.get_json(silent=True) or {}).get("reserve"))
    serial_code = reserve_next_qr_serial() if reserve else peek_next_qr_serial()
    qr_data_uri = generate_qr_png_data_uri(serial_code)
    return jsonify({
        "ok": True,
        "qr_serial_code": serial_code,
        "qr_payload": serial_code,
        "qr_image": qr_data_uri,
    })

@panel_v70_bp.route("/api/panels/render-qr", methods=["POST"])
def api_render_qr():
    data = request.get_json(silent=True) or {}
    serial_code = str(data.get("qr_serial_code") or "").strip() or peek_next_qr_serial()
    return jsonify({
        "ok": True,
        "qr_serial_code": serial_code,
        "qr_image": generate_qr_png_data_uri(serial_code),
    })
