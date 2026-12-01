"""Electrical panels, inspections, change requests, and offline validity rules."""
from datetime import datetime, timedelta, timezone
import uuid

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

OFFLINE_MAX_HOURS = 24
BREAKER_CONTROL_ALLOWED = False  # Strictly documentation/inspection only; no ON/OFF control


def is_offline_access_valid(
    last_server_sync_at: datetime | None,
    now: datetime | None = None,
) -> bool:
    """Offline access expires 24 hours after the last successful server verification."""
    if last_server_sync_at is None:
        return False
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    else:
        current = current.astimezone(timezone.utc)

    sync_dt = last_server_sync_at
    if sync_dt.tzinfo is None:
        sync_dt = sync_dt.replace(tzinfo=timezone.utc)
    else:
        sync_dt = sync_dt.astimezone(timezone.utc)

    return current < (sync_dt + timedelta(hours=OFFLINE_MAX_HOURS))


def classify_breaker_temperature(
    temp_c: float,
    *,
    warning_c: float = 55.0,
    critical_c: float = 70.0,
) -> str:
    """Classify main breaker temperature against admin-configured thresholds."""
    if temp_c >= critical_c:
        return "critical"
    if temp_c >= warning_c:
        return "warning"
    return "safe"


class ElectricalPanel(Base):
    """Electrical distribution panel registered in JADE TEXTILE EGYPT Panels."""

    __tablename__ = "electrical_panels"
    __table_args__ = (
        CheckConstraint(
            "panel_type IN ('main', 'sub', 'distribution', 'generator', 'ups')",
            name="ck_electrical_panels_type",
        ),
        CheckConstraint(
            "transformer_number BETWEEN 1 AND 6 OR transformer_number IS NULL",
            name="ck_electrical_panels_transformer_num",
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
    )
    panel_code: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    qr_code_value: Mapped[str] = mapped_column(String(128), nullable=False, unique=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    panel_type: Mapped[str] = mapped_column(String(32), nullable=False)
    transformer_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fed_from_panel_code: Mapped[str | None] = mapped_column(String(64), nullable=True)
    department: Mapped[str] = mapped_column(String(100), nullable=False)
    floor: Mapped[str] = mapped_column(String(100), nullable=False)
    hall: Mapped[str] = mapped_column(String(100), nullable=False)
    voltage_rating: Mapped[str] = mapped_column(String(64), nullable=False)
    main_breaker_rating: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )


class InspectionRecord(Base):
    """Inspection measurements, fault reports, and maintenance entries."""

    __tablename__ = "inspection_records"
    __table_args__ = (
        CheckConstraint(
            "approval_status IN ('pending', 'approved', 'rejected')",
            name="ck_inspection_records_approval_status",
        ),
        CheckConstraint(
            "temp_status IN ('safe', 'warning', 'critical')",
            name="ck_inspection_records_temp_status",
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
    )
    panel_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("electrical_panels.id", ondelete="RESTRICT"),
        nullable=False,
    )
    submitted_by_user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    approved_by_user_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=True,
    )
    breaker_temp_c: Mapped[float | None] = mapped_column(Float, nullable=True)
    temp_status: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        default="safe",
        server_default="safe",
    )
    phase_a_current: Mapped[float | None] = mapped_column(Float, nullable=True)
    phase_b_current: Mapped[float | None] = mapped_column(Float, nullable=True)
    phase_c_current: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_220v: Mapped[float | None] = mapped_column(Float, nullable=True)
    earth_resistance_ohm: Mapped[float | None] = mapped_column(Float, nullable=True)
    fault_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    maintenance_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    approval_status: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        default="pending",
        server_default="pending",
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
