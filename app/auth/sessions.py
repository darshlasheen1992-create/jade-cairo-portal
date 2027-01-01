from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import hashlib

from sqlalchemy import select, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.auth.service import SESSION_IDLE_MINUTES
from app.models.accounts import User
from app.models.security import UserSession

_ACTIVITY_WRITE_INTERVAL_SECONDS = 60


@dataclass(frozen=True)
class SessionValidationResult:
    authenticated: bool
    user_id: str | None = None
    role: str | None = None
    must_change_password: bool = False
    session_id: str | None = None
    failure_reason: str | None = None


def _utc_now(value: datetime | None = None) -> datetime:
    current = value or datetime.now(timezone.utc)
    if current.tzinfo is None:
        return current.replace(tzinfo=timezone.utc)
    return current.astimezone(timezone.utc)


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _lock_session_validation(db_session: Session, token_hash: str) -> None:
    dialect = db_session.get_bind().dialect.name
    if dialect == "sqlite":
        db_session.connection().exec_driver_sql("BEGIN IMMEDIATE")
        return
    if dialect == "postgresql":
        db_session.execute(
            text("SELECT pg_advisory_xact_lock(hashtextextended(:token_hash, 0))"),
            {"token_hash": token_hash},
        )
        return
    raise RuntimeError(f"Unsupported database dialect: {dialect}")


def validate_session(
    db_session: Session,
    session_token: str,
    now: datetime | None = None,
) -> SessionValidationResult:
    if not isinstance(session_token, str):
        return SessionValidationResult(authenticated=False, failure_reason="missing_token")

    if not session_token or len(session_token) > 512:
        return SessionValidationResult(authenticated=False, failure_reason="invalid_format")

    token_hash = hashlib.sha256(session_token.encode("utf-8")).hexdigest()
    current_time = _utc_now(now)

    if db_session.in_transaction():
        db_session.rollback()

    statement = (
        select(UserSession, User)
        .join(User, User.id == UserSession.user_id)
        .where(UserSession.token_hash == token_hash)
    )
    result = db_session.execute(statement).first()

    if result is None:
        db_session.rollback()
        return SessionValidationResult(authenticated=False, failure_reason="unknown_token")

    user_session, user = result

    if user_session.revoked_at is not None:
        reason = user_session.revocation_reason or "revoked"
        db_session.rollback()
        return SessionValidationResult(authenticated=False, failure_reason=reason)

    if user.status != "active":
        try:
            user_session.revoked_at = current_time
            user_session.revocation_reason = "account_inactive"
            db_session.commit()
        except Exception:
            db_session.rollback()
        return SessionValidationResult(authenticated=False, failure_reason="account_inactive")

    # Continuous session: no 10-minute idle_timeout revocation!
    expires_at = _as_utc(user_session.expires_at)
    if SESSION_IDLE_MINUTES < 1440 and current_time >= expires_at:
        try:
            user_session.revoked_at = current_time
            user_session.revocation_reason = "expired"
            db_session.commit()
        except Exception:
            db_session.rollback()
        return SessionValidationResult(authenticated=False, failure_reason="expired")

    last_activity = _as_utc(user_session.last_activity_at)
    validation_result = SessionValidationResult(
        authenticated=True,
        user_id=user.id,
        role=user.role,
        must_change_password=bool(user.must_change_password),
        session_id=user_session.id,
        failure_reason=None,
    )

    elapsed_sec = (current_time - last_activity).total_seconds()
    if elapsed_sec >= _ACTIVITY_WRITE_INTERVAL_SECONDS or expires_at <= current_time + timedelta(days=30):
        try:
            new_last = max(last_activity, current_time)
            user_session.last_activity_at = new_last
            user_session.expires_at = max(
                expires_at,
                new_last + timedelta(minutes=SESSION_IDLE_MINUTES),
            )
            db_session.commit()
        except OperationalError:
            db_session.rollback()
        except Exception:
            db_session.rollback()
    else:
        db_session.rollback()

    return validation_result
