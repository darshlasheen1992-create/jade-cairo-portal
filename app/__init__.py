"""Application factory for JADE TEXTILE CAIR PANELS."""

import os
import secrets

from flask import Flask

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

    app = Flask(__name__)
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

    return app
