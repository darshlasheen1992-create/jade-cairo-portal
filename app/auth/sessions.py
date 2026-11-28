from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import hashlib

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.auth.service import SESSION_IDLE_MINUTES
from app.models.accounts import User
from app.models.security import UserSession


@dataclass(frozen=True)
class SessionValidationResult:
    authenticated: bool
    user_id: str | None = None
    role: str | None = None
    must_change_password: bool = False
    session_id: str | None = None


def _utc_now(value: datetime | None = None) -> datetime:
    current = value or datetime.now(timezone.utc)

    if current.tzinfo is None:
        return current.replace(tzinfo=timezone.utc)

    return current.astimezone(timezone.utc)


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def _lock_session_validation(
    db_session: Session,
    token_hash: str,
) -> None:
    if db_session.in_transaction():
        raise RuntimeError(
            "Session validation requires a fresh database session."
        )

    if db_session.new or db_session.dirty or db_session.deleted:
        raise RuntimeError(
            "Session validation does not allow pending database changes."
        )

    dialect = db_session.get_bind().dialect.name

    if dialect == "sqlite":
        db_session.connection().exec_driver_sql("BEGIN IMMEDIATE")
        return

    if dialect == "postgresql":
        db_session.execute(
            text(
                "SELECT pg_advisory_xact_lock("
                "hashtextextended(:token_hash, 0))"
            ),
            {"token_hash": token_hash},
        )
        return

    raise RuntimeError(
        f"Unsupported database dialect: {dialect}"
    )


def validate_session(
    db_session: Session,
    session_token: str,
    now: datetime | None = None,
) -> SessionValidationResult:
    if not isinstance(session_token, str):
        return SessionValidationResult(authenticated=False)

    if not session_token or len(session_token) > 512:
        return SessionValidationResult(authenticated=False)

    token_hash = hashlib.sha256(
        session_token.encode("utf-8")
    ).hexdigest()

    try:
        _lock_session_validation(db_session, token_hash)

        current_time = _utc_now(now)

        statement = (
            select(UserSession, User)
            .join(User, User.id == UserSession.user_id)
            .where(UserSession.token_hash == token_hash)
        )

        if db_session.get_bind().dialect.name == "postgresql":
            statement = statement.with_for_update()

        result = db_session.execute(statement).first()

        if result is None:
            db_session.rollback()
            return SessionValidationResult(authenticated=False)

        user_session, user = result

        if user_session.revoked_at is not None:
            db_session.rollback()
            return SessionValidationResult(authenticated=False)

        if user.status != "active":
            user_session.revoked_at = current_time
            user_session.revocation_reason = "account_inactive"
            db_session.commit()

            return SessionValidationResult(authenticated=False)

        last_activity = _as_utc(
            user_session.last_activity_at
        )

        expires_at = _as_utc(
            user_session.expires_at
        )

        idle_deadline = last_activity + timedelta(
            minutes=SESSION_IDLE_MINUTES
        )

        if (
            current_time >= expires_at
            or current_time >= idle_deadline
        ):
            user_session.revoked_at = current_time
            user_session.revocation_reason = "idle_timeout"
            db_session.commit()

            return SessionValidationResult(authenticated=False)

        new_last_activity = max(last_activity, current_time)
        new_expires_at = max(
            expires_at,
            new_last_activity + timedelta(
                minutes=SESSION_IDLE_MINUTES
            ),
        )

        user_session.last_activity_at = new_last_activity
        user_session.expires_at = new_expires_at

        validation_result = SessionValidationResult(
            authenticated=True,
            user_id=user.id,
            role=user.role,
            must_change_password=user.must_change_password,
            session_id=user_session.id,
        )

        db_session.commit()
        return validation_result

    except Exception:
        db_session.rollback()
        raise
