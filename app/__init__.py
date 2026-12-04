"""Application factory for JADE TEXTILE CAIR PANELS."""

import os
import secrets

from pathlib import Path
from flask import Flask, current_app, g, send_from_directory
from app.database import create_database_engine, create_session_factory
from app import models
from config.production import ProductionConfig


_CONFIGS = {
    "development": "config.development.DevelopmentConfig",
    "testing": "config.testing.TestingConfig",
    "production": "config.production.ProductionConfig",
}


def create_app(config_name=None, test_config=None):
    """Create and configure a Flask application."""

    config_name = config_name or os.environ.get("APP_ENV", "development")

    if config_name not in _CONFIGS:
        raise ValueError(f"Unsupported application environment: {config_name}")

    if config_name == "production" and test_config is not None:
        raise ValueError("test_config is not allowed in production")

    root_dir = Path(__file__).resolve().parent.parent
    app = Flask(__name__, template_folder=str(root_dir / "templates"), static_folder=str(root_dir / "static"))
    app.config.from_object(_CONFIGS[config_name])

    if config_name == "production":
        app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY")
        app.config["DATABASE_URL"] = os.environ.get("DATABASE_URL")
        ProductionConfig.validate(app.config)
    else:
        if test_config:
            app.config.update(test_config)

        if not app.config.get("SECRET_KEY"):
            app.config["SECRET_KEY"] = secrets.token_hex(32)

    database_url = app.config.get("DATABASE_URL")

    if not database_url:
        raise RuntimeError("DATABASE_URL is required")

    engine = create_database_engine(database_url)
    session_factory = create_session_factory(engine)

    app.extensions["jade_cairo_engine"] = engine
    app.extensions["jade_cairo_session_factory"] = session_factory
    app.extensions["jade_cairo_models"] = models
    from app.api.routes import api_bp
    app.register_blueprint(api_bp)
    app.teardown_appcontext(_close_db_session)
    if config_name == "development":
        @app.get("/")
        def dev_preview_index():
            return send_from_directory(str(root_dir / "sandbox_preview"), "index.html")

    return app
def get_db_session():
    if "jade_cairo_db_session" not in g:
        session_factory = current_app.extensions[
            "jade_cairo_session_factory"
        ]
        g.jade_cairo_db_session = session_factory()

    return g.jade_cairo_db_session


def _close_db_session(exception=None):
    db_session = g.pop("jade_cairo_db_session", None)

    if db_session is not None:
        db_session.close()
