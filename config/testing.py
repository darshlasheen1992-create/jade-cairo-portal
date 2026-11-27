"""Isolated test configuration."""

class TestingConfig:
    DEBUG = False
    TESTING = True
    ENVIRONMENT = "testing"
    DATABASE_URL = "sqlite://"
    SECRET_KEY = "test-only-secret-key"
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = False
