// =====================================================================
// test-accounts.cjs
// Tests accounts by clicking through the real website in a real browser:
// sign up, log in/out, saving progress, leaderboard, login limits,
// forgot/reset password, change password and change email.
//
// How to run:
//   1. Start the server (from the backend folder) on a FRESH test database
//      and a test outbox (the login limits remember wrong tries for 15 minutes):
//        set DATASIKHO_DB=test.db
//        set DATASIKHO_OUTBOX=test-outbox.log
//        .venv\Scripts\python -m uvicorn main:app --port 8000
//   2. Tell this test where the outbox is, then run it:
//        set OUTBOX_PATH=backend\test-outbox.log
//        node tests/test-accounts.cjs
// =====================================================================

const fs = require("fs");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const SITE_URL = process.env.SITE_URL || "http://localhost:8000/";
const SCREENSHOT_FOLDER = process.env.SCREENSHOT_FOLDER || "";
const OUTBOX_PATH = process.env.OUTBOX_PATH || "backend/test-outbox.log";

// Unique names so the test can run many times on the same database
const RUN_NUMBER = String(Date.now()).slice(-6);
const ALICE = "alice_" + RUN_NUMBER;
const BOB = "bob_" + RUN_NUMBER;
const CAROL = "carol_" + RUN_NUMBER;
const PASSWORD = "secret123";

let failures = 0;

function report(isOk, text) {
  if (isOk) {
    console.log("  ✅ " + text);
  } else {
    console.log("  ❌ " + text);
    failures = failures + 1;
  }
}

function emailOf(username) {
  return username + "@example.com";
}

async function takeScreenshot(page, name) {
  if (SCREENSHOT_FOLDER !== "") {
    await page.screenshot({ path: SCREENSHOT_FOLDER + "/" + name + ".png" });
  }
}

// Wait until some text appears inside an element. Returns true/false.
async function waitForText(page, selector, text) {
  try {
    await page.waitForFunction(
      function (args) {
        const element = document.querySelector(args.selector);
        return element !== null && element.textContent.includes(args.text);
      },
      { selector: selector, text: text },
      { timeout: 60000 }
    );
    return true;
  } catch (error) {
    return false;
  }
}

// Finish a lesson through the real page: put in the solution and press Check
async function finishLesson(page, lessonId) {
  await page.goto(SITE_URL + "#/lesson/" + lessonId + "/anyway");
  await page.waitForSelector("#check-button");
  await page.evaluate(function () {
    editor.setValue(currentLesson.solution);
  });
  await page.click("#check-button");
  await page.waitForSelector(".celebration", { timeout: 120000 });
  await page.click("#modal-stay");
}

async function signUpThroughPage(page, username, email, password, avatarIndex) {
  await page.goto(SITE_URL + "#/signup");
  await page.waitForSelector("#auth-form");
  await page.fill("#username-input", username);
  await page.fill("#email-input", email);
  await page.fill("#password-input", password);
  const avatarButtons = await page.$$(".avatar-option");
  await avatarButtons[avatarIndex].click();
  await page.click("#auth-submit");
}

async function logInThroughPage(page, username, password) {
  await page.goto(SITE_URL + "#/login");
  await page.waitForSelector("#auth-form");
  await page.fill("#username-input", username);
  await page.fill("#password-input", password);
  await page.click("#auth-submit");
}

async function logOutThroughPage(page) {
  await page.goto(SITE_URL + "#/account");
  await page.waitForSelector("#logout-button");
  await page.click("#logout-button");
  await waitForText(page, "#player-stats", "Log in");
}

// What the server says about the logged-in user
async function getServerMe(page) {
  return await page.evaluate(async function () {
    const response = await fetch("/api/me");
    return { status: response.status, data: await response.json() };
  });
}

