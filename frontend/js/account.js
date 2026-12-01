// =====================================================================
// account.js
// Talks to the server (backend/main.py) for:
//   - sign up, log in, log out
//   - saving progress to the student's account
//   - the leaderboard
// Students can still learn as a guest without an account.
// =====================================================================

let currentUser = null;    // { username, avatar } when logged in, otherwise null
let syncTimer = null;      // waits a moment before sending progress (groups quick saves together)

// Avatar colours students can pick (names must match ALLOWED_AVATARS in backend/main.py)
const AVATARS = ["purple", "blue", "green", "orange", "pink", "teal", "red", "slate"];
const AVATAR_COLORS = {
  purple: "#6c4cf1",
  blue: "#2563eb",
  green: "#16a34a",
  orange: "#ea580c",
  pink: "#db2777",
  teal: "#0d9488",
  red: "#dc2626",
  slate: "#475569",
};

// ---------------------------------------------------------------------
// Talking to the server
// ---------------------------------------------------------------------

// Call the API. Always returns { ok, status, data } and never throws.
async function callApi(method, path, body) {
  const options = { method: method, headers: {}, credentials: "same-origin" };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(path, options);
    let data = null;
    try {
      data = await response.json();
    } catch (error) {
      data = null; // the answer was not JSON
    }
    return { ok: response.ok, status: response.status, data: data };
  } catch (error) {
    // No connection to the server at all
    return { ok: false, status: 0, data: { detail: "Can't reach the Datasikho server. Is it running?" } };
  }
}

// Turn a failed API answer into a message for the student
function getApiErrorText(result) {
  if (result.data && typeof result.data.detail === "string") {
    return result.data.detail;
  }
  if (result.status === 404) {
    return "Accounts need the Datasikho server. Start it with: python -m uvicorn main:app (see README).";
  }
  return "Something went wrong (error " + result.status + "). Please try again.";
}

// ---------------------------------------------------------------------
// Using progress that came from the server
// ---------------------------------------------------------------------

// Replace the local progress with the server's version (same object, new values)
function applyServerProgress(serverProgress) {
  const freshProgress = makeNewProgress();
  const fieldNames = Object.keys(freshProgress);
  for (let index = 0; index < fieldNames.length; index++) {
    const fieldName = fieldNames[index];
    if (serverProgress[fieldName] !== undefined) {
      progress[fieldName] = serverProgress[fieldName];
    } else {
      progress[fieldName] = freshProgress[fieldName];
    }
  }
  saveProgressLocally(progress);
}

// Clear all local progress (used when logging out, so the next person starts fresh)
function clearLocalProgress() {
  applyServerProgress(makeNewProgress());
}

// ---------------------------------------------------------------------
// Saving progress to the account
// ---------------------------------------------------------------------

// Called every time progress is saved (see saveProgress in progress.js)
onProgressSaved = function () {
  if (currentUser === null) {
    return; // guests only save in the browser
  }
  // Wait 0.8 seconds, so many quick saves become one request
  clearTimeout(syncTimer);
  syncTimer = setTimeout(sendProgressToServer, 800);
};

// Send the progress now. The server merges it and tells us the real XP.
async function sendProgressToServer() {
  if (currentUser === null) {
    return;
  }

  const result = await callApi("PUT", "/api/progress", { progress: progress });

  if (result.ok) {
    // The server's XP is the official number (it is calculated on the server)
    progress.xp = result.data.progress.xp;
    saveProgressLocally(progress);
    renderHeaderStats();
  } else if (result.status === 401) {
    // The login expired
    currentUser = null;
    renderHeaderStats();
  }
}

// ---------------------------------------------------------------------
// Sign up, log in, log out
// ---------------------------------------------------------------------

// When the page opens: are we already logged in? Returns true if yes.
async function loadLoggedInUser() {
  const result = await callApi("GET", "/api/me");
  if (!result.ok) {
    currentUser = null;
    return false;
  }

  currentUser = result.data.user;

  // Send anything done in this browser and get the merged progress back
  const syncResult = await callApi("PUT", "/api/progress", { progress: progress });
  if (syncResult.ok) {
    applyServerProgress(syncResult.data.progress);
  } else {
    applyServerProgress(result.data.progress);
  }
  return true;
}

// Create an account. Guest progress is kept. Returns "" if OK, or an error message.
async function signUp(username, email, password, avatar) {
  const result = await callApi("POST", "/api/signup", {
    username: username,
    email: email,
    password: password,
    avatar: avatar,
    progress: progress,
  });
  if (!result.ok) {
    return getApiErrorText(result);
  }
  currentUser = result.data.user;
  applyServerProgress(result.data.progress);
  return "";
}

// Log in. Guest progress from this browser is added to the account.
async function logIn(username, password) {
  const result = await callApi("POST", "/api/login", {
    username: username,
    password: password,
    progress: progress,
  });
  if (!result.ok) {
    return getApiErrorText(result);
  }
  currentUser = result.data.user;
  applyServerProgress(result.data.progress);
  return "";
}

// Log out and clear this browser's progress (it's safe in the account)
async function logOut() {
  clearTimeout(syncTimer);
  await sendProgressToServer();   // save the very latest progress first
  await callApi("POST", "/api/logout");
  currentUser = null;
  clearLocalProgress();
}

// ---------------------------------------------------------------------
// Passwords and email
// Each function returns { ok, message } so the page can show the message.
// ---------------------------------------------------------------------

// Ask for a reset link by email
async function requestPasswordReset(email) {
  const result = await callApi("POST", "/api/forgot-password", { email: email });
  if (!result.ok) {
    return { ok: false, message: getApiErrorText(result) };
  }
  return { ok: true, message: result.data.message };
}

// Set a new password with the token from the email link (this also logs in)
async function resetPassword(token, newPassword) {
  const result = await callApi("POST", "/api/reset-password", { token: token, new_password: newPassword });
  if (!result.ok) {
    return { ok: false, message: getApiErrorText(result) };
  }
  // If ANOTHER account was logged in on this browser, don't mix its progress in
  if (currentUser !== null) {
    clearLocalProgress();
  }
  // Logged in now: load the account's progress (guest progress here is added to it, like at log in)
  await loadLoggedInUser();
  return { ok: true, message: "Password changed! You're logged in." };
}

// Change the password while logged in
async function changePassword(currentPassword, newPassword) {
  const result = await callApi("POST", "/api/change-password", {
    current_password: currentPassword,
    new_password: newPassword,
  });
  if (!result.ok) {
    return { ok: false, message: getApiErrorText(result) };
  }
  return { ok: true, message: result.data.message };
}

// Add or change the account's email
async function changeEmail(newEmail, password) {
  const result = await callApi("PUT", "/api/account/email", { email: newEmail, password: password });
  if (!result.ok) {
    return { ok: false, message: getApiErrorText(result) };
  }
  currentUser.email = result.data.email;
  return { ok: true, message: "Email saved! Reset links will go to " + result.data.email + "." };
}

// ---------------------------------------------------------------------
// Leaderboard
// ---------------------------------------------------------------------

// period is "week" or "all". Returns the server's data, or null if it failed.
async function fetchLeaderboard(period) {
  const result = await callApi("GET", "/api/leaderboard?period=" + period);
  if (!result.ok) {
    return null;
  }
  return result.data;
}
