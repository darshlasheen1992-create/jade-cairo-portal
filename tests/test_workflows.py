from datetime import datetime, timedelta, timezone

from app.security.permissions import AccessScope, ActorContext
from app.services.workflows import (
    approve_inspection_record,
    create_change_request_for_approved_record,
    process_offline_sync_items,
)


def test_self_approval_blocked_even_for_admin():
    admin = ActorContext(user_id="admin-1", role="admin", status="active")
    ok, reason, status = approve_inspection_record(
        admin,
        record_id="rec-1",
        submitted_by_user_id="admin-1",
        current_status="pending",
    )
    assert ok is False
    assert reason == "self_approval_forbidden"
    assert status == "pending"


def test_admin_can_approve_technician_submission():
    admin = ActorContext(user_id="admin-1", role="admin", status="active")
    ok, reason, status = approve_inspection_record(
        admin,
        record_id="rec-2",
        submitted_by_user_id="tech-1",
        current_status="pending",
    )
    assert ok is True
    assert reason == "approved"
    assert status == "approved"


def test_approved_record_requires_change_request():
    admin = ActorContext(user_id="admin-1", role="admin", status="active")
    ok, reason, req = create_change_request_for_approved_record(
        admin,
        record_id="rec-2",
        record_is_approved=True,
        proposed_changes={"breaker_temp_c": 46.5},
    )
    assert ok is True
    assert reason == "change_request_created"
    assert req["status"] == "pending_admin_review"


def test_offline_sync_enforces_24h_and_pending_status_for_technician():
    tech = ActorContext(
        user_id="tech-1",
        role="technician",
        status="active",
        permissions=frozenset({"inspect_panel"}),
        scope=AccessScope(panel_ids=frozenset({"MDB-01"})),
    )
    t0 = datetime(2026, 11, 30, 10, 0, tzinfo=timezone.utc)

    res_ok = process_offline_sync_items(
        tech,
        last_server_sync_at=t0,
        items=[{"id": "s1", "action": "inspect_panel", "target_panel": {"panel_id": "MDB-01"}}],
        now=t0 + timedelta(hours=5),
    )
    assert res_ok[0].accepted is True
    assert res_ok[0].resulting_status == "pending"

    res_expired = process_offline_sync_items(
        tech,
        last_server_sync_at=t0,
        items=[{"id": "s2", "action": "inspect_panel", "target_panel": {"panel_id": "MDB-01"}}],
        now=t0 + timedelta(hours=24, seconds=1),
    )
    assert res_expired[0].accepted is False
    assert res_expired[0].reason == "offline_window_expired_24h"
