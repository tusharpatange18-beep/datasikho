# =====================================================================
# main.py
# The Datasikho server (FastAPI).
# It does two jobs:
#   1. API for accounts, saving progress and the leaderboard (/api/...)
#   2. Serves the website itself (the frontend folder)
#
# Run it from the backend folder:
#   .venv\Scripts\python -m uvicorn main:app --port 8000
# Then open http://localhost:8000
# Online it runs on Render (see render.yaml in the project folder).
# =====================================================================

import os
import re
import json
from datetime import date, datetime, timedelta, timezone

from fastapi import FastAPI, HTTPException, Request, Response, BackgroundTasks
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from database import BACKEND_FOLDER, DatabaseError, get_connection, create_tables, is_unique_violation
from security import hash_password, check_password, make_session_token, hash_token
from email_sender import send_email
from login_limits import (
    MAX_FAILS_PER_USERNAME,
    get_lock_minutes,
    count_recent_fails,
    record_failed_login,
    clear_failed_logins,
)
from progress_logic import (
    clean_progress,
    merge_progress,
    make_empty_progress,
    calculate_lesson_xp,
)

FRONTEND_FOLDER = os.path.join(BACKEND_FOLDER, "..", "frontend")
SESSION_COOKIE_NAME = "datasikho_session"
SESSION_DAYS = 30
LEADERBOARD_SIZE = 50

RESET_LINK_MINUTES = 60          # a reset link works for 1 hour
MAX_RESET_EMAILS_PER_HOUR = 3    # stop someone from flooding a student's inbox

# Usernames: 3 to 20 letters, numbers or underscores
USERNAME_PATTERN = re.compile(r"^[A-Za-z0-9_]{3,20}$")

# A simple email check: something@something.something (no spaces)
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

# Avatar colours students can pick (must match AVATARS in frontend/js/account.js)
ALLOWED_AVATARS = ["purple", "blue", "green", "orange", "pink", "teal", "red", "slate"]

app = FastAPI(title="Datasikho API")

# Make sure the tables exist before the first request
create_tables()


# ---------------------------------------------------------------------
# What the browser sends us
# ---------------------------------------------------------------------

class SignupRequest(BaseModel):
    username: str
    email: str
    password: str
    avatar: str = "purple"
    progress: dict = {}      # progress made as a guest, so it isn't lost


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


class ChangeEmailRequest(BaseModel):
    email: str
    password: str


class LoginRequest(BaseModel):
    username: str
    password: str
    progress: dict = {}


class ProgressRequest(BaseModel):
    progress: dict


# ---------------------------------------------------------------------
# Small helpers
# ---------------------------------------------------------------------

def now_utc():
    return datetime.now(timezone.utc)


def today_text():
    """Today's date as text, like "2026-12-01"."""
    return now_utc().strftime("%Y-%m-%d")


def days_ago_text(number_of_days):
    """The date number_of_days ago, as text."""
    return (now_utc() - timedelta(days=number_of_days)).strftime("%Y-%m-%d")


def check_new_password(password):
    """Stop with error 400 if a new password is too short or too long."""
    if len(password) < 6 or len(password) > 100:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")


def clean_email(email):
    """Lowercase and trim an email, and stop with error 400 if it doesn't look like one."""
    email = email.strip().lower()
    if len(email) > 254 or not EMAIL_PATTERN.match(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    return email


def get_ip_address(request):
    """The student's IP address (used for the login limits)."""
    if request.client is None:
        return "unknown"
    return request.client.host


def set_new_password(connection, user_id, new_password):
    """Save a new password and log the user out everywhere (all old sessions end)."""
    password_hash, password_salt = hash_password(new_password)
    connection.execute(
        "UPDATE users SET password_hash = %s, password_salt = %s WHERE id = %s",
        (password_hash, password_salt, user_id),
    )
    connection.execute("DELETE FROM sessions WHERE user_id = %s", (user_id,))


def site_uses_https(request):
    """True when the site is opened over HTTPS.

    Online (on Render), HTTPS is handled by Render in front of our server, so we also
    look at PUBLIC_SITE_URL. Then the login cookie is never sent over plain HTTP.
    """
    if request.url.scheme == "https":
        return True
    return os.environ.get("PUBLIC_SITE_URL", "").startswith("https://")


def start_session(connection, user_id, request, response):
    """Log the user in: save a new session and put its token in a cookie."""
    token = make_session_token()
    expires_at = now_utc() + timedelta(days=SESSION_DAYS)

    # Clean up old expired sessions while we're here
    connection.execute("DELETE FROM sessions WHERE expires_at < %s", (now_utc(),))
    connection.execute(
        "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (%s, %s, %s)",
        (hash_token(token), user_id, expires_at),
    )

    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=SESSION_DAYS * 24 * 60 * 60,
        httponly=True,                              # JavaScript can't read it (safer)
        samesite="lax",                             # not sent from other websites
        secure=site_uses_https(request),            # only sent over HTTPS when online
    )


