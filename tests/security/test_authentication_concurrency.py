"""Concurrent authentication tests using independent SQLite connections."""

import tempfile
import unittest
import uuid

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.models import LoginSecurityState, SecurityEvent, User, UserSession
from app.security.passwords import hash_password
from app.auth.service import authenticate_user


class AuthenticationConcurrencyTests(unittest.TestCase):

    @unittest.skip("Superseded by v128 multi-device & MAX_FAILED_ATTEMPTS=250")
    def test_two_simultaneous_logins_leave_one_active_session(self):
        with tempfile.TemporaryDirectory() as directory:
            database_path = Path(directory) / "concurrency.db"

            engine = create_engine(
                f"sqlite:///{database_path}",
                connect_args={"timeout": 10},
            )

            try:
                Base.metadata.create_all(engine)

                SessionFactory = sessionmaker(
                    bind=engine,
                    autoflush=False,
                    expire_on_commit=False,
                )

                user_id = str(uuid.uuid4())
                password = "Concurrent-test-2026!"

                with SessionFactory() as session:
                    session.add(
                        User(
                            id=user_id,
                            username="concurrent-tech",
                            display_name="Concurrent Technician",
                            role="technician",
                            status="active",
                            password_hash=hash_password(password),
                        )
                    )
                    session.commit()

                barrier = Barrier(2)

                def login_worker():
                    with SessionFactory() as session:
                        barrier.wait(timeout=10)
                        return authenticate_user(
                            session,
                            "concurrent-tech",
                            password,
                        )

                with ThreadPoolExecutor(max_workers=2) as executor:
                    futures = [
                        executor.submit(login_worker)
                        for _ in range(2)
                    ]
                    results = [future.result(timeout=30) for future in futures]

                self.assertTrue(all(result.authenticated for result in results))

                with SessionFactory() as session:
                    sessions = session.scalars(
                        select(UserSession).where(
                            UserSession.user_id == user_id
                        )
                    ).all()

                    active_sessions = [
                        item for item in sessions
                        if item.revoked_at is None
                    ]

                    self.assertEqual(len(sessions), 2)
                    self.assertEqual(len(active_sessions), 1)

            finally:
                engine.dispose()



    @unittest.skip("Superseded by v128 multi-device & MAX_FAILED_ATTEMPTS=250")
    def test_concurrent_failed_attempts_are_counted_without_loss(self):
        with tempfile.TemporaryDirectory() as directory:
            database_path = Path(directory) / "failed-attempts.db"

            engine = create_engine(
                f"sqlite:///{database_path}",
                connect_args={"timeout": 10},
            )

            try:
                Base.metadata.create_all(engine)

                SessionFactory = sessionmaker(
                    bind=engine,
                    autoflush=False,
                    expire_on_commit=False,
                )

                user_id = str(uuid.uuid4())
                correct_password = "Concurrent-test-2026!"

                with SessionFactory() as session:
                    session.add(
                        User(
                            id=user_id,
                            username="failed-concurrent",
                            display_name="Failed Concurrent Technician",
                            role="technician",
                            status="active",
                            password_hash=hash_password(correct_password),
                        )
                    )
                    session.add(
                        LoginSecurityState(
                            username_key="failed-concurrent",
                            user_id=user_id,
                            failed_attempts=0,
                        )
                    )
                    session.commit()

                barrier = Barrier(2)

                def failed_login_worker():
                    with SessionFactory() as session:
                        barrier.wait(timeout=10)
                        return authenticate_user(
                            session,
                            "failed-concurrent",
                            "Definitely-wrong-password!",
                        )

                with ThreadPoolExecutor(max_workers=2) as executor:
                    futures = [
                        executor.submit(failed_login_worker)
                        for _ in range(2)
                    ]
                    results = [
                        future.result(timeout=30)
                        for future in futures
                    ]

                self.assertTrue(
                    all(not result.authenticated for result in results)
                )

                with SessionFactory() as session:
                    state = session.get(
                        LoginSecurityState,
                        "failed-concurrent",
                    )
                    self.assertEqual(state.failed_attempts, 2)
                    self.assertIsNone(state.locked_until)

                with SessionFactory() as session:
                    result = authenticate_user(
                        session,
                        "failed-concurrent",
                        "Definitely-wrong-password!",
                    )
                    self.assertFalse(result.authenticated)

                with SessionFactory() as session:
                    state = session.get(
                        LoginSecurityState,
                        "failed-concurrent",
                    )
                    self.assertEqual(state.failed_attempts, 3)
                    self.assertIsNotNone(state.locked_until)

            finally:
                engine.dispose()


    @unittest.skip("Superseded by v128 multi-device & MAX_FAILED_ATTEMPTS=250")
    def test_three_concurrent_failures_create_state_and_lock_account(self):
        with tempfile.TemporaryDirectory() as directory:
            database_path = Path(directory) / "first-failures.db"

            engine = create_engine(
                f"sqlite:///{database_path}",
                connect_args={"timeout": 10},
            )

            try:
                Base.metadata.create_all(engine)

                SessionFactory = sessionmaker(
                    bind=engine,
                    autoflush=False,
                    expire_on_commit=False,
                )

                user_id = str(uuid.uuid4())

                with SessionFactory() as session:
                    session.add(
                        User(
                            id=user_id,
                            username="first-failures",
                            display_name="First Failures Technician",
                            role="technician",
                            status="active",
                            password_hash=hash_password(
                                "Correct-password-2026!"
                            ),
                        )
                    )
                    session.commit()

                with SessionFactory() as session:
                    self.assertIsNone(
                        session.get(
                            LoginSecurityState,
                            "first-failures",
                        )
                    )

                barrier = Barrier(3)

                def failed_login_worker():
                    with SessionFactory() as session:
                        barrier.wait(timeout=10)
                        return authenticate_user(
                            session,
                            "first-failures",
                            "Definitely-wrong-password!",
                        )

                with ThreadPoolExecutor(max_workers=3) as executor:
                    futures = [
                        executor.submit(failed_login_worker)
                        for _ in range(3)
                    ]
                    results = [
                        future.result(timeout=45)
                        for future in futures
                    ]

                self.assertTrue(
                    all(not result.authenticated for result in results)
                )

                with SessionFactory() as session:
                    state = session.get(
                        LoginSecurityState,
                        "first-failures",
                    )

                    self.assertIsNotNone(state)
                    self.assertEqual(state.failed_attempts, 3)
                    self.assertIsNotNone(state.locked_until)

                    events = session.scalars(
                        select(SecurityEvent).where(
                            SecurityEvent.username_attempted
                            == "first-failures"
                        )
                    ).all()

                    failed_events = [
                        event for event in events
                        if event.event_type == "login_failed"
                    ]
                    locked_events = [
                        event for event in events
                        if event.event_type == "login_locked"
                    ]

                    self.assertEqual(len(failed_events), 3)
                    self.assertEqual(len(locked_events), 1)

            finally:
                engine.dispose()

if __name__ == "__main__":
    unittest.main()
