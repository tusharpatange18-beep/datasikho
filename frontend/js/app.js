// =====================================================================
// app.js
// The website itself: pages, the code editor, running code,
// checking answers and celebrations.
//
// Pages (the part after # in the address):
//   #/                  home page with the course map
//   #/lesson/py-1       a lesson
//   #/playground        free coding area
//   #/badges            the student's badges and stats
//   #/certificate       the certificate at the end
// =====================================================================

let progress = loadProgress();   // the student's saved progress
let currentLesson = null;        // the lesson that is open now (null on other pages)
let editor = null;               // the CodeMirror code editor
let failedChecks = 0;            // wrong answers in the current lesson
let codeIsRunning = false;       // is Python running right now?

// Funny lines shown after a correct answer
const SUCCESS_LINES = [
  "Bitto is doing a happy robot dance!",
  "Beep boop! Bitto's brain just got 10% bigger!",
  "Your code is cleaner than Bitto's circuits",
  "Even the chai-wala is impressed",
  "Bitto saved this moment in its memory chip forever",
  "That was smoother than butter on a hot paratha",
];

// Funny lines shown after a wrong answer
const TRY_AGAIN_LINES = [
  "Bitto scratched its metal head...",
  "So close! Bitto believes in you",
  "Even Bitto needed 47 tries to learn walking. Keep going!",
  "Bugs are just surprise features. Let's squash this one",
  "Deep breath. Read the message below. You've got this!",
];

// Friendly explanations for common Python errors
const ERROR_TIPS = [
  { name: "IndentationError", tip: "Python cares about spaces! Lines inside an if, for, or def need 4 spaces in front. Check the start of your lines." },
  { name: "SyntaxError", tip: "Bitto can't read this sentence. Look for a missing bracket ( ), quote \" \", or colon : near the line mentioned." },
  { name: "NameError", tip: "Bitto doesn't know that name yet. Did you spell it exactly right (capital letters matter), and did you create it before using it?" },
  { name: "TypeError", tip: "You are mixing types that don't go together, like adding text to a number. Try str() or int() to convert, or check you filled in every None." },
  { name: "ZeroDivisionError", tip: "You divided by zero! Even Bitto's circuits can't do that." },
  { name: "IndexError", tip: "You asked for an item that doesn't exist. Remember: counting starts at 0, so a list of 3 items has positions 0, 1 and 2." },
  { name: "KeyError", tip: "That key is not in the dictionary (or that column is not in the table). Check the spelling and quotes." },
  { name: "AttributeError", tip: "That thing doesn't have the tool (method) you asked for. Check the spelling after the dot, and check the variable isn't None." },
  { name: "ValueError", tip: "The type is right but the value is wrong, like int(\"hello\") or arrays with different sizes." },
  { name: "ModuleNotFoundError", tip: "That library isn't available here. You can use numpy, pandas, matplotlib and scikit-learn." },
];

// ---------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------

// Make text safe to put inside HTML (so < and > show as text)
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Pick a random item from a list
function pickRandom(items) {
  const randomIndex = Math.floor(Math.random() * items.length);
  return items[randomIndex];
}

// Bitto the robot, drawn with SVG (size in pixels)
function bittoSvg(size) {
  return `<svg class="bitto-svg" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="Bitto the robot">
    <line x1="50" y1="9" x2="50" y2="21" stroke="#6c4cf1" stroke-width="4" stroke-linecap="round"/>
    <circle cx="50" cy="8" r="6" fill="#ffc83d"/>
    <rect x="9" y="38" width="10" height="16" rx="4" fill="#5135d6"/>
    <rect x="81" y="38" width="10" height="16" rx="4" fill="#5135d6"/>
    <rect x="17" y="20" width="66" height="50" rx="18" fill="#6c4cf1"/>
    <rect x="26" y="29" width="48" height="32" rx="12" fill="#1f1a3d"/>
    <circle cx="40" cy="42" r="6" fill="#5eead4"/>
    <circle cx="60" cy="42" r="6" fill="#5eead4"/>
    <path d="M42 52 Q50 58 58 52" stroke="#5eead4" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="31" y="73" width="38" height="20" rx="8" fill="#a78bfa"/>
    <rect x="42" y="79" width="16" height="7" rx="3" fill="#ffc83d"/>
  </svg>`;
}

// A student's avatar: a coloured circle with the first letter of their username.
// size is "small", "medium" or "large".
function avatarHtml(username, avatar, size) {
  let color = AVATAR_COLORS[avatar];
  if (color === undefined) {
    color = AVATAR_COLORS.purple; // unknown or old avatar values get the default colour
  }
  const firstLetter = username.charAt(0).toUpperCase();
  return `<span class="avatar avatar-${size}" style="background: ${color}" aria-hidden="true">${escapeHtml(firstLetter)}</span>`;
}

// Short letters for a badge icon: "First Steps" -> "FS", "Pythonista" -> "P"
function badgeInitials(badgeName) {
  const words = badgeName.split(" ");
  let initials = "";
  for (let index = 0; index < words.length && index < 2; index++) {
    initials = initials + words[index].charAt(0).toUpperCase();
  }
  return initials;
}

// Put HTML into the main area of the page
function setPageContent(html) {
  document.getElementById("page").innerHTML = html;
}

// ---------------------------------------------------------------------
// Finding lessons
// ---------------------------------------------------------------------

// All lessons in one flat list, each with its world attached
function getAllLessons() {
  const allLessons = [];
  for (let worldIndex = 0; worldIndex < COURSE.length; worldIndex++) {
    const world = COURSE[worldIndex];
    for (let lessonIndex = 0; lessonIndex < world.lessons.length; lessonIndex++) {
      allLessons.push({
        lesson: world.lessons[lessonIndex],
        world: world,
        worldNumber: worldIndex + 1,
        numberInWorld: lessonIndex + 1,
      });
    }
  }
  return allLessons;
}

// Find a lesson by its id. Returns null if it doesn't exist.
function findLessonInfo(lessonId) {
  const allLessons = getAllLessons();
  for (let index = 0; index < allLessons.length; index++) {
    if (allLessons[index].lesson.id === lessonId) {
      return allLessons[index];
    }
  }
  return null;
}

// The lesson that comes after this one (null if it's the last)
function getNextLesson(lessonId) {
  const allLessons = getAllLessons();
  for (let index = 0; index < allLessons.length - 1; index++) {
    if (allLessons[index].lesson.id === lessonId) {
      return allLessons[index + 1].lesson;
    }
  }
  return null;
}

// The lesson that comes before this one (null if it's the first)
function getPreviousLesson(lessonId) {
  const allLessons = getAllLessons();
  for (let index = 1; index < allLessons.length; index++) {
    if (allLessons[index].lesson.id === lessonId) {
      return allLessons[index - 1].lesson;
    }
  }
  return null;
}

// A lesson is unlocked if it is the first one, or the one before it is finished
function isLessonUnlocked(lessonId) {
  const previousLesson = getPreviousLesson(lessonId);
  if (previousLesson === null) {
    return true;
  }
  return Boolean(progress.completed[previousLesson.id]);
}