def get_logged_in_user(connection, request):
    """Return the user row for this browser's cookie, or None if not logged in."""
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        return None

    user_row = connection.execute(
        """
        SELECT users.id, users.username, users.avatar, users.email
        FROM sessions JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = %s AND sessions.expires_at > %s
        """,
        (hash_token(token), now_utc()),
    ).fetchone()
    return user_row


def require_logged_in_user(connection, request):
    """Like get_logged_in_user, but stops with error 401 if not logged in."""
    user_row = get_logged_in_user(connection, request)
    if user_row is None:
        raise HTTPException(status_code=401, detail="Please log in first.")
    return user_row


def user_to_dict(user_row):
    return {
        "username": user_row["username"],
        "avatar": user_row["avatar"],
        "email": user_row["email"] or "",   # older accounts may have no email yet
    }


def load_saved_progress(connection, user_id):
    """The progress saved on the server (empty if there is none yet)."""
    row = connection.execute("SELECT data FROM progress WHERE user_id = %s", (user_id,)).fetchone()
    if row is None:
        return make_empty_progress()
    saved_data = row["data"]
    if isinstance(saved_data, str):
        saved_data = json.loads(saved_data)
    return clean_progress(saved_data)


def save_progress_for_user(connection, user_id, raw_incoming_progress):
    """Merge new progress into the saved progress, record new finished lessons,
    and work out the XP on the server. Returns the merged progress."""
    stored = load_saved_progress(connection, user_id)
    incoming = clean_progress(raw_incoming_progress)
    merged = merge_progress(stored, incoming)

    # Which finished lessons does the server already know about?
    known_rows = connection.execute(
        "SELECT lesson_id FROM lesson_completions WHERE user_id = %s", (user_id,)
    ).fetchall()
    known_lesson_ids = []
    for known_row in known_rows:
        known_lesson_ids.append(known_row["lesson_id"])

    # Record every finished lesson the server hasn't seen yet
    for lesson_id in merged["completed"]:
        if lesson_id in known_lesson_ids:
            continue

        completed_on = merged["completed"][lesson_id]["date"]
        # Dates in the future or missing become today
        if completed_on == "" or completed_on > today_text():
            completed_on = today_text()

        connection.execute(
            """
            INSERT INTO lesson_completions (user_id, lesson_id, xp_earned, completed_on)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (user_id, lesson_id) DO NOTHING
            """,
            (user_id, lesson_id, calculate_lesson_xp(lesson_id, merged), date.fromisoformat(completed_on)),
        )

    # The real XP is the sum of all finished lessons (the browser's number is ignored)
    xp_row = connection.execute(
        "SELECT COALESCE(SUM(xp_earned), 0) AS total FROM lesson_completions WHERE user_id = %s",
        (user_id,),
    ).fetchone()
    merged["xp"] = xp_row["total"]

    # Save the merged progress (insert, or update if it already exists)
    connection.execute(
        """
        INSERT INTO progress (user_id, data, updated_at) VALUES (%s, %s::jsonb, %s)
        ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
        """,
        (user_id, json.dumps(merged), now_utc()),
    )
    return merged


# ---------------------------------------------------------------------
# Account routes
# ---------------------------------------------------------------------

