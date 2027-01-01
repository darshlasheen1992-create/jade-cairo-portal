"""JADE v124 — Blue Banner QR Button, Server PNG Generator, APK-Safe Download & Print."""
from __future__ import annotations

import base64
import hashlib
import io
import json
import re
import time
import uuid
from pathlib import Path

from flask import Blueprint, Response, current_app, jsonify, request
from sqlalchemy import func

banner_qr_bp_v124 = Blueprint("jade_banner_qr_v124", __name__)

# Short-lived in-memory cache of rendered HD PNG stickers for APK WebView & Safari downloads/prints
_STAGED_STICKERS: dict[str, tuple[float, str, bytes]] = {}
_MAX_STAGED = 64
_STAGE_TTL_SEC = 1800.0


def _cleanup_staged() -> None:
    now = time.time()
    expired = [k for k, (ts, _, _) in _STAGED_STICKERS.items() if now - ts > _STAGE_TTL_SEC]
    for k in expired:
        _STAGED_STICKERS.pop(k, None)
    while len(_STAGED_STICKERS) > _MAX_STAGED:
        oldest = min(_STAGED_STICKERS, key=lambda k: _STAGED_STICKERS[k][0])
        _STAGED_STICKERS.pop(oldest, None)


def _extract_token() -> str:
    h = request.headers.get("Authorization", "")
    if h.startswith("Bearer "):
        return h[7:].strip()
    return (
        request.headers.get("X-Session-Token")
        or request.args.get("token")
        or ""
    ).strip()


def _authenticate_request():
    from app import get_db_session
    from app.auth.sessions import validate_session
    from app.security.service import load_actor_context

    db = get_db_session()
    tok = _extract_token()
    if not tok:
        return db, None, (jsonify({"error": "unauthenticated"}), 401)
    res = validate_session(db, tok)
    if not res.authenticated or not res.user_id:
        return db, None, (jsonify({"error": "unauthenticated"}), 401)
    actor = load_actor_context(db, res.user_id)
    if actor is None:
        return db, None, (jsonify({"error": "unauthenticated"}), 401)
    return db, actor, None


