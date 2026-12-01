"""Approval, change-request, and safe offline synchronization workflows."""
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Iterable

from app.models.panels import is_offline_access_valid
from app.security.permissions import ActorContext, authorize_action


@dataclass(frozen=True)
class SyncItemResult:
    item_id: str
    accepted: bool
    reason: str
    resulting_status: str | None = None


def approve_inspection_record(
    approver: ActorContext,
    *,
    record_id: str,
    submitted_by_user_id: str,
    current_status: str = "pending",
) -> tuple[bool, str, str]:
    """Approve a pending submission. Self-approval is strictly forbidden."""
    if not record_id:
        return False, "invalid_record", current_status

    is_self = approver.user_id == submitted_by_user_id
    allowed, reason = authorize_action(
        approver,
        "approve_submissions",
        is_self_approval=is_self,
    )
    if not allowed:
        return False, reason, current_status

    if current_status != "pending":
        return False, "record_not_pending", current_status

    return True, "approved", "approved"


def create_change_request_for_approved_record(
    requester: ActorContext,
    *,
    record_id: str,
    record_is_approved: bool,
    proposed_changes: dict,
) -> tuple[bool, str, dict | None]:
    """Create a formal change request instead of overwriting approved records."""
    if not record_is_approved:
        return False, "record_not_approved_yet", None

    if not proposed_changes:
        return False, "empty_proposed_changes", None

    allowed, reason = authorize_action(
        requester,
        "create_change_request_approval",
        is_approved_record_edit=True,
    )
    if not allowed:
        return False, reason, None

    return True, "change_request_created", {
        "target_record_id": record_id,
        "requested_by_user_id": requester.user_id,
        "status": "pending_admin_review",
        "changes": proposed_changes,
    }


def process_offline_sync_items(
    actor: ActorContext,
    *,
    last_server_sync_at: datetime | None,
    items: Iterable[dict],
    now: datetime | None = None,
) -> list[SyncItemResult]:
    """Process offline submissions without privilege escalation or overwriting approved data."""
    current_time = now or datetime.now(timezone.utc)
    if not is_offline_access_valid(last_server_sync_at, current_time):
        return [
            SyncItemResult(
                item_id=str(item.get("id", "unknown")),
                accepted=False,
                reason="offline_window_expired_24h",
            )
            for item in items
        ]

    results: list[SyncItemResult] = []
    for item in items:
        item_id = str(item.get("id", "unknown"))
        action = str(item.get("action", "inspect_panel"))
        target_panel = item.get("target_panel")

        # Never trust client-supplied approval_status or role escalation
        allowed, reason = authorize_action(
            actor,
            action,
            target_panel=target_panel if isinstance(target_panel, dict) else None,
        )
        if not allowed:
            results.append(SyncItemResult(item_id=item_id, accepted=False, reason=reason))
            continue

        status_after_sync = "approved" if actor.role == "admin" else "pending"
        results.append(
            SyncItemResult(
                item_id=item_id,
                accepted=True,
                reason="synced_to_server_state",
                resulting_status=status_after_sync,
            )
        )

    return results