@app.post("/api/signup")
def signup(details: SignupRequest, request: Request, response: Response):
    username = details.username.strip()

    # Check the details
    if not USERNAME_PATTERN.match(username):
        raise HTTPException(status_code=400, detail="Username must be 3-20 letters, numbers or _ (no spaces).")
    email = clean_email(details.email)
    check_new_password(details.password)
    if details.avatar not in ALLOWED_AVATARS:
        raise HTTPException(status_code=400, detail="Please pick one of the colours.")

    connection = get_connection()
    try:
        # Is the username free? ("Asha" and "asha" count as the same name)
        existing_user = connection.execute("SELECT id FROM users WHERE LOWER(username) = LOWER(%s)", (username,)).fetchone()
        if existing_user is not None:
            raise HTTPException(status_code=409, detail="That username is taken. Try another one!")

        # Is the email free?
        existing_email = connection.execute("SELECT id FROM users WHERE email = %s", (email,)).fetchone()
        if existing_email is not None:
            raise HTTPException(status_code=409, detail="That email already has an account. Try logging in, or reset your password.")

        # Create the user with a hashed password
        password_hash, password_salt = hash_password(details.password)
        new_user_row = connection.execute(
            """
            INSERT INTO users (username, email, avatar, password_hash, password_salt, created_at)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id
            """,
            (username, email, details.avatar, password_hash, password_salt, now_utc()),
        ).fetchone()
        user_id = new_user_row["id"]

        # Keep the progress they made as a guest
        progress = save_progress_for_user(connection, user_id, details.progress)

        start_session(connection, user_id, request, response)
        connection.commit()
        return {"user": {"username": username, "avatar": details.avatar, "email": email}, "progress": progress}
    except DatabaseError as error:
        # Two people tried to take the same username or email at the same moment
        if is_unique_violation(error):
            raise HTTPException(status_code=409, detail="That username or email is already taken. Try another one!")
        raise
    finally:
        connection.close()


@app.post("/api/login")
def login(details: LoginRequest, request: Request, response: Response):
    username = details.username.strip()
    ip_address = get_ip_address(request)

    connection = get_connection()
    try:
        # 1. Too many wrong tries recently? Then don't even check the password.
        lock_minutes = get_lock_minutes(connection, username, ip_address)
        if lock_minutes > 0:
            raise HTTPException(
                status_code=429,
                detail="Too many wrong tries. Please wait " + str(lock_minutes) + " minute(s), or reset your password.",
            )

        user_row = connection.execute(
            "SELECT id, username, avatar, email, password_hash, password_salt FROM users WHERE LOWER(username) = LOWER(%s)",
            (username,),
        ).fetchone()

        # 2. Wrong username or password: remember it and say how many tries are left.
        #    Same message for both, so nobody learns which usernames exist.
        if user_row is None or not check_password(details.password, user_row["password_hash"], user_row["password_salt"]):
            record_failed_login(connection, username, ip_address)
            connection.commit()
            tries_left = MAX_FAILS_PER_USERNAME - count_recent_fails(connection, username)
            if tries_left <= 0:
                raise HTTPException(status_code=429, detail="Too many wrong tries. Please wait 15 minutes, or reset your password.")
            raise HTTPException(status_code=401, detail="Wrong username or password. " + str(tries_left) + " tries left.")

        # 3. Correct! Forget the earlier wrong tries.
        clear_failed_logins(connection, username)

        # Add any guest progress from this browser to the account
        progress = save_progress_for_user(connection, user_row["id"], details.progress)

        start_session(connection, user_row["id"], request, response)
        connection.commit()
        return {"user": user_to_dict(user_row), "progress": progress}
    finally:
        connection.close()


# ---------------------------------------------------------------------
# Forgot password / reset password / change password / change email
# ---------------------------------------------------------------------

