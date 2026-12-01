# Datasikho

Learn Data Science, Machine Learning and Deep Learning by writing real Python code in the browser.
Students teach **Bitto the robot** to become an AI. Every lesson has a short story, an explanation, an example and a coding challenge that is checked automatically. They earn XP, levels, badges and daily streaks, compete on a leaderboard, and get a certificate at the end.

Real Python (with NumPy, Pandas, Matplotlib and scikit-learn) runs inside the student's browser using [Pyodide](https://pyodide.org). The small FastAPI server is only used for accounts, saving progress and the leaderboard. Its data is stored in a PostgreSQL database hosted on [Neon](https://neon.tech).

## How to run it

First time only:

1. Create a free project on [neon.tech](https://neon.tech). In the Neon dashboard, click **Connect** and copy the connection string. It looks like `postgresql://user:password@ep-xxxx.aws.neon.tech/neondb?sslmode=require`.
2. Copy `backend/.env.example` to `backend/.env` and paste the connection string after `DATABASE_URL=`.
3. Install the Python packages:

```
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
```

The tables are created automatically the first time the server starts.

Every time:

```
cd backend
.venv\Scripts\python -m uvicorn main:app --port 8000
```

Then open http://localhost:8000. The same server shows the website and answers the `/api/...` requests.

## Putting it online (Render)

The project includes `render.yaml`, which sets up a free web service in Render's Singapore region, the same region as the Neon database. `.python-version` pins Python 3.14.

1. On render.com, click **New > Blueprint** and pick this GitHub repository.
2. Render asks for two values:
   - `DATABASE_URL`: the same Neon connection string as in `backend/.env`.
   - `PUBLIC_SITE_URL`: the site's address, for example `https://datasikho.onrender.com`. You'll know it after the first deploy. Then set it under **Environment** and deploy again.
3. Click **Apply**. Render installs the packages, starts the server and checks `/api/health`.

Things to know about the free plan:

- The site sleeps after 15 minutes without visitors. The next visitor waits about a minute while it wakes up. All data is safe in Neon.
- Render's free plan blocks email ports (SMTP), so reset emails can't be sent from it. They are printed in the service's **Logs** tab instead, where you can copy the reset link. To send real emails, either upgrade the Render plan and add the `SMTP_...` settings, or use an email service with an HTTP API (for example Resend or Brevo).
- Render handles HTTPS. The start command uses `--proxy-headers`, so the login limits see each visitor's real IP address, and the login cookie is marked Secure.

## Accounts and leaderboard

- Students can learn as a **guest**. Progress is then saved only in their browser.
- When they **sign up** (username, email, password and a colour for their avatar circle), their guest progress is moved into the account.
- When **logged in**, progress is sent to the server after every change. Logging in on another computer brings it back, and finished lessons are never lost.
- **Logging out** clears the progress from that browser, so the next person on a shared computer starts fresh.
- The **leaderboard** has a "This week" tab (XP earned in the last 7 days) and an "All time" tab. Students with the same XP share a rank.

## Passwords: reset, change and login limits

- **Forgot password:** on the login page, "Forgot password?" asks for the email the student signed up with. They get a link that works once, for 1 hour. Opening it lets them choose a new password and logs them in.
  - The answer is always the same ("If an account uses that email..."), so nobody can find out which emails have accounts.
  - At most 3 reset emails per account per hour.
- **Change password:** the Account page (click your name in the top bar) has a form for the current password and a new one. Changing or resetting a password logs the account out on all other devices.
- **Change email:** also on the Account page (needs the password). Accounts made before emails existed can add one here.
- **Login limits:**
  - 5 wrong passwords for one username within 15 minutes lock that username for 15 minutes. The error message counts down the tries that are left.
  - 20 wrong logins from one IP address within 15 minutes block that IP for 15 minutes.
  - A correct login or a password reset clears the count.

### Sending real emails

Copy `backend/.env.example` to `backend/.env` and fill in your email server. For Gmail, you need 2-step verification and an "App password".

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=yourname@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=Datasikho <yourname@gmail.com>
PUBLIC_SITE_URL=https://your-site.com
```

Restart the server after changing `.env`. While `SMTP_HOST` is empty, emails are **not sent**. They are printed in the server window and saved to `backend/outbox.log`, so you can copy the reset link from there while testing on your own computer.

If the server runs behind a proxy (for example on Render), every student shares the proxy's IP address. In that case the IP limit needs to read the real address from the `X-Forwarded-For` header.

Security basics:

- Passwords are stored as salted PBKDF2 hashes, never as plain text.
- Logins use an httpOnly cookie, and the database stores only a hash of the session token.
- The **server calculates XP itself** from the finished lessons, using the XP values in `frontend/js/lessons.js`. A student can't just send "999999 XP".

Note: answers are checked in the browser, so a student who knows JavaScript could still mark lessons as finished from the browser console. Stopping that completely would mean running the checks on the server.

## The course

1. Python Village: print, variables, maths, strings, if/else, loops, lists, dictionaries, functions
2. NumPy Mountains: arrays, vector maths, slicing, masks, 2D arrays
3. Pandas Plains: DataFrames, new columns, filtering, groupby
4. Chart Canyon: matplotlib charts
5. Stats Station: mean, median, standard deviation, correlation
6. ML Jungle: linear regression from scratch, scikit-learn, classification with a train/test split, K-Means clustering
7. Deep Learning Galaxy: a single neuron, gradient descent, a neural network that solves XOR

## Files

Frontend (`frontend/`):

- `index.html`: the page shell
- `css/style.css`: all the styles
- `js/lessons.js`: **all course content** (this is where you add lessons)
- `js/progress.js`: XP, levels, badges and streaks, saved in localStorage
- `js/account.js`: sign up, log in, log out, syncing progress and the leaderboard API
- `js/runner.js` and `js/python-worker.js`: run Python in a background thread
- `python/helpers.py`: runs the student's code, collects output and charts, and runs the checks

Backend (`backend/`):

- `main.py`: the FastAPI app (API routes, and it serves the frontend)
- `database.py`: connects to PostgreSQL (Neon) with pg8000 and creates the tables (`users`, `sessions`, `progress`, `lesson_completions`, `password_resets`, `failed_logins`)
- `settings.py`: reads the secret settings from `backend/.env`
- `security.py`: password hashing and session tokens
- `login_limits.py`: blocks password guessing (5 wrong tries per username, 20 per IP)
- `email_sender.py`: sends reset emails, or saves them to `outbox.log` when no email server is set up
- `.env.example`: copy to `.env` for the database address and email settings
- `progress_logic.py`: cleaning and merging progress, and calculating XP
- `tests/test_api.py`: API tests
- `drop_test_schema.py`: deletes a test schema after the browser tests
- `migrate_sqlite_to_postgres.py`: one-time copy of accounts from the old SQLite file (`datasikho.db`) into Neon

## How to add a lesson

Open `frontend/js/lessons.js` and copy an existing lesson object into a world's `lessons` list. Each lesson must start with `id`, then `title`, then `xp`, in that order, because the server reads the XP values from this file.

The `check` field is Python code that runs **after** the student's code and can use the same variables. Use `assert` with a friendly message:

```python
assert total == 5050, "total should be 5050. Tip: range(1, 101) stops BEFORE 101."
```

The check can also use `__output__` (everything the student's code printed) and `__source__` (the student's code as text). Python code inside the lesson strings must start at the left edge, with no extra spaces in front, and must not contain backslashes or backticks.

## Testing

All tests use the same Neon database, but each run works in its own **schema** (a separate set of tables inside the database). Real student data in the normal `public` schema is never touched.

API tests (they create a random test schema and delete it at the end):

```
cd backend
.venv\Scripts\python -m pytest -v
```

Browser tests (need `npm install playwright` and `npx playwright install chromium`). Start the server on a test schema first:

```
cd backend
set DATASIKHO_DB_SCHEMA=browser_test
set DATASIKHO_OUTBOX=test-outbox.log
.venv\Scripts\python -m uvicorn main:app --port 8000
```

Then in another terminal:

```
node tests/test-all-lessons.cjs    # every lesson: solution passes, starter fails, example runs
set OUTBOX_PATH=backend\test-outbox.log
node tests/test-accounts.cjs       # accounts, leaderboard, lockout, reset, change password
```

Afterwards, stop the server and delete the test schema. Do this before the next run too, because the login limits remember wrong tries for 15 minutes:

```
cd backend
.venv\Scripts\python drop_test_schema.py browser_test
```
