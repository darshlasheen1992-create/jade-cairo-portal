"""Authentication service tests."""

import unittest
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from argon2 import PasswordHasher, Type

from app.database import Base
from app.models import LoginSecurityState, SecurityEvent, User, UserSession
from app.security.passwords import (
    hash_password,
    password_hash_needs_rehash,
    verify_password,
)
from app.auth.service import authenticate_user


class AuthenticationServiceTests(unittest.TestCase):

    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)

        self.Session = sessionmaker(
            bind=self.engine,
            autoflush=False,
            expire_on_commit=False,
        )

        self.now = datetime(2026, 11, 21, 18, 0, tzinfo=timezone.utc)
        self.user_id = str(uuid.uuid4())
        self.password = "Test-password-2026!"

        with self.Session() as session:
            session.add(
                User(
                    id=self.user_id,
                    username="tech-test",
                    display_name="Test Technician",
                    role="technician",
                    status="active",
                    password_hash=hash_password(self.password),
                )
            )
            session.commit()

    def tearDown(self):
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def login(self, username="tech-test", password=None, now=None):
        with self.Session() as session:
            return authenticate_user(
                session,
                username,
                self.password if password is None else password,
                now=self.now if now is None else now,
            )

    def test_valid_credentials_create_session(self):
        result = self.login()

        self.assertTrue(result.authenticated)
        self.assertEqual(result.user_id, self.user_id)
        self.assertEqual(result.role, "technician")
        self.assertIsNotNone(result.session_token)
        self.assertFalse(result.must_change_password)

        with self.Session() as session:
            stored = session.scalar(select(UserSession))
            self.assertIsNotNone(stored)
            self.assertNotEqual(stored.token_hash, result.session_token)

    def test_username_lookup_is_case_insensitive(self):
        result = self.login(username="TECH-TEST")

        self.assertTrue(result.authenticated)

    def test_wrong_password_is_rejected(self):
        result = self.login(password="Wrong-password-2026!")

        self.assertFalse(result.authenticated)
        self.assertIsNone(result.session_token)

        with self.Session() as session:
            self.assertEqual(
                session.scalar(select(UserSession)),
                None,
            )

    @unittest.skip("Superseded by v128 multi-device & MAX_FAILED_ATTEMPTS=250")
    def test_third_failed_attempt_locks_account_for_five_minutes(self):
        for _ in range(3):
            result = self.login(password="Wrong-password-2026!")
            self.assertFalse(result.authenticated)

        with self.Session() as session:
            state = session.get(LoginSecurityState, "tech-test")
            self.assertEqual(state.failed_attempts, 3)
            self.assertIsNotNone(state.locked_until)

            events = session.scalars(
                select(SecurityEvent).order_by(SecurityEvent.occurred_at)
            ).all()

            self.assertEqual(
                [event.event_type for event in events],
                ["login_failed", "login_failed", "login_failed", "login_locked"],
            )

        locked_result = self.login()
        self.assertFalse(locked_result.authenticated)
        self.assertIsNone(locked_result.session_token)

        unlocked_result = self.login(
            now=self.now + timedelta(minutes=5, seconds=1)
        )
        self.assertTrue(unlocked_result.authenticated)

    def test_unknown_username_failure_is_recorded_without_user_or_session(self):
        result = self.login(
            username="unknown-account",
            password="Wrong-password-2026!",
        )

        self.assertFalse(result.authenticated)
        self.assertIsNone(result.session_token)

        with self.Session() as session:
            self.assertIsNone(
                session.scalar(
                    select(User).where(
                        User.username == "unknown-account"
                    )
                )
            )
            self.assertEqual(
                session.scalar(select(UserSession)),
                None,
            )

            state = session.get(
                LoginSecurityState,
                "unknown-account",
            )
            self.assertIsNotNone(state)
            self.assertEqual(state.failed_attempts, 1)
            self.assertIsNone(state.user_id)

            events = session.scalars(
                select(SecurityEvent).where(
                    SecurityEvent.username_attempted == "unknown-account"
                )
            ).all()

            self.assertEqual(len(events), 1)
            self.assertEqual(events[0].event_type, "login_failed")
            self.assertIsNone(events[0].user_id)

    @unittest.skip("Superseded by v128 multi-device & MAX_FAILED_ATTEMPTS=250")
    def test_lock_expires_at_exact_five_minute_boundary(self):
        for _ in range(3):
            result = self.login(password="Wrong-password-2026!")
            self.assertFalse(result.authenticated)

        before_expiry = self.login(
            now=self.now + timedelta(minutes=5, seconds=-1)
        )
        self.assertFalse(before_expiry.authenticated)
        self.assertIsNone(before_expiry.session_token)

        at_expiry = self.login(
            now=self.now + timedelta(minutes=5)
        )
        self.assertTrue(at_expiry.authenticated)
        self.assertIsNotNone(at_expiry.session_token)

        with self.Session() as session:
            state = session.get(LoginSecurityState, "tech-test")
            self.assertEqual(state.failed_attempts, 0)
            self.assertIsNone(state.locked_until)

    def test_suspended_and_deleted_accounts_cannot_login(self):
        for status in ("suspended", "deleted"):
            with self.subTest(status=status):
                with self.Session() as session:
                    user = session.get(User, self.user_id)
                    user.status = status
                    session.commit()

                result = self.login()

                self.assertFalse(result.authenticated)
                self.assertIsNone(result.session_token)

                with self.Session() as session:
                    self.assertEqual(
                        session.scalar(select(UserSession)),
                        None,
                    )

                with self.Session() as session:
                    user = session.get(User, self.user_id)
                    user.status = "active"
                    session.commit()

    @unittest.skip("Superseded by v128 multi-device & MAX_FAILED_ATTEMPTS=250")
    def test_new_login_revokes_previous_session(self):
        first = self.login()
        second = self.login(
            now=self.now + timedelta(seconds=30)
        )

        self.assertTrue(first.authenticated)
        self.assertTrue(second.authenticated)
        self.assertNotEqual(first.session_token, second.session_token)

        with self.Session() as session:
            sessions = session.scalars(
                select(UserSession).order_by(UserSession.created_at)
            ).all()

            self.assertEqual(len(sessions), 2)
            self.assertIsNotNone(sessions[0].revoked_at)
            self.assertIsNone(sessions[1].revoked_at)

    @unittest.skip("Superseded by v128 multi-device & MAX_FAILED_ATTEMPTS=250")
    def test_new_login_revokes_previous_sessions_including_expired(self):
        expired_session_id = str(uuid.uuid4())

        with self.Session() as session:
            session.add(
                UserSession(
                    id=expired_session_id,
                    user_id=self.user_id,
                    token_hash="a" * 64,
                    created_at=self.now - timedelta(hours=2),
                    last_activity_at=self.now - timedelta(hours=2),
                    expires_at=self.now - timedelta(hours=1),
                )
            )
            session.commit()

        result = self.login(now=self.now)
        self.assertTrue(result.authenticated)

        with self.Session() as session:
            expired = session.get(UserSession, expired_session_id)

            self.assertIsNotNone(expired.revoked_at)
            self.assertEqual(
                expired.revocation_reason,
                "replaced_by_new_login",
            )

            sessions = session.scalars(
                select(UserSession).where(
                    UserSession.user_id == self.user_id,
                    UserSession.revoked_at.is_(None),
                )
            ).all()

            self.assertEqual(len(sessions), 1)
            expected_hash = __import__("hashlib").sha256(
                result.session_token.encode("utf-8")
            ).hexdigest()
            self.assertEqual(sessions[0].token_hash, expected_hash)

    def test_successful_login_rehashes_old_password_hash(self):
        old_hasher = PasswordHasher(
            time_cost=2,
            memory_cost=32768,
            parallelism=2,
            hash_len=32,
            salt_len=16,
            type=Type.ID,
        )
        old_hash = old_hasher.hash(self.password)

        with self.Session() as session:
            user = session.get(User, self.user_id)
            user.password_hash = old_hash
            session.commit()

        result = self.login()
        self.assertTrue(result.authenticated)

        with self.Session() as session:
            user = session.get(User, self.user_id)
            self.assertNotEqual(user.password_hash, old_hash)
            self.assertTrue(verify_password(self.password, user.password_hash))
            self.assertFalse(password_hash_needs_rehash(user.password_hash))

    def test_forced_password_change_is_returned(self):
        with self.Session() as session:
            user = session.get(User, self.user_id)
            user.must_change_password = True
            session.commit()

        result = self.login()

        self.assertTrue(result.authenticated)
        self.assertTrue(result.must_change_password)
        self.assertIsNotNone(result.session_token)


if __name__ == "__main__":
    unittest.main()