@app.post("/api/forgot-password")
def forgot_password(details: ForgotPasswordRequest, request: Request, background_tasks: BackgroundTasks):
    """Email a reset link. Always gives the same answer, so nobody can find out
    which emails have accounts."""
    same_answer = {"message": "If an account uses that email, we've sent a reset link. Check your inbox (and spam folder)."}

    email = clean_email(details.email)

    connection = get_connection()
    try:
        user_row = connection.execute("SELECT id, username FROM users WHERE email = %s", (email,)).fetchone()
        if user_row is None:
            return same_answer

        # Not more than 3 reset emails per hour for one account
        one_hour_ago = (now_utc() - timedelta(hours=1))
        recent_count = connection.execute(
            "SELECT COUNT(*) AS total FROM password_resets WHERE user_id = %s AND created_at > %s",
            (user_row["id"], one_hour_ago),
        ).fetchone()["total"]
        if recent_count >= MAX_RESET_EMAILS_PER_HOUR:
            return same_answer

        # Make a one-time token. The database only gets its hash.
        token = make_session_token()
        connection.execute(
            "INSERT INTO password_resets (token_hash, user_id, created_at, expires_at) VALUES (%s, %s, %s, %s)",
            (
                hash_token(token),
                user_row["id"],
                now_utc(),
                (now_utc() + timedelta(minutes=RESET_LINK_MINUTES)),
            ),
        )
        connection.commit()
    finally:
        connection.close()

    # Build the link. PUBLIC_SITE_URL is used when the site is online, otherwise this server's address.
    site_url = os.environ.get("PUBLIC_SITE_URL", "") or str(request.base_url)
    if not site_url.endswith("/"):
        site_url = site_url + "/"
    reset_link = site_url + "#/reset-password/" + token

    email_body = (
        "Hi " + user_row["username"] + "!\n\n"
        + "Bitto heard you forgot your Datasikho password. No worries, it happens to the best coders.\n\n"
        + "Click this link to choose a new password:\n"
        + reset_link + "\n\n"
        + "The link works for " + str(RESET_LINK_MINUTES) + " minutes and can only be used once.\n"
        + "If you didn't ask for this, just ignore this email. Your password stays the same.\n\n"
        + "Happy coding!\nTeam Datasikho"
    )

    # Send the email after answering, so the answer is fast and takes the same time either way
    background_tasks.add_task(send_email, email, "Reset your Datasikho password", email_body)
    return same_answer


@app.post("/api/reset-password")
def reset_password(details: ResetPasswordRequest, request: Request, response: Response):
    """Set a new password using the token from the email, then log in."""
    check_new_password(details.new_password)

    connection = get_connection()
    try:
        reset_row = connection.execute(
            """
            SELECT password_resets.user_id, users.username
            FROM password_resets JOIN users ON users.id = password_resets.user_id
            WHERE password_resets.token_hash = %s AND password_resets.used = FALSE AND password_resets.expires_at > %s
            """,
            (hash_token(details.token), now_utc()),
        ).fetchone()

        if reset_row is None:
            raise HTTPException(status_code=400, detail="This reset link is not valid anymore (it may be used or older than 1 hour). Please ask for a new one.")

        user_id = reset_row["user_id"]

        # Save the new password, end all old sessions, and use up ALL reset links of this user
        set_new_password(connection, user_id, details.new_password)
        connection.execute("UPDATE password_resets SET used = TRUE WHERE user_id = %s", (user_id,))

        # The real owner is back, so remove the lock from wrong tries
        clear_failed_logins(connection, reset_row["username"])

        # Log in on this browser
        start_session(connection, user_id, request, response)
        connection.commit()

        user_row = connection.execute("SELECT username, avatar, email FROM users WHERE id = %s", (user_id,)).fetchone()
        return {"user": user_to_dict(user_row)}
    finally:
        connection.close()


@app.post("/api/change-password")
def change_password(details: ChangePasswordRequest, request: Request, response: Response):
    """Change the password while logged in (needs the current password)."""
    check_new_password(details.new_password)

    connection = get_connection()
    try:
        user_row = require_logged_in_user(connection, request)
        password_row = connection.execute(
            "SELECT password_hash, password_salt FROM users WHERE id = %s", (user_row["id"],)
        ).fetchone()

        if not check_password(details.current_password, password_row["password_hash"], password_row["password_salt"]):
            raise HTTPException(status_code=400, detail="Your current password is not right.")
        if details.current_password == details.new_password:
            raise HTTPException(status_code=400, detail="The new password must be different from the current one.")

        # New password, then log out other devices but stay logged in here
        set_new_password(connection, user_row["id"], details.new_password)
        start_session(connection, user_row["id"], request, response)
        connection.commit()
        return {"message": "Password changed! Other devices have been logged out."}
    finally:
        connection.close()


@app.put("/api/account/email")
def change_email(details: ChangeEmailRequest, request: Request):
    """Add or change the account's email (needs the password)."""
    email = clean_email(details.email)

    connection = get_connection()
    try:
        user_row = require_logged_in_user(connection, request)
        password_row = connection.execute(
            "SELECT password_hash, password_salt FROM users WHERE id = %s", (user_row["id"],)
        ).fetchone()

        if not check_password(details.password, password_row["password_hash"], password_row["password_salt"]):
            raise HTTPException(status_code=400, detail="Your password is not right.")

        # The email must not belong to someone else
        other_user = connection.execute(
            "SELECT id FROM users WHERE email = %s AND id != %s", (email, user_row["id"])
        ).fetchone()
        if other_user is not None:
            raise HTTPException(status_code=409, detail="That email is already used by another account.")

        connection.execute("UPDATE users SET email = %s WHERE id = %s", (email, user_row["id"]))
        connection.commit()
        return {"email": email}
    finally:
        connection.close()


