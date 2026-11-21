import unittest

from argon2 import PasswordHasher, Type

from app.security.passwords import (
    hash_password,
    password_hash_needs_rehash,
    verify_password,
)


class PasswordServiceTests(unittest.TestCase):

    def test_hash_uses_argon2id(self):
        hashed = hash_password("Test-password-2026!")

        self.assertTrue(hashed.startswith("$argon2id$"))
        self.assertTrue(verify_password("Test-password-2026!", hashed))

    def test_same_password_produces_different_hashes(self):
        first = hash_password("Test-password-2026!")
        second = hash_password("Test-password-2026!")

        self.assertNotEqual(first, second)

    def test_correct_password_is_accepted(self):
        hashed = hash_password("Test-password-2026!")

        self.assertTrue(verify_password("Test-password-2026!", hashed))

    def test_wrong_password_is_rejected(self):
        hashed = hash_password("Test-password-2026!")

        self.assertFalse(verify_password("Wrong-password-2026!", hashed))

    def test_empty_password_is_rejected_when_hashing(self):
        with self.assertRaises(ValueError):
            hash_password("")

    def test_non_string_password_is_rejected_when_hashing(self):
        for value in (None, 123, b"password"):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    hash_password(value)

    def test_invalid_verification_inputs_are_rejected(self):
        invalid_inputs = (
            ("", "$argon2id$invalid"),
            (None, "$argon2id$invalid"),
            (123, "$argon2id$invalid"),
            ("password", ""),
            ("password", None),
            ("password", 123),
        )

        for password, encoded_hash in invalid_inputs:
            with self.subTest(password=password, encoded_hash=encoded_hash):
                self.assertFalse(
                    verify_password(password, encoded_hash)
                )

    def test_malformed_hash_is_rejected(self):
        self.assertFalse(
            verify_password("Some-password-2026!", "not-a-valid-hash")
        )

    def test_invalid_hash_needs_rehash(self):
        self.assertTrue(password_hash_needs_rehash("not-a-valid-hash"))
        self.assertTrue(password_hash_needs_rehash(""))
        self.assertTrue(password_hash_needs_rehash(None))

    def test_current_hash_does_not_need_rehash(self):
        hashed = hash_password("Test-password-2026!")

        self.assertFalse(password_hash_needs_rehash(hashed))

    def test_old_hash_needs_rehash(self):
        old_hasher = PasswordHasher(
            time_cost=2,
            memory_cost=32768,
            parallelism=2,
            hash_len=32,
            salt_len=16,
            type=Type.ID,
        )
        old_hash = old_hasher.hash("Test-password-2026!")

        self.assertTrue(password_hash_needs_rehash(old_hash))


if __name__ == "__main__":
    unittest.main()
