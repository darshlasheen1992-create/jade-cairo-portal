"""Argon2id password hashing and verification."""

from argon2 import PasswordHasher, Type
from argon2.exceptions import (
    InvalidHashError,
    VerificationError,
    VerifyMismatchError,
)


PASSWORD_HASHER = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=4,
    hash_len=32,
    salt_len=16,
    type=Type.ID,
)


def hash_password(password: str) -> str:
    """Return an Argon2id hash for a non-empty password."""

    if not isinstance(password, str) or not password:
        raise ValueError("Password must be a non-empty string")

    return PASSWORD_HASHER.hash(password)


def verify_password(password: str, encoded_hash: str) -> bool:
    """Verify a password without exposing verification errors."""

    if (
        not isinstance(password, str)
        or not password
        or not isinstance(encoded_hash, str)
        or not encoded_hash
    ):
        return False

    try:
        return PASSWORD_HASHER.verify(encoded_hash, password)
    except (
        VerifyMismatchError,
        VerificationError,
        InvalidHashError,
    ):
        return False


def password_hash_needs_rehash(encoded_hash: str) -> bool:
    """Return whether a stored hash is invalid or uses outdated settings."""

    if not isinstance(encoded_hash, str) or not encoded_hash:
        return True

    try:
        return PASSWORD_HASHER.check_needs_rehash(encoded_hash)
    except (VerificationError, InvalidHashError):
        return True