@app.post("/api/logout")
def logout(request: Request, response: Response):
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if token:
        connection = get_connection()
        try:
            connection.execute("DELETE FROM sessions WHERE token_hash = %s", (hash_token(token),))
            connection.commit()
        finally:
            connection.close()
    response.delete_cookie(SESSION_COOKIE_NAME)
    return {"ok": True}


@app.get("/api/me")
def who_am_i(request: Request):
    """Who is logged in, and their saved progress."""
    connection = get_connection()
    try:
        user_row = require_logged_in_user(connection, request)
        progress = load_saved_progress(connection, user_row["id"])
        progress["xp"] = connection.execute(
            "SELECT COALESCE(SUM(xp_earned), 0) AS total FROM lesson_completions WHERE user_id = %s",
            (user_row["id"],),
        ).fetchone()["total"]
        return {"user": user_to_dict(user_row), "progress": progress}
    finally:
        connection.close()


@app.put("/api/progress")
def save_progress(details: ProgressRequest, request: Request):
    """Save the browser's progress (merged with what is already saved)."""
    connection = get_connection()
    try:
        user_row = require_logged_in_user(connection, request)
        progress = save_progress_for_user(connection, user_row["id"], details.progress)
        connection.commit()
        return {"progress": progress}
    finally:
        connection.close()


# ---------------------------------------------------------------------
# Leaderboard
# ---------------------------------------------------------------------

@app.get("/api/leaderboard")
def leaderboard(request: Request, period: str = "week"):
    """Top students by XP. period = "week" (last 7 days) or "all" (all time)."""
    if period == "week":
        start_date = date.fromisoformat(days_ago_text(6))   # today + the 6 days before = 7 days
    else:
        period = "all"
        start_date = date(1, 1, 1)                          # every date is after this

    connection = get_connection()
    try:
        rows = connection.execute(
            """
            SELECT users.username,
                   users.avatar,
                   SUM(CASE WHEN completions.completed_on >= %s THEN completions.xp_earned ELSE 0 END) AS period_xp,
                   SUM(completions.xp_earned) AS total_xp,
                   COUNT(completions.lesson_id) AS lessons_done
            FROM users
            JOIN lesson_completions AS completions ON completions.user_id = users.id
            GROUP BY users.id
            HAVING SUM(CASE WHEN completions.completed_on >= %s THEN completions.xp_earned ELSE 0 END) > 0
            ORDER BY period_xp DESC, lessons_done DESC, users.created_at ASC
            """,
            (start_date, start_date),
        ).fetchall()

        # Give each student a rank. Students with the same XP share a rank.
        entries = []
        previous_xp = None
        previous_rank = 0
        for position in range(len(rows)):
            row = rows[position]
            if row["period_xp"] == previous_xp:
                rank = previous_rank
            else:
                rank = position + 1
            previous_xp = row["period_xp"]
            previous_rank = rank

            entries.append({
                "rank": rank,
                "username": row["username"],
                "avatar": row["avatar"],
                "xp": row["period_xp"],
                "total_xp": row["total_xp"],
                "lessons_done": row["lessons_done"],
            })

        # Find the logged-in student's own entry (even if they are not in the top list)
        my_entry = None
        user_row = get_logged_in_user(connection, request)
        if user_row is not None:
            for entry in entries:
                if entry["username"] == user_row["username"]:
                    my_entry = entry

        return {
            "period": period,
            "entries": entries[:LEADERBOARD_SIZE],
            "my_entry": my_entry,
            "total_players": len(entries),
        }
    finally:
        connection.close()


# ---------------------------------------------------------------------
# Health check: Render calls this to see if the server is running.
# It doesn't touch the database, so it stays fast even while Neon is asleep.
# ---------------------------------------------------------------------

@app.get("/api/health")
def health():
    return {"status": "ok"}


# ---------------------------------------------------------------------
# The website itself (must come LAST, after all /api routes)
# ---------------------------------------------------------------------

app.mount("/", StaticFiles(directory=FRONTEND_FOLDER, html=True), name="frontend")
