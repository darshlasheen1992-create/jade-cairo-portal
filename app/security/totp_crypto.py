"""Authenticated encryption for JADE CAIRO PANELS TOTP secrets."""

import base64
import os
import stat
from pathlib import Path

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM


KEY_FILE = (
    Path.home()
    / ".config"
    / "jade-cairo-panels"
    / "totp-encryption.key"
)

KEY_LENGTH = 32
NONCE_LENGTH = 12
FORMAT_PREFIX = "jcp1."
AAD_PREFIX = b"JADE_CAIRO_PANELS:TOTP:v1:"


class TOTPEncryptionError(Exception):
    """Raised when TOTP encryption or decryption cannot be performed."""


def _validate_account_id(account_id: str) -> bytes:
    if not isinstance(account_id, str):
        raise TOTPEncryptionError("Invalid account identifier")

    if not account_id or len(account_id) > 128 or "\x00" in account_id:
        raise TOTPEncryptionError("Invalid account identifier")

    try:
        return AAD_PREFIX + account_id.encode("utf-8")
    except UnicodeEncodeError as exc:
        raise TOTPEncryptionError("Invalid account identifier") from exc


def _load_key(key_file: Path = KEY_FILE) -> bytes:
    """Load an existing private 256-bit key; never create or replace it."""

    key_file = Path(key_file)

    directories = [key_file.parent]

    if key_file == KEY_FILE:
        directories.append(KEY_FILE.parent.parent)

    for directory in directories:
        try:
            info = directory.lstat()
        except OSError as exc:
            raise TOTPEncryptionError(
                "Encryption key directory is unavailable"
            ) from exc

        if not stat.S_ISDIR(info.st_mode):
            raise TOTPEncryptionError(
                "Encryption key directory must be a real directory"
            )

        if info.st_uid != os.getuid():
            raise TOTPEncryptionError(
                "Encryption key directory has an unexpected owner"
            )

        if stat.S_IMODE(info.st_mode) != 0o700:
            raise TOTPEncryptionError(
                "Encryption key directory permissions must be 700"
            )

    if key_file.is_symlink():
        raise TOTPEncryptionError("Encryption key must not be a symlink")

    try:
        fd = os.open(key_file, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0))
    except OSError as exc:
        raise TOTPEncryptionError(
            "Encryption key is unavailable or cannot be opened safely"
        ) from exc

    try:
        info = os.fstat(fd)

        if not stat.S_ISREG(info.st_mode):
            raise TOTPEncryptionError("Encryption key must be a regular file")

        if info.st_uid != os.getuid():
            raise TOTPEncryptionError("Encryption key has an unexpected owner")

        if info.st_nlink != 1:
            raise TOTPEncryptionError(
                "Encryption key must not have hard links"
            )

        if stat.S_IMODE(info.st_mode) != 0o600:
            raise TOTPEncryptionError("Encryption key permissions must be 600")

        key_buffer = bytearray()
        while len(key_buffer) < KEY_LENGTH + 1:
            chunk = os.read(fd, KEY_LENGTH + 1 - len(key_buffer))
            if not chunk:
                break
            key_buffer.extend(chunk)

        key = bytes(key_buffer)

        if len(key) != KEY_LENGTH:
            raise TOTPEncryptionError("Encryption key must be exactly 32 bytes")

        return key
    finally:
        os.close(fd)


def encrypt_totp_secret(
    account_id: str,
    secret: str,
    *,
    key_file: Path = KEY_FILE,
) -> str:
    """Encrypt a TOTP secret and return a versioned text envelope."""

    aad = _validate_account_id(account_id)

    if not isinstance(secret, str) or not secret:
        raise TOTPEncryptionError("TOTP secret must not be empty")

    try:
        plaintext = secret.encode("utf-8")
    except UnicodeEncodeError as exc:
        raise TOTPEncryptionError("Invalid TOTP secret") from exc

    key = _load_key(key_file)
    nonce = os.urandom(NONCE_LENGTH)

    encrypted = AESGCM(key).encrypt(nonce, plaintext, aad)
    envelope = nonce + encrypted

    encoded = base64.urlsafe_b64encode(envelope).decode("ascii")
    return FORMAT_PREFIX + encoded


def decrypt_totp_secret(
    account_id: str,
    encrypted_secret: str,
    *,
    key_file: Path = KEY_FILE,
) -> str:
    """Authenticate and decrypt a TOTP secret for its original account."""

    aad = _validate_account_id(account_id)

    if not isinstance(encrypted_secret, str):
        raise TOTPEncryptionError("Invalid encrypted TOTP value")

    if not encrypted_secret.startswith(FORMAT_PREFIX):
        raise TOTPEncryptionError("Unsupported encrypted TOTP format")

    encoded = encrypted_secret[len(FORMAT_PREFIX):]

    try:
        envelope = base64.b64decode(
            encoded.encode("ascii"),
            altchars=b"-_",
            validate=True,
        )
    except (ValueError, UnicodeEncodeError) as exc:
        raise TOTPEncryptionError("Malformed encrypted TOTP value") from exc

    if len(envelope) < NONCE_LENGTH + 16:
        raise TOTPEncryptionError("Encrypted TOTP value is too short")

    nonce = envelope[:NONCE_LENGTH]
    ciphertext = envelope[NONCE_LENGTH:]

    key = _load_key(key_file)

    try:
        plaintext = AESGCM(key).decrypt(nonce, ciphertext, aad)
        return plaintext.decode("utf-8")
    except (InvalidTag, UnicodeDecodeError) as exc:
        raise TOTPEncryptionError(
            "TOTP authentication failed; data or account may have changed"
        ) from exc
