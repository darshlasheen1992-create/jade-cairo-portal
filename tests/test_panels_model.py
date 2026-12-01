from datetime import datetime, timedelta, timezone

from app.models.panels import (
    BREAKER_CONTROL_ALLOWED,
    ElectricalPanel,
    InspectionRecord,
    classify_breaker_temperature,
    is_offline_access_valid,
)


def test_breaker_control_disabled_and_temp_classification():
    assert BREAKER_CONTROL_ALLOWED is False
    assert classify_breaker_temperature(42.0) == "safe"
    assert classify_breaker_temperature(58.5) == "warning"
    assert classify_breaker_temperature(72.0) == "critical"


def test_offline_access_24_hour_expiry():
    sync_time = datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)
    assert is_offline_access_valid(sync_time, sync_time + timedelta(hours=23, minutes=59)) is True
    assert is_offline_access_valid(sync_time, sync_time + timedelta(hours=24)) is False
    assert is_offline_access_valid(None, sync_time) is False


def test_panel_and_inspection_columns_exist():
    assert "qr_code_value" in ElectricalPanel.__table__.columns
    assert "transformer_number" in ElectricalPanel.__table__.columns
    assert "approval_status" in InspectionRecord.__table__.columns