// The newest reset link sent to this email (read from the server's outbox file)
function findResetLink(email) {
  if (!fs.existsSync(OUTBOX_PATH)) {
    return null;
  }
  const outboxText = fs.readFileSync(OUTBOX_PATH, "utf-8");
  const emails = outboxText.split("===== EMAIL");
  let link = null;
  for (let index = 0; index < emails.length; index++) {
    if (emails[index].includes("To: " + email)) {
      const match = emails[index].match(/http\S+#\/reset-password\/[A-Za-z0-9_-]+/);
      if (match) {
        link = match[0];
      }
    }
  }
  return link;
}

async function main() {
  const browser = await chromium.launch();
  const pageErrors = [];

  function watchErrors(page) {
    page.on("pageerror", function (error) {
      pageErrors.push(String(error));
    });
  }

  // ---------------- Alice: guest first, then signs up ----------------
  console.log("\nAlice (guest -> sign up)");
  const aliceContext = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const alice = await aliceContext.newPage();
  watchErrors(alice);

  await alice.goto(SITE_URL);
  await alice.waitForFunction("isPythonReady()", null, { timeout: 180000 });
  report(await waitForText(alice, "#player-stats", "Log in"), "guest sees a Log in button");

  await finishLesson(alice, "py-1");
  report(await waitForText(alice, "#player-stats", "60 / 150 XP"), "guest earned 60 XP");

  await alice.goto(SITE_URL + "#/signup");
  await alice.waitForSelector("#auth-form");
  report(await waitForText(alice, ".keep-note", "60 XP"), "sign up page says guest progress will be kept");
  await takeScreenshot(alice, "acc-1-signup");

  // A bad email is refused by the server
  await signUpThroughPage(alice, ALICE, "not-an-email@x", PASSWORD, 1);
  report(await waitForText(alice, "#auth-error", "valid email"), "a bad email shows an error");

  await signUpThroughPage(alice, ALICE, emailOf(ALICE), PASSWORD, 1);
  report(await waitForText(alice, "#player-stats", ALICE), "after sign up the header shows the username");
  report(await waitForText(alice, "#player-stats", "60 / 150 XP"), "guest XP was kept after sign up");

  // Finish another lesson while logged in; it should reach the server
  await finishLesson(alice, "py-2");
  await alice.waitForTimeout(2000);
  const aliceOnServer = await getServerMe(alice);
  report(aliceOnServer.data.progress.xp === 120, "server has Alice's 120 XP after the second lesson (got " + aliceOnServer.data.progress.xp + ")");

  // Reloading keeps you logged in (cookie)
  await alice.goto(SITE_URL + "#/");
  await alice.reload();
  report(await waitForText(alice, "#player-stats", ALICE), "still logged in after reloading the page");

  // Leaderboard shows Alice with a "you" tag
  await alice.goto(SITE_URL + "#/leaderboard");
  report(await waitForText(alice, "#leaderboard-list", ALICE), "Alice is on the weekly leaderboard");
  report(await waitForText(alice, ".leaderboard-row.me", "120 XP"), "Alice's own row is highlighted with 120 XP");

  // Account page shows the email
  await alice.goto(SITE_URL + "#/account");
  report(await waitForText(alice, ".profile-card", emailOf(ALICE)), "account page shows Alice's email");

  // Show / hide password button
  await alice.fill("#current-password-input", "peekaboo");
  await alice.click(".toggle-password[data-target='current-password-input']");
  const typeAfterShow = await alice.getAttribute("#current-password-input", "type");
  await alice.click(".toggle-password[data-target='current-password-input']");
  const typeAfterHide = await alice.getAttribute("#current-password-input", "type");
  report(typeAfterShow === "text" && typeAfterHide === "password", "Show / Hide button shows and hides the password");

  // Change password: wrong current password, then mismatch, then success
  await alice.fill("#current-password-input", "wrongcurrent");
  await alice.fill("#changed-password-input", "newsecret1");
  await alice.fill("#changed-repeat-input", "newsecret1");
  await alice.click("#change-password-submit");
  report(await waitForText(alice, "#change-password-message", "current password is not right"), "wrong current password is refused");

  await alice.fill("#current-password-input", PASSWORD);
  await alice.fill("#changed-password-input", "newsecret1");
  await alice.fill("#changed-repeat-input", "different1");
  await alice.click("#change-password-submit");
  report(await waitForText(alice, "#change-password-message", "not the same"), "mismatched new passwords are caught");

  await alice.fill("#changed-repeat-input", "newsecret1");
  await alice.click("#change-password-submit");
  report(await waitForText(alice, "#change-password-message", "Password changed"), "password changed on the account page");
  await takeScreenshot(alice, "acc-4-account");

  // Change email
  await alice.fill("#new-email-input", "new_" + emailOf(ALICE));
  await alice.fill("#email-password-input", "newsecret1");
  await alice.click("#change-email-submit");
  report(await waitForText(alice, "#change-email-message", "Email saved"), "email changed on the account page");
  report(await waitForText(alice, ".profile-card", "new_" + emailOf(ALICE)), "new email shows at the top");

  // Log out from the account page
  await logOutThroughPage(alice);
  report(await waitForText(alice, "#player-stats", "Log in"), "after log out the header shows Log in again");
  report(await waitForText(alice, ".hero-progress", "0 of 22"), "after log out this browser's progress is cleared");

  // Old password no longer works, the new one does and progress is back
  await logInThroughPage(alice, ALICE, PASSWORD);
  report(await waitForText(alice, "#auth-error", "Wrong username or password"), "old password no longer works");
  report(await waitForText(alice, "#auth-error", "tries left"), "the error says how many tries are left");
  await logInThroughPage(alice, ALICE, "newsecret1");
  report(await waitForText(alice, "#player-stats", ALICE), "log in with the new password works");
  report(await waitForText(alice, ".hero-progress", "2 of 22"), "after log in the progress (2 lessons) is back");

  // ---------------- Bob: signs up in another browser ----------------
  console.log("\nBob (second browser)");
  const bobContext = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const bob = await bobContext.newPage();
  watchErrors(bob);
  await bob.goto(SITE_URL);
  await bob.waitForFunction("isPythonReady()", null, { timeout: 180000 });

  // Taking Alice's name (with different capitals) is not allowed
  await signUpThroughPage(bob, ALICE.toUpperCase(), emailOf(BOB), PASSWORD, 2);
  report(await waitForText(bob, "#auth-error", "taken"), "a taken username shows an error");

  await signUpThroughPage(bob, BOB, emailOf(BOB), PASSWORD, 2);
  report(await waitForText(bob, "#player-stats", BOB), "Bob signed up and the header shows his username");

  await finishLesson(bob, "py-1");
  await bob.waitForTimeout(2000);

  // Bob (60 XP) should be below Alice (120 XP)
  await bob.goto(SITE_URL + "#/leaderboard");
  await waitForText(bob, "#leaderboard-list", BOB);
  const rowNames = await bob.$$eval(".leaderboard-row .board-name b", function (elements) {
    return elements.map(function (element) {
      return element.textContent;
    });
  });
  report(rowNames.indexOf(ALICE) !== -1 && rowNames.indexOf(ALICE) < rowNames.indexOf(BOB), "Alice ranks above Bob");
  report(await waitForText(bob, ".leaderboard-row.me", BOB), "Bob's own row is highlighted for Bob");
  await takeScreenshot(bob, "acc-2-leaderboard");

  await bob.click("#all-tab");
  report(await waitForText(bob, "#leaderboard-list", ALICE), "All-time tab shows players");

  // ---------------- Carol: gets locked out, then resets her password ----------------
  console.log("\nCarol (login limit + forgot password)");
  const carolContext = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const carol = await carolContext.newPage();
  watchErrors(carol);
  await carol.goto(SITE_URL);
  await signUpThroughPage(carol, CAROL, emailOf(CAROL), PASSWORD, 4);
  await waitForText(carol, "#player-stats", CAROL);
  await logOutThroughPage(carol);

  // 5 wrong passwords -> locked
  for (let attempt = 1; attempt <= 5; attempt++) {
    await logInThroughPage(carol, CAROL, "wrongguess" + attempt);
    await waitForText(carol, "#auth-error", attempt < 5 ? "tries left" : "Too many");
  }
  report(await waitForText(carol, "#auth-error", "Too many wrong tries"), "after 5 wrong passwords the account is locked");

  // Even the right password is refused while locked
  await logInThroughPage(carol, CAROL, PASSWORD);
  report(await waitForText(carol, "#auth-error", "Too many wrong tries"), "the right password is also refused while locked");
  await takeScreenshot(carol, "acc-5-locked");

  // Forgot password link -> request the email
  await carol.goto(SITE_URL + "#/login");
  await carol.click(".forgot-link");
  await carol.waitForSelector("#forgot-form");
  await carol.fill("#forgot-email-input", emailOf(CAROL));
  await carol.click("#forgot-submit");
  report(await waitForText(carol, "#forgot-message", "we've sent a reset link"), "forgot password page confirms the email");
  await takeScreenshot(carol, "acc-6-forgot");

  await carol.waitForTimeout(1000);
  const resetLink = findResetLink(emailOf(CAROL));
  report(resetLink !== null, "reset email (with link) is in the outbox");

  // Open the link from the email and pick a new password
  await carol.goto(resetLink);
  await carol.waitForSelector("#reset-form");
  await carol.fill("#new-password-input", "carolnew1");
  await carol.fill("#repeat-password-input", "carolnew2");
  await carol.click("#reset-submit");
  report(await waitForText(carol, "#reset-message", "not the same"), "reset page catches mismatched passwords");
  await takeScreenshot(carol, "acc-7-reset");

  await carol.fill("#repeat-password-input", "carolnew1");
  await carol.click("#reset-submit");
  report(await waitForText(carol, "#reset-message", "Password changed"), "reset with the link works");
  report(await waitForText(carol, "#player-stats", CAROL), "after the reset Carol is logged in");

  // The lock is gone and the new password works
  await logOutThroughPage(carol);
  await logInThroughPage(carol, CAROL, "carolnew1");
  report(await waitForText(carol, "#player-stats", CAROL), "Carol can log in with the new password (lock removed)");

  // Using the same link again fails
  await logOutThroughPage(carol);
  await carol.goto(resetLink);
  await carol.waitForSelector("#reset-form");
  await carol.fill("#new-password-input", "carolnew3");
  await carol.fill("#repeat-password-input", "carolnew3");
  await carol.click("#reset-submit");
  report(await waitForText(carol, "#reset-message", "not valid anymore"), "a used reset link can't be used again");

  // Phone size: no sideways scrolling on the new pages
  await carol.setViewportSize({ width: 390, height: 844 });
  const phonePages = ["#/leaderboard", "#/login", "#/signup", "#/forgot-password"];
  let phoneOk = true;
  for (let index = 0; index < phonePages.length; index++) {
    await carol.goto(SITE_URL + phonePages[index]);
    await carol.waitForTimeout(400);
    const hasSideScroll = await carol.evaluate(function () {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    if (hasSideScroll) {
      phoneOk = false;
      console.log("     sideways scroll on " + phonePages[index]);
    }
  }
  await logInThroughPage(carol, CAROL, "carolnew1");
  await waitForText(carol, "#player-stats", CAROL);
  await carol.goto(SITE_URL + "#/account");
  await carol.waitForSelector(".profile-card");
  await takeScreenshot(carol, "acc-8-phone-account");
  const accountSideScroll = await carol.evaluate(function () {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  report(phoneOk && !accountSideScroll, "no sideways scrolling on a phone (leaderboard, login, signup, forgot, account)");

  report(pageErrors.length === 0, "no JavaScript errors" + (pageErrors.length ? ": " + pageErrors.join(" | ") : ""));

  await browser.close();
  console.log("\n" + (failures === 0 ? "🎉 ALL ACCOUNT TESTS PASSED" : "💥 " + failures + " TEST(S) FAILED"));
  process.exit(failures === 0 ? 0 : 1);
}

main().catch(function (error) {
  console.error(error);
  process.exit(1);
});
