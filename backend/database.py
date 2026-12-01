# =====================================================================
# database.py
# Opens the SQLite database and creates the tables.
# SQLite is a database stored in one file (datasikho.db). It comes
# with Python, so nothing extra needs to be installed.
# =====================================================================

import os
import sqlite3

# The folder this file is in
BACKEND_FOLDER = os.path.dirname(os.path.abspath(__file__))


def get_database_path():
    """Where the database file is. Tests can change it with the DATASIKHO_DB setting."""
    default_path = os.path.join(BACKEND_FOLDER, "datasikho.db")
    return os.environ.get("DATASIKHO_DB", default_path)


def get_connection():
    """Open a connection to the database."""
    connection = sqlite3.connect(get_database_path())
    # Rows can be read like dictionaries: row["username"]
    connection.row_factory = sqlite3.Row
    # Make SQLite respect the REFERENCES rules between tables
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def create_tables():
    """Create all tables if they don't exist yet."""
    connection = get_connection()
    connection.executescript(
        """
        -- One row per student account
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE COLLATE NOCASE,
            avatar TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            password_salt TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        -- Logged-in browsers. We store a HASH of the token, never the token itself.
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at TEXT NOT NULL
        );

        -- The student's full progress (badges, hints, streak...) as JSON text
        CREATE TABLE IF NOT EXISTS progress (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            data TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        -- One row per finished lesson. The leaderboard adds up xp_earned from here.
        CREATE TABLE IF NOT EXISTS lesson_completions (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            lesson_id TEXT NOT NULL,
            xp_earned INTEGER NOT NULL,
            completed_on TEXT NOT NULL,
            PRIMARY KEY (user_id, lesson_id)
        );

        -- Password reset links sent by email. Again we store only a HASH of the token.
        CREATE TABLE IF NOT EXISTS password_resets (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            used INTEGER NOT NULL DEFAULT 0
        );

        -- Every wrong login. Used to block password guessing.
        CREATE TABLE IF NOT EXISTS failed_logins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            ip_address TEXT NOT NULL,
            attempted_at TEXT NOT NULL
        );
        """
    )

    # Older databases were made before the email column existed: add it now
    add_column_if_missing(connection, "users", "email", "TEXT")

    # No two accounts can use the same email (empty emails are allowed many times)
    connection.execute("CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users(email)")

    connection.commit()
    connection.close()


def add_column_if_missing(connection, table_name, column_name, column_type):
    """Add a column to an existing table, but only if it isn't there yet."""
    columns = connection.execute("PRAGMA table_info(" + table_name + ")").fetchall()
    for column in columns:
        if column["name"] == column_name:
            return
    connection.execute("ALTER TABLE " + table_name + " ADD COLUMN " + column_name + " " + column_type)
