"""Atomic persistence of accepted Admin TOTP time steps."""

from sqlalchemy import or_, update
from sqlalchemy.orm import Session

from app.models.security import AdminSecuritySettings


def accept_totp_step(
    session: Session,
    account_id: str,
    accepted_step: int,
) -> bool:
    """
    Atomically accept a TOTP step once.

    The caller MUST commit the transaction before reporting success.
    On commit failure, the authentication operation must fail.

    Returns True only when exactly one enabled Admin settings row
    was updated. Does not commit or roll back the caller's transaction.
    """
    if (
        not isinstance(account_id, str)
        or not account_id
        or len(account_id) > 128
    ):
        raise ValueError("Invalid account identifier")

    if (
        isinstance(accepted_step, bool)
        or not isinstance(accepted_step, int)
        or accepted_step < 0
    ):
        raise ValueError("Invalid TOTP time step")

    statement = (
        update(AdminSecuritySettings)
        .where(
            AdminSecuritySettings.user_id == account_id,
            AdminSecuritySettings.role == "admin",
            AdminSecuritySettings.totp_enabled_at.is_not(None),
            AdminSecuritySettings.totp_secret_encrypted.is_not(None),
            or_(
                AdminSecuritySettings.totp_last_accepted_step.is_(None),
                AdminSecuritySettings.totp_last_accepted_step < accepted_step,
            ),
        )
        .values(totp_last_accepted_step=accepted_step)
        .execution_options(synchronize_session=False)
    )

    result = session.execute(statement)
    return result.rowcount == 1
