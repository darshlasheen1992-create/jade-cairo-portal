"""Local Android / Termux development settings."""

class DevelopmentConfig:
    DEBUG = False
    TESTING = False
    ENVIRONMENT = "development"
    DATABASE_URL = "sqlite:///instance/jade_cairo_panels.db"
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = False
