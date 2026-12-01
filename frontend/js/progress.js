// =====================================================================
// progress.js
// Everything about the student's progress: XP, levels, badges, streaks.
// Progress is saved in the browser (localStorage), so no login is needed.
// =====================================================================

const STORAGE_KEY = "datasikho-progress-v1";
const NO_HELP_BONUS_XP = 10;   // extra XP for solving without hint or solution

// Levels: reach minXp to get the title
const LEVELS = [
  { minXp: 0, title: "Curious Kid" },
  { minXp: 150, title: "Code Cadet" },
  { minXp: 400, title: "Python Pro" },
  { minXp: 700, title: "Data Detective" },
  { minXp: 1000, title: "Model Maker" },
  { minXp: 1400, title: "Neural Ninja" },
  { minXp: 1800, title: "AI Wizard" },
];

// ---------------------------------------------------------------------
// Saving and loading
// ---------------------------------------------------------------------

// A brand new, empty progress object
function makeNewProgress() {
  return {
    xp: 0,
    completed: {},       // lessonId -> { date, noHelp }
    hintsUsed: {},       // lessonId -> true
    solutionsSeen: {},   // lessonId -> true
    badges: [],          // list of badge ids
    streakCount: 0,      // days in a row with a finished lesson
    lastActiveDay: "",   // "2026-12-01"
    studentName: "",     // used on the certificate
  };
}

// Load progress from the browser, or start fresh
function loadProgress() {
  try {
    const savedText = localStorage.getItem(STORAGE_KEY);
    if (savedText === null) {
      return makeNewProgress();
    }
    const savedProgress = JSON.parse(savedText);

    // Fill in any missing fields (for example after an update)
    const freshProgress = makeNewProgress();
    const fieldNames = Object.keys(freshProgress);
    for (let index = 0; index < fieldNames.length; index++) {
      const fieldName = fieldNames[index];
      if (savedProgress[fieldName] === undefined) {
        savedProgress[fieldName] = freshProgress[fieldName];
      }
    }
    return savedProgress;
  } catch (error) {
    // Storage blocked or broken data: start fresh
    return makeNewProgress();
  }
}

// account.js sets this function to send progress to the server when logged in
let onProgressSaved = function () {};

// Save progress to the browser only
function saveProgressLocally(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    // Storage blocked (private window). The app still works, it just won't remember.
  }
}

// Save progress to the browser, and to the server if the student is logged in
function saveProgress(progress) {
  saveProgressLocally(progress);
  onProgressSaved();
}

// ---------------------------------------------------------------------
// Dates and streaks
// ---------------------------------------------------------------------

// Turn a Date into text like "2026-12-01"
function dateToText(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function todayText() {
  return dateToText(new Date());
}

function yesterdayText() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return dateToText(yesterday);
}

// Update the streak when the student finishes a lesson today
function updateStreak(progress) {
  const today = todayText();

  if (progress.lastActiveDay === today) {
    return; // already counted today
  }

  if (progress.lastActiveDay === yesterdayText()) {
    progress.streakCount = progress.streakCount + 1; // kept the streak going
  } else {
    progress.streakCount = 1; // streak starts again
  }
  progress.lastActiveDay = today;
}

// The streak shown in the header (0 if the student missed a day)
function getVisibleStreak(progress) {
  if (progress.lastActiveDay === todayText() || progress.lastActiveDay === yesterdayText()) {
    return progress.streakCount;
  }
  return 0;
}

// ---------------------------------------------------------------------
// Levels
// ---------------------------------------------------------------------

// Find the level for an amount of XP
function getLevel(xp) {
  let levelIndex = 0;
  for (let index = 0; index < LEVELS.length; index++) {
    if (xp >= LEVELS[index].minXp) {
      levelIndex = index;
    }
  }

  const level = LEVELS[levelIndex];
  const nextLevel = LEVELS[levelIndex + 1]; // undefined at the top level

  return {
    number: levelIndex + 1,
    title: level.title,
    minXp: level.minXp,
    nextMinXp: nextLevel ? nextLevel.minXp : null,
  };
}

// ---------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------

// Build the list of all badges (one per world + some special ones)
function buildBadgeList() {
  const badges = [];
  badges.push({ id: "first-steps", name: "First Steps", description: "Finish your first lesson" });

  // One badge for finishing each world
  for (let index = 0; index < COURSE.length; index++) {
    const world = COURSE[index];
    badges.push({
      id: "world-" + world.id,
      name: world.badge.name,
      description: "Finish " + world.title,
    });
  }

  badges.push({ id: "big-brain", name: "Big Brain", description: "Finish 5 lessons without hints or solutions" });
  badges.push({ id: "on-fire", name: "On Fire", description: "Code 3 days in a row" });
  badges.push({ id: "graduate", name: "AI Graduate", description: "Finish the whole course" });
  return badges;
}

