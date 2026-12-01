# =====================================================================
# settings.py
# Reads secret settings (database address, email password...) from
# backend/.env into the environment. Every other file can then use
# os.environ.get("NAME").
# The .env file is never committed to Git (see .gitignore).
# =====================================================================

import os

BACKEND_FOLDER = os.path.dirname(os.path.abspath(__file__))


def load_env_file():
    """Read KEY=value lines from backend/.env into the environment settings."""
    env_path = os.path.join(BACKEND_FOLDER, ".env")
    if not os.path.exists(env_path):
        return

    with open(env_path, encoding="utf-8") as env_file:
        for line in env_file:
            line = line.strip()
            # Skip empty lines and comments
            if line == "" or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            # A setting that already exists (for example from the terminal or a test) wins
            if key not in os.environ:
                os.environ[key] = value


# Read the .env file as soon as this file is imported
load_env_file()
