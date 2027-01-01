# === JADE_V118_WAITRESS_PRODUCTION ===
from __future__ import annotations
import os
from app import create_app
from app.services.factory_suite_v108 import detect_lan_ips_v108

app = create_app()


# === JADE_BANNER_QR_V124 ===
try:
    from app.services.banner_qr_v124 import register_banner_qr_v124 as _reg_qr_v124
    if 'app' in globals():
        _reg_qr_v124(app)
except Exception:
    pass

# === JADE_PERM_INSTALL_V125 ===
try:
    from flask import Flask as _Flk125
    from app.services.permanent_install_v125 import register_permanent_install_v125 as _reg125
    for _v125 in list(globals().values()):
        if isinstance(_v125, _Flk125):
            _reg125(_v125)
            try:
                from app.services.banner_qr_v124 import register_banner_qr_v124 as _reg124
                _reg124(_v125)
            except Exception:
                pass
except Exception:
    pass
# === JADE_PERM_INSTALL_V125_END ===


# === JADE_PORTAL_FIX_V126 ===
try:
    from flask import Flask as _Flk126
    from app.services.portal_browser_fix_v126 import register_portal_browser_fix_v126 as _reg126
    for _obj126 in list(globals().values()):
        if isinstance(_obj126, _Flk126):
            _reg126(_obj126)
except Exception:
    pass
# === JADE_PORTAL_FIX_V126_END ===

# === JADE_V127_TURBO_WSGI ===
try:
    from app.services.performance_turbo_v127 import register_performance_turbo_v127 as _reg127
    if 'app' in globals():
        _reg127(app)
except Exception:
    pass


# === JADE_V128_SESSION_SYNC_WSGI ===
try:
    from app.services.session_sync_v128 import register_session_sync_v128 as _reg128
    if 'app' in globals():
        _reg128(app)
except Exception:
    pass


# === JADE_V129_LOCAL_FIRST_WSGI ===
try:
    from app.services.local_first_v129 import register_local_first_v129 as _reg129
    if 'app' in globals():
        _reg129(app)
except Exception:
    pass


# === JADE_V142_SYNC_RECEIPTS_WSGI ===
try:
    from app.services.sync_receipts_v142 import register_sync_receipts_v142 as _reg142
    if 'app' in globals():
        _reg142(app)
except Exception as _e142:
    print("v142 hook warning:", _e142)
















# === JADE_TURBO_STABILITY_V152 ===
try:
    from app.services.turbo_stability_v142 import (
        install_waitress_turbo_defaults_v142 as _tune_waitress_v152,
        register_turbo_stability_v142 as _reg_turbo_v152,
    )
    _wrapped_serve_v152 = _tune_waitress_v152()
    if _wrapped_serve_v152 is not None and 'serve' in globals():
        serve = _wrapped_serve_v152
    if 'app' in globals():
        _reg_turbo_v152(app)
except Exception as _e_v152:
    print('[WARN v152]', _e_v152)


# === JADE_FAST_SIG_AND_LOCAL_CORS_V153 ===
try:
    from flask import jsonify as _j153, request as _req153
    import os as _os153, sqlite3 as _sq153

    @app.after_request
    def _jade_allow_localhost_direct_cors_v153(resp):
        orig = _req153.headers.get("Origin", "")
        if orig and any(h in orig for h in ("ngrok", "127.0.0.1", "localhost", "github.io")):
            resp.headers["Access-Control-Allow-Origin"] = orig
            resp.headers["Access-Control-Allow-Credentials"] = "true"
            resp.headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type, X-Session-Token, ngrok-skip-browser-warning, X-Client-Mutation-Id"
            resp.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            resp.headers["Access-Control-Allow-Private-Network"] = "true"
        return resp

    if "api_sync_replica_sig_v153" not in app.view_functions:
        @app.route("/api/sync/replica-sig-v153", methods=["GET", "OPTIONS"])
        def api_sync_replica_sig_v153():
            if _req153.method == "OPTIONS":
                return ("", 204)
            db_p = _os153.path.abspath(_os153.path.join(_os153.path.dirname(__file__), "instance", "jade_cairo_panels.db"))
            if not _os153.path.exists(db_p):
                raw_uri = str(app.config.get("SQLALCHEMY_DATABASE_URI", ""))
                db_p = raw_uri[10:] if raw_uri.startswith("sqlite:////") else raw_uri.replace("sqlite:///", "")
                db_p = _os153.path.abspath(db_p)
            parts = []
            try:
                st = _os153.stat(db_p)
                parts.append(f"{st.st_size}:{int(st.st_mtime)}")
                wp = db_p + "-wal"
                if _os153.path.exists(wp):
                    wst = _os153.stat(wp)
                    parts.append(f"w:{wst.st_size}:{int(wst.st_mtime)}")
                c = _sq153.connect(f"file:{db_p}?mode=ro", uri=True, timeout=5)
                for tbl in ("electrical_panels", "panel_breakers", "media_assets", "panel_inspections", "transformers"):
                    try:
                        n = c.execute(f'SELECT COUNT(*) FROM "{tbl}"').fetchone()[0]
                        parts.append(f"{tbl[0]}:{n}")
                    except Exception:
                        pass
                c.close()
            except Exception as e:
                parts.append(str(e))
            return _j153({"ok": True, "quick_sig": "|".join(parts)})
except Exception as _e153:
    print("[WARN v153 sig]", _e153)

if __name__ == "__main__":
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "5000"))
    ips = detect_lan_ips_v108()
    lan_ip = ips[0] if ips else "127.0.0.1"
    try:
        import waitress
        print(f" * [JADE PRODUCTION WSGI v110] Waitress multi-threaded server active:")
        print(f" *   Local : http://127.0.0.1:{port}")
        print(f" *   Wi-Fi : https://{lan_ip}:5443  (HTTP: http://{lan_ip}:{port})", flush=True)
        waitress.serve(app, host=host, port=port, threads=24, connection_limit=200, channel_timeout=60, ident="JADE-Cairo-Panels")
    except ImportError:
        app.run(host=host, port=port, debug=False)
