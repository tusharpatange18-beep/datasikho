# =====================================================================
# migrate_sqlite_to_postgres.py
# ONE-TIME script: copies accounts from the old SQLite file (datasikho.db)
# into the Neon PostgreSQL database.
#
# Copied: users (with their hashed passwords), progress and finished lessons.
# Not copied: login sessions (everyone just logs in again), old reset links
# and old wrong-login records (they expire anyway).
#
# Run it once from the backend folder:
#   .venv\Scripts\python migrate_sqlite_to_postgres.py
# It is safe to run again: accounts that already exist in Postgres are skipped.
# =====================================================================

import os
import json
import sqlite3
from datetime import date, datetime, timezone

from settings import BACKEND_FOLDER
from database import get_connection, create_tables

SQLITE_PATH = os.path.join(BACKEND_FOLDER, "datasikho.db")


def text_to_datetime(text):
    """Old SQLite times were saved as text like "2026-12-01T10:00:00+00:00"."""
    try:
        moment = datetime.fromisoformat(text)
    except (TypeError, ValueError):
        return datetime.now(timezone.utc)
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    return moment


def main():
    if not os.path.exists(SQLITE_PATH):
        print("No datasikho.db found. Nothing to copy.")
        return

    create_tables()

    old_database = sqlite3.connect(SQLITE_PATH)
    old_database.row_factory = sqlite3.Row
    new_database = get_connection()

    copied = 0
    skipped = 0

    for old_user in old_database.execute("SELECT * FROM users ORDER BY id").fetchall():
        username = old_user["username"]

        # Skip accounts that already exist in Postgres
        existing = new_database.execute(
            "SELECT id FROM users WHERE LOWER(username) = LOWER(%s)", (username,)
        ).fetchone()
        if existing is not None:
            print("skip (already exists):", username)
            skipped = skipped + 1
            continue

        # Old accounts may have no email or an old emoji avatar
        old_keys = old_user.keys()
        email = old_user["email"] if "email" in old_keys else None
        avatar = old_user["avatar"]
        if avatar not in ["purple", "blue", "green", "orange", "pink", "teal", "red", "slate"]:
            avatar = "purple"

        new_user = new_database.execute(
            """
            INSERT INTO users (username, email, avatar, password_hash, password_salt, created_at)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id
            """,
            (username, email, avatar, old_user["password_hash"], old_user["password_salt"], text_to_datetime(old_user["created_at"])),
        ).fetchone()
        new_user_id = new_user["id"]

        # Progress (JSON)
        progress_row = old_database.execute("SELECT data, updated_at FROM progress WHERE user_id = ?", (old_user["id"],)).fetchone()
        if progress_row is not None:
            new_database.execute(
                "INSERT INTO progress (user_id, data, updated_at) VALUES (%s, %s::jsonb, %s)",
                (new_user_id, progress_row["data"], text_to_datetime(progress_row["updated_at"])),
            )

        # Finished lessons (these decide the XP on the leaderboard)
        completion_rows = old_database.execute(
            "SELECT lesson_id, xp_earned, completed_on FROM lesson_completions WHERE user_id = ?", (old_user["id"],)
        ).fetchall()
        for completion in completion_rows:
            new_database.execute(
                """
                INSERT INTO lesson_completions (user_id, lesson_id, xp_earned, completed_on)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (user_id, lesson_id) DO NOTHING
                """,
                (new_user_id, completion["lesson_id"], completion["xp_earned"], date.fromisoformat(completion["completed_on"])),
            )

        print("copied:", username, "-", len(completion_rows), "finished lesson(s)")
        copied = copied + 1

    new_database.commit()
    new_database.close()
    old_database.close()
    print("Done.", copied, "account(s) copied,", skipped, "skipped.")
    print("You can keep datasikho.db as a backup, or delete it.")


if __name__ == "__main__":
    main()
