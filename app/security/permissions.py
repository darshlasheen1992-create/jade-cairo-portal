"""Server-side role, permission, and access-scope enforcement."""
from dataclasses import dataclass
from typing import Iterable

VALID_ROLES = ("admin", "technician", "visitor")

TECHNICIAN_ALLOWED_PERMISSIONS = frozenset({
    "add_panel", "photograph_panel", "inspect_panel",
    "submit_readings", "report_fault", "add_note", "perform_maintenance",
})

ADMIN_ONLY_ACTIONS = frozenset({
    "manage_accounts", "assign_permissions", "assign_scopes",
    "approve_submissions", "create_change_request_approval",
    "configure_temperature_thresholds", "view_full_audit_log",
    "view_monthly_comparisons", "manage_notifications",
    "manage_sync_policy", "admin_security_actions",
})


@dataclass(frozen=True)
class AccessScope:
    """Authorized scope for panels and operational data (including warehouse)."""
    all_factory: bool = False
    departments: frozenset[str] = frozenset()
    floors: frozenset[str] = frozenset()
    halls: frozenset[str] = frozenset()
    warehouses: frozenset[str] = frozenset()
    panel_ids: frozenset[str] = frozenset()

    def allows_panel(
        self, *, panel_id: str | None = None, department: str | None = None,
        floor: str | None = None, hall: str | None = None, warehouse: str | None = None,
    ) -> bool:
        if self.all_factory:
            return True
        if panel_id and panel_id in self.panel_ids:
            return True
        if department and department in self.departments:
            return True
        if floor and floor in self.floors:
            return True
        if hall and hall in self.halls:
            return True
        if warehouse and warehouse in self.warehouses:
            return True
        return False


@dataclass(frozen=True)
class ActorContext:
    """Authenticated caller context validated on the server."""
    user_id: str
    role: str
    status: str
    permissions: frozenset[str] = frozenset()
    scope: AccessScope = AccessScope()


def normalize_technician_permissions(requested: Iterable[str]) -> frozenset[str]:
    """Filter permissions strictly to approved non-admin technician capabilities."""
    return frozenset(p for p in requested if p in TECHNICIAN_ALLOWED_PERMISSIONS)


def authorize_action(
    actor: ActorContext, action: str, *, is_self_approval: bool = False,
    is_approved_record_edit: bool = False, target_panel: dict | None = None,
) -> tuple[bool, str]:
    """Server-side authorization check. Client claims are never trusted alone."""
    if actor.status != "active":
        return False, "account_not_active"
    if actor.role not in VALID_ROLES:
        return False, "invalid_role"
    if is_self_approval:
        return False, "self_approval_forbidden"
    if target_panel is not None and actor.role != "admin":
        if not actor.scope.allows_panel(
            panel_id=target_panel.get("panel_id"),
            department=target_panel.get("department"),
            floor=target_panel.get("floor"),
            hall=target_panel.get("hall"),
            warehouse=target_panel.get("warehouse"),
        ):
            return False, "outside_access_scope"
    if actor.role == "admin":
        return True, "allowed"
    if actor.role == "visitor":
        if action in {"view_panels", "view_panel_details", "scan_qr", "search_panels", "view_reports"}:
            return True, "allowed"
        return False, "visitor_read_only"
    if action in ADMIN_ONLY_ACTIONS:
        return False, "admin_privilege_required"
    if is_approved_record_edit:
        return False, "approved_record_requires_change_request"
    if action in {"view_panels", "view_panel_details", "scan_qr", "search_panels"}:
        return True, "allowed"
    if action in TECHNICIAN_ALLOWED_PERMISSIONS and action in actor.permissions:
        return True, "allowed"
    return False, "permission_denied"