// The first lesson the student hasn't finished yet (null if all done)
function getFirstUnfinishedLesson() {
  const allLessons = getAllLessons();
  for (let index = 0; index < allLessons.length; index++) {
    if (!progress.completed[allLessons[index].lesson.id]) {
      return allLessons[index].lesson;
    }
  }
  return null;
}

// ---------------------------------------------------------------------
// Header (level, XP bar, streak)
// ---------------------------------------------------------------------

function renderHeaderStats() {
  const level = getLevel(progress.xp);

  // How full the XP bar is (in percent)
  let barPercent = 100;
  let xpText = progress.xp + " XP (max level!)";
  if (level.nextMinXp !== null) {
    const xpIntoLevel = progress.xp - level.minXp;
    const xpNeeded = level.nextMinXp - level.minXp;
    barPercent = Math.round((xpIntoLevel / xpNeeded) * 100);
    xpText = progress.xp + " / " + level.nextMinXp + " XP";
  }

  const streak = getVisibleStreak(progress);

  // Logged in: show avatar + name. Guest: show a "Log in" button.
  let accountHtml = `<a class="login-chip" href="#/login">Log in</a>`;
  if (currentUser !== null) {
    accountHtml = `<a class="stat-chip user-chip" href="#/account" title="Account settings">${avatarHtml(currentUser.username, currentUser.avatar, "small")} ${escapeHtml(currentUser.username)}</a>`;
  }

  document.getElementById("player-stats").innerHTML = `
    <div class="level-chip" title="Your level">
      <span class="level-number" title="Level ${level.number}">${level.number}</span>
      <div class="level-info">
        <div class="level-title">${level.title}</div>
        <div class="xp-bar"><div class="xp-fill" style="width: ${barPercent}%"></div></div>
        <div class="xp-text">${xpText}</div>
      </div>
    </div>
    <div class="stat-chip" title="Days in a row">Streak ${streak}</div>
    <a class="stat-chip" href="#/badges" title="Your badges">Badges ${progress.badges.length}</a>
    ${accountHtml}
  `;
}

// Show if Python is loading or ready (called by runner.js)
onPythonStateChange = function (state, text) {
  const statusElement = document.getElementById("python-status");
  if (!statusElement) {
    return;
  }
  statusElement.className = "python-status " + state;
  if (state === "ready") {
    statusElement.textContent = "Python ready";
  } else if (state === "failed") {
    statusElement.textContent = "Python offline";
  } else {
    statusElement.textContent = text;
  }
};

// ---------------------------------------------------------------------
// HOME PAGE: the course map
// ---------------------------------------------------------------------

function renderHomePage() {
  const doneCount = countCompletedLessons(progress);
  const totalCount = countAllLessons();
  const nextLesson = getFirstUnfinishedLesson();

  // The big button: start, continue or certificate
  let mainButton = `<a class="big-button" href="#/certificate">Get your certificate</a>`;
  if (nextLesson !== null && doneCount === 0) {
    mainButton = `<a class="big-button" href="#/lesson/${nextLesson.id}">Start learning</a>`;
  } else if (nextLesson !== null) {
    mainButton = `<a class="big-button" href="#/lesson/${nextLesson.id}">Continue: ${escapeHtml(nextLesson.title)}</a>`;
  }

  // Build one card per world
  let worldsHtml = "";
  for (let worldIndex = 0; worldIndex < COURSE.length; worldIndex++) {
    worldsHtml = worldsHtml + renderWorldCard(COURSE[worldIndex], worldIndex + 1, nextLesson);
  }

  setPageContent(`
    <section class="hero">
      <div class="hero-text">
        <h1>Learn <span class="highlight">Data Science, ML & Deep Learning</span> by actually coding.</h1>
        <p>Meet <b>Bitto</b>, a tiny robot who dreams of becoming an AI. Every lesson you learn, you teach Bitto, by writing real Python right here in your browser. No installs. No boring videos. Just code, fun and XP.</p>
        <div class="hero-actions">
          ${mainButton}
          <a class="ghost-button" href="#/playground">Open playground</a>
        </div>
        <p class="hero-progress">${doneCount} of ${totalCount} lessons done</p>
      </div>
      <div class="hero-robot" aria-hidden="true">
        <div class="robot-body">${bittoSvg(170)}</div>
        <div class="robot-bubble">${doneCount === 0 ? "Teach me Python?" : "I'm getting smarter!"}</div>
      </div>
    </section>

    <h2 class="map-title">Your learning map</h2>
    <p class="map-subtitle">Python → NumPy → Pandas → Charts → Statistics → Machine Learning → Deep Learning</p>
    <div class="worlds">${worldsHtml}</div>
  `);
}

// One world card with its lesson "stepping stones"
function renderWorldCard(world, worldNumber, nextLesson) {
  let doneInWorld = 0;
  let lessonsHtml = "";

  for (let index = 0; index < world.lessons.length; index++) {
    const lesson = world.lessons[index];
    const isDone = Boolean(progress.completed[lesson.id]);
    const isCurrent = nextLesson !== null && nextLesson.id === lesson.id;
    const isUnlocked = isLessonUnlocked(lesson.id);

    // Choose the look of the stepping stone
    let nodeClass = "locked";
    let nodeIcon = String(index + 1);
    let nodeLabel = "+" + lesson.xp + " XP";
    if (isDone) {
      doneInWorld = doneInWorld + 1;
      nodeClass = "done";
      nodeLabel = "Done";
    } else if (isCurrent || isUnlocked) {
      nodeClass = "current";
    }

    lessonsHtml = lessonsHtml + `
      <a class="lesson-node ${nodeClass}" href="#/lesson/${lesson.id}">
        <span class="node-circle">${nodeIcon}</span>
        <span class="node-title">${escapeHtml(lesson.title)}</span>
        <span class="node-xp">${nodeLabel}</span>
      </a>`;
  }

  return `
    <section class="world" style="--world-color: ${world.color}">
      <div class="world-header">
        <span class="world-number-circle">${worldNumber}</span>
        <div class="world-text">
          <div class="world-number">World ${worldNumber}</div>
          <h3>${escapeHtml(world.title)}</h3>
          <p>${escapeHtml(world.description)}</p>
        </div>
        <div class="world-count">${doneInWorld}/${world.lessons.length}</div>
      </div>
      <div class="lesson-path">${lessonsHtml}</div>
    </section>`;
}

// ---------------------------------------------------------------------
// LESSON PAGE
// ---------------------------------------------------------------------

