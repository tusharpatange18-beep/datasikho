# =====================================================================
# test_api.py
# Tests for the Datasikho API.
# Run from the backend folder:   .venv\Scripts\python -m pytest -v
# =====================================================================

import os
import sys
import secrets
import tempfile

import pytest

# Let the tests import main.py from the backend folder
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

# The tests use the real Neon database (DATABASE_URL in backend/.env),
# but inside their OWN schema with a random name, which is deleted at the end.
# So real student data is never touched. (Set BEFORE importing main.)
TEST_SCHEMA = "test_" + secrets.token_hex(4)
os.environ["DATASIKHO_DB_SCHEMA"] = TEST_SCHEMA

# Emails go to a test outbox file, never to a real email server
TEST_FOLDER = tempfile.mkdtemp()
os.environ["DATASIKHO_OUTBOX"] = os.path.join(TEST_FOLDER, "outbox.log")
os.environ["SMTP_HOST"] = ""

import settings   # loads backend/.env
if os.environ.get("DATABASE_URL", "") == "":
    pytest.skip("DATABASE_URL is not set in backend/.env, so the API tests can't run.", allow_module_level=True)

from fastapi.testclient import TestClient
from main import app, days_ago_text
from progress_logic import LESSON_XP
from database import drop_schema


@pytest.fixture(scope="module", autouse=True)
def delete_test_schema_at_the_end():
    """After all tests in this file: delete the test schema and its tables."""
    yield
    drop_schema(TEST_SCHEMA)

counter = {"value": 0}


def new_username():
    """A different username for every test."""
    counter["value"] = counter["value"] + 1
    return "student_" + str(counter["value"])


def signup(client, username, password="secret123", progress=None, email=None):
    if email is None:
        email = username + "@example.com"
    body = {"username": username, "email": email, "password": password, "avatar": "orange", "progress": progress or {}}
    return client.post("/api/signup", json=body)


def finished(lesson_ids, no_help=True, date="2026-12-01"):
    """Build a progress object where these lessons are finished."""
    completed = {}
    for lesson_id in lesson_ids:
        completed[lesson_id] = {"date": date, "noHelp": no_help}
    return {"completed": completed}


# ---------------------------------------------------------------------

def test_lesson_xp_is_read_from_lessons_js():
    assert len(LESSON_XP) == 22
    assert LESSON_XP["py-1"] == 50
    assert LESSON_XP["dl-3"] == 150


def test_website_is_served():
    client = TestClient(app)
    response = client.get("/")
    assert response.status_code == 200
    assert "Datasikho" in response.text


def test_signup_logs_in_and_me_works():
    client = TestClient(app)
    username = new_username()
    response = signup(client, username)
    assert response.status_code == 200
    assert response.json()["user"] == {"username": username, "avatar": "orange", "email": username + "@example.com"}

    me = client.get("/api/me")
    assert me.status_code == 200
    assert me.json()["user"]["username"] == username


def test_signup_rejects_bad_details():
    client = TestClient(app)
    assert signup(client, "ab").status_code == 400                  # too short
    assert signup(client, "has space").status_code == 400           # space
    assert signup(client, new_username(), password="123").status_code == 400
    bad_avatar = client.post("/api/signup", json={"username": new_username(), "email": "a@b.com", "password": "secret123", "avatar": "rainbow"})
    assert bad_avatar.status_code == 400


def test_username_is_unique_ignoring_capitals():
    client = TestClient(app)
    username = new_username()
    assert signup(client, username).status_code == 200
    assert signup(TestClient(app), username.upper()).status_code == 409


def test_password_is_not_stored_as_plain_text():
    from database import get_connection
    client = TestClient(app)
    username = new_username()
    signup(client, username, password="mysecretpass")
    connection = get_connection()
    row = connection.execute("SELECT password_hash FROM users WHERE username = %s", (username,)).fetchone()
    connection.close()
    assert "mysecretpass" not in row["password_hash"]


