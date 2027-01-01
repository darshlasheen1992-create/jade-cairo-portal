"""JADE v127 — Gzip Compression & Versioned Static Asset Caching."""
from __future__ import annotations
import gzip
from flask import request

_COMPRESSIBLE_TYPES = (
    "text/html",
    "text/css",
    "text/plain",
    "text/javascript",
    "application/javascript",
    "application/json",
    "application/manifest+json",
    "image/svg+xml",
)

def register_performance_turbo_v127(app) -> None:
    if app is None or getattr(app, "_jade_turbo_v127_registered", False):
        return
    app._jade_turbo_v127_registered = True
    app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 604800

    @app.after_request
    def _jade_turbo_v127_after_request(resp):
        try:
            p = request.path or ""
            # Smart cache for versioned static assets (/static/...?v=...)
            if p.startswith("/static/") and not p.endswith("sw.js"):
                if request.args.get("v"):
                    resp.headers["Cache-Control"] = "public, max-age=604800, immutable"
                else:
                    resp.headers["Cache-Control"] = "public, max-age=3600"
                resp.headers.pop("Pragma", None)
                resp.headers.pop("Expires", None)

            # Fast Gzip compression for ngrok / mobile bandwidth
            if (
                resp.status_code == 200
                and (not resp.direct_passthrough or p.startswith("/static/"))
                and "Content-Encoding" not in resp.headers and not resp.headers.get("X-Jade-Turbo-Skipped")
                and "gzip" in (request.headers.get("Accept-Encoding") or "").lower()
            ):
                mt = (resp.mimetype or "").lower()
                if any(mt.startswith(t) for t in _COMPRESSIBLE_TYPES):
                    resp.direct_passthrough = False; data = resp.get_data()
                    if len(data) >= 512:
                        gz = gzip.compress(data, compresslevel=5)
                        if len(gz) < len(data):
                            resp.set_data(gz)
                            resp.headers["Content-Encoding"] = "gzip"
                            resp.headers["Content-Length"] = str(len(gz))
                            vary = resp.headers.get("Vary", "")
                            if "Accept-Encoding" not in vary:
                                resp.headers["Vary"] = (vary + ", Accept-Encoding").strip(", ")
        except Exception:
            pass
        return resp
    funcs = app.after_request_funcs.get(None, [])
    if _jade_turbo_v127_after_request in funcs:
        funcs.remove(_jade_turbo_v127_after_request)
        funcs.insert(0, _jade_turbo_v127_after_request)
