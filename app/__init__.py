"""Application factory for JADE TEXTILE CAIRO. ELECTRICAL PANELS.."""
from __future__ import annotations

import os
import secrets
from pathlib import Path

from flask import Flask, g, current_app, render_template, send_from_directory

from app import models
from app.api.routes import api_bp
from app.database import create_database_engine, create_session_factory
from config.production import ProductionConfig
from sqlalchemy import text


def _ensure_sqlite_access_scopes_constraint(engine) -> None:
    """Auto-upgrade legacy SQLite user_access_scopes CHECK constraint to allow 'transformer'."""
    if engine.dialect.name != "sqlite":
        return
    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT sql FROM sqlite_master WHERE type='table' AND name='user_access_scopes'")
        ).fetchone()
        if not row or not row[0] or "'transformer'" in row[0]:
            return
        conn.commit()
        conn.exec_driver_sql("PRAGMA foreign_keys=OFF")
        try:
            conn.exec_driver_sql("""
                CREATE TABLE user_access_scopes_new (
                    id VARCHAR(36) NOT NULL,
                    user_id VARCHAR(36) NOT NULL,
                    scope_type VARCHAR(32) NOT NULL,
                    scope_value VARCHAR(128) DEFAULT '*' NOT NULL,
                    granted_by_user_id VARCHAR(36),
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
                    PRIMARY KEY (id),
                    CONSTRAINT ck_user_access_scopes_type CHECK (
                        scope_type IN ('all_factory', 'transformer', 'department', 'floor', 'hall', 'warehouse', 'panel_code')
                    ),
                    CONSTRAINT uq_user_access_scopes_entry UNIQUE (user_id, scope_type, scope_value),
                    FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE,
                    FOREIGN KEY(granted_by_user_id) REFERENCES users (id) ON DELETE RESTRICT
                )
            """)
            conn.exec_driver_sql("""
                INSERT INTO user_access_scopes_new (id, user_id, scope_type, scope_value, granted_by_user_id, created_at)
                SELECT id, user_id, scope_type, scope_value, granted_by_user_id, created_at
                FROM user_access_scopes
            """)
            conn.exec_driver_sql("DROP TABLE user_access_scopes")
            conn.exec_driver_sql("ALTER TABLE user_access_scopes_new RENAME TO user_access_scopes")
            conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_user_access_scopes_user_id ON user_access_scopes (user_id)")
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.exec_driver_sql("PRAGMA foreign_keys=ON")
            conn.commit()
            conn.commit()


_CONFIGS = {
    "development": "config.development.DevelopmentConfig",
    "testing": "config.testing.TestingConfig",
    "production": "config.production.ProductionConfig",
}


def create_app(config_name: str | None = None, test_config: dict | None = None) -> Flask:
    """Create and configure the Flask application."""
    config_name = config_name or os.environ.get("APP_ENV", "development")
    if config_name not in _CONFIGS:
        raise ValueError(f"Unsupported application environment: {config_name}")
    if config_name == "production" and test_config is not None:
        raise ValueError("test_config is not allowed in production")

    root_dir = Path(__file__).resolve().parent.parent
    app = Flask(
        __name__,
        template_folder=str(root_dir / "templates"),
        static_folder=str(root_dir / "static"),
    )
    app.config.from_object(_CONFIGS[config_name])

    if config_name == "production":
        from app.services.session_sync_v128 import get_or_create_persistent_secret_key as _get_sk128
        app.config["SECRET_KEY"] = _get_sk128(root_dir)
        app.config["DATABASE_URL"] = os.environ.get("DATABASE_URL")
        ProductionConfig.validate(app.config)
    else:
        if test_config:
            app.config.update(test_config)
        if not app.config.get("SECRET_KEY"):
            from app.services.session_sync_v128 import get_or_create_persistent_secret_key as _get_sk128
            app.config["SECRET_KEY"] = _get_sk128(root_dir)

    database_url = app.config.get("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is required")

    engine = create_database_engine(database_url)
    _ensure_sqlite_access_scopes_constraint(engine)
    session_factory = create_session_factory(engine)
    app.extensions["jade_cairo_engine"] = engine
    app.extensions["jade_cairo_session_factory"] = session_factory
    app.extensions["jade_cairo_models"] = models

    app.register_blueprint(api_bp)
    app.teardown_appcontext(_close_db_session)

    @app.after_request
    def _disable_stale_ui_cache(response):
        if response.mimetype in ("text/html", "application/javascript", "text/javascript", "text/css"):
            response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
            response.headers["Pragma"] = "no-cache"
            response.headers["Expires"] = "0"
        return response

    @app.get("/")
    def official_web_ui():
        return render_template("index.html")

    def _render_dynamic_sw_response():
        import os as _os, re as _re
        from flask import Response as _Resp
        sw_file = _os.path.join(app.static_folder, "sw.js")
        sw_body = open(sw_file, "r", encoding="utf-8").read()
        cache_tag = "v153"
        try:
            idx_file = _os.path.join(app.root_path, "..", "templates", "index.html")
            if not _os.path.exists(idx_file):
                idx_file = _os.path.join(app.template_folder or "templates", "index.html")
            if _os.path.exists(idx_file):
                m = _re.search(r"\?v=([A-Za-z0-9_.-]+)", open(idx_file, "r", encoding="utf-8", errors="ignore").read())
                if m:
                    cache_tag = m.group(1)
        except Exception:
            pass
        sw_body = sw_body.replace("__CACHE_TAG__", cache_tag)
        resp = _Resp(sw_body, status=200, mimetype="application/javascript")
        resp.headers["Service-Worker-Allowed"] = "/"
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        return resp

    @app.get("/sw.js")
    def pwa_service_worker():
        return _render_dynamic_sw_response()

    @app.before_request
    def _intercept_static_sw_js():
        from flask import request as _req
        if _req.path == "/static/sw.js" and _req.method == "GET":
            return _render_dynamic_sw_response()

    @app.get("/manifest.json")
    def pwa_root_manifest():
        return send_from_directory(app.static_folder, "manifest.json", mimetype="application/manifest+json")

    return app