function renderLessonPage(lessonId, skipLockCheck) {
  const info = findLessonInfo(lessonId);
  const lesson = info.lesson;

  // Locked lessons show a friendly stop sign first
  if (!skipLockCheck && !isLessonUnlocked(lessonId)) {
    renderLockedPage(lesson);
    return;
  }

  currentLesson = lesson;
  failedChecks = 0;

  const isDone = Boolean(progress.completed[lesson.id]);
  const doneLabel = isDone ? `<span class="done-tag">Completed</span>` : "";

  setPageContent(`
    <div class="lesson-layout">
      <div class="lesson-left">
        <a href="#/" class="back-link">← Back to map</a>
        <div class="lesson-meta" style="color: ${info.world.color}">
          World ${info.worldNumber} · ${escapeHtml(info.world.title)} · Lesson ${info.numberInWorld} of ${info.world.lessons.length}
        </div>
        <h1 class="lesson-title">${escapeHtml(lesson.title)} ${doneLabel}</h1>

        <div class="bitto-says">
          <div class="bitto-avatar">${bittoSvg(56)}</div>
          <div class="speech-bubble">${lesson.story}</div>
        </div>

        <div class="card concept">
          <div class="card-title">Learn</div>
          ${lesson.concept}
        </div>

        <div class="card example">
          <div class="card-title">Example</div>
          <pre class="code-block">${escapeHtml(lesson.example)}</pre>
          <button class="small-button" id="load-example-button">Try this example in the editor</button>
        </div>

        <div class="card challenge">
          <div class="card-title">Your challenge <span class="xp-pill">+${lesson.xp} XP</span></div>
          ${lesson.task}
          <div class="help-row">
            <button class="small-button" id="hint-button">Show hint</button>
            <button class="small-button" id="solution-button" disabled>Solution (after 2 tries)</button>
          </div>
          <div id="hint-area" class="hint-area hidden"></div>
          <div id="solution-area" class="solution-area hidden"></div>
          <p class="help-note">Solving it without hint or solution gives +${NO_HELP_BONUS_XP} bonus XP. Using the solution gives half XP.</p>
        </div>
      </div>

      <div class="lesson-right">
        ${renderEditorPanel(true)}
      </div>
    </div>
  `);

  // Start with the saved draft if there is one, otherwise the starter code
  const savedDraft = loadDraft(lesson.id);
  const startingCode = savedDraft !== null ? savedDraft : lesson.starter;
  createEditor(startingCode);

  // Connect the buttons
  document.getElementById("load-example-button").onclick = function () {
    editor.setValue(lesson.example);
    showFeedback("info", "Example loaded! Press Run to see what it does. Press Reset to get back to the challenge.");
  };
  document.getElementById("hint-button").onclick = showHint;
  document.getElementById("solution-button").onclick = showSolution;
  connectEditorButtons(true);
}

// Page shown when a lesson is still locked
function renderLockedPage(lesson) {
  currentLesson = null;
  const previousLesson = getPreviousLesson(lesson.id);
  setPageContent(`
    <div class="center-card">
      <h1>"${escapeHtml(lesson.title)}" is locked</h1>
      <p>Bitto says: finish <b>${escapeHtml(previousLesson.title)}</b> first, so you have all the tools you need!</p>
      <div class="hero-actions center">
        <a class="big-button" href="#/lesson/${previousLesson.id}">Go to ${escapeHtml(previousLesson.title)}</a>
        <a class="ghost-button" href="#/lesson/${lesson.id}/anyway">I know this already, let me in</a>
      </div>
    </div>
  `);
}

// The editor + output panel (used by lessons and the playground)
function renderEditorPanel(hasCheckButton) {
  let checkButton = "";
  if (hasCheckButton) {
    checkButton = `<button class="check-button" id="check-button" title="Check your answer">Check answer</button>`;
  }

  return `
    <div class="editor-card">
      <div class="editor-toolbar">
        <span class="file-name">main.py</span>
        <div class="toolbar-buttons">
          <button class="tool-button" id="reset-button" title="Start this code again">Reset</button>
          <button class="tool-button stop" id="stop-button" title="Stop running code" disabled>Stop</button>
          <button class="run-button" id="run-button" title="Run (Ctrl + Enter)">Run</button>
          ${checkButton}
        </div>
      </div>
      <div id="editor"></div>
    </div>
    <div class="output-card">
      <div class="output-title">
        <span>Output</span>
        <span id="run-status" class="run-status"></span>
      </div>
      <pre id="output-text" class="output-text"><span class="muted">Press Run to see what your code prints.</span></pre>
      <div id="chart-area" class="chart-area"></div>
      <div id="feedback"></div>
    </div>`;
}

// Create the CodeMirror editor inside <div id="editor">
function createEditor(startingCode) {
  editor = CodeMirror(document.getElementById("editor"), {
    value: startingCode,
    mode: "python",
    theme: "dracula",
    lineNumbers: true,
    indentUnit: 4,
    matchBrackets: true,
    extraKeys: {
      // Tab inserts 4 spaces (or indents the selected lines)
      Tab: function (codeMirror) {
        if (codeMirror.somethingSelected()) {
          codeMirror.indentSelection("add");
        } else {
          codeMirror.execCommand("insertSoftTab");
        }
      },
      "Shift-Tab": function (codeMirror) {
        codeMirror.indentSelection("subtract");
      },
      // Ctrl + Enter runs the code
      "Ctrl-Enter": function () {
        runEditorCode(false);
      },
    },
  });

  // Save the draft every time the code changes (lessons only)
  editor.on("change", function () {
    if (currentLesson !== null) {
      saveDraft(currentLesson.id, editor.getValue());
    }
  });
}

// Connect Run / Check / Reset / Stop buttons
function connectEditorButtons(isLesson) {
  document.getElementById("run-button").onclick = function () {
    runEditorCode(false);
  };

  document.getElementById("stop-button").onclick = function () {
    stopPythonCode();
  };

  document.getElementById("reset-button").onclick = function () {
    const wantsReset = confirm("Reset the editor? Your current code will be replaced.");
    if (!wantsReset) {
      return;
    }
    if (isLesson) {
      editor.setValue(currentLesson.starter);
      deleteDraft(currentLesson.id);
    } else {
      editor.setValue(PLAYGROUND_STARTER);
    }
  };

  if (isLesson) {
    document.getElementById("check-button").onclick = function () {
      runEditorCode(true);
    };
  }
}

// ---------------------------------------------------------------------
// Running code
// ---------------------------------------------------------------------

// Disable buttons while code runs (Stop is the only one that works then)
function setRunningState(isRunning) {
  codeIsRunning = isRunning;
  document.getElementById("run-button").disabled = isRunning;
  document.getElementById("stop-button").disabled = !isRunning;
  const checkButton = document.getElementById("check-button");
  if (checkButton) {
    checkButton.disabled = isRunning;
  }
}

// Show a small status text next to "Output"
function showRunStatus(text) {
  const statusElement = document.getElementById("run-status");
  if (statusElement) {
    statusElement.textContent = text;
  }
}

// Run the code in the editor. If shouldCheck is true, also check the answer.
async function runEditorCode(shouldCheck) {
  if (codeIsRunning) {
    return;
  }

  // Remember which page we started on (the student might leave while it runs)
  const lessonAtStart = currentLesson;

  setRunningState(true);
  document.getElementById("output-text").innerHTML = `<span class="muted">Bitto is thinking...</span>`;
  document.getElementById("chart-area").innerHTML = "";
  document.getElementById("feedback").innerHTML = "";
  showRunStatus("");

  let checkCode = "";
  if (shouldCheck && currentLesson !== null) {
    checkCode = currentLesson.check;
  }

  const result = await runPythonCode(editor.getValue(), checkCode, showRunStatus);

  // If the student left the page, ignore the result
  if (currentLesson !== lessonAtStart || !document.getElementById("output-text")) {
    codeIsRunning = false;
    return;
  }

  setRunningState(false);
  showRunStatus("");
  showRunResult(result);

  if (shouldCheck) {
    handleCheckResult(result);
  }
}

