"""Local Android / Termux development settings."""
from datetime import timedelta


class DevelopmentConfig:
    DEBUG = False
    TESTING = False
    ENVIRONMENT = "development"
    DATABASE_URL = "sqlite:///instance/jade_cairo_panels.db"
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = False
    PERMANENT_SESSION_LIFETIME = timedelta(minutes=10)
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024
