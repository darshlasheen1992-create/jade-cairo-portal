"""Add operations, permissions, media, transformer maps, thresholds, and workflow tables.

Revision ID: d4e8f9a1b2c3
Revises: c7cdd706705d
Create Date: 2026-12-05 14:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "d4e8f9a1b2c3"
down_revision: Union[str, Sequence[str], None] = "c7cdd706705d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "user_permissions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("permission", sa.String(64), nullable=False),
        sa.Column("granted_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint(
            "permission IN ('add_panel', 'photograph_panel', 'inspect_panel', 'submit_readings', "
            "'report_fault', 'add_note', 'perform_maintenance')",
            name="ck_user_permissions_valid",
        ),
        sa.UniqueConstraint("user_id", "permission", name="uq_user_permissions_user_perm"),
    )
    op.create_index("ix_user_permissions_user_id", "user_permissions", ["user_id"])

    op.create_table(
        "user_access_scopes",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("scope_type", sa.String(32), nullable=False),
        sa.Column("scope_value", sa.String(128), nullable=False, server_default="*"),
        sa.Column("granted_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint(
            "scope_type IN ('all_factory', 'department', 'floor', 'hall', 'warehouse', 'panel_code')",
            name="ck_user_access_scopes_type",
        ),
        sa.UniqueConstraint("user_id", "scope_type", "scope_value", name="uq_user_access_scopes_entry"),
    )
    op.create_index("ix_user_access_scopes_user_id", "user_access_scopes", ["user_id"])

    op.create_table(
        "ip_rate_limit_states",
        sa.Column("ip_address", sa.String(64), primary_key=True),
        sa.Column("failure_timestamps", sa.JSON(), nullable=False),
        sa.Column("blocked_until", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "admin_pin_security_states",
        sa.Column("user_id", sa.String(36), primary_key=True),
        sa.Column("role", sa.String(16), nullable=False, server_default="admin"),
        sa.Column("failed_pin_attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("pin_locked_until", sa.DateTime(timezone=True), nullable=True),
        sa.Column("recovery_email", sa.String(254), nullable=True),
        sa.Column("recovery_code_hash", sa.Text(), nullable=True),
        sa.Column("recovery_code_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("role = 'admin'", name="ck_admin_pin_security_role"),
        sa.CheckConstraint("failed_pin_attempts >= 0", name="ck_admin_pin_failed_nonneg"),
        sa.ForeignKeyConstraint(["user_id", "role"], ["users.id", "users.role"], ondelete="RESTRICT", name="fk_admin_pin_security_admin_user"),
    )

    op.create_table(
        "electrical_panels",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("panel_number", sa.String(64), nullable=False, server_default="P-AUTO"),
        sa.Column("panel_code", sa.String(64), nullable=False, unique=True),
        sa.Column("qr_code_value", sa.String(128), nullable=False, unique=True),
        sa.Column("name", sa.String(160), nullable=False),
        sa.Column("panel_type", sa.String(32), nullable=False),
        sa.Column("transformer_number", sa.Integer(), nullable=True),
        sa.Column("fed_from_panel_code", sa.String(128), nullable=True),
        sa.Column("department", sa.String(100), nullable=False),
        sa.Column("floor", sa.String(100), nullable=False),
        sa.Column("hall", sa.String(100), nullable=False),
        sa.Column("warehouse", sa.String(100), nullable=True),
        sa.Column("voltage_rating", sa.String(64), nullable=False),
        sa.Column("main_breaker_rating", sa.String(64), nullable=False),
        sa.Column("sub_breakers_summary", sa.Text(), nullable=True),
        sa.Column("cable_and_description", sa.Text(), nullable=True),
        sa.Column("stage_photos", sa.JSON(), nullable=False),
        sa.Column("approval_status", sa.String(16), nullable=False, server_default="approved"),
        sa.Column("created_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("approved_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("panel_type IN ('main', 'sub', 'distribution', 'generator', 'ups')", name="ck_electrical_panels_type"),
        sa.CheckConstraint("transformer_number BETWEEN 1 AND 6 OR transformer_number IS NULL", name="ck_electrical_panels_transformer_num"),
        sa.CheckConstraint("approval_status IN ('pending', 'approved', 'rejected')", name="ck_electrical_panels_approval_status"),
    )

    op.create_table(
        "inspection_records",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("panel_id", sa.String(36), sa.ForeignKey("electrical_panels.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("submitted_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("approved_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("breaker_temp_c", sa.Float(), nullable=True),
        sa.Column("temp_status", sa.String(16), nullable=False, server_default="safe"),
        sa.Column("overall_level", sa.String(16), nullable=False, server_default="safe"),
        sa.Column("phase_a_current", sa.Float(), nullable=True),
        sa.Column("phase_b_current", sa.Float(), nullable=True),
        sa.Column("phase_c_current", sa.Float(), nullable=True),
        sa.Column("voltage_l1_l2", sa.Float(), nullable=True),
        sa.Column("voltage_l1_l3", sa.Float(), nullable=True),
        sa.Column("voltage_l3_l2", sa.Float(), nullable=True),
        sa.Column("voltage_220v", sa.Float(), nullable=True),
        sa.Column("voltage_l1_n", sa.Float(), nullable=True),
        sa.Column("voltage_l2_n", sa.Float(), nullable=True),
        sa.Column("voltage_l3_n", sa.Float(), nullable=True),
        sa.Column("neutral_warning", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("voltage_l_e", sa.Float(), nullable=True),
        sa.Column("voltage_n_e", sa.Float(), nullable=True),
        sa.Column("earth_resistance_ohm", sa.Float(), nullable=True),
        sa.Column("bolt_l1_ok", sa.Boolean(), nullable=True),
        sa.Column("bolt_l2_ok", sa.Boolean(), nullable=True),
        sa.Column("bolt_l3_ok", sa.Boolean(), nullable=True),
        sa.Column("bolt_n_ok", sa.Boolean(), nullable=True),
        sa.Column("bolt_pe_ok", sa.Boolean(), nullable=True),
        sa.Column("photo_ids", sa.JSON(), nullable=False),
        sa.Column("threshold_snapshot", sa.JSON(), nullable=False),
        sa.Column("fault_summary", sa.Text(), nullable=True),
        sa.Column("maintenance_notes", sa.Text(), nullable=True),
        sa.Column("rejection_reason", sa.Text(), nullable=True),
        sa.Column("approval_status", sa.String(16), nullable=False, server_default="pending"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("approval_status IN ('pending', 'approved', 'rejected')", name="ck_inspection_records_approval_status"),
        sa.CheckConstraint("temp_status IN ('safe', 'normal', 'warning', 'high', 'critical')", name="ck_inspection_records_temp_status"),
        sa.CheckConstraint("overall_level IN ('safe', 'normal', 'high', 'critical')", name="ck_inspection_records_overall_level"),
    )

    op.create_table(
        "measurement_thresholds",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("metric_key", sa.String(48), nullable=False),
        sa.Column("unit", sa.String(16), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("safe_min", sa.Float(), nullable=True),
        sa.Column("safe_max", sa.Float(), nullable=True),
        sa.Column("normal_min", sa.Float(), nullable=True),
        sa.Column("normal_max", sa.Float(), nullable=True),
        sa.Column("high_min", sa.Float(), nullable=True),
        sa.Column("high_max", sa.Float(), nullable=True),
        sa.Column("configured_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint(
            "metric_key IN ('breaker_temp_c', 'phase_current_a', 'line_voltage_380v', "
            "'phase_voltage_220v', 'earthing_l_e_v', 'earthing_n_e_v')",
            name="ck_measurement_thresholds_metric",
        ),
        sa.CheckConstraint("version >= 1", name="ck_measurement_thresholds_version"),
    )
    op.create_index("ix_measurement_thresholds_metric_active", "measurement_thresholds", ["metric_key", "is_active"])

    op.create_table(
        "media_assets",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("category", sa.String(32), nullable=False),
        sa.Column("entity_type", sa.String(32), nullable=False),
        sa.Column("entity_id", sa.String(64), nullable=False),
        sa.Column("original_filename", sa.String(255), nullable=False),
        sa.Column("stored_rel_path", sa.String(512), nullable=False),
        sa.Column("mime_type", sa.String(64), nullable=False),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("sha256_hex", sa.String(64), nullable=False),
        sa.Column("caption", sa.String(255), nullable=True),
        sa.Column("uploaded_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint(
            "category IN ('panel_stage_1', 'panel_stage_2', 'panel_stage_3', 'panel_stage_4', "
            "'inspection_photo', 'maintenance_photo', 'fault_photo', 'transformer_room')",
            name="ck_media_assets_category",
        ),
    )
    op.create_index("ix_media_assets_entity", "media_assets", ["entity_type", "entity_id"])

    op.create_table(
        "transformer_room_maps",
        sa.Column("room_number", sa.Integer(), primary_key=True),
        sa.Column("title_ar", sa.String(120), nullable=False),
        sa.Column("title_tr", sa.String(120), nullable=False),
        sa.Column("title_en", sa.String(120), nullable=False),
        sa.Column("media_asset_id", sa.String(36), sa.ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("updated_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("room_number BETWEEN 1 AND 6", name="ck_transformer_room_maps_num"),
    )

    op.create_table(
        "preventive_maintenance_records",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("panel_id", sa.String(36), sa.ForeignKey("electrical_panels.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("schedule_type", sa.String(16), nullable=False),
        sa.Column("submitted_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("approved_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("breaker_temp_c", sa.Float(), nullable=True),
        sa.Column("phase_a_current", sa.Float(), nullable=True),
        sa.Column("phase_b_current", sa.Float(), nullable=True),
        sa.Column("phase_c_current", sa.Float(), nullable=True),
        sa.Column("voltage_l1_l2", sa.Float(), nullable=True),
        sa.Column("voltage_l1_l3", sa.Float(), nullable=True),
        sa.Column("voltage_l3_l2", sa.Float(), nullable=True),
        sa.Column("voltage_l1_n", sa.Float(), nullable=True),
        sa.Column("voltage_l2_n", sa.Float(), nullable=True),
        sa.Column("voltage_l3_n", sa.Float(), nullable=True),
        sa.Column("neutral_warning", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("voltage_l_e", sa.Float(), nullable=True),
        sa.Column("voltage_n_e", sa.Float(), nullable=True),
        sa.Column("bolt_l1_ok", sa.Boolean(), nullable=True),
        sa.Column("bolt_l2_ok", sa.Boolean(), nullable=True),
        sa.Column("bolt_l3_ok", sa.Boolean(), nullable=True),
        sa.Column("bolt_n_ok", sa.Boolean(), nullable=True),
        sa.Column("bolt_pe_ok", sa.Boolean(), nullable=True),
        sa.Column("overall_level", sa.String(16), nullable=False, server_default="safe"),
        sa.Column("threshold_snapshot", sa.JSON(), nullable=False),
        sa.Column("photo_ids", sa.JSON(), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("approval_status", sa.String(16), nullable=False, server_default="pending"),
        sa.Column("rejection_reason", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("schedule_type IN ('weekly', 'monthly')", name="ck_pm_records_schedule_type"),
        sa.CheckConstraint("overall_level IN ('safe', 'normal', 'high', 'critical')", name="ck_pm_records_overall_level"),
        sa.CheckConstraint("approval_status IN ('pending', 'approved', 'rejected')", name="ck_pm_records_approval_status"),
    )

    op.create_table(
        "fault_reports",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("panel_id", sa.String(36), sa.ForeignKey("electrical_panels.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("reported_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("approved_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("resolved_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("previous_fault_id", sa.String(36), sa.ForeignKey("fault_reports.id", ondelete="SET NULL"), nullable=True),
        sa.Column("title", sa.String(180), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("severity", sa.String(16), nullable=False, server_default="high"),
        sa.Column("urgent_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("resolution_status", sa.String(20), nullable=False, server_default="open"),
        sa.Column("approval_status", sa.String(16), nullable=False, server_default="pending"),
        sa.Column("photo_ids", sa.JSON(), nullable=False),
        sa.Column("admin_action_note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("severity IN ('normal', 'high', 'critical')", name="ck_fault_reports_severity"),
        sa.CheckConstraint("resolution_status IN ('open', 'in_progress', 'resolved')", name="ck_fault_reports_resolution_status"),
        sa.CheckConstraint("approval_status IN ('pending', 'approved', 'rejected')", name="ck_fault_reports_approval_status"),
    )

    op.create_table(
        "change_requests",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("target_type", sa.String(24), nullable=False),
        sa.Column("target_record_id", sa.String(36), nullable=False),
        sa.Column("requested_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("decided_by_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("proposed_changes", sa.JSON(), nullable=False),
        sa.Column("status", sa.String(16), nullable=False, server_default="pending"),
        sa.Column("decision_note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("target_type IN ('panel', 'inspection', 'maintenance', 'fault')", name="ck_change_requests_target_type"),
        sa.CheckConstraint("status IN ('pending', 'approved', 'rejected')", name="ck_change_requests_status"),
    )

    op.create_table(
        "audit_logs",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("actor_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="RESTRICT"), nullable=True),
        sa.Column("action", sa.String(64), nullable=False),
        sa.Column("entity_type", sa.String(32), nullable=False),
        sa.Column("entity_id", sa.String(64), nullable=False),
        sa.Column("details", sa.JSON(), nullable=False),
        sa.Column("ip_address", sa.String(64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_audit_logs_created_at", "audit_logs", ["created_at"])


def downgrade() -> None:
    op.drop_index("ix_audit_logs_created_at", table_name="audit_logs")
    op.drop_table("audit_logs")
    op.drop_table("change_requests")
    op.drop_table("fault_reports")
    op.drop_table("preventive_maintenance_records")
    op.drop_table("transformer_room_maps")
    op.drop_index("ix_media_assets_entity", table_name="media_assets")
    op.drop_table("media_assets")
    op.drop_index("ix_measurement_thresholds_metric_active", table_name="measurement_thresholds")
    op.drop_table("measurement_thresholds")
    op.drop_table("inspection_records")
    op.drop_table("electrical_panels")
    op.drop_table("admin_pin_security_states")
    op.drop_table("ip_rate_limit_states")
    op.drop_index("ix_user_access_scopes_user_id", table_name="user_access_scopes")
    op.drop_table("user_access_scopes")
    op.drop_index("ix_user_permissions_user_id", table_name="user_permissions")
    op.drop_table("user_permissions")