def _safe_filename(code: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", (code or "PANEL").strip()).strip("_")
    return f"QR_{cleaned or 'PANEL'}.png"


def _find_panel(db, raw_code: str):
    from app.models.panels import ElectricalPanel

    c = (raw_code or "").strip()
    if not c:
        return None
    pnl = db.query(ElectricalPanel).filter(ElectricalPanel.panel_code == c).first()
    if pnl is None:
        pnl = (
            db.query(ElectricalPanel)
            .filter(func.lower(ElectricalPanel.panel_code) == c.lower())
            .first()
        )
    if pnl is None:
        pnl = (
            db.query(ElectricalPanel)
            .filter(func.lower(ElectricalPanel.qr_code_value) == c.lower())
            .first()
        )
    return pnl


def _load_custom_tr_name(tr_num) -> str:
    if not tr_num:
        return ""
    try:
        inst = Path(current_app.instance_path)
        p = inst / "transformer_names_v105.json"
        if p.exists():
            data = json.loads(p.read_text("utf-8", "ignore"))
            if isinstance(data, dict):
                val = data.get(str(tr_num)) or (data.get("names") or {}).get(str(tr_num))
                if isinstance(val, dict):
                    return str(val.get("ar") or val.get("name") or "").strip()
                if isinstance(val, str):
                    return val.strip()
    except Exception:
        pass
    return f"TR-{tr_num}"


def _make_qr_png_bytes(qr_text: str, scale: int = 12, border: int = 4) -> bytes:
    val = (qr_text or "JADE-PANEL").strip()
    try:
        import segno

        qr = segno.make(val, error="m")
        buf = io.BytesIO()
        qr.save(buf, kind="png", scale=scale, border=border, dark="#081E3F", light="#FFFFFF")
        return buf.getvalue()
    except Exception:
        pass
    try:
        import qrcode

        qr = qrcode.QRCode(
            error_correction=qrcode.constants.ERROR_CORRECT_M,
            box_size=scale,
            border=border,
        )
        qr.add_data(val)
        qr.make(fit=True)
        img = qr.make_image(fill_color="#081E3F", back_color="white")
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return buf.getvalue()
    except Exception:
        from app.services.qr_label import generate_panel_qr_png

        return generate_panel_qr_png(
            qr_value=val,
            panel_code=val,
            panel_name="",
            department="",
        )


@banner_qr_bp_v124.get("/api/v124/panel-qr-meta")
def get_panel_qr_meta_v124():
    db, actor, err = _authenticate_request()
    if err:
        return err
    raw_code = (request.args.get("code") or "").strip()
    pnl = _find_panel(db, raw_code)
    if pnl is not None:
        qr_val = (pnl.qr_code_value or f"JADE-PANEL:{pnl.panel_code}").strip()
        tr_num = getattr(pnl, "transformer_number", None)
        tr_label = _load_custom_tr_name(tr_num) if tr_num else ""
        loc_parts = [
            str(getattr(pnl, k, "") or "").strip()
            for k in ("department", "floor", "hall")
        ]
        loc = " / ".join([x for x in loc_parts if x and x != "-"])
        return jsonify({
            "ok": True,
            "panel_code": pnl.panel_code,
            "name": pnl.name or pnl.panel_code,
            "qr_value": qr_val,
            "transformer_number": tr_num,
            "transformer_label": tr_label,
            "location": loc,
            "main_breaker_rating": getattr(pnl, "main_breaker_rating", "") or "",
        }), 200
    fallback_code = raw_code or "PANEL"
    return jsonify({
        "ok": True,
        "panel_code": fallback_code,
        "name": (request.args.get("name") or fallback_code).strip(),
        "qr_value": f"JADE-PANEL:{fallback_code}",
        "transformer_number": None,
        "transformer_label": "",
        "location": "",
        "main_breaker_rating": "",
    }), 200


@banner_qr_bp_v124.get("/api/v124/panel-qr.png")
def get_panel_qr_png_v124():
    db, actor, err = _authenticate_request()
    if err:
        return err
    raw_code = (request.args.get("code") or "").strip()
    raw_qr = (request.args.get("qr") or "").strip()
    pnl = _find_panel(db, raw_code) if raw_code else None
    if pnl is not None:
        qr_val = (pnl.qr_code_value or f"JADE-PANEL:{pnl.panel_code}").strip()
    elif raw_qr:
        qr_val = raw_qr
    else:
        qr_val = f"JADE-PANEL:{raw_code or 'PANEL'}"

    try:
        scale = max(4, min(18, int(request.args.get("scale", "12"))))
    except Exception:
        scale = 12
    png_bytes = _make_qr_png_bytes(qr_val, scale=scale, border=4)
    etag = hashlib.sha1(png_bytes).hexdigest()[:16]
    resp = Response(png_bytes, status=200, mimetype="image/png")
    resp.headers["Cache-Control"] = "private, max-age=300"
    resp.headers["ETag"] = f'"{etag}"'
    if request.args.get("download") == "1":
        fname = _safe_filename(pnl.panel_code if pnl else raw_code)
        resp.headers["Content-Disposition"] = f'attachment; filename="{fname}"'
    return resp


@banner_qr_bp_v124.post("/api/v124/qr-stage")
def stage_qr_sticker_v124():
    db, actor, err = _authenticate_request()
    if err:
        return err
    payload = request.get_json(silent=True) or {}
    data_url = str(payload.get("data_url") or "").strip()
    panel_code = str(payload.get("panel_code") or "PANEL").strip()
    save_host_copy = bool(payload.get("save_host_copy", False))

    if not data_url.startswith("data:image/png;base64,"):
        return jsonify({"error": "invalid_png_data"}), 400
    b64_part = data_url.split(",", 1)[1]
    try:
        png_bytes = base64.b64decode(b64_part)
    except Exception:
        return jsonify({"error": "invalid_base64"}), 400
    if len(png_bytes) < 64 or len(png_bytes) > 6 * 1024 * 1024:
        return jsonify({"error": "invalid_png_size"}), 400

    _cleanup_staged()
    stage_id = uuid.uuid4().hex
    fname = _safe_filename(panel_code)
    _STAGED_STICKERS[stage_id] = (time.time(), fname, png_bytes)

    saved_path = ""
    if save_host_copy:
        try:
            dl_dir = Path("/sdcard/Download")
            if dl_dir.is_dir():
                target = dl_dir / fname
                target.write_bytes(png_bytes)
                saved_path = str(target)
        except Exception:
            saved_path = ""

    return jsonify({
        "ok": True,
        "stage_id": stage_id,
        "filename": fname,
        "download_url": f"/api/v124/qr-file/{stage_id}/{fname}",
        "print_url": f"/api/v124/qr-print/{stage_id}",
        "saved_host_path": saved_path,
    }), 200


@banner_qr_bp_v124.get("/api/v124/qr-file/<stage_id>/<filename>")
def download_staged_qr_v124(stage_id: str, filename: str):
    _cleanup_staged()
    entry = _STAGED_STICKERS.get(stage_id)
    if not entry:
        return Response("Expired QR sticker, please tap Download again.", status=404, mimetype="text/plain")
    _, fname, png_bytes = entry
    resp = Response(png_bytes, status=200, mimetype="image/png")
    resp.headers["Content-Disposition"] = f'attachment; filename="{fname}"'
    resp.headers["Content-Length"] = str(len(png_bytes))
    resp.headers["Cache-Control"] = "no-store"
    return resp


@banner_qr_bp_v124.get("/api/v124/qr-print/<stage_id>")
def print_staged_qr_v124(stage_id: str):
    _cleanup_staged()
    entry = _STAGED_STICKERS.get(stage_id)
    if not entry:
        return Response("Expired print job.", status=404, mimetype="text/plain")
    _, fname, png_bytes = entry
    b64 = base64.b64encode(png_bytes).decode("ascii")
    html = f"""<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{fname}</title>
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    background: #F1F5F9;
    font-family: system-ui, -apple-system, sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: 16px;
  }}
  .toolbar {{
    display: flex;
    gap: 10px;
    margin-bottom: 14px;
  }}
  .btn {{
    border: none;
    border-radius: 12px;
    padding: 11px 20px;
    font-size: 15px;
    font-weight: 800;
    cursor: pointer;
    color: #fff;
    background: #0A4D9C;
    text-decoration: none;
  }}
  .sticker-img {{
    width: 100%;
    max-width: 380px;
    height: auto;
    background: #fff;
    border-radius: 16px;
    box-shadow: 0 10px 28px rgba(10,35,75,0.16);
  }}
  @media print {{
    body {{ background: #fff; padding: 0; min-height: auto; }}
    .toolbar {{ display: none !important; }}
    .sticker-img {{ max-width: 92mm; box-shadow: none; border-radius: 0; margin: 0 auto; }}
  }}
</style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">🖨️ طباعة الآن</button>
    <a class="btn" style="background:#0F766E;" href="/api/v124/qr-file/{stage_id}/{fname}" download="{fname}">⬇️ تحميل PNG</a>
  </div>
  <img class="sticker-img" src="data:image/png;base64,{b64}" alt="QR Sticker" onload="setTimeout(function(){{window.print();}},250)">
</body>
</html>"""
    return Response(html, status=200, mimetype="text/html; charset=utf-8")


def register_banner_qr_v124(app) -> None:
    if app is not None and "jade_banner_qr_v124" not in app.blueprints:
        app.register_blueprint(banner_qr_bp_v124)
