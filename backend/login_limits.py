# =====================================================================
# login_limits.py
# Stops people from guessing passwords.
#
# Rules:
#   - 5 wrong passwords for one username within 15 minutes
#       -> that username is locked for 15 minutes
#   - 20 wrong logins from one computer (IP address) within 15 minutes
#       -> that computer is blocked for 15 minutes (stops someone trying many usernames)
#   - A successful login or a password reset clears the username's wrong tries
# =====================================================================

import math
from datetime import datetime, timedelta, timezone

MAX_FAILS_PER_USERNAME = 5
MAX_FAILS_PER_IP = 20
LOCK_MINUTES = 15


def now_utc():
    return datetime.now(timezone.utc)


def minutes_until_unlocked(connection, column_name, value, max_fails):
    """How many minutes this username / IP is still locked (0 = not locked)."""
    window_start = (now_utc() - timedelta(minutes=LOCK_MINUTES)).isoformat()

    # Wrong logins inside the last 15 minutes, newest first
    rows = connection.execute(
        "SELECT attempted_at FROM failed_logins WHERE " + column_name + " = ? AND attempted_at > ? ORDER BY attempted_at DESC",
        (value, window_start),
    ).fetchall()

    if len(rows) < max_fails:
        return 0

    # The lock ends 15 minutes after the max_fails-th newest wrong try,
    # because that is when fewer than max_fails tries are left in the window.
    deciding_try = datetime.fromisoformat(rows[max_fails - 1]["attempted_at"])
    unlock_time = deciding_try + timedelta(minutes=LOCK_MINUTES)
    seconds_left = (unlock_time - now_utc()).total_seconds()
    return max(1, math.ceil(seconds_left / 60))


def get_lock_minutes(connection, username, ip_address):
    """Minutes the login is locked for this username or IP (0 = allowed)."""
    username_minutes = minutes_until_unlocked(connection, "username", username.lower(), MAX_FAILS_PER_USERNAME)
    ip_minutes = minutes_until_unlocked(connection, "ip_address", ip_address, MAX_FAILS_PER_IP)
    return max(username_minutes, ip_minutes)


def count_recent_fails(connection, username):
    """Wrong tries for this username in the last 15 minutes."""
    window_start = (now_utc() - timedelta(minutes=LOCK_MINUTES)).isoformat()
    row = connection.execute(
        "SELECT COUNT(*) AS total FROM failed_logins WHERE username = ? AND attempted_at > ?",
        (username.lower(), window_start),
    ).fetchone()
    return row["total"]


def record_failed_login(connection, username, ip_address):
    """Remember a wrong login. Also forget very old ones so the table stays small."""
    one_day_ago = (now_utc() - timedelta(days=1)).isoformat()
    connection.execute("DELETE FROM failed_logins WHERE attempted_at < ?", (one_day_ago,))
    connection.execute(
        "INSERT INTO failed_logins (username, ip_address, attempted_at) VALUES (?, ?, ?)",
        (username.lower(), ip_address, now_utc().isoformat()),
    )


def clear_failed_logins(connection, username):
    """Forget the wrong tries for a username (after a correct login or a reset)."""
    connection.execute("DELETE FROM failed_logins WHERE username = ?", (username.lower(),))