// Show printed output, errors and charts
function showRunResult(result) {
  const outputElement = document.getElementById("output-text");

  // Printed output (cut very long output so the page stays fast)
  let outputText = result.output;
  if (outputText.length > 20000) {
    outputText = outputText.slice(0, 20000) + "\n... (output cut, it was very long!)";
  }

  let outputHtml = escapeHtml(outputText);
  if (outputText === "" && result.error === "") {
    outputHtml = `<span class="muted">(Your code ran, but didn't print anything. Use print() to show values.)</span>`;
  }

  // Errors are shown in red with a friendly tip
  if (result.error !== "") {
    outputHtml = outputHtml + `<span class="error-text">${escapeHtml(result.error)}</span>`;
    const tip = getErrorTip(result.error);
    if (tip !== "") {
      showFeedback("error", "Bitto's tip: " + tip);
    }
  }
  outputElement.innerHTML = outputHtml;

  // Charts
  let chartsHtml = "";
  for (let index = 0; index < result.images.length; index++) {
    chartsHtml = chartsHtml + `<img alt="Chart made by your code" src="data:image/png;base64,${result.images[index]}">`;
  }
  document.getElementById("chart-area").innerHTML = chartsHtml;
}

// Find a friendly tip for an error message
function getErrorTip(errorText) {
  for (let index = 0; index < ERROR_TIPS.length; index++) {
    if (errorText.includes(ERROR_TIPS[index].name)) {
      return ERROR_TIPS[index].tip;
    }
  }
  return "";
}

// Show a colourful message box under the output
function showFeedback(kind, text) {
  document.getElementById("feedback").innerHTML = `<div class="feedback ${kind}">${escapeHtml(text)}</div>`;
}

// Decide what happens after "Check answer"
function handleCheckResult(result) {
  // The code crashed, so the check did not run
  if (!result.checked) {
    failedChecks = failedChecks + 1;
    updateSolutionButton();
    if (result.error !== "" && getErrorTip(result.error) === "") {
      showFeedback("error", "Your code has an error. Fix it first, then check again!");
    }
    return;
  }

  // Correct!
  if (result.passed) {
    const report = completeLesson(progress, currentLesson);
    renderHeaderStats();
    showFeedback("success", "Correct! " + pickRandom(SUCCESS_LINES));
    showCelebration(report);
    return;
  }

  // Wrong: show the check's message
  failedChecks = failedChecks + 1;
  updateSolutionButton();
  document.getElementById("feedback").innerHTML = `
    <div class="feedback warning">
      <div class="feedback-title">${escapeHtml(pickRandom(TRY_AGAIN_LINES))}</div>
      <div>${escapeHtml(result.message)}</div>
    </div>`;
}

// ---------------------------------------------------------------------
// Hint and solution
// ---------------------------------------------------------------------

function showHint() {
  progress.hintsUsed[currentLesson.id] = true;
  saveProgress(progress);
  const hintArea = document.getElementById("hint-area");
  hintArea.textContent = currentLesson.hint;
  hintArea.classList.remove("hidden");
}

// The solution button unlocks after 2 wrong tries
function updateSolutionButton() {
  const solutionButton = document.getElementById("solution-button");
  if (!solutionButton) {
    return;
  }
  if (failedChecks >= 2) {
    solutionButton.disabled = false;
    solutionButton.textContent = "Show solution";
  } else {
    const triesLeft = 2 - failedChecks;
    solutionButton.textContent = "Solution (after " + triesLeft + " more " + (triesLeft === 1 ? "try" : "tries") + ")";
  }
}

function showSolution() {
  const isDone = Boolean(progress.completed[currentLesson.id]);
  if (!isDone) {
    const wantsSolution = confirm("Peek at the solution? You'll get half XP for this lesson. Try to understand every line!");
    if (!wantsSolution) {
      return;
    }
  }
  progress.solutionsSeen[currentLesson.id] = true;
  saveProgress(progress);

  const solutionArea = document.getElementById("solution-area");
  solutionArea.innerHTML = `
    <pre class="code-block">${escapeHtml(currentLesson.solution)}</pre>
    <button class="small-button" id="use-solution-button">Put it in the editor</button>`;
  solutionArea.classList.remove("hidden");

  document.getElementById("use-solution-button").onclick = function () {
    editor.setValue(currentLesson.solution);
  };
}

// ---------------------------------------------------------------------
// Celebration popup + confetti
// ---------------------------------------------------------------------

function showCelebration(report) {
  const nextLesson = getNextLesson(currentLesson.id);

  // XP lines
  let xpHtml = "";
  if (report.firstTime) {
    xpHtml = `<div class="xp-earned">+${report.xpEarned} XP</div>`;
    if (report.bonusXp > 0) {
      xpHtml = xpHtml + `<div class="bonus-line">+${report.bonusXp} bonus XP for solving it all by yourself!</div>`;
    }
    if (report.usedSolution) {
      xpHtml = xpHtml + `<div class="bonus-line">(Half XP because you used the solution. Next time you'll crack it alone!)</div>`;
    }
  } else {
    xpHtml = `<div class="bonus-line">You already finished this lesson. No new XP, but Bitto still loves it</div>`;
  }

  // Level up line
  let levelHtml = "";
  if (report.leveledUp) {
    levelHtml = `<div class="level-up">LEVEL UP! You are now a <b>${report.newLevel.title}</b></div>`;
  }

  // New badges
  let badgesHtml = "";
  for (let index = 0; index < report.newBadges.length; index++) {
    const badge = report.newBadges[index];
    badgesHtml = badgesHtml + `<div class="new-badge"><span class="badge-icon small">${badgeInitials(badge.name)}</span> New badge: <b>${escapeHtml(badge.name)}</b></div>`;
  }

  // Next lesson button (or certificate at the very end)
  let nextButton = `<a class="big-button" href="#/certificate" id="modal-next">Get your certificate</a>`;
  if (nextLesson !== null) {
    nextButton = `<a class="big-button" href="#/lesson/${nextLesson.id}" id="modal-next">Next: ${escapeHtml(nextLesson.title)} →</a>`;
  }

  showModal(`
    <div class="celebration">
      <div class="bounce">${bittoSvg(96)}</div>
      <h2>Lesson complete!</h2>
      <p>${escapeHtml(pickRandom(SUCCESS_LINES))}</p>
      ${xpHtml}
      ${levelHtml}
      ${badgesHtml}
      <div class="hero-actions center">
        ${nextButton}
        <button class="ghost-button" id="modal-stay">Stay here</button>
      </div>
    </div>
  `);

  document.getElementById("modal-stay").onclick = closeModal;
  document.getElementById("modal-next").onclick = closeModal;
  launchConfetti();
}

function showModal(innerHtml) {
  const modal = document.getElementById("modal");
  modal.innerHTML = `<div class="modal-box">${innerHtml}</div>`;
  modal.classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modal").classList.add("hidden");
}

