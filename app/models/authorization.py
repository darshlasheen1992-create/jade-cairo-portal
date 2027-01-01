"""Database models for per-user permissions, scopes, IP blocks, and Admin PIN/recovery."""
import uuid
from datetime import datetime
from sqlalchemy import (
    CheckConstraint, DateTime, ForeignKey, ForeignKeyConstraint,
    Index, Integer, JSON, String, Text, UniqueConstraint, func,
)
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class UserPermission(Base):
    """Independent operational permissions granted to a Technician by Admin."""
    __tablename__ = "user_permissions"
    __table_args__ = (
        CheckConstraint(
            "permission IN ('manage_tr_paths', 'create_panel', 'edit_all_panels', 'delete_panel', 'create_inspection', 'edit_inspection', 'report_fault', 'add_note', 'add_panel', 'photograph_panel', 'inspect_panel', 'submit_readings', 'perform_maintenance')",
            name="ck_user_permissions_valid",
        ),
        UniqueConstraint("user_id", "permission", name="uq_user_permissions_user_perm"),
        Index("ix_user_permissions_user_id", "user_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    permission: Mapped[str] = mapped_column(String(64), nullable=False)
    granted_by_user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class UserAccessScope(Base):
    """Server-enforced access scope entries assigned to Technicians and Visitors."""
    __tablename__ = "user_access_scopes"
    __table_args__ = (
        CheckConstraint(
            "scope_type IN ('all_factory', 'transformer', 'department', 'floor', 'hall', 'warehouse', 'panel_code')",
            name="ck_user_access_scopes_type",
        ),
        UniqueConstraint("user_id", "scope_type", "scope_value", name="uq_user_access_scopes_entry"),
        Index("ix_user_access_scopes_user_id", "user_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    scope_type: Mapped[str] = mapped_column(String(32), nullable=False)
    scope_value: Mapped[str] = mapped_column(String(128), nullable=False, default="*", server_default="*")
    granted_by_user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class IpRateLimitState(Base):
    """Persistent sliding-window IP login rate limiter (7 failures in 5m -> 10m block)."""
    __tablename__ = "ip_rate_limit_states"

    ip_address: Mapped[str] = mapped_column(String(64), primary_key=True)
    failure_timestamps: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    blocked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class AdminPinSecurityState(Base):
    """Per-operation Admin PIN lock state and registered Admin recovery email."""
    __tablename__ = "admin_pin_security_states"
    __table_args__ = (
        CheckConstraint("role = 'admin'", name="ck_admin_pin_security_role"),
        CheckConstraint("failed_pin_attempts >= 0", name="ck_admin_pin_failed_nonneg"),
        ForeignKeyConstraint(
            ["user_id", "role"], ["users.id", "users.role"],
            ondelete="RESTRICT", name="fk_admin_pin_security_admin_user",
        ),
    )

    user_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    role: Mapped[str] = mapped_column(String(16), nullable=False, default="admin", server_default="admin")
    failed_pin_attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    pin_locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    recovery_email: Mapped[str | None] = mapped_column(String(254), nullable=True)
    recovery_code_hash: Mapped[str | None] = mapped_column(Text, nullable=True)
    recovery_code_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
