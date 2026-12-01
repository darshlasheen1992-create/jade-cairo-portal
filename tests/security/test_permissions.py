from app.security.permissions import (
    AccessScope,
    ActorContext,
    authorize_action,
    normalize_technician_permissions,
)


def test_admin_has_full_authorization():
    admin = ActorContext(user_id="u-admin", role="admin", status="active")
    ok, reason = authorize_action(admin, "manage_accounts")
    assert ok is True
    assert reason == "allowed"


def test_self_approval_is_always_denied():
    admin = ActorContext(user_id="u-admin", role="admin", status="active")
    ok, reason = authorize_action(admin, "approve_submissions", is_self_approval=True)
    assert ok is False
    assert reason == "self_approval_forbidden"


def test_visitor_is_strictly_read_only_and_scoped():
    visitor = ActorContext(
        user_id="u-vis",
        role="visitor",
        status="active",
        scope=AccessScope(departments=frozenset({"Spinning"})),
    )
    ok_view, _ = authorize_action(visitor, "view_panels", target_panel={"department": "Spinning"})
    assert ok_view is True

    ok_out_scope, reason_scope = authorize_action(
        visitor, "view_panels", target_panel={"department": "Weaving"}
    )
    assert ok_out_scope is False
    assert reason_scope == "outside_access_scope"

    ok_edit, reason_edit = authorize_action(
        visitor, "inspect_panel", target_panel={"department": "Spinning"}
    )
    assert ok_edit is False
    assert reason_edit == "visitor_read_only"


def test_technician_independent_permissions_and_scope():
    perms = normalize_technician_permissions(["inspect_panel", "manage_accounts", "report_fault"])
    assert perms == frozenset({"inspect_panel", "report_fault"})

    tech = ActorContext(
        user_id="u-tech",
        role="technician",
        status="active",
        permissions=perms,
        scope=AccessScope(panel_ids=frozenset({"MDB-01"})),
    )
    ok_insp, _ = authorize_action(tech, "inspect_panel", target_panel={"panel_id": "MDB-01"})
    assert ok_insp is True

    ok_other_panel, reason = authorize_action(tech, "inspect_panel", target_panel={"panel_id": "MDB-02"})
    assert ok_other_panel is False
    assert reason == "outside_access_scope"

    ok_audit, reason_audit = authorize_action(tech, "view_full_audit_log", target_panel={"panel_id": "MDB-01"})
    assert ok_audit is False
    assert reason_audit == "admin_privilege_required"