// Drop 80 coloured paper pieces from the top of the screen
function launchConfetti() {
  const colors = ["#6c4cf1", "#ffc83d", "#22c55e", "#ff6b6b", "#0ea5e9", "#ec4899"];
  const confettiBox = document.createElement("div");
  confettiBox.className = "confetti-box";

  for (let index = 0; index < 80; index++) {
    const piece = document.createElement("div");
    piece.className = "confetti";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.backgroundColor = pickRandom(colors);
    piece.style.animationDelay = Math.random() * 0.6 + "s";
    piece.style.animationDuration = 1.8 + Math.random() * 1.5 + "s";
    confettiBox.appendChild(piece);
  }

  document.body.appendChild(confettiBox);

  // Remove the confetti after the animation
  setTimeout(function () {
    confettiBox.remove();
  }, 4000);
}

// ---------------------------------------------------------------------
// PLAYGROUND PAGE
// ---------------------------------------------------------------------

const PLAYGROUND_STARTER = `# Welcome to the playground! Write any Python you like.
# Available libraries: numpy, pandas, matplotlib, scikit-learn

import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 10, 100)
plt.plot(x, np.sin(x), label="sin")
plt.plot(x, np.cos(x), label="cos")
plt.legend()
plt.title("Bitto's wavy dance moves")
plt.show()

print("Hello from the playground!")
`;

function renderPlaygroundPage() {
  currentLesson = null;
  setPageContent(`
    <div class="playground">
      <h1>Playground</h1>
      <p class="muted">Experiment freely. Nothing is checked here, it's your sandbox. Press Ctrl + Enter to run.</p>
      ${renderEditorPanel(false)}
    </div>
  `);
  createEditor(PLAYGROUND_STARTER);
  connectEditorButtons(false);
}

// ---------------------------------------------------------------------
// BADGES PAGE
// ---------------------------------------------------------------------

function renderBadgesPage() {
  currentLesson = null;
  const level = getLevel(progress.xp);

  let badgesHtml = "";
  for (let index = 0; index < BADGES.length; index++) {
    const badge = BADGES[index];
    const earned = progress.badges.includes(badge.id);
    badgesHtml = badgesHtml + `
      <div class="badge-card ${earned ? "earned" : "not-earned"}">
        <div class="badge-icon">${earned ? badgeInitials(badge.name) : "?"}</div>
        <div class="badge-name">${escapeHtml(badge.name)}</div>
        <div class="badge-description">${escapeHtml(badge.description)}</div>
      </div>`;
  }

  // List of all levels
  let levelsHtml = "";
  for (let index = 0; index < LEVELS.length; index++) {
    const levelInfo = LEVELS[index];
    const reached = progress.xp >= levelInfo.minXp;
    levelsHtml = levelsHtml + `<li class="${reached ? "reached" : ""}"><b>Lv ${index + 1}</b>&nbsp;${levelInfo.title} <span>${levelInfo.minXp} XP</span></li>`;
  }

  // Account box: who is logged in, or an invitation to sign up
  let accountBoxHtml = `
    <div class="account-box">
      <span>You are learning as a <b>guest</b>. Progress is only saved in this browser.</span>
      <a class="small-button" href="#/signup">Create an account</a>
    </div>`;
  if (currentUser !== null) {
    accountBoxHtml = `
      <div class="account-box">
        <span class="account-avatar">${avatarHtml(currentUser.username, currentUser.avatar, "medium")}</span>
        <span>Logged in as <b>${escapeHtml(currentUser.username)}</b>. Your progress is saved to your account.</span>
        <a class="small-button" href="#/account">Account settings</a>
      </div>`;
  }

  setPageContent(`
    <div class="badges-page">
      <h1>Your trophy room</h1>
      ${accountBoxHtml}
      <div class="stats-row">
        <div class="stat-box"><div class="stat-number">${progress.xp}</div><div>Total XP</div></div>
        <div class="stat-box"><div class="stat-number">Lv ${level.number}</div><div>${level.title}</div></div>
        <div class="stat-box"><div class="stat-number">${countCompletedLessons(progress)}/${countAllLessons()}</div><div>Lessons</div></div>
        <div class="stat-box"><div class="stat-number">${getVisibleStreak(progress)}</div><div>Day streak</div></div>
      </div>
      <h2>Badges</h2>
      <div class="badge-grid">${badgesHtml}</div>
      <h2>Levels</h2>
      <ul class="level-list">${levelsHtml}</ul>
      <button class="danger-button" id="reset-progress-button">Start the whole course again</button>
    </div>
  `);

  const logoutButton = document.getElementById("logout-button");
  if (logoutButton) {
    logoutButton.onclick = async function () {
      logoutButton.disabled = true;
      await logOut();
      renderHeaderStats();
      window.location.hash = "#/";
    };
  }

  // Logged-in accounts keep their progress on the server, so only guests can reset
  const resetButton = document.getElementById("reset-progress-button");
  if (currentUser !== null) {
    resetButton.remove();
    return;
  }
  resetButton.onclick = function () {
    const sure = confirm("This deletes ALL your XP, badges and progress. Are you sure?");
    if (sure) {
      clearLocalProgress();
      renderHeaderStats();
      window.location.hash = "#/";
    }
  };
}

// ---------------------------------------------------------------------
// LOG IN / SIGN UP PAGE
// ---------------------------------------------------------------------