def test_login_and_wrong_password_and_logout():
    username = new_username()
    signup(TestClient(app), username, password="rightpass")

    client = TestClient(app)
    assert client.post("/api/login", json={"username": username, "password": "wrongpass"}).status_code == 401
    assert client.post("/api/login", json={"username": "nobody_here", "password": "x"}).status_code == 401
    assert client.get("/api/me").status_code == 401

    assert client.post("/api/login", json={"username": username, "password": "rightpass"}).status_code == 200
    assert client.get("/api/me").status_code == 200

    client.post("/api/logout")
    assert client.get("/api/me").status_code == 401


def test_saving_progress_needs_login():
    client = TestClient(app)
    response = client.put("/api/progress", json={"progress": finished(["py-1"])})
    assert response.status_code == 401


def test_server_calculates_xp_and_ignores_fake_xp():
    client = TestClient(app)
    signup(client, new_username())

    fake = finished(["py-1", "py-2"])
    fake["xp"] = 999999
    fake["completed"]["not-a-lesson"] = {"date": "2026-12-01", "noHelp": True}

    response = client.put("/api/progress", json={"progress": fake})
    progress = response.json()["progress"]
    # py-1 (50) + py-2 (50) + 10 bonus each = 120
    assert progress["xp"] == 120
    assert "not-a-lesson" not in progress["completed"]


def test_solution_gives_half_xp():
    client = TestClient(app)
    signup(client, new_username())
    progress = finished(["py-1"], no_help=False)
    progress["solutionsSeen"] = {"py-1": True}
    response = client.put("/api/progress", json={"progress": progress})
    assert response.json()["progress"]["xp"] == 25


def test_xp_of_a_lesson_never_changes_after_it_is_recorded():
    client = TestClient(app)
    signup(client, new_username())
    client.put("/api/progress", json={"progress": finished(["py-1"])})            # 60 XP
    later = finished(["py-1"])
    later["solutionsSeen"] = {"py-1": True}                                      # peeked later
    response = client.put("/api/progress", json={"progress": later})
    assert response.json()["progress"]["xp"] == 60


def test_guest_progress_is_kept_on_signup_and_merged_on_login():
    username = new_username()
    first_browser = TestClient(app)
    response = signup(first_browser, username, progress=finished(["py-1"]))
    assert response.json()["progress"]["xp"] == 60

    # A second browser has guest progress for another lesson, then logs in
    second_browser = TestClient(app)
    response = second_browser.post(
        "/api/login",
        json={"username": username, "password": "secret123", "progress": finished(["py-2"])},
    )
    progress = response.json()["progress"]
    assert set(progress["completed"].keys()) == {"py-1", "py-2"}
    assert progress["xp"] == 120


def test_progress_is_never_lost_by_an_older_save():
    client = TestClient(app)
    signup(client, new_username())
    client.put("/api/progress", json={"progress": finished(["py-1", "py-2"])})
    response = client.put("/api/progress", json={"progress": finished(["py-1"])})
    assert set(response.json()["progress"]["completed"].keys()) == {"py-1", "py-2"}


def test_bad_progress_data_does_not_crash():
    client = TestClient(app)
    signup(client, new_username())
    weird = {"completed": "oops", "badges": [1, 2, {"x": 1}], "streakCount": "lots", "hintsUsed": None}
    response = client.put("/api/progress", json={"progress": weird})
    assert response.status_code == 200
    assert response.json()["progress"]["xp"] == 0


def test_leaderboard_ranks_and_my_entry():
    leader = new_username()
    runner_up = new_username()

    leader_client = TestClient(app)
    signup(leader_client, leader, progress=finished(["py-1", "py-2", "py-3"], date=days_ago_text(1)))
    runner_client = TestClient(app)
    signup(runner_client, runner_up, progress=finished(["py-1"], date=days_ago_text(0)))

    board = runner_client.get("/api/leaderboard?period=all").json()
    usernames = [entry["username"] for entry in board["entries"]]
    assert usernames.index(leader) < usernames.index(runner_up)
    assert board["my_entry"]["username"] == runner_up
    assert board["my_entry"]["xp"] == 60


