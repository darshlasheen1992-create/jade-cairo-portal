import unittest
import uuid
from datetime import datetime, timezone

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.exc import IntegrityError

from app.database import Base
from app.models import AdminSecuritySettings, User
from app.security.totp_store import accept_totp_step


class TOTPStoreTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(
            bind=self.engine,
            autoflush=False,
            expire_on_commit=False,
        )
        self.account_id = str(uuid.uuid4())

        with self.Session() as session:
            session.add(
                User(
                    id=self.account_id,
                    username="totp-admin-test",
                    display_name="TOTP Test Admin",
                    role="admin",
                    status="active",
                    password_hash="test-only-hash",
                )
            )
            session.add(
                AdminSecuritySettings(
                    user_id=self.account_id,
                    role="admin",
                    pin_hash="test-only-pin-hash",
                    totp_secret_encrypted="test-only-encrypted-secret",
                    totp_enabled_at=datetime.now(timezone.utc),
                    totp_last_accepted_step=None,
                )
            )
            session.commit()

    def tearDown(self):
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def get_last_step(self, session):
        return session.scalar(
            select(AdminSecuritySettings.totp_last_accepted_step).where(
                AdminSecuritySettings.user_id == self.account_id
            )
        )

    def test_first_step_is_accepted(self):
        with self.Session() as session:
            self.assertTrue(
                accept_totp_step(session, self.account_id, 100)
            )
            session.commit()

        with self.Session() as session:
            self.assertEqual(self.get_last_step(session), 100)

    def test_rollback_does_not_persist_accepted_step(self):
        with self.Session() as session:
            self.assertTrue(
                accept_totp_step(session, self.account_id, 100)
            )
            session.rollback()

        with self.Session() as session:
            self.assertIsNone(self.get_last_step(session))
            self.assertTrue(
                accept_totp_step(session, self.account_id, 100)
            )
            session.commit()

        with self.Session() as session:
            self.assertEqual(self.get_last_step(session), 100)

    def test_same_step_cannot_be_accepted_twice(self):
        with self.Session() as session:
            self.assertTrue(
                accept_totp_step(session, self.account_id, 100)
            )
            session.commit()

        with self.Session() as session:
            self.assertFalse(
                accept_totp_step(session, self.account_id, 100)
            )
            session.rollback()

    def test_older_step_is_rejected(self):
        with self.Session() as session:
            self.assertTrue(
                accept_totp_step(session, self.account_id, 100)
            )
            session.commit()

        with self.Session() as session:
            self.assertFalse(
                accept_totp_step(session, self.account_id, 99)
            )
            session.rollback()

    def test_newer_step_is_accepted(self):
        with self.Session() as session:
            self.assertTrue(
                accept_totp_step(session, self.account_id, 100)
            )
            session.commit()

        with self.Session() as session:
            self.assertTrue(
                accept_totp_step(session, self.account_id, 101)
            )
            session.commit()

        with self.Session() as session:
            self.assertEqual(self.get_last_step(session), 101)

    def test_disabled_totp_is_rejected(self):
        with self.Session() as session:
            settings = session.get(AdminSecuritySettings, self.account_id)
            settings.totp_enabled_at = None
            session.commit()

        with self.Session() as session:
            self.assertFalse(
                accept_totp_step(session, self.account_id, 100)
            )
            session.rollback()

    def test_enabled_totp_requires_encrypted_secret(self):
        with self.Session() as session:
            settings = session.get(
                AdminSecuritySettings,
                self.account_id,
            )
            settings.totp_secret_encrypted = None

            with self.assertRaises(IntegrityError):
                session.commit()

            session.rollback()

        with self.Session() as session:
            settings = session.get(
                AdminSecuritySettings,
                self.account_id,
            )
            self.assertIsNotNone(settings.totp_secret_encrypted)
            self.assertIsNotNone(settings.totp_enabled_at)

    def test_missing_settings_are_rejected(self):
        with self.Session() as session:
            session.delete(
                session.get(AdminSecuritySettings, self.account_id)
            )
            session.commit()

        with self.Session() as session:
            self.assertFalse(
                accept_totp_step(session, self.account_id, 100)
            )
            session.rollback()

    def test_invalid_step_is_rejected(self):
        for value in (-1, True, 1.5, "100"):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    with self.Session() as session:
                        accept_totp_step(
                            session,
                            self.account_id,
                            value,
                        )

    def test_invalid_account_id_is_rejected(self):
        for value in ("", None, 123):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    with self.Session() as session:
                        accept_totp_step(session, value, 100)


if __name__ == "__main__":
    unittest.main()
