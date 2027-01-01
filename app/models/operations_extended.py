"""Extended operational models: thresholds, media, transformers, maintenance, faults, change requests, audit."""
from __future__ import annotations

import uuid
from datetime import datetime

import sqlalchemy as sa
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class MeasurementThreshold(Base):
    """Immutable-history 4-level threshold configuration per electrical metric."""

    __tablename__ = "measurement_thresholds"
    __table_args__ = (
        CheckConstraint(
            "metric_key IN ('breaker_temp_c', 'phase_current_a', 'line_voltage_380v', "
            "'phase_voltage_220v', 'earthing_l_e_v', 'earthing_n_e_v')",
            name="ck_measurement_thresholds_metric",
        ),
        CheckConstraint("version >= 1", name="ck_measurement_thresholds_version"),
        Index("ix_measurement_thresholds_metric_active", "metric_key", "is_active"),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    metric_key: Mapped[str] = mapped_column(String(48), nullable=False)
    unit: Mapped[str] = mapped_column(String(16), nullable=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default="1")
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=sa.true()
    )
    safe_min: Mapped[float | None] = mapped_column(Float, nullable=True)
    safe_max: Mapped[float | None] = mapped_column(Float, nullable=True)
    normal_min: Mapped[float | None] = mapped_column(Float, nullable=True)
    normal_max: Mapped[float | None] = mapped_column(Float, nullable=True)
    high_min: Mapped[float | None] = mapped_column(Float, nullable=True)
    high_max: Mapped[float | None] = mapped_column(Float, nullable=True)
    configured_by_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class MediaAsset(Base):
    """Stored image metadata for panel stages, inspections, maintenance, faults, and transformer rooms."""

    __tablename__ = "media_assets"
    __table_args__ = (
        CheckConstraint(
            "category IN ('panel_stage_1', 'panel_stage_2', 'panel_stage_3', 'panel_stage_4', "
            "'inspection_photo', 'maintenance_photo', 'fault_photo', 'transformer_room')",
            name="ck_media_assets_category",
        ),
        Index("ix_media_assets_entity", "entity_type", "entity_id"),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(32), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(64), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_rel_path: Mapped[str] = mapped_column(String(512), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(64), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256_hex: Mapped[str] = mapped_column(String(64), nullable=False)
    caption: Mapped[str | None] = mapped_column(String(255), nullable=True)
    uploaded_by_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class TransformerRoomMap(Base):
    """Dedicated image mapping for Transformer Rooms 1 through 6 on Home Dashboard."""

    __tablename__ = "transformer_room_maps"
    __table_args__ = (
        CheckConstraint(
            "room_number BETWEEN 1 AND 6",
            name="ck_transformer_room_maps_num",
        ),
    )

    room_number: Mapped[int] = mapped_column(Integer, primary_key=True)
    title_ar: Mapped[str] = mapped_column(String(120), nullable=False)
    title_tr: Mapped[str] = mapped_column(String(120), nullable=False)
    title_en: Mapped[str] = mapped_column(String(120), nullable=False)
    media_asset_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_by_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )


class PreventiveMaintenanceRecord(Base):
    """Weekly and monthly preventive maintenance record requiring Admin approval."""

    __tablename__ = "preventive_maintenance_records"
    __table_args__ = (
        CheckConstraint(
            "schedule_type IN ('weekly', 'monthly')",
            name="ck_pm_records_schedule_type",
        ),
        CheckConstraint(
            "overall_level IN ('safe', 'normal', 'high', 'critical')",
            name="ck_pm_records_overall_level",
        ),
        CheckConstraint(
            "approval_status IN ('pending', 'approved', 'rejected')",
            name="ck_pm_records_approval_status",
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    panel_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("electrical_panels.id", ondelete="RESTRICT"), nullable=False
    )
    schedule_type: Mapped[str] = mapped_column(String(16), nullable=False)
    submitted_by_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    approved_by_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    breaker_temp_c: Mapped[float | None] = mapped_column(Float, nullable=True)
    phase_a_current: Mapped[float | None] = mapped_column(Float, nullable=True)
    phase_b_current: Mapped[float | None] = mapped_column(Float, nullable=True)
    phase_c_current: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l1_l2: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l1_l3: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l3_l2: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l1_n: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l2_n: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_l3_n: Mapped[float | None] = mapped_column(Float, nullable=True)
    neutral_warning: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=sa.false()
    )
    voltage_l_e: Mapped[float | None] = mapped_column(Float, nullable=True)
    voltage_n_e: Mapped[float | None] = mapped_column(Float, nullable=True)
    bolt_l1_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    bolt_l2_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    bolt_l3_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    bolt_n_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    bolt_pe_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    overall_level: Mapped[str] = mapped_column(
        String(16), nullable=False, default="safe", server_default="safe"
    )
    threshold_snapshot: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    photo_ids: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    approval_status: Mapped[str] = mapped_column(
        String(16), nullable=False, default="pending", server_default="pending"
    )
    rejection_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class FaultReport(Base):
    """Electrical fault report with repeated-fault chain and active urgent alert state."""

    __tablename__ = "fault_reports"
    __table_args__ = (
        CheckConstraint(
            "severity IN ('normal', 'high', 'critical')",
            name="ck_fault_reports_severity",
        ),
        CheckConstraint(
            "resolution_status IN ('open', 'in_progress', 'resolved')",
            name="ck_fault_reports_resolution_status",
        ),
        CheckConstraint(
            "approval_status IN ('pending', 'approved', 'rejected')",
            name="ck_fault_reports_approval_status",
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    panel_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("electrical_panels.id", ondelete="RESTRICT"), nullable=False
    )
    reported_by_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    approved_by_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    resolved_by_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    previous_fault_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("fault_reports.id", ondelete="SET NULL"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(
        String(16), nullable=False, default="high", server_default="high"
    )
    urgent_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default=sa.true()
    )
    resolution_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="open", server_default="open"
    )
    approval_status: Mapped[str] = mapped_column(
        String(16), nullable=False, default="pending", server_default="pending"
    )
    photo_ids: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    admin_action_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    resolved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class ChangeRequest(Base):
    """Formal change request required before modifying any approved record."""

    __tablename__ = "change_requests"
    __table_args__ = (
        CheckConstraint(
            "target_type IN ('panel', 'inspection', 'maintenance', 'fault')",
            name="ck_change_requests_target_type",
        ),
        CheckConstraint(
            "status IN ('pending', 'approved', 'rejected')",
            name="ck_change_requests_status",
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    target_type: Mapped[str] = mapped_column(String(24), nullable=False)
    target_record_id: Mapped[str] = mapped_column(String(36), nullable=False)
    requested_by_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    decided_by_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    proposed_changes: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    status: Mapped[str] = mapped_column(
        String(16), nullable=False, default="pending", server_default="pending"
    )
    decision_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    decided_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class OperationalAuditLog(Base):
    """Full operational audit log for Admin review."""

    __tablename__ = "audit_logs"
    __table_args__ = (
        Index("ix_audit_logs_created_at", "created_at"),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    actor_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(32), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(64), nullable=False)
    details: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    ip_address: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
