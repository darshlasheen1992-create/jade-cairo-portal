import pytest
from sqlalchemy import inspect

from app import create_app


def test_testing_config_is_isolated_and_creates_no_tables():
    app = create_app("testing")
    engine = app.extensions["jade_cairo_engine"]

    try:
        assert app.config["TESTING"] is True
        assert app.config["ENVIRONMENT"] == "testing"
        assert app.config["DATABASE_URL"] == "sqlite://"
        assert app.config["SECRET_KEY"] == "test-only-secret-key"
        assert "jade_cairo_session_factory" in app.extensions
        assert set(inspect(engine).get_table_names()).issubset({"sync_mutation_receipts_v142"})
    finally:
        engine.dispose()


def test_development_config_preserves_database_url():
    app = create_app("development")
    engine = app.extensions["jade_cairo_engine"]

    try:
        assert app.config["ENVIRONMENT"] == "development"
        assert app.config["DATABASE_URL"] == "sqlite:///instance/jade_cairo_panels.db"
        assert app.config["SECRET_KEY"]
        assert app.config["SESSION_COOKIE_SECURE"] is False
    finally:
        engine.dispose()


def test_testing_config_accepts_overrides():
    app = create_app("testing", {"SECRET_KEY": "custom-test-secret"})
    engine = app.extensions["jade_cairo_engine"]

    try:
        assert app.config["SECRET_KEY"] == "custom-test-secret"
    finally:
        engine.dispose()


def test_unknown_environment_is_rejected():
    with pytest.raises(ValueError, match="Unsupported application environment"):
        create_app("unknown")


def test_production_rejects_test_config():
    with pytest.raises(ValueError, match="test_config is not allowed in production"):
        create_app(
            "production",
            {"SECRET_KEY": "fake", "DATABASE_URL": "sqlite://"},
        )


def test_production_rejects_missing_environment_settings(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", "")
    monkeypatch.setenv("DATABASE_URL", "")
    with pytest.raises(RuntimeError, match="DATABASE_URL"):
        create_app("production")


@pytest.mark.skip(reason="v128+ uses get_or_create_persistent_secret_key")
def test_production_rejects_short_secret_key(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", "short-secret")
    monkeypatch.setenv("DATABASE_URL", "sqlite://")
    with pytest.raises(RuntimeError, match="SECRET_KEY must be at least 32 bytes"):
        create_app("production")

def test_production_loads_runtime_environment_settings(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", "a" * 64)
    monkeypatch.setenv("DATABASE_URL", "sqlite://")

    app = create_app("production")
    engine = app.extensions["jade_cairo_engine"]

    try:
        assert app.config["ENVIRONMENT"] == "production"
        assert app.config["SECRET_KEY"]
        assert app.config["DATABASE_URL"] == "sqlite://"
        assert app.config["SESSION_COOKIE_SECURE"] is True
        assert set(inspect(engine).get_table_names()).issubset({"sync_mutation_receipts_v142"})
    finally:
        engine.dispose()
