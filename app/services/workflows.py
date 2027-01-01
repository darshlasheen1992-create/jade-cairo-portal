"""Approval, formal Change Request, and 24-hour offline sync workflows."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Iterable

from sqlalchemy.orm import Session

from app.models.operations_extended import (
    ChangeRequest,
    FaultReport,
    OperationalAuditLog,
    PreventiveMaintenanceRecord,
)
from app.models.panels import ElectricalPanel, InspectionRecord, is_offline_access_valid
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
    decision: str = "approved",
) -> tuple[bool, str, str]:
    """Validate approval/rejection authorization, blocking all self-approval."""
    if not record_id:
        return (False, "invalid_record", current_status)
    is_self = approver.user_id == submitted_by_user_id
    allowed, reason = authorize_action(approver, "approve_submissions", is_self_approval=is_self)
    if not allowed:
        return (False, reason, current_status)
    if current_status != "pending":
        return (False, "record_not_pending", current_status)
    target_decision = "rejected" if decision == "rejected" else "approved"
    return (True, target_decision, target_decision)


def create_change_request_for_approved_record(
    requester: ActorContext,
    *,
    record_id: str,
    record_is_approved: bool,
    proposed_changes: dict,
) -> tuple[bool, str, dict | None]:
    """Validate formal change request creation."""
    if not record_is_approved:
        return (False, "record_not_approved_yet", None)
    if not proposed_changes:
        return (False, "empty_proposed_changes", None)
    if requester.status != "active":
        return (False, "account_not_active", None)
    if requester.role not in ("admin", "technician"):
        return (False, "permission_denied", None)
    return (
        True,
        "change_request_created",
        {
            "target_record_id": record_id,
            "requested_by_user_id": requester.user_id,
            "status": "pending_admin_review",
            "changes": proposed_changes,
        },
    )


def submit_db_change_request(
    db_session: Session,
    actor: ActorContext,
    *,
    target_type: str,
    target_record_id: str,
    reason_text: str,
    proposed_changes: dict,
) -> tuple[bool, int, dict]:
    """Persist formal Change Request in DB for an approved record."""
    if actor.role not in ("admin", "technician") or actor.status != "active":
        return (False, 403, {"error": "permission_denied"})
    model_map = {
        "panel": ElectricalPanel,
        "inspection": InspectionRecord,
        "maintenance": PreventiveMaintenanceRecord,
        "fault": FaultReport,
    }
    model_cls = model_map.get(target_type)
    if model_cls is None or not reason_text.strip() or not isinstance(proposed_changes, dict) or not proposed_changes:
        return (False, 400, {"error": "invalid_change_request"})
    rec = db_session.get(model_cls, target_record_id)
    if rec is None:
        return (False, 404, {"error": "target_record_not_found"})
    if getattr(rec, "approval_status", "approved") != "approved":
        return (False, 400, {"error": "record_not_approved_yet"})

    cr = ChangeRequest(
        target_type=target_type,
        target_record_id=target_record_id,
        requested_by_user_id=actor.user_id,
        reason=reason_text.strip(),
        proposed_changes=proposed_changes,
        status="pending",
    )
    db_session.add(cr)
    db_session.commit()
    return (True, 201, {"id": cr.id, "status": cr.status, "target_type": cr.target_type, "target_record_id": cr.target_record_id})


def decide_db_submission(
    db_session: Session,
    approver: ActorContext,
    *,
    record_type: str,
    record_id: str,
    decision: str = "approved",
    note: str | None = None,
) -> tuple[bool, int, dict]:
    """Approve or reject a pending DB submission or formal Change Request."""
    now = datetime.now(timezone.utc)
    final_status = "rejected" if decision == "rejected" else "approved"

    if record_type == "change_request":
        cr = db_session.get(ChangeRequest, record_id)
        if cr is None:
            return (False, 404, {"error": "record_not_found"})
        ok, rsn, _ = approve_inspection_record(
            approver,
            record_id=cr.id,
            submitted_by_user_id=cr.requested_by_user_id,
            current_status=cr.status,
            decision=final_status,
        )
        if not ok:
            return (False, 403, {"error": rsn})
        cr.status = final_status
        cr.decided_by_user_id = approver.user_id
        cr.decision_note = note
        cr.decided_at = now
        if final_status == "approved":
            model_map = {
                "panel": ElectricalPanel,
                "inspection": InspectionRecord,
                "maintenance": PreventiveMaintenanceRecord,
                "fault": FaultReport,
            }
            target = db_session.get(model_map[cr.target_type], cr.target_record_id)
            if target is not None:
                blocked_fields = {"id", "panel_code", "qr_code_value", "created_at", "submitted_by_user_id"}
                for k, v in (cr.proposed_changes or {}).items():
                    if k not in blocked_fields and hasattr(target, k):
                        setattr(target, k, v)
        db_session.commit()
        return (True, 200, {"approved": final_status == "approved", "reason": final_status, "status": final_status})

    model_map = {
        "inspection": (InspectionRecord, "submitted_by_user_id"),
        "panel": (ElectricalPanel, "created_by_user_id"),
        "maintenance": (PreventiveMaintenanceRecord, "submitted_by_user_id"),
        "fault": (FaultReport, "reported_by_user_id"),
    }
    entry = model_map.get(record_type)
    if entry is None:
        return (False, 400, {"error": "invalid_record_type"})
    cls, owner_attr = entry
    rec = db_session.get(cls, record_id)
    if rec is None:
        return (False, 404, {"error": "record_not_found"})
    owner_id = getattr(rec, owner_attr) or ""
    ok, rsn, st = approve_inspection_record(
        approver,
        record_id=rec.id,
        submitted_by_user_id=owner_id,
        current_status=rec.approval_status,
        decision=final_status,
    )
    if not ok:
        return (False, 403, {"error": rsn})
    rec.approval_status = st
    rec.approved_by_user_id = approver.user_id
    if hasattr(rec, "reviewed_at"):
        rec.reviewed_at = now
    if final_status == "rejected" and note and hasattr(rec, "rejection_reason"):
        rec.rejection_reason = note
    db_session.add(
        OperationalAuditLog(
            actor_user_id=approver.user_id,
            action=f"approval_{st}",
            entity_type=record_type,
            entity_id=rec.id,
            details={"note": note},
        )
    )
    db_session.commit()
    return (True, 200, {"approved": st == "approved", "reason": st, "status": st})


def process_offline_sync_items(
    actor: ActorContext,
    *,
    last_server_sync_at: datetime | None,
    items: Iterable[dict],
    now: datetime | None = None,
) -> list[SyncItemResult]:
    """Validate 24-hour offline queue items and enforce AccessScope & permissions."""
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
