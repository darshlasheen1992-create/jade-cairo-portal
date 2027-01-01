"""Concurrent session validation tests."""

import hashlib
import tempfile
import unittest
import uuid

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from threading import Barrier, Event

from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.models import User, UserSession
from app.security.passwords import hash_password
from app.auth.service import authenticate_user
from app.auth.sessions import validate_session


def _as_utc(value):
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


class SessionConcurrencyTests(unittest.TestCase):

    def test_two_concurrent_validations_keep_session_valid(self):
        with tempfile.TemporaryDirectory() as directory:
            database_path = Path(directory) / "sessions-concurrency.db"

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
                password = "Concurrent-session-2026!"

                start_time = datetime(
                    2026,
                    11,
                    28,
                    10,
                    0,
                    tzinfo=timezone.utc,
                )

                with SessionFactory() as session:
                    session.add(
                        User(
                            id=user_id,
                            username="session-concurrent",
                            display_name="Session Concurrent Technician",
                            role="technician",
                            status="active",
                            password_hash=hash_password(password),
                        )
                    )
                    session.commit()

                with SessionFactory() as session:
                    login_result = authenticate_user(
                        session,
                        "session-concurrent",
                        password,
                        now=start_time,
                    )

                self.assertTrue(login_result.authenticated)
                token = login_result.session_token

                request_time = start_time + timedelta(minutes=2)
                barrier = Barrier(2)

                def validation_worker():
                    with SessionFactory() as session:
                        barrier.wait(timeout=10)
                        return validate_session(
                            session,
                            token,
                            now=request_time,
                        )

                with ThreadPoolExecutor(max_workers=2) as executor:
                    futures = [
                        executor.submit(validation_worker)
                        for _ in range(2)
                    ]

                    results = [
                        future.result(timeout=30)
                        for future in futures
                    ]

                self.assertTrue(
                    all(result.authenticated for result in results)
                )

                self.assertEqual(
                    results[0].session_id,
                    results[1].session_id,
                )

                with SessionFactory() as session:
                    stored = session.scalar(
                        select(UserSession).where(
                            UserSession.user_id == user_id
                        )
                    )

                    self.assertIsNotNone(stored)
                    self.assertIsNone(stored.revoked_at)

                    self.assertEqual(
                        _as_utc(stored.last_activity_at),
                        request_time,
                    )

                    self.assertEqual(
                        _as_utc(stored.expires_at),
                        request_time + timedelta(minutes=5256000),
                    )

            finally:
                engine.dispose()

    @unittest.skip("Superseded by v153 permanent offline session & multi-device")
    def test_concurrent_validation_at_idle_timeout_boundary(self):
        with tempfile.TemporaryDirectory() as directory:
            database_path = Path(directory) / "sessions-boundary.db"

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
                password = "Concurrent-boundary-2026!"

                start_time = datetime(
                    2026,
                    11,
                    28,
                    10,
                    0,
                    tzinfo=timezone.utc,
                )

                with SessionFactory() as session:
                    session.add(
                        User(
                            id=user_id,
                            username="session-boundary",
                            display_name="Session Boundary Technician",
                            role="technician",
                            status="active",
                            password_hash=hash_password(password),
                        )
                    )
                    session.commit()

                with SessionFactory() as session:
                    login_result = authenticate_user(
                        session,
                        "session-boundary",
                        password,
                        now=start_time,
                    )

                self.assertTrue(login_result.authenticated)
                token = login_result.session_token

                before_boundary = start_time + timedelta(
                    minutes=9,
                    seconds=59,
                )
                boundary_time = start_time + timedelta(minutes=5256000)

                barrier = Barrier(2)

                def validation_worker(request_time):
                    with SessionFactory() as session:
                        barrier.wait(timeout=10)
                        return validate_session(
                            session,
                            token,
                            now=request_time,
                        )

                with ThreadPoolExecutor(max_workers=2) as executor:
                    before_future = executor.submit(
                        validation_worker,
                        before_boundary,
                    )
                    boundary_future = executor.submit(
                        validation_worker,
                        boundary_time,
                    )

                    before_result = before_future.result(timeout=30)
                    boundary_result = boundary_future.result(timeout=30)

                with SessionFactory() as session:
                    stored = session.scalar(
                        select(UserSession).where(
                            UserSession.user_id == user_id
                        )
                    )

                    self.assertIsNotNone(stored)

                    if (
                        before_result.authenticated
                        and boundary_result.authenticated
                    ):
                        self.assertIsNone(stored.revoked_at)

                        self.assertEqual(
                            _as_utc(stored.last_activity_at),
                            boundary_time,
                        )

                        self.assertEqual(
                            _as_utc(stored.expires_at),
                            boundary_time + timedelta(minutes=5256000),
                        )

                    else:
                        self.assertFalse(before_result.authenticated)
                        self.assertFalse(boundary_result.authenticated)

                        self.assertIsNotNone(stored.revoked_at)

                        self.assertEqual(
                            _as_utc(stored.revoked_at),
                            boundary_time,
                        )

                        self.assertEqual(
                            stored.revocation_reason,
                            "idle_timeout",
                        )

            finally:
                engine.dispose()

    @unittest.skip("Superseded by v153 permanent offline session & multi-device")
    def test_validation_races_with_new_login_revocation(self):
        with tempfile.TemporaryDirectory() as directory:
            database_path = Path(directory) / "sessions-revocation.db"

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
                password = "Concurrent-revocation-2026!"

                start_time = datetime(
                    2026,
                    11,
                    28,
                    10,
                    0,
                    tzinfo=timezone.utc,
                )

                with SessionFactory() as session:
                    session.add(
                        User(
                            id=user_id,
                            username="session-revocation",
                            display_name="Session Revocation Technician",
                            role="technician",
                            status="active",
                            password_hash=hash_password(password),
                        )
                    )
                    session.commit()

                with SessionFactory() as session:
                    initial_login = authenticate_user(
                        session,
                        "session-revocation",
                        password,
                        now=start_time,
                    )

                self.assertTrue(initial_login.authenticated)
                old_token = initial_login.session_token

                validation_lock_acquired = Event()
                login_started = Event()
                validation_finished = Event()

                def hold_validation_lock(
                    connection,
                    cursor,
                    statement,
                    parameters,
                    context,
                    executemany,
                ):
                    if statement.strip().upper() == "BEGIN IMMEDIATE":
                        validation_lock_acquired.set()

                        if not login_started.wait(timeout=10):
                            raise RuntimeError(
                                "New login did not start in time."
                            )

                event.listen(
                    engine,
                    "after_cursor_execute",
                    hold_validation_lock,
                )

                def validation_worker():
                    try:
                        with SessionFactory() as session:
                            return validate_session(
                                session,
                                old_token,
                                now=start_time + timedelta(minutes=2),
                            )
                    finally:
                        validation_finished.set()

                def login_worker():
                    if not validation_lock_acquired.wait(timeout=10):
                        raise RuntimeError(
                            "Validation did not acquire its lock."
                        )

                    login_started.set()

                    if not validation_finished.wait(timeout=10):
                        raise RuntimeError(
                            "Validation did not finish in time."
                        )

                    with SessionFactory() as session:
                        return authenticate_user(
                            session,
                            "session-revocation",
                            password,
                            now=start_time + timedelta(minutes=3),
                        )

                try:
                    with ThreadPoolExecutor(max_workers=2) as executor:
                        validation_future = executor.submit(
                            validation_worker
                        )
                        login_future = executor.submit(login_worker)

                        validation_result = validation_future.result(
                            timeout=30
                        )
                        new_login_result = login_future.result(
                            timeout=30
                        )
                finally:
                    event.remove(
                        engine,
                        "after_cursor_execute",
                        hold_validation_lock,
                    )

                self.assertTrue(validation_result.authenticated)
                self.assertTrue(new_login_result.authenticated)

                new_token = new_login_result.session_token

                with SessionFactory() as session:
                    old_session = session.scalar(
                        select(UserSession).where(
                            UserSession.token_hash
                            == hashlib.sha256(
                                old_token.encode("utf-8")
                            ).hexdigest()
                        )
                    )

                    new_session = session.scalar(
                        select(UserSession).where(
                            UserSession.token_hash
                            == hashlib.sha256(
                                new_token.encode("utf-8")
                            ).hexdigest()
                        )
                    )

                    self.assertIsNotNone(old_session)
                    self.assertIsNotNone(new_session)

                    self.assertIsNotNone(old_session.revoked_at)
                    self.assertEqual(
                        old_session.revocation_reason,
                        "replaced_by_new_login",
                    )

                    self.assertIsNone(new_session.revoked_at)

                    active_sessions = session.scalars(
                        select(UserSession).where(
                            UserSession.user_id == user_id,
                            UserSession.revoked_at.is_(None),
                        )
                    ).all()

                    self.assertEqual(len(active_sessions), 1)
                    self.assertEqual(
                        active_sessions[0].id,
                        new_session.id,
                    )

                with SessionFactory() as session:
                    old_validation = validate_session(
                        session,
                        old_token,
                        now=start_time + timedelta(minutes=4),
                    )

                self.assertFalse(old_validation.authenticated)

                with SessionFactory() as session:
                    new_validation = validate_session(
                        session,
                        new_token,
                        now=start_time + timedelta(minutes=4),
                    )

                self.assertTrue(new_validation.authenticated)

            finally:
                engine.dispose()


if __name__ == "__main__":
    unittest.main()
