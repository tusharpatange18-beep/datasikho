# =====================================================================
# email_sender.py
# Sends emails (used for password reset links).
#
# The email settings come from backend/.env (see .env.example).
# If no SMTP_HOST is set, emails are NOT sent. Instead they are printed
# in the server window and saved to backend/outbox.log, so you can
# test everything on your own computer without an email account.
# =====================================================================

import os
import smtplib
from datetime import datetime
from email.message import EmailMessage

from database import BACKEND_FOLDER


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
            # A setting that already exists (for example from the terminal) wins
            if key not in os.environ:
                os.environ[key] = value


# Read the .env file once when the server starts
load_env_file()


def get_outbox_path():
    """Where emails are saved when no SMTP server is set up."""
    default_path = os.path.join(BACKEND_FOLDER, "outbox.log")
    return os.environ.get("DATASIKHO_OUTBOX", default_path)


def save_to_outbox(to_address, subject, body):
    """Development mode: print the email and save it to outbox.log."""
    text = (
        "===== EMAIL (not sent - no SMTP_HOST in .env) " + datetime.now().isoformat(timespec="seconds") + " =====\n"
        + "To: " + to_address + "\n"
        + "Subject: " + subject + "\n\n"
        + body + "\n\n"
    )
    # Save to the file first (the file supports emoji)
    with open(get_outbox_path(), "a", encoding="utf-8") as outbox_file:
        outbox_file.write(text)

    # Then show it in the server window. The Windows console can't show some
    # characters (like emoji), so those are replaced with "?" instead of crashing.
    try:
        print(text)
    except UnicodeEncodeError:
        print(text.encode("ascii", "replace").decode("ascii"))


def send_email(to_address, subject, body):
    """Send a plain-text email. Returns True if it worked."""
    smtp_host = os.environ.get("SMTP_HOST", "")

    # No email server set up: save it locally instead
    if smtp_host == "":
        save_to_outbox(to_address, subject, body)
        return True

    smtp_port = int(os.environ.get("SMTP_PORT", "587"))
    smtp_user = os.environ.get("SMTP_USER", "")
    smtp_password = os.environ.get("SMTP_PASSWORD", "")
    from_address = os.environ.get("SMTP_FROM", smtp_user)

    # Build the email
    message = EmailMessage()
    message["From"] = from_address
    message["To"] = to_address
    message["Subject"] = subject
    message.set_content(body)

    try:
        if smtp_port == 465:
            # Port 465 uses an encrypted connection from the start
            server = smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15)
        else:
            # Port 587 starts plain, then switches to encryption with STARTTLS
            server = smtplib.SMTP(smtp_host, smtp_port, timeout=15)
            server.starttls()

        if smtp_user != "":
            server.login(smtp_user, smtp_password)
        server.send_message(message)
        server.quit()
        return True
    except Exception as error:
        # Never crash the server because an email failed; just report it
        print("Could not send email to " + to_address + ": " + str(error))
        return False
