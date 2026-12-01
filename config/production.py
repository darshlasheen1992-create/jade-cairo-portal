"""Production server settings."""
import os
from datetime import timedelta


class ProductionConfig:
    DEBUG = False
    TESTING = False
    ENVIRONMENT = "production"

    SECRET_KEY = os.environ.get("SECRET_KEY")
    DATABASE_URL = os.environ.get("DATABASE_URL")
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = True
    PERMANENT_SESSION_LIFETIME = timedelta(minutes=10)
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024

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
                "Missing required production settings: " + ", ".join(missing)
            )

        if not isinstance(secret_key, str) or len(secret_key.encode("utf-8")) < 32:
            raise RuntimeError("SECRET_KEY must be at least 32 bytes")