def test_weekly_leaderboard_only_counts_last_7_days():
    username = new_username()
    client = TestClient(app)
    old_lessons = finished(["py-1"], date="2020-01-01")
    signup(client, username, progress=old_lessons)
    client.put("/api/progress", json={"progress": finished(["py-2"], date=days_ago_text(2))})

    week = client.get("/api/leaderboard?period=week").json()
    assert week["my_entry"]["xp"] == 60          # only py-2
    assert week["my_entry"]["total_xp"] == 120   # both lessons

    all_time = client.get("/api/leaderboard?period=all").json()
    assert all_time["my_entry"]["xp"] == 120


def test_same_xp_shares_a_rank():
    first = new_username()
    second = new_username()
    signup(TestClient(app), first, progress=finished(["np-1"], date=days_ago_text(0)))
    signup(TestClient(app), second, progress=finished(["np-1"], date=days_ago_text(0)))
    board = TestClient(app).get("/api/leaderboard?period=all").json()
    ranks = {}
    for entry in board["entries"]:
        ranks[entry["username"]] = entry["rank"]
    assert ranks[first] == ranks[second]


def test_future_dates_become_today():
    client = TestClient(app)
    signup(client, new_username(), progress=finished(["py-1"], date="2099-01-01"))
    week = client.get("/api/leaderboard?period=week").json()
    assert week["my_entry"]["xp"] == 60


# =====================================================================
# Email, login limits, password reset, change password, change email
# =====================================================================

import re
from datetime import datetime, timedelta, timezone
from database import get_connection, create_tables


def run_sql(sql, values=()):
    """Run SQL on the test database directly (to fake old times etc.)."""
    connection = get_connection()
    connection.execute(sql, values)
    connection.commit()
    connection.close()


def read_outbox():
    path = os.environ["DATASIKHO_OUTBOX"]
    if not os.path.exists(path):
        return ""
    with open(path, encoding="utf-8") as outbox_file:
        return outbox_file.read()


def last_reset_token():
    """The token from the newest reset link in the outbox."""
    tokens = re.findall(r"#/reset-password/([A-Za-z0-9_-]+)", read_outbox())
    return tokens[-1]


def login(client, username, password):
    return client.post("/api/login", json={"username": username, "password": password})


def test_signup_needs_a_valid_unique_email():
    assert signup(TestClient(app), new_username(), email="not-an-email").status_code == 400
    shared_email = "shared_" + new_username() + "@example.com"
    assert signup(TestClient(app), new_username(), email=shared_email).status_code == 200
    # Same email with capitals is still the same email
    response = signup(TestClient(app), new_username(), email=shared_email.upper())
    assert response.status_code == 409


def test_me_shows_the_email():
    client = TestClient(app)
    username = new_username()
    signup(client, username)
    assert client.get("/api/me").json()["user"]["email"] == username + "@example.com"


def test_wrong_logins_count_down_then_lock():
    username = new_username()
    signup(TestClient(app), username, password="rightpass")
    client = TestClient(app)

    # Tries left goes 4, 3, 2, 1, then locked
    for expected_left in [4, 3, 2, 1]:
        response = login(client, username, "wrong")
        assert response.status_code == 401
        assert str(expected_left) + " tries left" in response.json()["detail"]
    assert login(client, username, "wrong").status_code == 429

    # Locked even with the RIGHT password
    locked = login(client, username, "rightpass")
    assert locked.status_code == 429
    assert "wait" in locked.json()["detail"]

    # Pretend the wrong tries happened 20 minutes ago: unlocked again
    twenty_minutes_ago = datetime.now(timezone.utc) - timedelta(minutes=20)
    run_sql("UPDATE failed_logins SET attempted_at = %s WHERE username = %s", (twenty_minutes_ago, username.lower()))
    assert login(client, username, "rightpass").status_code == 200


def test_correct_login_resets_the_count():
    username = new_username()
    signup(TestClient(app), username, password="rightpass")
    client = TestClient(app)
    login(client, username, "wrong")
    login(client, username, "wrong")
    assert login(client, username, "rightpass").status_code == 200
    response = login(client, username, "wrong")
    assert "4 tries left" in response.json()["detail"]