// mode is "login" or "signup"
function renderAuthPage(mode) {
  currentLesson = null;

  // Already logged in: nothing to do here
  if (currentUser !== null) {
    setPageContent(`
      <div class="center-card">
        <div class="center-avatar">${avatarHtml(currentUser.username, currentUser.avatar, "large")}</div>
        <h1>You're logged in as ${escapeHtml(currentUser.username)}</h1>
        <div class="hero-actions center">
          <a class="big-button" href="#/">Back to the map</a>
          <a class="ghost-button" href="#/leaderboard">Leaderboard</a>
        </div>
      </div>`);
    return;
  }

  const isSignup = mode === "signup";

  // Avatar picker (sign up only)
  let avatarHtml = "";
  if (isSignup) {
    let avatarButtons = "";
    for (let index = 0; index < AVATARS.length; index++) {
      const selectedClass = index === 0 ? "selected" : "";
      avatarButtons = avatarButtons + `<button type="button" class="avatar-option ${selectedClass}" data-avatar="${AVATARS[index]}" style="background: ${AVATAR_COLORS[AVATARS[index]]}" title="${AVATARS[index]}" aria-label="${AVATARS[index]}"></button>`;
    }
    avatarHtml = `
      <label>Pick your colour</label>
      <div class="avatar-picker" id="avatar-picker">${avatarButtons}</div>`;
  }

  // Sign up asks for an email (needed to reset a forgotten password)
  let emailHtml = "";
  if (isSignup) {
    emailHtml = `
      <label for="email-input">Email <span class="label-note">(only used to reset your password)</span></label>
      <input id="email-input" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com">`;
  }

  // Log in shows a "Forgot password?" link
  let forgotLinkHtml = "";
  if (!isSignup) {
    forgotLinkHtml = `<a class="forgot-link" href="#/forgot-password">Forgot password?</a>`;
  }

  // Tell guests their progress will be kept
  let keepProgressNote = "";
  if (countCompletedLessons(progress) > 0) {
    keepProgressNote = `<p class="keep-note">Your ${countCompletedLessons(progress)} finished lesson(s) and ${progress.xp} XP will be saved to your account.</p>`;
  }

  setPageContent(`
    <div class="auth-card">
      <h1>${isSignup ? "Join Datasikho" : "Welcome back!"}</h1>
      <p class="muted">${isSignup ? "Save your progress and climb the leaderboard." : "Log in to continue where you left off."}</p>
      <div class="auth-tabs">
        <a href="#/login" class="${isSignup ? "" : "active"}">Log in</a>
        <a href="#/signup" class="${isSignup ? "active" : ""}">Sign up</a>
      </div>
      <form id="auth-form" class="auth-form">
        <label for="username-input">Username</label>
        <input id="username-input" type="text" autocomplete="username" maxlength="20" required
               placeholder="${isSignup ? "3-20 letters, numbers or _" : "Your username"}">
        ${emailHtml}
        <label for="password-input">Password</label>
        ${passwordInputHtml("password-input", isSignup ? "new-password" : "current-password", isSignup ? "At least 6 characters" : "Your password")}
        ${forgotLinkHtml}
        ${avatarHtml}
        ${keepProgressNote}
        <div id="auth-error" class="feedback error hidden"></div>
        <button type="submit" class="big-button" id="auth-submit">${isSignup ? "Create account" : "Log in"}</button>
      </form>
    </div>`);

  connectPasswordToggles();

  // Clicking an avatar selects it
  let chosenAvatar = AVATARS[0];
  if (isSignup) {
    const avatarOptions = document.querySelectorAll(".avatar-option");
    for (let index = 0; index < avatarOptions.length; index++) {
      avatarOptions[index].onclick = function () {
        for (let otherIndex = 0; otherIndex < avatarOptions.length; otherIndex++) {
          avatarOptions[otherIndex].classList.remove("selected");
        }
        avatarOptions[index].classList.add("selected");
        chosenAvatar = avatarOptions[index].getAttribute("data-avatar");
      };
    }
  }

  // Sending the form
  document.getElementById("auth-form").onsubmit = async function (event) {
    event.preventDefault(); // stop the browser from reloading the page

    const username = document.getElementById("username-input").value.trim();
    const password = document.getElementById("password-input").value;
    const submitButton = document.getElementById("auth-submit");
    const errorBox = document.getElementById("auth-error");

    submitButton.disabled = true;
    errorBox.classList.add("hidden");

    let errorText = "";
    if (isSignup) {
      const email = document.getElementById("email-input").value.trim();
      errorText = await signUp(username, email, password, chosenAvatar);
    } else {
      errorText = await logIn(username, password);
    }

    if (errorText !== "") {
      errorBox.textContent = errorText;
      errorBox.classList.remove("hidden");
      submitButton.disabled = false;
      return;
    }

    // Success! Go to the map
    renderHeaderStats();
    window.location.hash = "#/";
  };
}

// ---------------------------------------------------------------------
// Password fields with a Show / Hide button
// ---------------------------------------------------------------------

function passwordInputHtml(inputId, autocomplete, placeholder) {
  return `
    <div class="password-field">
      <input id="${inputId}" type="password" autocomplete="${autocomplete}" maxlength="100" required placeholder="${placeholder}">
      <button type="button" class="toggle-password" data-target="${inputId}" aria-label="Show password">Show</button>
    </div>`;
}

// Make every Show / Hide button on the page switch its password between hidden and visible
function connectPasswordToggles() {
  const toggleButtons = document.querySelectorAll(".toggle-password");
  for (let index = 0; index < toggleButtons.length; index++) {
    const button = toggleButtons[index];
    button.onclick = function () {
      const input = document.getElementById(button.getAttribute("data-target"));
      if (input.type === "password") {
        input.type = "text";
        button.textContent = "Hide";
        button.setAttribute("aria-label", "Hide password");
      } else {
        input.type = "password";
        button.textContent = "Show";
        button.setAttribute("aria-label", "Show password");
      }
    };
  }
}

// Show a green (ok) or red (error) message inside a box
function showFormMessage(boxId, isOk, text) {
  const box = document.getElementById(boxId);
  box.className = "feedback " + (isOk ? "success" : "error");
  box.textContent = text;
}

// ---------------------------------------------------------------------
// FORGOT PASSWORD PAGE: ask for a reset email
// ---------------------------------------------------------------------

function renderForgotPasswordPage() {
  currentLesson = null;
  setPageContent(`
    <div class="auth-card">
      <h1>Forgot your password?</h1>
      <p class="muted">No problem! Type the email you signed up with and Bitto will send you a link to choose a new one.</p>
      <form id="forgot-form" class="auth-form">
        <label for="forgot-email-input">Email</label>
        <input id="forgot-email-input" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com">
        <div id="forgot-message" class="hidden"></div>
        <button type="submit" class="big-button" id="forgot-submit">Send reset link</button>
      </form>
      <p class="auth-footer"><a href="#/login">← Back to log in</a></p>
    </div>`);

  document.getElementById("forgot-form").onsubmit = async function (event) {
    event.preventDefault();
    const submitButton = document.getElementById("forgot-submit");
    submitButton.disabled = true;

    const email = document.getElementById("forgot-email-input").value.trim();
    const answer = await requestPasswordReset(email);
    showFormMessage("forgot-message", answer.ok, answer.message);

    // Let them send again after a short wait (in case of a typo)
    setTimeout(function () {
      if (document.getElementById("forgot-submit")) {
        submitButton.disabled = false;
      }
    }, 5000);
  };
}

// ---------------------------------------------------------------------
// RESET PASSWORD PAGE: opened from the link in the email
// ---------------------------------------------------------------------

function renderResetPasswordPage(token) {
  currentLesson = null;
  setPageContent(`
    <div class="auth-card">
      <h1>Choose a new password</h1>
      <p class="muted">Pick something you'll remember (at least 6 characters).</p>
      <form id="reset-form" class="auth-form">
        <label for="new-password-input">New password</label>
        ${passwordInputHtml("new-password-input", "new-password", "At least 6 characters")}
        <label for="repeat-password-input">Type it again</label>
        ${passwordInputHtml("repeat-password-input", "new-password", "Same password again")}
        <div id="reset-message" class="hidden"></div>
        <button type="submit" class="big-button" id="reset-submit">Save new password</button>
      </form>
      <p class="auth-footer"><a href="#/forgot-password">Link not working? Get a new one</a></p>
    </div>`);
  connectPasswordToggles();

  document.getElementById("reset-form").onsubmit = async function (event) {
    event.preventDefault();
    const newPassword = document.getElementById("new-password-input").value;
    const repeatPassword = document.getElementById("repeat-password-input").value;

    // Check on this side first, so the student gets a quick answer
    if (newPassword !== repeatPassword) {
      showFormMessage("reset-message", false, "The two passwords are not the same.");
      return;
    }

    const submitButton = document.getElementById("reset-submit");
    submitButton.disabled = true;
    const answer = await resetPassword(token, newPassword);
    showFormMessage("reset-message", answer.ok, answer.message);

    if (!answer.ok) {
      submitButton.disabled = false;
      return;
    }

    // Logged in with the new password: go to the map after a moment
    renderHeaderStats();
    setTimeout(function () {
      window.location.hash = "#/";
    }, 1500);
  };
}

