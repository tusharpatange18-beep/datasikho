// =====================================================================
// test-all-lessons.cjs
// Opens the site in a real browser and tests every lesson:
//   1. the solution must PASS the check
//   2. the starter code must NOT pass (students must do something)
//   3. the example must run without errors
// Then it clicks through the real page (check answer, stop button...).
//
// How to run:
//   1. Start the site:   cd backend
//                        .venv\Scripts\python -m uvicorn main:app --port 8000
//   2. Run the test:     node tests/test-all-lessons.cjs
// (needs the "playwright" package: npm install playwright)
// =====================================================================

const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const SITE_URL = process.env.SITE_URL || "http://localhost:8000/";
const SCREENSHOT_FOLDER = process.env.SCREENSHOT_FOLDER || "";

let failures = 0;

// Print a pass/fail line and count failures
function report(isOk, text) {
  if (isOk) {
    console.log("  ✅ " + text);
  } else {
    console.log("  ❌ " + text);
    failures = failures + 1;
  }
}

// Run Python inside the page and return the result object
async function runInPage(page, code, checkCode) {
  return await page.evaluate(
    async function (args) {
      return await runPythonCode(args.code, args.checkCode, function () {});
    },
    { code: code, checkCode: checkCode }
  );
}

async function takeScreenshot(page, name) {
  if (SCREENSHOT_FOLDER !== "") {
    await page.screenshot({ path: SCREENSHOT_FOLDER + "/" + name + ".png", fullPage: false });
  }
}

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

  // Collect JavaScript errors from the page
  const pageErrors = [];
  page.on("pageerror", function (error) {
    pageErrors.push(String(error));
  });

  await page.goto(SITE_URL);
  console.log("Waiting for Python to load...");
  await page.waitForFunction("isPythonReady()", null, { timeout: 180000 });
  await takeScreenshot(page, "1-home");

  // ---------------- Test every lesson ----------------
  const allLessons = await page.evaluate(function () {
    return getAllLessons().map(function (info) {
      return info.lesson;
    });
  });

  for (let index = 0; index < allLessons.length; index++) {
    const lesson = allLessons[index];
    console.log("\nLesson " + lesson.id + ": " + lesson.title);

    const solutionResult = await runInPage(page, lesson.solution, lesson.check);
    report(
      solutionResult.passed,
      "solution passes" + (solutionResult.passed ? "" : " -> " + solutionResult.error + solutionResult.message)
    );

    const starterResult = await runInPage(page, lesson.starter, lesson.check);
    report(!starterResult.passed, "starter does not pass (" + (starterResult.message || "error: " + starterResult.error.split("\n").slice(-2).join(" ")).slice(0, 110) + ")");

    const exampleResult = await runInPage(page, lesson.example, "");
    report(exampleResult.error === "", "example runs without error" + (exampleResult.error ? " -> " + exampleResult.error : ""));
  }

  // ---------------- Special checks ----------------
  console.log("\nSpecial checks");

  // Cheating on py-4 by hardcoding the answer must fail
  const cricketLesson = allLessons.find(function (lesson) {
    return lesson.id === "py-4";
  });
  const cheatResult = await runInPage(page, 'runs = 87\nif True:\n    pass\nelse:\n    pass\nstatus = "half century"\nprint(status)', cricketLesson.check);
  report(!cheatResult.passed, "hardcoded py-4 answer is caught: " + cheatResult.message);

  // Charts come back as pictures
  const chartResult = await runInPage(page, "import matplotlib.pyplot as plt\nplt.plot([1, 2, 3])\nplt.show()", "");
  report(chartResult.images.length === 1 && chartResult.error === "", "matplotlib chart is returned as an image");

  // Errors are short and point at the student's line
  const errorResult = await runInPage(page, "x = 5\nprint(y)", "");
  report(errorResult.error.includes("NameError") && errorResult.error.includes("line 2") && !errorResult.error.includes("helpers"), "NameError message is clean: " + errorResult.error.trim().split("\n").join(" | "));

  const syntaxResult = await runInPage(page, "print('hi'", "");
  report(syntaxResult.error.includes("SyntaxError"), "SyntaxError is reported");

  const inputResult = await runInPage(page, "name = input('Name?')", "");
  report(inputResult.error.includes("input() does not work"), "input() gives a friendly message");

  // ---------------- Click through the real page ----------------
  console.log("\nUI checks");

  // Open lesson 1, type the solution, press Check
  await page.goto(SITE_URL + "#/lesson/py-1");
  await page.waitForSelector("#check-button");
  await takeScreenshot(page, "2-lesson");
  await page.evaluate(function () {
    editor.setValue('my_name = "Test Student"\nfavourite_snack = "dosa"\nprint(my_name)\nprint(favourite_snack)');
  });
  await page.click("#check-button");
  await page.waitForSelector(".celebration", { timeout: 60000 });
  await page.waitForTimeout(700);
  await takeScreenshot(page, "3-celebration");
  const xpText = await page.textContent(".xp-earned");
  report(xpText.includes("+50"), "celebration popup shows +50 XP");
  const badgeText = await page.textContent(".celebration");
  report(badgeText.includes("First Steps"), "First Steps badge is awarded");

  // Go to next lesson from the popup
  await page.click("#modal-next");
  // Wait until the NEW lesson's title is on the page (not the old one)
  let openedNextLesson = true;
  try {
    await page.waitForFunction("document.querySelector('.lesson-title').textContent.includes('Chai Stall Maths')", null, { timeout: 10000 });
  } catch (error) {
    openedNextLesson = false;
  }
  report(openedNextLesson, "Next button opens lesson 2");

  // A wrong answer shows a friendly message and counts tries
  await page.click("#check-button");
  await page.waitForSelector(".feedback.warning", { timeout: 60000 });
  const warningText = await page.textContent(".feedback.warning");
  report(warningText.includes("earnings"), "wrong answer shows the check message");
  await page.click("#check-button");
  await page.waitForSelector(".feedback.warning", { timeout: 60000 });
  await page.waitForTimeout(300);
  const solutionButtonEnabled = await page.isEnabled("#solution-button");
  report(solutionButtonEnabled, "solution button unlocks after 2 wrong tries");

  // An error shows Bitto's tip
  await page.evaluate(function () {
    editor.setValue("print(cups_sold");
  });
  await page.click("#run-button");
  await page.waitForSelector(".feedback.error", { timeout: 60000 });
  const tipText = await page.textContent(".feedback.error");
  report(tipText.includes("Bitto's tip"), "syntax error shows Bitto's tip");

  // The Stop button kills an endless loop, and Python works again after
  await page.evaluate(function () {
    editor.setValue("while True:\n    pass");
  });
  await page.click("#run-button");
  await page.waitForTimeout(1500);
  await page.click("#stop-button");
  await page.waitForFunction("document.getElementById('output-text').textContent.includes('Stopped')", null, { timeout: 10000 });
  report(true, "Stop button stops an endless loop");
  await page.waitForFunction("isPythonReady()", null, { timeout: 180000 });
  await page.evaluate(function () {
    editor.setValue("print(2 + 2)");
  });
  await page.click("#run-button");
  await page.waitForFunction("document.getElementById('output-text').textContent.includes('4')", null, { timeout: 60000 });
  report(true, "Python works again after Stop");

  // A locked lesson shows the lock page
  await page.goto(SITE_URL + "#/lesson/dl-3");
  await page.waitForSelector(".center-card");
  const lockText = await page.textContent(".center-card");
  report(lockText.includes("locked"), "locked lesson shows the lock page");

  // Playground runs and draws a chart
  await page.goto(SITE_URL + "#/playground");
  await page.waitForSelector("#run-button");
  await page.click("#run-button");
  await page.waitForSelector("#chart-area img", { timeout: 60000 });
  await takeScreenshot(page, "4-playground");
  report(true, "playground draws a chart");

  // Badges page and home page show progress
  await page.goto(SITE_URL + "#/badges");
  await page.waitForSelector(".badge-grid");
  await takeScreenshot(page, "5-badges");
  await page.goto(SITE_URL + "#/");
  await page.waitForSelector(".worlds");
  const homeText = await page.textContent(".hero");
  report(homeText.includes("1 of 22"), "home page shows 1 of 22 lessons done");

  // Phone-size screenshot
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(SITE_URL + "#/lesson/py-2");
  await page.waitForSelector(".lesson-title");
  await takeScreenshot(page, "6-phone-lesson");
  const hasSideScroll = await page.evaluate(function () {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  report(!hasSideScroll, "no sideways scrolling on a phone");

  // No emoji anywhere on the site (every page and every lesson)
  await page.setViewportSize({ width: 1400, height: 900 });
  const pagesToCheck = ["#/", "#/playground", "#/leaderboard", "#/badges", "#/login", "#/signup", "#/forgot-password", "#/certificate", "#/account"];
  for (let index = 0; index < allLessons.length; index++) {
    pagesToCheck.push("#/lesson/" + allLessons[index].id + "/anyway");
  }
  const pagesWithEmoji = [];
  for (let index = 0; index < pagesToCheck.length; index++) {
    await page.goto(SITE_URL + pagesToCheck[index]);
    await page.waitForTimeout(300);
    const emojiFound = await page.evaluate(function () {
      const emojiPattern = /\p{Extended_Pictographic}/u;
      const visibleText = document.body.innerText + " " + document.title;
      const match = visibleText.match(emojiPattern);
      return match ? match[0] : "";
    });
    if (emojiFound !== "") {
      pagesWithEmoji.push(pagesToCheck[index] + " (" + emojiFound + ")");
    }
  }
  report(pagesWithEmoji.length === 0, "no emoji on any of the " + pagesToCheck.length + " pages" + (pagesWithEmoji.length ? ": " + pagesWithEmoji.join(", ") : ""));

  report(pageErrors.length === 0, "no JavaScript errors on the page" + (pageErrors.length ? ": " + pageErrors.join(" | ") : ""));

  await browser.close();

  console.log("\n" + (failures === 0 ? "🎉 ALL TESTS PASSED" : "💥 " + failures + " TEST(S) FAILED"));
  process.exit(failures === 0 ? 0 : 1);
}

main().catch(function (error) {
  console.error(error);
  process.exit(1);
});
