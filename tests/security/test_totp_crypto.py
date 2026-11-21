import base64
import os
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from app.security.totp_crypto import (
    FORMAT_PREFIX,
    NONCE_LENGTH,
    TOTPEncryptionError,
    decrypt_totp_secret,
    encrypt_totp_secret,
)


class TOTPEncryptionTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.key_dir = Path(self.temp_dir.name) / "keys"
        self.key_dir.mkdir(mode=0o700)
        os.chmod(self.key_dir, 0o700)

        self.key_file = self.key_dir / "test.key"
        self.key_file.write_bytes(os.urandom(32))
        os.chmod(self.key_file, 0o600)

    def tearDown(self):
        self.temp_dir.cleanup()

    def encrypt(self, account_id="admin-1", secret="JBSWY3DPEHPK3PXP"):
        return encrypt_totp_secret(
            account_id,
            secret,
            key_file=self.key_file,
        )

    def decrypt(self, encrypted, account_id="admin-1"):
        return decrypt_totp_secret(
            account_id,
            encrypted,
            key_file=self.key_file,
        )

    def test_encryption_round_trip(self):
        secret = "JBSWY3DPEHPK3PXP"
        encrypted = self.encrypt(secret=secret)

        self.assertTrue(encrypted.startswith(FORMAT_PREFIX))
        self.assertNotIn(secret, encrypted)
        self.assertEqual(self.decrypt(encrypted), secret)

    def test_same_secret_produces_different_ciphertexts(self):
        first = self.encrypt()
        second = self.encrypt()

        self.assertNotEqual(first, second)

    def test_ciphertext_is_bound_to_account_id(self):
        encrypted = self.encrypt()

        with self.assertRaises(TOTPEncryptionError):
            self.decrypt(encrypted, account_id="admin-2")

    def test_modified_ciphertext_is_rejected(self):
        encrypted = self.encrypt()
        encoded = encrypted[len(FORMAT_PREFIX):]
        envelope = bytearray(
            base64.urlsafe_b64decode(encoded.encode("ascii"))
        )
        envelope[NONCE_LENGTH] ^= 1

        modified = FORMAT_PREFIX + base64.urlsafe_b64encode(
            envelope
        ).decode("ascii")

        with self.assertRaises(TOTPEncryptionError):
            self.decrypt(modified)

    def test_missing_key_is_rejected(self):
        self.key_file.unlink()

        with self.assertRaises(TOTPEncryptionError):
            self.encrypt()

    def test_wrong_key_length_is_rejected(self):
        self.key_file.write_bytes(os.urandom(31))
        os.chmod(self.key_file, 0o600)

        with self.assertRaises(TOTPEncryptionError):
            self.encrypt()

    def test_insecure_key_permissions_are_rejected(self):
        os.chmod(self.key_file, 0o644)

        with self.assertRaises(TOTPEncryptionError):
            self.encrypt()

    def test_invalid_encrypted_format_is_rejected(self):
        with self.assertRaises(TOTPEncryptionError):
            self.decrypt("invalid-format")

    def test_invalid_account_id_is_rejected(self):
        with self.assertRaises(TOTPEncryptionError):
            self.encrypt(account_id="")

    def test_empty_secret_is_rejected(self):
        with self.assertRaises(TOTPEncryptionError):
            self.encrypt(secret="")


    def test_insecure_key_directory_permissions_are_rejected(self):
        os.chmod(self.key_dir, 0o755)

        with self.assertRaises(TOTPEncryptionError):
            self.encrypt()


    def test_key_with_multiple_hard_links_is_rejected(self):
        original_fstat = os.fstat

        def fake_fstat(fd):
            info = original_fstat(fd)
            return SimpleNamespace(
                st_mode=info.st_mode,
                st_uid=info.st_uid,
                st_nlink=2,
            )

        with patch(
            "app.security.totp_crypto.os.fstat",
            side_effect=fake_fstat,
        ):
            with self.assertRaises(TOTPEncryptionError):
                self.encrypt()

    def test_hard_link_key_is_rejected(self):
        linked_key = self.key_dir / "linked.key"

        try:
            os.link(self.key_file, linked_key)
        except (OSError, AttributeError) as exc:
            self.skipTest(f"Hard links are unavailable: {exc}")

        with self.assertRaises(TOTPEncryptionError):
            self.encrypt()

    def test_symlink_key_is_rejected(self):
        target = self.key_dir / "target.key"
        target.write_bytes(os.urandom(32))
        os.chmod(target, 0o600)

        self.key_file.unlink()
        self.key_file.symlink_to(target)

        with self.assertRaises(TOTPEncryptionError):
            self.encrypt()

    def test_truncated_encrypted_value_is_rejected(self):
        truncated = FORMAT_PREFIX + base64.urlsafe_b64encode(
            b"\\x00" * (NONCE_LENGTH + 15)
        ).decode("ascii")

        with self.assertRaises(TOTPEncryptionError):
            self.decrypt(truncated)


if __name__ == "__main__":
    unittest.main()