// ---------------------------------------------------------------------
// ACCOUNT SETTINGS PAGE: change password, change email, log out
// ---------------------------------------------------------------------

function renderAccountPage() {
  currentLesson = null;

  // Guests have no account settings: send them to log in
  if (currentUser === null) {
    setPageContent(`
      <div class="center-card">
        <h1>You're not logged in</h1>
        <p>Log in or create a free account to save your progress and join the leaderboard.</p>
        <div class="hero-actions center">
          <a class="big-button" href="#/login">Log in</a>
          <a class="ghost-button" href="#/signup">Sign up</a>
        </div>
      </div>`);
    return;
  }

  // Older accounts may have no email yet: warn them, because they can't reset their password
  let emailText = escapeHtml(currentUser.email);
  let noEmailWarning = "";
  if (currentUser.email === "") {
    emailText = `<span class="muted">not set</span>`;
    noEmailWarning = `<div class="feedback warning">Add an email below, otherwise you can't reset your password if you forget it.</div>`;
  }

  setPageContent(`
    <div class="account-page">
      <h1>Account settings</h1>

      <div class="card profile-card">
        ${avatarHtml(currentUser.username, currentUser.avatar, "large")}
        <div class="profile-info">
          <div class="profile-name">${escapeHtml(currentUser.username)}</div>
          <div class="muted">${emailText}</div>
          <div class="muted">${getLevel(progress.xp).title} · ${progress.xp} XP</div>
        </div>
        <button class="small-button" id="logout-button">Log out</button>
      </div>
      ${noEmailWarning}

      <div class="settings-grid">
        <form class="card auth-form" id="change-password-form">
          <div class="card-title">Change password</div>
          <label for="current-password-input">Current password</label>
          ${passwordInputHtml("current-password-input", "current-password", "Your current password")}
          <label for="changed-password-input">New password</label>
          ${passwordInputHtml("changed-password-input", "new-password", "At least 6 characters")}
          <label for="changed-repeat-input">Type the new password again</label>
          ${passwordInputHtml("changed-repeat-input", "new-password", "Same new password")}
          <div id="change-password-message" class="hidden"></div>
          <button type="submit" class="big-button" id="change-password-submit">Change password</button>
          <p class="help-note">For safety, this logs you out on all your other devices.</p>
        </form>

        <form class="card auth-form" id="change-email-form">
          <div class="card-title">${currentUser.email === "" ? "Add" : "Change"} email</div>
          <label for="new-email-input">New email</label>
          <input id="new-email-input" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com">
          <label for="email-password-input">Your password</label>
          ${passwordInputHtml("email-password-input", "current-password", "To confirm it's really you")}
          <div id="change-email-message" class="hidden"></div>
          <button type="submit" class="big-button" id="change-email-submit">Save email</button>
          <p class="help-note">Password reset links are sent to this email.</p>
        </form>
      </div>
    </div>`);
  connectPasswordToggles();

  // Log out
  document.getElementById("logout-button").onclick = async function () {
    document.getElementById("logout-button").disabled = true;
    await logOut();
    renderHeaderStats();
    window.location.hash = "#/";
  };

  // Change password
  document.getElementById("change-password-form").onsubmit = async function (event) {
    event.preventDefault();
    const currentPassword = document.getElementById("current-password-input").value;
    const newPassword = document.getElementById("changed-password-input").value;
    const repeatPassword = document.getElementById("changed-repeat-input").value;

    if (newPassword !== repeatPassword) {
      showFormMessage("change-password-message", false, "The two new passwords are not the same.");
      return;
    }

    const submitButton = document.getElementById("change-password-submit");
    submitButton.disabled = true;
    const answer = await changePassword(currentPassword, newPassword);
    showFormMessage("change-password-message", answer.ok, answer.message);
    submitButton.disabled = false;

    // Empty the fields after a successful change
    if (answer.ok) {
      document.getElementById("current-password-input").value = "";
      document.getElementById("changed-password-input").value = "";
      document.getElementById("changed-repeat-input").value = "";
    }
  };

  // Change email
  document.getElementById("change-email-form").onsubmit = async function (event) {
    event.preventDefault();
    const newEmail = document.getElementById("new-email-input").value.trim();
    const password = document.getElementById("email-password-input").value;

    const submitButton = document.getElementById("change-email-submit");
    submitButton.disabled = true;
    const answer = await changeEmail(newEmail, password);
    submitButton.disabled = false;

    if (!answer.ok) {
      showFormMessage("change-email-message", false, answer.message);
      return;
    }
    // Redraw the page so the new email shows at the top, then show the success message
    renderAccountPage();
    showFormMessage("change-email-message", true, answer.message);
  };
}

// ---------------------------------------------------------------------
// LEADERBOARD PAGE
// ---------------------------------------------------------------------

let leaderboardPeriod = "week";   // "week" or "all"

function renderLeaderboardPage() {
  currentLesson = null;

  let joinBanner = "";
  if (currentUser === null) {
    joinBanner = `
      <div class="account-box">
        <span>Want to see your name here? Create a free account. Your progress so far is kept!</span>
        <a class="small-button" href="#/signup">Sign up</a>
      </div>`;
  }

  setPageContent(`
    <div class="leaderboard-page">
      <h1>Leaderboard</h1>
      <p class="muted">Finish lessons to earn XP and climb up. Solving without hints gives bonus XP!</p>
      ${joinBanner}
      <div class="auth-tabs leaderboard-tabs">
        <button type="button" id="week-tab" class="${leaderboardPeriod === "week" ? "active" : ""}">This week</button>
        <button type="button" id="all-tab" class="${leaderboardPeriod === "all" ? "active" : ""}">All time</button>
      </div>
      <div id="leaderboard-list" class="leaderboard-list"><p class="muted">Loading the champions...</p></div>
    </div>`);

  document.getElementById("week-tab").onclick = function () {
    leaderboardPeriod = "week";
    renderLeaderboardPage();
  };
  document.getElementById("all-tab").onclick = function () {
    leaderboardPeriod = "all";
    renderLeaderboardPage();
  };

  loadLeaderboardList(leaderboardPeriod);
}