def test_lock_on_one_username_does_not_block_others():
    locked_user = new_username()
    other_user = new_username()
    signup(TestClient(app), locked_user)
    signup(TestClient(app), other_user)
    client = TestClient(app)
    for attempt in range(5):
        login(client, locked_user, "wrong")
    assert login(client, locked_user, "secret123").status_code == 429
    assert login(client, other_user, "secret123").status_code == 200


def test_forgot_password_gives_same_answer_for_unknown_email():
    client = TestClient(app)
    known = new_username()
    signup(TestClient(app), known)
    answer_known = client.post("/api/forgot-password", json={"email": known + "@example.com"})
    answer_unknown = client.post("/api/forgot-password", json={"email": "nobody_at_all@example.com"})
    assert answer_known.status_code == 200 and answer_unknown.status_code == 200
    assert answer_known.json() == answer_unknown.json()
    assert "nobody_at_all@example.com" not in read_outbox()


def test_full_password_reset_flow():
    username = new_username()
    old_browser = TestClient(app)
    signup(old_browser, username, password="oldpassword")
    assert old_browser.get("/api/me").status_code == 200

    # Ask for the email (capitals in the email still work)
    TestClient(app).post("/api/forgot-password", json={"email": username.upper() + "@EXAMPLE.com"})
    assert "To: " + username + "@example.com" in read_outbox()
    token = last_reset_token()

    # The database never contains the raw token
    connection = get_connection()
    stored_hashes = [row["token_hash"] for row in connection.execute("SELECT token_hash FROM password_resets").fetchall()]
    connection.close()
    assert token not in stored_hashes

    # Use the link: a too-short password is refused, a good one works and logs in
    new_browser = TestClient(app)
    assert new_browser.post("/api/reset-password", json={"token": token, "new_password": "123"}).status_code == 400
    response = new_browser.post("/api/reset-password", json={"token": token, "new_password": "newpassword"})
    assert response.status_code == 200
    assert response.json()["user"]["username"] == username
    assert new_browser.get("/api/me").status_code == 200

    # The old browser was logged out, the old password is dead, the new one works
    assert old_browser.get("/api/me").status_code == 401
    assert login(TestClient(app), username, "oldpassword").status_code == 401
    assert login(TestClient(app), username, "newpassword").status_code == 200

    # The link can't be used twice
    again = TestClient(app).post("/api/reset-password", json={"token": token, "new_password": "another1"})
    assert again.status_code == 400


def test_reset_link_expires_after_one_hour():
    username = new_username()
    signup(TestClient(app), username)
    TestClient(app).post("/api/forgot-password", json={"email": username + "@example.com"})
    token = last_reset_token()
    one_minute_ago = datetime.now(timezone.utc) - timedelta(minutes=1)
    run_sql("UPDATE password_resets SET expires_at = %s", (one_minute_ago,))
    response = TestClient(app).post("/api/reset-password", json={"token": token, "new_password": "newpassword"})
    assert response.status_code == 400


def test_fake_reset_token_fails():
    response = TestClient(app).post("/api/reset-password", json={"token": "made-up-token", "new_password": "newpassword"})
    assert response.status_code == 400


def test_reset_unlocks_a_locked_account():
    username = new_username()
    signup(TestClient(app), username)
    client = TestClient(app)
    for attempt in range(5):
        login(client, username, "wrong")
    assert login(client, username, "secret123").status_code == 429

    client.post("/api/forgot-password", json={"email": username + "@example.com"})
    client.post("/api/reset-password", json={"token": last_reset_token(), "new_password": "brandnew1"})
    assert login(TestClient(app), username, "brandnew1").status_code == 200


def test_only_3_reset_emails_per_hour():
    username = new_username()
    signup(TestClient(app), username)
    client = TestClient(app)
    for attempt in range(5):
        client.post("/api/forgot-password", json={"email": username + "@example.com"})
    assert read_outbox().count("To: " + username + "@example.com") == 3


