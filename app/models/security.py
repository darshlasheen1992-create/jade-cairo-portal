"""Authentication and security models."""

import uuid
from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    JSON,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class UserSession(Base):
    """Server-controlled user sessions."""

    __tablename__ = "user_sessions"

    __table_args__ = (
        Index(
            "uq_user_sessions_one_active",
            "user_id",
            unique=True,
            sqlite_where=text("revoked_at IS NULL"),
            postgresql_where=text("revoked_at IS NULL"),
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
    )

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )

    token_hash: Mapped[str] = mapped_column(
        String(128),
        nullable=False,
        unique=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    last_activity_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    revoked_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    revocation_reason: Mapped[str | None] = mapped_column(
        String(64),
        nullable=True,
    )

    admin_pin_verified_until: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )


class LoginSecurityState(Base):
    """Consecutive failed-login counter and temporary lock."""

    __tablename__ = "login_security_states"

    __table_args__ = (
        CheckConstraint(
            "failed_attempts >= 0",
            name="ck_login_security_failed_attempts",
        ),
        CheckConstraint(
            "username_key = lower(username_key)",
            name="ck_login_security_username_lower",
        ),
    )

    username_key: Mapped[str] = mapped_column(
        String(64),
        primary_key=True,
    )

    user_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    failed_attempts: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default="0",
    )

    locked_until: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )


class SecurityEvent(Base):
    """Security-only events such as failed logins and account locks."""

    __tablename__ = "security_events"

    __table_args__ = (
        CheckConstraint(
            "event_type IN ('login_failed', 'login_locked')",
            name="ck_security_events_type",
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
    )

    user_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    username_attempted: Mapped[str | None] = mapped_column(
        String(64),
        nullable=True,
    )

    event_type: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
    )

    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    details: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
        default=dict,
    )


class AdminSecuritySettings(Base):
    """Security settings belonging only to the Admin account."""

    __tablename__ = "admin_security_settings"

    __table_args__ = (
        CheckConstraint(
            "totp_enabled_at IS NULL OR totp_secret_encrypted IS NOT NULL",
            name="ck_admin_totp_enabled_has_secret",
        ),
        CheckConstraint(
            "totp_last_accepted_step IS NULL OR totp_last_accepted_step >= 0",
            name="ck_admin_totp_last_step_nonnegative",
        ),
        CheckConstraint(
            "role = 'admin'",
            name="ck_admin_security_settings_role",
        ),
        ForeignKeyConstraint(
            ["user_id", "role"],
            ["users.id", "users.role"],
            ondelete="RESTRICT",
            name="fk_admin_security_settings_admin_user",
        ),
    )

    user_id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
    )

    role: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        default="admin",
        server_default="admin",
    )

    pin_hash: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    pin_changed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    totp_secret_encrypted: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    totp_enabled_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    totp_last_accepted_step: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )
