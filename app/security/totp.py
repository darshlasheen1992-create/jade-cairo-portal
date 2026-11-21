"""RFC 6238 TOTP implementation for JADE CAIRO PANELS."""

import base64
import hashlib
import hmac
import math
import secrets
import struct
import time


SECRET_BYTES = 20
DIGITS = 6
PERIOD = 30
DEFAULT_WINDOW = 1
MAX_WINDOW = 1


class TOTPError(ValueError):
    """Raised when TOTP input or configuration is invalid."""


def generate_totp_secret() -> str:
    """Generate a cryptographically secure Base32 TOTP secret."""
    raw_secret = secrets.token_bytes(SECRET_BYTES)
    return base64.b32encode(raw_secret).decode("ascii").rstrip("=")


def _decode_secret(secret: str) -> bytes:
    if not isinstance(secret, str) or not secret:
        raise TOTPError("Invalid TOTP secret")

    normalized = secret.upper()

    if any(char not in "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567" for char in normalized):
        raise TOTPError("Invalid Base32 TOTP secret")

    padded = normalized + "=" * ((8 - len(normalized) % 8) % 8)

    try:
        decoded = base64.b32decode(padded, casefold=False)
    except (ValueError, base64.binascii.Error) as exc:
        raise TOTPError("Invalid Base32 TOTP secret") from exc

    if len(decoded) < 16:
        raise TOTPError("TOTP secret is too short")

    return decoded


def _hotp(secret: bytes, counter: int, digits: int = DIGITS) -> str:
    """Calculate an HOTP value for a counter."""
    if (
        isinstance(counter, bool)
        or not isinstance(counter, int)
        or counter < 0
    ):
        raise TOTPError("Invalid TOTP counter")

    if (
        isinstance(digits, bool)
        or not isinstance(digits, int)
        or not 6 <= digits <= 8
    ):
        raise TOTPError("Invalid TOTP digit count")

    message = struct.pack(">Q", counter)
    digest = hmac.new(secret, message, hashlib.sha1).digest()

    offset = digest[-1] & 0x0F
    binary = struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF

    return str(binary % (10 ** digits)).zfill(digits)


def generate_totp(secret: str, *, at: float | None = None) -> str:
    """Generate the current six-digit TOTP value."""
    key = _decode_secret(secret)

    timestamp = time.time() if at is None else at
    if (
        isinstance(timestamp, bool)
        or not isinstance(timestamp, (int, float))
        or not math.isfinite(timestamp)
        or timestamp < 0
    ):
        raise TOTPError("Invalid timestamp")

    counter = int(timestamp // PERIOD)
    return _hotp(key, counter)


def verify_totp(
    secret: str,
    token: str,
    *,
    at: float | None = None,
    last_accepted_step: int | None = None,
    window: int = DEFAULT_WINDOW,
) -> int | None:
    """
    Verify a six-digit TOTP and return its matched time step.

    Returns None when invalid or already accepted.
    The caller must persist the returned step atomically to prevent
    concurrent replay.
    """
    key = _decode_secret(secret)

    if not isinstance(token, str) or len(token) != DIGITS:
        return None

    if not token.isascii() or not token.isdigit():
        return None

    if isinstance(window, bool) or not isinstance(window, int):
        raise TOTPError("Invalid verification window")

    if not 0 <= window <= MAX_WINDOW:
        raise TOTPError("Verification window is outside the allowed range")

    if last_accepted_step is not None:
        if (
            isinstance(last_accepted_step, bool)
            or not isinstance(last_accepted_step, int)
            or last_accepted_step < 0
        ):
            raise TOTPError("Invalid last accepted step")

    timestamp = time.time() if at is None else at
    if (
        isinstance(timestamp, bool)
        or not isinstance(timestamp, (int, float))
        or not math.isfinite(timestamp)
        or timestamp < 0
    ):
        raise TOTPError("Invalid timestamp")

    current_step = int(timestamp // PERIOD)

    # Prefer the current step, then the adjacent steps.
    candidates = [current_step]
    for distance in range(1, window + 1):
        candidates.extend((current_step - distance, current_step + distance))

    for step in candidates:
        if step < 0:
            continue

        if last_accepted_step is not None and step <= last_accepted_step:
            continue

        expected = _hotp(key, step)
        if hmac.compare_digest(expected, token):
            return step

    return None