const BADGES = buildBadgeList();

// Count how many lessons are finished
function countCompletedLessons(progress) {
  return Object.keys(progress.completed).length;
}

// Count lessons finished without any help
function countNoHelpLessons(progress) {
  let count = 0;
  const lessonIds = Object.keys(progress.completed);
  for (let index = 0; index < lessonIds.length; index++) {
    if (progress.completed[lessonIds[index]].noHelp) {
      count = count + 1;
    }
  }
  return count;
}

// Are all lessons of a world finished?
function isWorldComplete(progress, world) {
  for (let index = 0; index < world.lessons.length; index++) {
    if (!progress.completed[world.lessons[index].id]) {
      return false;
    }
  }
  return true;
}

// Total number of lessons in the course
function countAllLessons() {
  let total = 0;
  for (let index = 0; index < COURSE.length; index++) {
    total = total + COURSE[index].lessons.length;
  }
  return total;
}

// Does the student deserve this badge?
function isBadgeEarned(badgeId, progress) {
  if (badgeId === "first-steps") {
    return countCompletedLessons(progress) >= 1;
  }
  if (badgeId === "big-brain") {
    return countNoHelpLessons(progress) >= 5;
  }
  if (badgeId === "on-fire") {
    return progress.streakCount >= 3;
  }
  if (badgeId === "graduate") {
    return countCompletedLessons(progress) >= countAllLessons();
  }

  // World badges look like "world-python"
  for (let index = 0; index < COURSE.length; index++) {
    const world = COURSE[index];
    if (badgeId === "world-" + world.id) {
      return isWorldComplete(progress, world);
    }
  }
  return false;
}

// Give any badges the student just earned. Returns the list of new badges.
function awardNewBadges(progress) {
  const newBadges = [];
  for (let index = 0; index < BADGES.length; index++) {
    const badge = BADGES[index];
    const alreadyHasIt = progress.badges.includes(badge.id);
    if (!alreadyHasIt && isBadgeEarned(badge.id, progress)) {
      progress.badges.push(badge.id);
      newBadges.push(badge);
    }
  }
  return newBadges;
}

// ---------------------------------------------------------------------
// Finishing a lesson
// ---------------------------------------------------------------------

// Called when the student passes a lesson's check.
// Returns a report used by the celebration popup.
function completeLesson(progress, lesson) {
  const oldLevel = getLevel(progress.xp);

  const report = {
    firstTime: false,
    xpEarned: 0,
    bonusXp: 0,
    usedSolution: false,
    leveledUp: false,
    newLevel: oldLevel,
    newBadges: [],
  };

  // Already finished before: no extra XP
  if (progress.completed[lesson.id]) {
    return report;
  }

  const usedHint = progress.hintsUsed[lesson.id] === true;
  const sawSolution = progress.solutionsSeen[lesson.id] === true;

  // Full XP normally, half XP if the solution was used
  let xpEarned = lesson.xp;
  if (sawSolution) {
    xpEarned = Math.round(lesson.xp / 2);
  }

  // Bonus for solving it all alone
  let bonusXp = 0;
  if (!usedHint && !sawSolution) {
    bonusXp = NO_HELP_BONUS_XP;
  }

  // Save everything
  progress.xp = progress.xp + xpEarned + bonusXp;
  progress.completed[lesson.id] = { date: todayText(), noHelp: !usedHint && !sawSolution };
  updateStreak(progress);

  const newLevel = getLevel(progress.xp);

  report.firstTime = true;
  report.xpEarned = xpEarned;
  report.bonusXp = bonusXp;
  report.usedSolution = sawSolution;
  report.leveledUp = newLevel.number > oldLevel.number;
  report.newLevel = newLevel;
  report.newBadges = awardNewBadges(progress);

  saveProgress(progress);
  return report;
}

// ---------------------------------------------------------------------
// Code drafts (so a refresh doesn't lose the student's work)
// ---------------------------------------------------------------------

function saveDraft(lessonId, code) {
  try {
    localStorage.setItem("datasikho-draft-" + lessonId, code);
  } catch (error) {
    // ignore: storage blocked
  }
}

function loadDraft(lessonId) {
  try {
    return localStorage.getItem("datasikho-draft-" + lessonId);
  } catch (error) {
    return null;
  }
}

function deleteDraft(lessonId) {
  try {
    localStorage.removeItem("datasikho-draft-" + lessonId);
  } catch (error) {
    // ignore
  }
}