def get_db_session():
    """Return request-scoped SQLAlchemy session."""
    if "jade_cairo_db_session" not in g:
        session_factory = current_app.extensions["jade_cairo_session_factory"]
        g.jade_cairo_db_session = session_factory()
    return g.jade_cairo_db_session


def _close_db_session(exception=None):
    db_session = g.pop("jade_cairo_db_session", None)
    if db_session is not None:
        db_session.close()

# === JADE_NOCACHE_STATIC_V47_START ===
def _jade_install_v47_nocache_headers():
    g = globals()
    orig_create = g.get("create_app")
    if not callable(orig_create) or getattr(orig_create, "_jade_v47_wrapped", False):
        return
    import functools as _ft

    @_ft.wraps(orig_create)
    def _wrapped_create_app(*args, **kwargs):
        app = orig_create(*args, **kwargs)

        @app.after_request
        def _jade_v47_fresh_shell_headers(resp):
            try:
                from flask import request as _req
                p = _req.path or ""
                if p == "/" or p.endswith(".js") or p.endswith(".css") or p.endswith("sw.js"):
                    resp.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
                    resp.headers["Pragma"] = "no-cache"
                    resp.headers["Expires"] = "0"
            except Exception:
                pass
            return resp

        try:
            from app.services.panel_standards_v70 import panel_v70_bp
            if 'panel_v70_bp' not in app.blueprints:
                app.register_blueprint(panel_v70_bp)
        except Exception as _e_v70:
            print('v70 bp warning:', _e_v70)
        # === JADE_TURBO_STABILITY_V142 ===
        try:
            from app.services.turbo_stability_v142 import register_turbo_stability_v142
            register_turbo_stability_v142(app)
        except Exception:
            pass
        return app

    _wrapped_create_app._jade_v47_wrapped = True
    g["create_app"] = _wrapped_create_app


_jade_install_v47_nocache_headers()
# === JADE_NOCACHE_STATIC_V47_END ===


# === JADE_V69_API_NOCACHE ===
_orig_create_app_v69 = create_app
def create_app(*args, **kwargs):
    _app = _orig_create_app_v69(*args, **kwargs)
    @_app.after_request
    def _jade_v69_no_cache_api(response):
        from flask import request as _req
        if _req.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
            response.headers["Pragma"] = "no-cache"
            response.headers["Expires"] = "0"
        return response
    return _app

# === JADE_V108_FACTORY_SUITE_HOOK ===
_orig_create_app_v108 = create_app
def create_app(*args, **kwargs):
    _app = _orig_create_app_v108(*args, **kwargs)
    from app.services.factory_suite_v108 import register_v108_factory_suite
    register_v108_factory_suite(_app, get_db_session)
    return _app

# === JADE_V125_HOOK_START ===
if 'create_app' in globals():
    _jade_orig_create_app_v125 = create_app
    def create_app(*args, **kwargs):
        _inst = _jade_orig_create_app_v125(*args, **kwargs)
        try:
            from app.services.banner_qr_v124 import register_banner_qr_v124
            register_banner_qr_v124(_inst)
        except Exception:
            pass
        try:
            from app.services.permanent_install_v125 import register_permanent_install_v125
            register_permanent_install_v125(_inst)
        except Exception:
            pass
        return _inst
# === JADE_V125_HOOK_END ===

# === JADE_V126_HOOK_START ===
if 'create_app' in globals():
    _jade_orig_create_app_v126 = create_app
    def create_app(*args, **kwargs):
        _inst = _jade_orig_create_app_v126(*args, **kwargs)
        try:
            from app.services.portal_browser_fix_v126 import register_portal_browser_fix_v126
            register_portal_browser_fix_v126(_inst)
        except Exception:
            pass
        return _inst
# === JADE_V126_HOOK_END ===


# === JADE_V127_TURBO_HOOK_START ===
if 'create_app' in globals():
    _jade_orig_create_app_v127 = create_app
    def create_app(*args, **kwargs):
        _inst = _jade_orig_create_app_v127(*args, **kwargs)
        try:
            from app.services.performance_turbo_v127 import register_performance_turbo_v127
            register_performance_turbo_v127(_inst)
        except Exception:
            pass
        return _inst
# === JADE_V127_TURBO_HOOK_END ===

# === JADE_V142_SYNC_RECEIPTS_HOOK_START ===
if 'create_app' in globals():
    _jade_orig_create_app_v142 = create_app
    def create_app(*args, **kwargs):
        _inst = _jade_orig_create_app_v142(*args, **kwargs)
        try:
            from app.services.sync_receipts_v142 import register_sync_receipts_v142
            register_sync_receipts_v142(_inst)
        except Exception:
            pass
        return _inst
# === JADE_V142_SYNC_RECEIPTS_HOOK_END ===

# === JADE_TURBO_STABILITY_V152_OUTER ===
_jade_orig_create_app_v152 = create_app
def create_app(*args, **kwargs):
    _app_v152 = _jade_orig_create_app_v152(*args, **kwargs)
    try:
        from app.services.turbo_stability_v142 import register_turbo_stability_v142
        register_turbo_stability_v142(_app_v152)
    except Exception as _e_152:
        print('[WARN create_app v152]', _e_152)
    return _app_v152
