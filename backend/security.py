# =====================================================================
# security.py
# Password hashing and login tokens.
# We never store real passwords. We store a "hash": a scrambled version
# that can't be turned back into the password.
# =====================================================================

import hmac
import hashlib
import secrets

# How many times the password is scrambled. More = slower for attackers.
PASSWORD_ITERATIONS = 200000


def hash_password(password, salt_hex=None):
    """Scramble a password. Returns (hash, salt) as hex text.

    The salt is random text mixed into the password, so two students with
    the same password still get different hashes.
    """
    if salt_hex is None:
        salt_hex = secrets.token_hex(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        bytes.fromhex(salt_hex),
        PASSWORD_ITERATIONS,
    )
    return password_hash.hex(), salt_hex


def check_password(password, saved_hash, saved_salt):
    """True if the password matches the saved hash."""
    new_hash, unused_salt = hash_password(password, saved_salt)
    # compare_digest compares safely (takes the same time whether right or wrong)
    return hmac.compare_digest(new_hash, saved_hash)


def make_session_token():
    """A long random token that is put in the browser's cookie after login."""
    return secrets.token_urlsafe(32)


def hash_token(token):
    """Hash a session token before saving it, so a leaked database can't log anyone in."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
