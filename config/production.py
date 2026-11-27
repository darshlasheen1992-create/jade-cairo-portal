"""Production server settings."""

import os


class ProductionConfig:
    DEBUG = False
    TESTING = False
    ENVIRONMENT = "production"

    SECRET_KEY = os.environ.get("SECRET_KEY")
    DATABASE_URL = os.environ.get("DATABASE_URL")

    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = True

    @classmethod
    def validate(cls, settings=None):
        if settings is None:
            settings = cls

        if hasattr(settings, "get"):
            secret_key = settings.get("SECRET_KEY")
            database_url = settings.get("DATABASE_URL")
        else:
            secret_key = settings.SECRET_KEY
            database_url = settings.DATABASE_URL

        missing = []

        if not secret_key:
            missing.append("SECRET_KEY")

        if not database_url:
            missing.append("DATABASE_URL")

        if missing:
            raise RuntimeError(
                "Missing required production settings: "
                + ", ".join(missing)
            )
