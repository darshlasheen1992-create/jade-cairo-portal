"""Electrical panel and 6-point inspection models."""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

import sqlalchemy as sa
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

OFFLINE_MAX_HOURS = 24
BREAKER_CONTROL_ALLOWED = False
FOUR_LEVEL_STATUSES = ("safe", "normal", "high", "critical")


def is_offline_access_valid(
    last_server_sync_at: datetime | None,
    now: datetime | None = None,
) -> bool:
    """Return True if offline window is within 24 hours."""
    if last_server_sync_at is None:
        return False
    current = now or datetime.now(timezone.utc)
    current = (
        current.replace(tzinfo=timezone.utc)
        if current.tzinfo is None
        else current.astimezone(timezone.utc)
    )
    sync_dt = (
        last_server_sync_at.replace(tzinfo=timezone.utc)
        if last_server_sync_at.tzinfo is None
        else last_server_sync_at.astimezone(timezone.utc)
    )
    return current < sync_dt + timedelta(hours=OFFLINE_MAX_HOURS)


def classify_breaker_temperature(
    temp_c: float,
    *,
    warning_c: float = 55.0,
    critical_c: float = 70.0,
) -> str:
    """Legacy 3-state classifier retained for backward compatibility."""
    if temp_c >= critical_c:
        return "critical"
    if temp_c >= warning_c:
        return "warning"
    return "safe"


def classify_four_level_temp(
    temp_c: float,
    *,
    safe_max: float = 45.0,
    normal_max: float = 55.0,
    high_max: float = 70.0,
) -> str:
    """Classify breaker temperature into safe/normal/high/critical."""
    if temp_c >= high_max:
        return "critical"
    if temp_c >= normal_max:
        return "high"
    if temp_c > safe_max:
        return "normal"
    return "safe"


class ElectricalPanel(Base):
    """Electrical panel asset (strictly no breaker ON/OFF control)."""

    __tablename__ = "electrical_panels"
    __table_args__ = (
        CheckConstraint(
            "length(trim(panel_type)) > 0",
            name="ck_electrical_panels_type",
        ),
        CheckConstraint(
            "transformer_number BETWEEN 1 AND 6 OR transformer_number IS NULL",
            name="ck_electrical_panels_transformer_num",
        ),
        CheckConstraint(
            "approval_status IN ('pending', 'approved', 'rejected')",
            name="ck_electrical_panels_approval_status",
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    panel_number: Mapped[str] = mapped_column(
        String(64), nullable=False, default="P-AUTO", server_default="P-AUTO"
    )
    panel_code: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    qr_code_value: Mapped[str] = mapped_column(String(128), nullable=False, unique=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    panel_type: Mapped[str] = mapped_column(String(120), nullable=False)
    transformer_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fed_from_panel_code: Mapped[str | None] = mapped_column(String(128), nullable=True)
    feeder_breaker_info: Mapped[str | None] = mapped_column(String(128), nullable=True)
    rated_current_a: Mapped[str | None] = mapped_column(String(64), nullable=True)
    outgoing_breakers: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    feeder_photo_table: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    earthing_pit_data: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    department: Mapped[str] = mapped_column(String(100), nullable=False)
    floor: Mapped[str] = mapped_column(String(100), nullable=False)
    hall: Mapped[str] = mapped_column(String(100), nullable=False)
    warehouse: Mapped[str | None] = mapped_column(String(100), nullable=True)
    voltage_rating: Mapped[str] = mapped_column(String(64), nullable=False)
    main_breaker_rating: Mapped[str] = mapped_column(String(64), nullable=False)
    sub_breakers_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    cable_and_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    stage_photos: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    approval_status: Mapped[str] = mapped_column(
        String(16), nullable=False, default="approved", server_default="approved"
    )
    created_by_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    approved_by_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class InspectionRecord(Base):
    """6-point electrical panel inspection record."""

    __tablename__ = "inspection_records"
    __table_args__ = (
        CheckConstraint(
            "approval_status IN ('pending', 'approved', 'rejected')",
            name="ck_inspection_records_approval_status",
        ),
        CheckConstraint(
            "temp_status IN ('safe', 'normal', 'warning', 'high', 'critical')",
            name="ck_inspection_records_temp_status",
        ),
        CheckConstraint(
            "overall_level IN ('safe', 'normal', 'high', 'critical')",
            name="ck_inspection_records_overall_level",
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    panel_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("electrical_panels.id", ondelete="RESTRICT"), nullable=False
    )
    submitted_by_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    approved_by_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    breaker_temp_c: Mapped[float | None] = mapped_column(Float, nullable=True)
    temp_status: Mapped[str] = mapped_column(
        String(16), nullable=False, default="safe", server_default="safe"
    )
    overall_level: Mapped[str] = mapped_column(
        String(16), nullable=False, default="safe", server_default="safe"
    )
    phase_a_current: Mapped[float | None] = mapped_column(Float, nullable=True)
    phase_b_current: Mapped[float | None] = mapped_column(Float, nullable=True)
    phase_c_current: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l1_l2: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l1_l3: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l3_l2: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_220v: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l1_n: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l2_n: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l3_n: Mapped[float | None] = mapped_column(Float, nullable=True)
    neutral_warning: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=sa.false()
    )
    voltage_l_e: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_n_e: Mapped[float | None] = mapped_column(Float, nullable=True)
    earth_resistance_ohm: Mapped[float | None] = mapped_column(Float, nullable=True)
    bolt_l1_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    bolt_l2_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    bolt_l3_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    bolt_n_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    bolt_pe_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    photo_ids: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    threshold_snapshot: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    fault_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    maintenance_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    rejection_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    approval_status: Mapped[str] = mapped_column(
        String(16), nullable=False, default="pending", server_default="pending"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
