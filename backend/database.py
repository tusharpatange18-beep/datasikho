# =====================================================================
# database.py
# Connects to the PostgreSQL database (hosted on Neon) and creates the tables.
#
# The database address comes from DATABASE_URL in backend/.env, for example:
#   DATABASE_URL=postgresql://user:password@ep-xxx.aws.neon.tech/neondb?sslmode=require
#
# We use pg8000: a PostgreSQL driver written in pure Python, so Windows
# Smart App Control has no DLL files to block.
# =====================================================================

import os
import re
import ssl
from urllib.parse import urlparse, unquote

import pg8000.dbapi
from pg8000.dbapi import DatabaseError

from settings import BACKEND_FOLDER   # also loads backend/.env

# A schema is a separate "folder" of tables inside one database.
# Tests use their own schema so they never touch real student data.
SCHEMA_NAME_PATTERN = re.compile(r"^[a-z_][a-z0-9_]{0,50}$")


# ---------------------------------------------------------------------
# Small wrapper so rows can be read like dictionaries: row["username"]
# ---------------------------------------------------------------------

class QueryResult:
    """The result of one SQL query."""

    def __init__(self, cursor):
        self.cursor = cursor

    def get_column_names(self):
        column_names = []
        for column in self.cursor.description:
            column_names.append(column[0])
        return column_names

    def fetchone(self):
        """The next row as a dictionary, or None if there are no more rows."""
        row = self.cursor.fetchone()
        if row is None:
            return None
        return dict(zip(self.get_column_names(), row))

    def fetchall(self):
        """All rows as a list of dictionaries."""
        rows = []
        column_names = self.get_column_names()
        for row in self.cursor.fetchall():
            rows.append(dict(zip(column_names, row)))
        return rows


class DatabaseConnection:
    """An open connection to PostgreSQL."""

    def __init__(self, raw_connection):
        self.raw_connection = raw_connection

    def execute(self, sql, values=()):
        """Run one SQL statement. Use %s in the SQL for each value."""
        cursor = self.raw_connection.cursor()
        cursor.execute(sql, values)
        return QueryResult(cursor)

    def commit(self):
        self.raw_connection.commit()

    def close(self):
        self.raw_connection.close()


# ---------------------------------------------------------------------
# Connecting
# ---------------------------------------------------------------------

def get_schema_name():
    """The schema to use: "public" normally, or a test schema."""
    schema_name = os.environ.get("DATASIKHO_DB_SCHEMA", "public")
    if not SCHEMA_NAME_PATTERN.match(schema_name):
        raise ValueError("DATASIKHO_DB_SCHEMA may only contain lowercase letters, numbers and _")
    return schema_name


def get_connection():
    """Open a connection to the database."""
    database_url = os.environ.get("DATABASE_URL", "")
    if database_url == "":
        raise RuntimeError(
            "DATABASE_URL is not set. Copy your Neon connection string into backend/.env "
            "(see backend/.env.example)."
        )

    # Split postgresql://user:password@host:port/database into its parts
    address = urlparse(database_url)

    raw_connection = pg8000.dbapi.connect(
        user=unquote(address.username or ""),
        password=unquote(address.password or ""),
        host=address.hostname,
        port=address.port or 5432,
        database=address.path.lstrip("/"),
        # Neon only accepts encrypted connections. This also checks Neon's certificate.
        ssl_context=ssl.create_default_context(),
        timeout=30,
    )
    connection = DatabaseConnection(raw_connection)

    # Use the right schema (tables are looked up there)
    connection.execute("SET search_path TO " + get_schema_name())
    return connection


def is_unique_violation(error):
    """True if a database error means "this value already exists" (Postgres code 23505)."""
    if len(error.args) > 0 and isinstance(error.args[0], dict):
        return error.args[0].get("C") == "23505"
    return False


# ---------------------------------------------------------------------
# Creating the tables
# ---------------------------------------------------------------------

def create_tables():
    """Create the schema and all tables if they don't exist yet."""
    connection = get_connection()
    schema_name = get_schema_name()

    statements = [
        "CREATE SCHEMA IF NOT EXISTS " + schema_name,

        # One row per student account
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            username TEXT NOT NULL,
            email TEXT,
            avatar TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            password_salt TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL
        )
        """,
        # Usernames are unique without caring about capitals ("Asha" = "asha")
        "CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower ON users (LOWER(username))",
        # No two accounts can use the same email (emails are saved in lowercase)
        "CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users (email)",

        # Logged-in browsers. We store a HASH of the token, never the token itself.
        """
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at TIMESTAMPTZ NOT NULL
        )
        """,

        # The student's full progress (badges, hints, streak...) as JSON
        """
        CREATE TABLE IF NOT EXISTS progress (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            data JSONB NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL
        )
        """,

        # One row per finished lesson. The leaderboard adds up xp_earned from here.
        """
        CREATE TABLE IF NOT EXISTS lesson_completions (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            lesson_id TEXT NOT NULL,
            xp_earned INTEGER NOT NULL,
            completed_on DATE NOT NULL,
            PRIMARY KEY (user_id, lesson_id)
        )
        """,

        # Password reset links sent by email (only a HASH of the token is stored)
        """
        CREATE TABLE IF NOT EXISTS password_resets (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMPTZ NOT NULL,
            expires_at TIMESTAMPTZ NOT NULL,
            used BOOLEAN NOT NULL DEFAULT FALSE
        )
        """,

        # Every wrong login. Used to block password guessing.
        """
        CREATE TABLE IF NOT EXISTS failed_logins (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            username TEXT NOT NULL,
            ip_address TEXT NOT NULL,
            attempted_at TIMESTAMPTZ NOT NULL
        )
        """,
        # Makes "wrong tries in the last 15 minutes" fast
        "CREATE INDEX IF NOT EXISTS failed_logins_username ON failed_logins (username, attempted_at)",
        "CREATE INDEX IF NOT EXISTS failed_logins_ip ON failed_logins (ip_address, attempted_at)",
    ]

    for statement in statements:
        connection.execute(statement)

    connection.commit()
    connection.close()


def drop_schema(schema_name):
    """Delete a whole schema and its tables. Only used to clean up after tests."""
    if not SCHEMA_NAME_PATTERN.match(schema_name) or schema_name == "public":
        raise ValueError("Refusing to drop schema: " + schema_name)
    connection = get_connection()
    connection.execute("DROP SCHEMA IF EXISTS " + schema_name + " CASCADE")
    connection.commit()
    connection.close()