def test_change_password():
    username = new_username()
    this_browser = TestClient(app)
    other_browser = TestClient(app)
    signup(this_browser, username, password="firstpass")
    login(other_browser, username, "firstpass")

    wrong = this_browser.post("/api/change-password", json={"current_password": "nope", "new_password": "secondpass"})
    assert wrong.status_code == 400
    same = this_browser.post("/api/change-password", json={"current_password": "firstpass", "new_password": "firstpass"})
    assert same.status_code == 400

    ok = this_browser.post("/api/change-password", json={"current_password": "firstpass", "new_password": "secondpass"})
    assert ok.status_code == 200
    assert this_browser.get("/api/me").status_code == 200      # still logged in here
    assert other_browser.get("/api/me").status_code == 401     # logged out elsewhere
    assert login(TestClient(app), username, "secondpass").status_code == 200


def test_change_password_needs_login():
    response = TestClient(app).post("/api/change-password", json={"current_password": "a", "new_password": "bbbbbb"})
    assert response.status_code == 401


def test_change_email():
    username = new_username()
    taken_by_other = new_username()
    signup(TestClient(app), taken_by_other)
    client = TestClient(app)
    signup(client, username)

    wrong_password = client.put("/api/account/email", json={"email": "new_" + username + "@example.com", "password": "nope"})
    assert wrong_password.status_code == 400
    taken = client.put("/api/account/email", json={"email": taken_by_other + "@example.com", "password": "secret123"})
    assert taken.status_code == 409
    ok = client.put("/api/account/email", json={"email": "New_" + username + "@Example.com", "password": "secret123"})
    assert ok.status_code == 200
    assert client.get("/api/me").json()["user"]["email"] == "new_" + username + "@example.com"


def test_creating_tables_twice_is_safe():
    """The server creates the tables every time it starts; that must not break anything."""
    username = new_username()
    signup(TestClient(app), username)
    create_tables()
    create_tables()
    assert login(TestClient(app), username, "secret123").status_code == 200


def test_tests_use_their_own_schema():
    """Make sure the tests never write into the real (public) schema."""
    connection = get_connection()
    row = connection.execute("SELECT current_schema() AS name").fetchone()
    connection.close()
    assert row["name"] == TEST_SCHEMA


def test_zz_many_wrong_logins_from_one_computer_are_blocked():
    """20 wrong logins with different usernames block that IP address.
    (Named zz_ so it runs last: it blocks the test computer's IP.)"""
    real_user = new_username()
    signup(TestClient(app), real_user)
    run_sql("DELETE FROM failed_logins")
    client = TestClient(app)
    for attempt in range(20):
        login(client, "guess_" + str(attempt), "wrong")
    assert login(client, real_user, "secret123").status_code == 429
    run_sql("DELETE FROM failed_logins")


def test_outbox_works_even_if_the_console_cannot_show_emoji(monkeypatch):
    """The Windows console can't print emoji. Saving the email must still work."""
    import builtins
    import email_sender
    real_print = builtins.print
    calls = []

    def strict_print(text):
        # Act like a Windows console: fail on characters outside cp1252
        calls.append(text)
        text.encode("cp1252")
        real_print(text)

    monkeypatch.setattr(builtins, "print", strict_print)
    email_sender.save_to_outbox("emoji_test@example.com", "Hi", "Hello from Bitto 🤖")
    assert "emoji_test@example.com" in read_outbox()
    assert len(calls) == 2   # first try failed, second (safe) one worked


def test_health_check_works_without_login():
    response = TestClient(app).get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_login_cookie_is_secure_when_site_is_https(monkeypatch):
    """Online, Render handles HTTPS in front of us; the cookie must still be marked Secure."""
    monkeypatch.setenv("PUBLIC_SITE_URL", "https://datasikho.onrender.com")
    response = signup(TestClient(app), new_username())
    cookie_header = response.headers.get("set-cookie", "")
    assert "Secure" in cookie_header
    assert "HttpOnly" in cookie_header


def test_login_cookie_is_not_secure_on_plain_localhost(monkeypatch):
    monkeypatch.setenv("PUBLIC_SITE_URL", "")
    response = signup(TestClient(app), new_username())
    assert "Secure" not in response.headers.get("set-cookie", "")
