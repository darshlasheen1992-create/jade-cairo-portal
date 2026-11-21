import unittest

from app.security.totp import (
    PERIOD,
    TOTPError,
    _hotp,
    generate_totp,
    generate_totp_secret,
    verify_totp,
)


class TOTPTests(unittest.TestCase):
    # RFC 6238 SHA-1 test secret: "12345678901234567890"
    RFC_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"

    def test_rfc_6238_sha1_vectors(self):
        secret = b"12345678901234567890"
        vectors = {
            59: "94287082",
            1111111109: "07081804",
            1111111111: "14050471",
            1234567890: "89005924",
            2000000000: "69279037",
            20000000000: "65353130",
        }

        for timestamp, expected in vectors.items():
            with self.subTest(timestamp=timestamp):
                self.assertEqual(
                    _hotp(secret, timestamp // PERIOD, digits=8),
                    expected,
                )

    def test_hotp_rejects_boolean_counter_and_digits(self):
        secret = b"12345678901234567890"

        with self.assertRaises(TOTPError):
            _hotp(secret, True)

        with self.assertRaises(TOTPError):
            _hotp(secret, 1, digits=True)

    def test_generated_secret_is_valid_and_sufficiently_long(self):
        secret = generate_totp_secret()
        self.assertTrue(secret)
        self.assertEqual(len(secret), 32)
        self.assertTrue(secret.isascii())

    def test_generated_code_can_be_verified(self):
        timestamp = 1_700_000_000
        secret = self.RFC_SECRET
        token = generate_totp(secret, at=timestamp)

        self.assertEqual(
            verify_totp(secret, token, at=timestamp),
            timestamp // PERIOD,
        )

    def test_previous_step_is_accepted_inside_window(self):
        timestamp = 1_700_000_000
        secret = self.RFC_SECRET
        previous_step = timestamp // PERIOD - 1
        token = generate_totp(secret, at=previous_step * PERIOD)

        self.assertEqual(
            verify_totp(secret, token, at=timestamp, window=1),
            previous_step,
        )

    def test_future_step_is_accepted_inside_window(self):
        timestamp = 1_700_000_000
        secret = self.RFC_SECRET
        future_step = timestamp // PERIOD + 1
        token = generate_totp(secret, at=future_step * PERIOD)

        self.assertEqual(
            verify_totp(secret, token, at=timestamp, window=1),
            future_step,
        )

    def test_old_step_is_rejected_outside_window(self):
        timestamp = 1_700_000_000
        secret = self.RFC_SECRET
        old_step = timestamp // PERIOD - 2
        token = generate_totp(secret, at=old_step * PERIOD)

        self.assertIsNone(
            verify_totp(secret, token, at=timestamp, window=1)
        )

    def test_replay_of_same_step_is_rejected(self):
        timestamp = 1_700_000_000
        secret = self.RFC_SECRET
        step = timestamp // PERIOD
        token = generate_totp(secret, at=timestamp)

        self.assertIsNone(
            verify_totp(
                secret,
                token,
                at=timestamp,
                last_accepted_step=step,
            )
        )

    def test_older_step_than_last_accepted_is_rejected(self):
        timestamp = 1_700_000_000
        secret = self.RFC_SECRET
        old_step = timestamp // PERIOD - 1
        token = generate_totp(secret, at=old_step * PERIOD)

        self.assertIsNone(
            verify_totp(
                secret,
                token,
                at=timestamp,
                last_accepted_step=old_step,
            )
        )

    def test_invalid_tokens_are_rejected(self):
        for token in ("", "12345", "1234567", "１２３４５６", "12a456"):
            with self.subTest(token=token):
                self.assertIsNone(
                    verify_totp(self.RFC_SECRET, token, at=1_700_000_000)
                )

    def test_invalid_secret_is_rejected(self):
        with self.assertRaises(TOTPError):
            generate_totp("NOT-A-VALID-SECRET", at=1_700_000_000)

    def test_invalid_window_is_rejected(self):
        with self.assertRaises(TOTPError):
            verify_totp(
                self.RFC_SECRET,
                "123456",
                at=1_700_000_000,
                window=2,
            )

    def test_invalid_timestamp_is_rejected(self):
        with self.assertRaises(TOTPError):
            generate_totp(self.RFC_SECRET, at=float("nan"))


if __name__ == "__main__":
    unittest.main()
