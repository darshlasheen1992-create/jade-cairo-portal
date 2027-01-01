"""Server-side role, permission, and access-scope enforcement."""
from dataclasses import dataclass
from typing import Iterable

VALID_ROLES = ("admin", "technician", "visitor")

TECHNICIAN_ALLOWED_PERMISSIONS = frozenset({
    # 8 Primary Operational Permissions (v81)
    "manage_tr_paths",
    "create_panel",
    "edit_all_panels",
    "delete_panel",
    "create_inspection",
    "edit_inspection",
    "report_fault",
    "add_note",
    # Legacy aliases preserved for backward compatibility & bundled requirements
    "add_panel",
    "photograph_panel",
    "inspect_panel",
    "submit_readings",
    "perform_maintenance",
})

# Bundled sub-requirements map: checking any internal capability succeeds if actor holds a parent permission
PERMISSION_REQUIREMENT_BUNDLES_V81 = {
    "manage_tr_paths": frozenset({"manage_tr_paths"}),
    "create_panel": frozenset({"create_panel", "add_panel"}),
    "edit_all_panels": frozenset({"edit_all_panels", "add_panel"}),
    "delete_panel": frozenset({"delete_panel"}),
    "create_inspection": frozenset({"create_inspection", "inspect_panel", "submit_readings"}),
    "edit_inspection": frozenset({"edit_inspection", "inspect_panel"}),
    "report_fault": frozenset({"report_fault"}),
    "add_note": frozenset({"add_note"}),
    # Internal sub-requirements automatically satisfied by their parent permissions:
    "add_panel": frozenset({"create_panel", "edit_all_panels", "add_panel"}),
    "photograph_panel": frozenset({
        "manage_tr_paths", "create_panel", "edit_all_panels",
        "create_inspection", "edit_inspection", "report_fault", "photograph_panel", "add_panel", "inspect_panel", "perform_maintenance",
    }),
    "inspect_panel": frozenset({"create_inspection", "edit_inspection", "inspect_panel"}),
    "submit_readings": frozenset({"create_inspection", "edit_inspection", "inspect_panel", "submit_readings"}),
    "perform_maintenance": frozenset({"create_inspection", "edit_all_panels", "perform_maintenance"}),
}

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
    transformers: frozenset[str] = frozenset()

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
    if action in TECHNICIAN_ALLOWED_PERMISSIONS:
        accepted = PERMISSION_REQUIREMENT_BUNDLES_V81.get(action, frozenset({action}))
        if set(actor.permissions or ()).intersection(accepted):
            return True, "allowed"
    return False, "permission_denied"


# === JADE_RBAC_TRANSFORMER_SCOPE_V4 ===
_orig_allows_panel_v4 = AccessScope.allows_panel
_orig_authorize_action_v4 = authorize_action


def _allows_panel_v4(
    self,
    *,
    panel_id: str | None = None,
    department: str | None = None,
    floor: str | None = None,
    hall: str | None = None,
    warehouse: str | None = None,
    transformer_number: str | int | None = None,
) -> bool:
    if self.all_factory:
        return True
    trs = getattr(self, "transformers", frozenset())
    has_other_dims = bool(
        self.departments or self.floors or self.halls or self.warehouses or self.panel_ids
    )
    if trs:
        tr_str = str(transformer_number).strip() if transformer_number is not None else ""
        tr_match = bool(tr_str and tr_str in trs)
        if not has_other_dims:
            return tr_match
        if tr_match:
            return True
    return _orig_allows_panel_v4(
        self,
        panel_id=panel_id,
        department=department,
        floor=floor,
        hall=hall,
        warehouse=warehouse,
    )


AccessScope.allows_panel = _allows_panel_v4


def authorize_action(
    actor: ActorContext,
    action: str,
    *,
    is_self_approval: bool = False,
    is_approved_record_edit: bool = False,
    target_panel: dict | None = None,
) -> tuple[bool, str]:
    if (
        target_panel is not None
        and getattr(actor, "status", None) == "active"
        and getattr(actor, "role", None) in VALID_ROLES
        and getattr(actor, "role", None) != "admin"
    ):
        allowed = actor.scope.allows_panel(
            panel_id=target_panel.get("panel_id"),
            department=target_panel.get("department"),
            floor=target_panel.get("floor"),
            hall=target_panel.get("hall"),
            warehouse=target_panel.get("warehouse"),
            transformer_number=target_panel.get("transformer_number"),
        )
        if not allowed:
            return (False, "outside_access_scope")
        return _orig_authorize_action_v4(
            actor,
            action,
            is_self_approval=is_self_approval,
            is_approved_record_edit=is_approved_record_edit,
            target_panel=None,
        )
    return _orig_authorize_action_v4(
        actor,
        action,
        is_self_approval=is_self_approval,
        is_approved_record_edit=is_approved_record_edit,
        target_panel=target_panel,
    )

