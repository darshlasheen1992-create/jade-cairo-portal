"""Database-level protection tests for the primary Admin account."""

import os
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from alembic import command
from alembic.config import Config


class PrimaryAdminProtectionTests(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.database_path = str(
            Path(self.temp_dir.name) / "primary_admin_test.db"
        )
        self.project_root = Path(__file__).resolve().parents[2]
        self.config = Config(str(self.project_root / "alembic.ini"))

        self.environment = patch.dict(
            os.environ,
            {
                "APP_ENV": "development",
                "DATABASE_URL": f"sqlite:///{self.database_path}",
            },
        )
        self.environment.start()

        self.admin_id = "00000000-0000-4000-8000-000000000001"
        self.technician_id = "00000000-0000-4000-8000-000000000002"

        try:
            command.upgrade(self.config, "head")
            self._insert_test_users()
        except Exception:
            self.environment.stop()
            self.temp_dir.cleanup()
            raise

    def tearDown(self):
        self.environment.stop()
        self.temp_dir.cleanup()

    def _connect(self):
        connection = sqlite3.connect(self.database_path)
        connection.execute("PRAGMA foreign_keys=ON")
        return connection

    def _insert_test_users(self):
        connection = self._connect()
        try:
            connection.executemany(
                """
                INSERT INTO users (
                    id, username, display_name, role, status, password_hash
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                [
                    (
                        self.admin_id,
                        "primary-admin",
                        "Primary Admin",
                        "admin",
                        "active",
                        "test-admin-hash",
                    ),
                    (
                        self.technician_id,
                        "test-technician",
                        "Test Technician",
                        "technician",
                        "active",
                        "test-technician-hash",
                    ),
                ],
            )
            connection.commit()
        finally:
            connection.close()

    def _assert_blocked(self, sql, parameters, message):
        connection = self._connect()
        try:
            with self.assertRaisesRegex(
                sqlite3.IntegrityError,
                message,
            ):
                connection.execute(sql, parameters)
        finally:
            connection.close()

    def test_admin_username_cannot_be_changed(self):
        self._assert_blocked(
            "UPDATE users SET username = ? WHERE id = ?",
            ("changed-admin", self.admin_id),
            "primary_admin_identity_immutable",
        )

    def test_admin_role_cannot_be_changed(self):
        self._assert_blocked(
            "UPDATE users SET role = ? WHERE id = ?",
            ("technician", self.admin_id),
            "primary_admin_identity_immutable",
        )


    def test_admin_can_be_suspended_and_reactivated(self):
        connection = self._connect()
        try:
            connection.execute(
                "UPDATE users SET status = ? WHERE id = ?",
                ("suspended", self.admin_id),
            )
            connection.commit()

            row = connection.execute(
                "SELECT status FROM users WHERE id = ?",
                (self.admin_id,),
            ).fetchone()
            self.assertEqual(row[0], "suspended")

            connection.execute(
                "UPDATE users SET status = ? WHERE id = ?",
                ("active", self.admin_id),
            )
            connection.commit()

            row = connection.execute(
                "SELECT status FROM users WHERE id = ?",
                (self.admin_id,),
            ).fetchone()
            self.assertEqual(row[0], "active")
        finally:
            connection.close()

    def test_admin_cannot_be_soft_deleted(self):
        self._assert_blocked(
            "UPDATE users SET status = ? WHERE id = ?",
            ("deleted", self.admin_id),
            "primary_admin_cannot_be_deleted",
        )
    def test_admin_id_cannot_be_changed(self):
        self._assert_blocked(
            "UPDATE users SET id = ? WHERE id = ?",
            (
                "00000000-0000-4000-8000-000000000099",
                self.admin_id,
            ),
            "primary_admin_identity_immutable",
        )

    def test_admin_cannot_be_deleted(self):
        self._assert_blocked(
            "DELETE FROM users WHERE id = ?",
            (self.admin_id,),
            "primary_admin_cannot_be_deleted",
        )

    def test_admin_password_and_display_name_can_be_updated(self):
        connection = self._connect()
        try:
            connection.execute(
                """
                UPDATE users
                SET password_hash = ?, display_name = ?
                WHERE id = ?
                """,
                ("new-test-hash", "Updated Admin", self.admin_id),
            )
            connection.commit()

            row = connection.execute(
                """
                SELECT password_hash, display_name
                FROM users WHERE id = ?
                """,
                (self.admin_id,),
            ).fetchone()

            self.assertEqual(row, ("new-test-hash", "Updated Admin"))
        finally:
            connection.close()

    def test_technician_can_be_updated_and_deleted(self):
        connection = self._connect()
        try:
            connection.execute(
                """
                UPDATE users
                SET username = ?, role = ?, status = ?
                WHERE id = ?
                """,
                (
                    "updated-visitor",
                    "visitor",
                    "suspended",
                    self.technician_id,
                ),
            )
            connection.commit()

            row = connection.execute(
                "SELECT username, role, status FROM users WHERE id = ?",
                (self.technician_id,),
            ).fetchone()
            self.assertEqual(
                row,
                ("updated-visitor", "visitor", "suspended"),
            )

            connection.execute(
                "DELETE FROM users WHERE id = ?",
                (self.technician_id,),
            )
            connection.commit()

            remaining = connection.execute(
                "SELECT id FROM users WHERE id = ?",
                (self.technician_id,),
            ).fetchone()
            self.assertIsNone(remaining)
        finally:
            connection.close()

    def test_downgrade_restores_original_admin_status_protection(self):
        command.downgrade(self.config, "b8c41e2d9f60")

        self._assert_blocked(
            "UPDATE users SET status = ? WHERE id = ?",
            ("suspended", self.admin_id),
            "primary_admin_identity_immutable",
        )

        self._assert_blocked(
            "DELETE FROM users WHERE id = ?",
            (self.admin_id,),
            "primary_admin_cannot_be_deleted",
        )

    def test_downgrade_removes_admin_protection_triggers(self):
        command.downgrade(self.config, "c053449c5cc7")

        connection = self._connect()
        try:
            triggers = {
                row[0]
                for row in connection.execute(
                    """
                    SELECT name
                    FROM sqlite_master
                    WHERE type = 'trigger'
                    """
                )
            }
            self.assertNotIn("protect_primary_admin_identity", triggers)
            self.assertNotIn("prevent_primary_admin_delete", triggers)

            connection.execute(
                "UPDATE users SET role = ?, status = ? WHERE id = ?",
                ("technician", "suspended", self.admin_id),
            )
            connection.commit()
        finally:
            connection.close()


if __name__ == "__main__":
    unittest.main()