// Ask the server for the leaderboard and draw the rows
async function loadLeaderboardList(period) {
  const board = await fetchLeaderboard(period);

  // The student may have left the page (or switched tabs) while we waited
  const listElement = document.getElementById("leaderboard-list");
  if (!listElement || period !== leaderboardPeriod) {
    return;
  }

  if (board === null) {
    listElement.innerHTML = `<div class="feedback error">Couldn't load the leaderboard. Is the Datasikho server running?</div>`;
    return;
  }

  if (board.entries.length === 0) {
    const emptyText = period === "week" ? "Nobody has earned XP this week yet. Be the first!" : "No players yet. Be the first!";
    listElement.innerHTML = `<p class="empty-board">${emptyText}</p>`;
    return;
  }

  // One row per student
  let rowsHtml = "";
  for (let index = 0; index < board.entries.length; index++) {
    rowsHtml = rowsHtml + renderLeaderboardRow(board.entries[index]);
  }

  // If I'm not in the top list, show my row at the bottom
  let myRowHtml = "";
  if (currentUser !== null && board.my_entry === null) {
    myRowHtml = `<p class="muted my-rank-note">You haven't earned XP ${period === "week" ? "this week" : "yet"}. Finish a lesson to join the board!</p>`;
  } else if (board.my_entry !== null && board.my_entry.rank > board.entries.length) {
    myRowHtml = `<div class="my-rank-gap">⋯</div>` + renderLeaderboardRow(board.my_entry);
  }

  listElement.innerHTML = rowsHtml + myRowHtml + `<p class="muted players-count">${board.total_players} player(s) on this board</p>`;
}

// One leaderboard row
function renderLeaderboardRow(entry) {
  // Medals for the top 3
  let rankClass = "";
  if (entry.rank === 1) {
    rankClass = "gold";
  } else if (entry.rank === 2) {
    rankClass = "silver";
  } else if (entry.rank === 3) {
    rankClass = "bronze";
  }

  const isMe = currentUser !== null && entry.username === currentUser.username;
  const level = getLevel(entry.total_xp);   // level is based on ALL-time XP

  return `
    <div class="leaderboard-row ${isMe ? "me" : ""} ${entry.rank <= 3 ? "top-three" : ""}">
      <div class="board-rank ${rankClass}">${entry.rank}</div>
      <div class="board-avatar">${avatarHtml(entry.username, entry.avatar, "medium")}</div>
      <div class="board-name">
        <div><b>${escapeHtml(entry.username)}</b> ${isMe ? `<span class="you-tag">you</span>` : ""}</div>
        <div class="board-level">${level.title} · ${entry.lessons_done} lesson(s)</div>
      </div>
      <div class="board-xp">${entry.xp} XP</div>
    </div>`;
}

// ---------------------------------------------------------------------
// CERTIFICATE PAGE
// ---------------------------------------------------------------------

function renderCertificatePage() {
  currentLesson = null;
  const doneCount = countCompletedLessons(progress);
  const totalCount = countAllLessons();

  // Not finished yet: show how much is left
  if (doneCount < totalCount) {
    setPageContent(`
      <div class="center-card">
        <h1>Certificate locked</h1>
        <p>Finish all ${totalCount} lessons to turn Bitto into a real AI and get your certificate. You have ${totalCount - doneCount} to go!</p>
        <a class="big-button" href="#/">Back to the map</a>
      </div>
    `);
    return;
  }

  const shownName = progress.studentName !== "" ? progress.studentName : "Your Name";

  setPageContent(`
    <div class="certificate-page">
      <div class="name-row no-print">
        <label for="name-input">Name on certificate:</label>
        <input id="name-input" type="text" maxlength="40" value="${escapeHtml(progress.studentName)}" placeholder="Type your name">
        <button class="small-button" onclick="window.print()">Print / Save as PDF</button>
      </div>
      <div class="certificate">
        <div class="certificate-top">${bittoSvg(56)}<div>Datasikho</div></div>
        <div class="certificate-label">Certificate of Completion</div>
        <p>This certifies that</p>
        <div class="certificate-name" id="certificate-name">${escapeHtml(shownName)}</div>
        <p>taught Bitto the robot everything from Python basics to neural networks, and completed the course</p>
        <div class="certificate-course">Data Science, Machine Learning & Deep Learning</div>
        <p class="certificate-details">${totalCount} lessons · ${progress.xp} XP · ${progress.badges.length} badges · ${todayText()}</p>
        <div class="certificate-seal">Datasikho<br>Graduate</div>
      </div>
    </div>
  `);

  // Update the name live while typing
  document.getElementById("name-input").oninput = function (event) {
    progress.studentName = event.target.value;
    saveProgress(progress);
    const nameText = progress.studentName !== "" ? progress.studentName : "Your Name";
    document.getElementById("certificate-name").textContent = nameText;
  };
}

// ---------------------------------------------------------------------
// ROUTER: show the right page for the address
// ---------------------------------------------------------------------

function showPageFromAddress() {
  // "#/lesson/py-1" becomes ["lesson", "py-1"]
  const addressParts = window.location.hash.replace("#/", "").split("/");
  const pageName = addressParts[0];

  closeModal();

  // If code is running on the page we're leaving, stop it
  if (codeIsRunning) {
    stopPythonCode();
    codeIsRunning = false;
  }

  if (pageName === "lesson" && findLessonInfo(addressParts[1]) !== null) {
    const skipLockCheck = addressParts[2] === "anyway";
    renderLessonPage(addressParts[1], skipLockCheck);
  } else if (pageName === "playground") {
    renderPlaygroundPage();
  } else if (pageName === "badges") {
    renderBadgesPage();
  } else if (pageName === "certificate") {
    renderCertificatePage();
  } else if (pageName === "login" || pageName === "signup") {
    renderAuthPage(pageName);
  } else if (pageName === "forgot-password") {
    renderForgotPasswordPage();
  } else if (pageName === "reset-password") {
    renderResetPasswordPage(addressParts[1] || "");
  } else if (pageName === "account") {
    renderAccountPage();
  } else if (pageName === "leaderboard") {
    renderLeaderboardPage();
  } else {
    currentLesson = null;
    renderHomePage();
  }

  renderHeaderStats();
  updateActiveNavLink(pageName);
  window.scrollTo(0, 0);
}

// Highlight the current page in the top menu
function updateActiveNavLink(pageName) {
  const links = document.querySelectorAll(".nav-links a");
  for (let index = 0; index < links.length; index++) {
    const link = links[index];
    const linkPage = link.getAttribute("data-page");
    const isMapPage = pageName === "" || pageName === "lesson" || pageName === "certificate";
    if (linkPage === pageName || (linkPage === "" && isMapPage)) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  }
}

// ---------------------------------------------------------------------
// START THE APP
// ---------------------------------------------------------------------

window.addEventListener("hashchange", showPageFromAddress);

// Close the popup when clicking the dark background
document.getElementById("modal").addEventListener("click", function (event) {
  if (event.target.id === "modal") {
    closeModal();
  }
});

// Put Bitto's picture in front of the logo text
document.querySelector(".logo").insertAdjacentHTML("afterbegin", bittoSvg(34));

startPythonWorker();     // start loading Python in the background right away
showPageFromAddress();   // show the first page (with the progress saved in this browser)

// Then check if the student is logged in. If yes, their account progress is loaded.
loadLoggedInUser().then(function (isLoggedIn) {
  renderHeaderStats();
  if (!isLoggedIn) {
    return;
  }
  // Redraw pages that show progress (lesson pages are left alone so typing isn't interrupted)
  const pageName = window.location.hash.replace("#/", "").split("/")[0];
  if (pageName !== "lesson" && pageName !== "playground") {
    showPageFromAddress();
  }
});
