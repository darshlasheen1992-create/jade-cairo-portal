"""JADE v126 — Browser Portal Health-Check CORS & 2x2 PNG Readiness Endpoint."""
from __future__ import annotations

import json
import struct
import zlib
from pathlib import Path

portal_fix_bp_v126 = None


def _make_2x2_png() -> bytes:
    def _chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", crc)

    w, h = 2, 2
    raw = b"".join(b"\x00" + (b"\x0f\x45\x9a\xff" * w) for _ in range(h))
    return (
        b"\x89PNG\r\n\x1a\n"
        + _chunk(b"IHDR", struct.pack("!IIBBBBB", w, h, 8, 6, 0, 0, 0))
        + _chunk(b"IDAT", zlib.compress(raw, 6))
        + _chunk(b"IEND", b"")
    )


_PING_PNG_2X2 = _make_2x2_png()


def _read_public_tag() -> str:
    try:
        from flask import current_app
        root = Path(current_app.root_path).resolve().parent
    except Exception:
        root = Path.cwd()
    cfg_path = root / "instance" / "permanent_portal_v120.json"
    if cfg_path.exists():
        try:
            d = json.loads(cfg_path.read_text("utf-8", "ignore"))
            return str(d.get("public_tag") or "").strip()
        except Exception:
            pass
    return ""


def _add_cors_headers(resp):
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "GET, HEAD, OPTIONS"
    resp.headers["Access-Control-Allow-Headers"] = (
        "Content-Type, Accept, ngrok-skip-browser-warning, Cache-Control"
    )
    resp.headers["Access-Control-Max-Age"] = "86400"
    resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return resp


def register_portal_browser_fix_v126(app) -> None:
    global portal_fix_bp_v126
    if app is None or "jade_portal_fix_v126" in app.blueprints:
        return

    from flask import Blueprint, Response, request

    bp = Blueprint("jade_portal_fix_v126", __name__)

    @bp.route("/api/portal-ping-v126.png", methods=["GET", "HEAD", "OPTIONS"])
    def portal_ping_png_v126():
        if request.method == "OPTIONS":
            return _add_cors_headers(Response("", status=204))
        req_tag = (request.args.get("tag") or "").strip()
        srv_tag = _read_public_tag()
        if req_tag and srv_tag and req_tag != srv_tag:
            return _add_cors_headers(Response(b"", status=404, mimetype="text/plain"))
        resp = Response(_PING_PNG_2X2, status=200, mimetype="image/png")
        return _add_cors_headers(resp)

    @app.before_request
    def _handle_portal_preflight_v126():
        if request.method == "OPTIONS" and request.path in (
            "/api/portal-ping-v120",
            "/api/portal-ping-v126.png",
            "/api/health",
        ):
            return _add_cors_headers(Response("", status=204))
        return None

    @app.after_request
    def _attach_portal_cors_v126(resp):
        if request.path in (
            "/api/portal-ping-v120",
            "/api/portal-ping-v126.png",
            "/api/health",
        ):
            _add_cors_headers(resp)
        return resp

    portal_fix_bp_v126 = bp
    app.register_blueprint(bp)
