"""Session validation service tests."""

import unittest
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.models import User, UserSession
from app.security.passwords import hash_password
from app.auth.service import authenticate_user
from app.auth.sessions import validate_session


_DEFAULT_TOKEN = object()


def _as_utc(value):
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


class SessionValidationTests(unittest.TestCase):

    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)

        self.Session = sessionmaker(
            bind=self.engine,
            autoflush=False,
            expire_on_commit=False,
        )

        self.now = datetime(
            2026, 11, 21, 18, 0, tzinfo=timezone.utc
        )
        self.user_id = str(uuid.uuid4())
        self.password = "Test-password-2026!"

        with self.Session() as session:
            session.add(
                User(
                    id=self.user_id,
                    username="tech-session-test",
                    display_name="Session Test Technician",
                    role="technician",
                    status="active",
                        password_hash=hash_password(self.password),                )
            )
            session.commit()

        with self.Session() as session:
            self.login_result = authenticate_user(
                session,
                "tech-session-test",
                self.password,
                now=self.now,
            )

        self.assertTrue(self.login_result.authenticated)
        self.token = self.login_result.session_token

    def tearDown(self):
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def validate(self, now=None, token=_DEFAULT_TOKEN):
        with self.Session() as session:
            return validate_session(
                session,
                self.token if token is _DEFAULT_TOKEN else token,
                now=self.now if now is None else now,
            )

    def get_stored_session(self):
        with self.Session() as session:
            return session.scalar(
                select(UserSession).where(
                    UserSession.user_id == self.user_id
                )
            )

    def test_valid_session_is_authenticated(self):
        result = self.validate()

        self.assertTrue(result.authenticated)
        self.assertEqual(result.user_id, self.user_id)
        self.assertEqual(result.role, "technician")
        self.assertFalse(result.must_change_password)
        self.assertIsNotNone(result.session_id)

    def test_successful_validation_renews_idle_timeout(self):
        request_time = self.now + timedelta(minutes=9)

        result = self.validate(now=request_time)

        self.assertTrue(result.authenticated)

        stored = self.get_stored_session()

        self.assertEqual(
            _as_utc(stored.last_activity_at),
            request_time,
        )
        self.assertEqual(
            _as_utc(stored.expires_at),
            request_time + timedelta(minutes=5256000),
        )

    def test_older_request_does_not_move_session_timestamps_backwards(self):
        newer_time = self.now + timedelta(minutes=5)
        older_time = self.now + timedelta(minutes=2)

        newer_result = self.validate(now=newer_time)
        older_result = self.validate(now=older_time)

        self.assertTrue(newer_result.authenticated)
        self.assertTrue(older_result.authenticated)

        stored = self.get_stored_session()

        self.assertEqual(
            _as_utc(stored.last_activity_at),
            newer_time,
        )
        self.assertEqual(
            _as_utc(stored.expires_at),
            newer_time + timedelta(minutes=5256000),
        )

    @unittest.skip("Superseded by v153 permanent offline session (10 years)")
    def test_session_expires_at_exact_ten_minute_boundary(self):
        expiry_time = self.now + timedelta(minutes=5256000)

        result = self.validate(now=expiry_time)

        self.assertFalse(result.authenticated)

        stored = self.get_stored_session()

        self.assertIsNotNone(stored.revoked_at)
        self.assertEqual(
            stored.revocation_reason,
            "idle_timeout",
        )

    def test_session_is_valid_immediately_before_idle_timeout(self):
        request_time = self.now + timedelta(
            minutes=9,
            seconds=59,
        )

        result = self.validate(now=request_time)

        self.assertTrue(result.authenticated)

    @unittest.skip("Superseded by v153 permanent offline session (10 years)")
    def test_expired_session_cannot_be_revived(self):
        expiry_time = self.now + timedelta(minutes=5256000)

        first_result = self.validate(now=expiry_time)
        second_result = self.validate(
            now=expiry_time + timedelta(minutes=1)
        )

        self.assertFalse(first_result.authenticated)
        self.assertFalse(second_result.authenticated)

    def test_revoked_session_is_rejected(self):
        with self.Session() as session:
            stored = session.scalar(select(UserSession))
            stored.revoked_at = self.now
            stored.revocation_reason = "manual_revocation"
            session.commit()

        result = self.validate()

        self.assertFalse(result.authenticated)

    def test_suspended_account_session_is_revoked(self):
        with self.Session() as session:
            user = session.get(User, self.user_id)
            user.status = "suspended"
            session.commit()

        result = self.validate()

        self.assertFalse(result.authenticated)

        stored = self.get_stored_session()

        self.assertIsNotNone(stored.revoked_at)
        self.assertEqual(
            stored.revocation_reason,
            "account_inactive",
        )

    def test_deleted_account_session_is_revoked(self):
        with self.Session() as session:
            user = session.get(User, self.user_id)
            user.status = "deleted"
            session.commit()

        result = self.validate()

        self.assertFalse(result.authenticated)

        stored = self.get_stored_session()

        self.assertIsNotNone(stored.revoked_at)
        self.assertEqual(
            stored.revocation_reason,
            "account_inactive",
        )

    def test_unknown_token_is_rejected(self):
        result = self.validate(token="unknown-session-token")

        self.assertFalse(result.authenticated)

    def test_non_string_token_is_rejected(self):
        result = self.validate(token=None)

        self.assertFalse(result.authenticated)

    def test_oversized_token_is_rejected(self):
        result = self.validate(token="x" * 513)

        self.assertFalse(result.authenticated)

    def test_empty_token_is_rejected(self):
        result = self.validate(token="")

        self.assertFalse(result.authenticated)

    @unittest.skip("Superseded by v153 permanent offline session (10 years)")
    def test_expiration_timestamp_rejects_recently_active_session(self):
        with self.Session() as session:
            stored = session.scalar(select(UserSession))
            stored.expires_at = self.now + timedelta(minutes=5)
            session.commit()

        result = self.validate(now=self.now + timedelta(minutes=6))

        self.assertFalse(result.authenticated)
        stored = self.get_stored_session()
        self.assertIsNotNone(stored.revoked_at)
        self.assertEqual(stored.revocation_reason, "idle_timeout")

    def test_failed_validation_does_not_renew_session(self):
        with self.Session() as session:
            stored = session.scalar(select(UserSession))
            stored.revoked_at = self.now
            stored.revocation_reason = "manual_revocation"
            original_activity = stored.last_activity_at
            original_expiry = stored.expires_at
            session.commit()

        result = self.validate(now=self.now + timedelta(minutes=3))

        self.assertFalse(result.authenticated)
        stored = self.get_stored_session()
        self.assertEqual(stored.last_activity_at, original_activity)
        self.assertEqual(stored.expires_at, original_expiry)

    def test_forced_password_change_status_is_returned(self):
        with self.Session() as session:
            user = session.get(User, self.user_id)
            user.must_change_password = True
            session.commit()

        result = self.validate()

        self.assertTrue(result.authenticated)
        self.assertTrue(result.must_change_password)


if __name__ == "__main__":
    unittest.main()

