"""Password authentication and server-side session creation."""

import hashlib
import secrets
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.models import (
    LoginSecurityState,
    SecurityEvent,
    User,
    UserSession,
)
from app.security.passwords import (
    hash_password,
    password_hash_needs_rehash,
    verify_password,
)


SESSION_IDLE_MINUTES = 5256000  # v128: continuous session (no 10-min offline/idle logout)
MAX_FAILED_ATTEMPTS = 250
LOCK_MINUTES = 5

# A process-local dummy hash reduces username timing differences.
_DUMMY_HASH = hash_password(secrets.token_urlsafe(32))


@dataclass(frozen=True)
class AuthenticationResult:
    authenticated: bool
    user_id: str | None = None
    role: str | None = None
    session_token: str | None = None
    must_change_password: bool = False


def _utc_now(value=None):
    """Return a timezone-aware UTC datetime."""
    value = value or datetime.now(timezone.utc)

    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def _as_utc(value):
    """Normalize datetimes returned by SQLite or PostgreSQL."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def _username_key(username):
    """Normalize a login name without silently trimming it."""
    if not isinstance(username, str):
        return None

    if not username or len(username) > 64:
        return None

    if username != username.strip():
        return None

    return username.lower()


def _record_failure(session, username_key, user_id, now):
    """Record a failed attempt and apply the temporary lock."""
    state = session.get(LoginSecurityState, username_key)

    if state is None:
        state = LoginSecurityState(
            username_key=username_key,
            user_id=user_id,
            failed_attempts=0,
        )
        session.add(state)
        session.flush()

    state.user_id = user_id

    if state.locked_until is not None:
        locked_until = _as_utc(state.locked_until)

        if now < locked_until:
            return

        state.locked_until = None
        state.failed_attempts = 0

    state.failed_attempts += 1

    session.add(
        SecurityEvent(
            id=str(uuid.uuid4()),
            user_id=user_id,
            username_attempted=username_key,
            event_type="login_failed",
            occurred_at=now,
            details={},
        )
    )

    if state.failed_attempts >= MAX_FAILED_ATTEMPTS:
        state.locked_until = now + timedelta(minutes=LOCK_MINUTES)

        session.add(
            SecurityEvent(
                id=str(uuid.uuid4()),
                user_id=user_id,
                username_attempted=username_key,
                event_type="login_locked",
                occurred_at=now,
                details={"duration_minutes": LOCK_MINUTES},
            )
        )


def _lock_authentication_attempt(
    session: Session,
    username_key: str,
):
    """Serialize authentication attempts within a database transaction."""
    if session.in_transaction():
        raise RuntimeError(
            "authenticate_user requires a fresh Session"
        )

    if session.new or session.dirty or session.deleted:
        raise RuntimeError(
            "authenticate_user cannot use a Session with pending changes"
        )

    connection = session.connection()
    dialect = connection.dialect.name

    if dialect == "sqlite":
        connection.exec_driver_sql("BEGIN IMMEDIATE")

    elif dialect == "postgresql":
        connection.execute(
            text(
                "SELECT pg_advisory_xact_lock("
                "hashtextextended(:username_key, 0)"
                ")"
            ),
            {"username_key": username_key},
        )

    else:
        raise RuntimeError(
            f"Unsupported authentication database: {dialect}"
        )


def authenticate_user(
    session: Session,
    username: str,
    password: str,
    now: datetime | None = None,
) -> AuthenticationResult:
    """Authenticate credentials and create one active session."""
    current_time = _utc_now(now)
    username_key = _username_key(username)

    if username_key is None:
        return AuthenticationResult(authenticated=False)

    try:
        _lock_authentication_attempt(session, username_key)

        user = session.scalar(
            select(User).where(
                func.lower(User.username) == username_key
            )
        )

        state = session.get(LoginSecurityState, username_key)

        if state is not None and state.locked_until is not None:
            if current_time < _as_utc(state.locked_until):
                verify_password(password, _DUMMY_HASH)
                session.rollback()
                return AuthenticationResult(authenticated=False)

            state.locked_until = None
            state.failed_attempts = 0

        encoded_hash = user.password_hash if user is not None else _DUMMY_HASH
        password_ok = verify_password(password, encoded_hash)

        account_active = user is not None and user.status == "active"

        if not password_ok or not account_active:
            _record_failure(
                session,
                username_key,
                user.id if user is not None else None,
                current_time,
            )
            session.commit()
            return AuthenticationResult(authenticated=False)

        if password_hash_needs_rehash(user.password_hash):
            user.password_hash = hash_password(password)

        if state is not None:
            state.failed_attempts = 0
            state.locked_until = None
            state.user_id = user.id

        # Revoke every previous unrevoked session, including expired ones.
        previous_sessions = session.scalars(
            select(UserSession).where(
                UserSession.user_id == user.id,
                UserSession.revoked_at.is_(None),
            )
        ).all()

        # v128: Allow multi-device login without kicking out active phones (prune only > 12)
        _sorted_prev = sorted(previous_sessions, key=lambda s: _as_utc(s.last_activity_at))
        for previous in (_sorted_prev[:-11] if len(_sorted_prev) > 11 else []):
            previous.revoked_at = current_time
            previous.revocation_reason = "session_limit_pruned"

        raw_token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(
            raw_token.encode("utf-8")
        ).hexdigest()

        new_session = UserSession(
            id=str(uuid.uuid4()),
            user_id=user.id,
            token_hash=token_hash,
            created_at=current_time,
            last_activity_at=current_time,
            expires_at=current_time + timedelta(
                minutes=SESSION_IDLE_MINUTES
            ),
        )

        session.add(new_session)
        session.commit()

        return AuthenticationResult(
            authenticated=True,
            user_id=user.id,
            role=user.role,
            session_token=raw_token,
            must_change_password=user.must_change_password,
        )

    except Exception:
        session.rollback()
        raise
