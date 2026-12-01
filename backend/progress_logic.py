# =====================================================================
# progress_logic.py
# Rules for a student's progress on the server:
#   - read every lesson's XP from the frontend's lessons.js
#   - clean progress sent by the browser (never trust it blindly)
#   - merge two progress objects without losing finished lessons
#   - decide how much XP a finished lesson is worth
# =====================================================================

import os
import re

from settings import BACKEND_FOLDER

NO_HELP_BONUS_XP = 10   # must match NO_HELP_BONUS_XP in frontend/js/progress.js
LESSONS_FILE = os.path.join(BACKEND_FOLDER, "..", "frontend", "js", "lessons.js")

# A date like "2026-12-01"
DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def load_lesson_xp():
    """Read {lesson_id: xp} from lessons.js, so the XP values live in only one place.

    In lessons.js every lesson starts like this:
        id: "py-1",
        title: "Hello, Bitto!",
        xp: 50,
    """
    with open(LESSONS_FILE, encoding="utf-8") as lessons_file:
        lessons_text = lessons_file.read()

    lesson_pattern = re.compile(r'id: "([a-z]+-\d+)",\s*title: .*,\s*xp: (\d+),')

    lesson_xp = {}
    for match in lesson_pattern.finditer(lessons_text):
        lesson_id = match.group(1)
        xp = int(match.group(2))
        lesson_xp[lesson_id] = xp
    return lesson_xp


# Read the lessons once when the server starts
LESSON_XP = load_lesson_xp()


def make_empty_progress():
    """Same shape as makeNewProgress() in frontend/js/progress.js."""
    return {
        "xp": 0,
        "completed": {},
        "hintsUsed": {},
        "solutionsSeen": {},
        "badges": [],
        "streakCount": 0,
        "lastActiveDay": "",
        "studentName": "",
    }


def clean_progress(raw_progress):
    """Keep only valid data from progress sent by the browser."""
    cleaned = make_empty_progress()

    if not isinstance(raw_progress, dict):
        return cleaned

    # Finished lessons: only real lesson ids, with a date and a noHelp flag
    raw_completed = raw_progress.get("completed")
    if isinstance(raw_completed, dict):
        for lesson_id in raw_completed:
            if lesson_id not in LESSON_XP:
                continue
            entry = raw_completed[lesson_id]
            if not isinstance(entry, dict):
                entry = {}
            date_text = entry.get("date")
            if not isinstance(date_text, str) or not DATE_PATTERN.match(date_text):
                date_text = ""
            cleaned["completed"][lesson_id] = {
                "date": date_text,
                "noHelp": entry.get("noHelp") is True,
            }

    # Hints and solutions used: only real lesson ids
    for field_name in ["hintsUsed", "solutionsSeen"]:
        raw_map = raw_progress.get(field_name)
        if isinstance(raw_map, dict):
            for lesson_id in raw_map:
                if lesson_id in LESSON_XP and raw_map[lesson_id] is True:
                    cleaned[field_name][lesson_id] = True

    # Badges: short text ids, at most 50
    raw_badges = raw_progress.get("badges")
    if isinstance(raw_badges, list):
        for badge_id in raw_badges[:50]:
            if isinstance(badge_id, str) and len(badge_id) <= 40 and badge_id not in cleaned["badges"]:
                cleaned["badges"].append(badge_id)

    # Streak
    streak_count = raw_progress.get("streakCount")
    if isinstance(streak_count, int) and 0 <= streak_count <= 100000:
        cleaned["streakCount"] = streak_count
    last_active_day = raw_progress.get("lastActiveDay")
    if isinstance(last_active_day, str) and DATE_PATTERN.match(last_active_day):
        cleaned["lastActiveDay"] = last_active_day

    # Name on the certificate
    student_name = raw_progress.get("studentName")
    if isinstance(student_name, str):
        cleaned["studentName"] = student_name[:40]

    return cleaned


def merge_progress(stored, incoming):
    """Combine saved progress and new progress. Finished lessons are never lost."""
    merged = make_empty_progress()

    # Finished lessons: everything from both (the saved one wins if both have it)
    for lesson_id in incoming["completed"]:
        merged["completed"][lesson_id] = incoming["completed"][lesson_id]
    for lesson_id in stored["completed"]:
        merged["completed"][lesson_id] = stored["completed"][lesson_id]

    # Hints, solutions and badges: everything from both
    for field_name in ["hintsUsed", "solutionsSeen"]:
        for lesson_id in stored[field_name]:
            merged[field_name][lesson_id] = True
        for lesson_id in incoming[field_name]:
            merged[field_name][lesson_id] = True

    for badge_id in stored["badges"] + incoming["badges"]:
        if badge_id not in merged["badges"]:
            merged["badges"].append(badge_id)

    # Streak: take the one that was active most recently ("2026-12-01" text sorts like a date)
    if incoming["lastActiveDay"] > stored["lastActiveDay"]:
        merged["streakCount"] = incoming["streakCount"]
        merged["lastActiveDay"] = incoming["lastActiveDay"]
    elif incoming["lastActiveDay"] == stored["lastActiveDay"]:
        merged["streakCount"] = max(stored["streakCount"], incoming["streakCount"])
        merged["lastActiveDay"] = stored["lastActiveDay"]
    else:
        merged["streakCount"] = stored["streakCount"]
        merged["lastActiveDay"] = stored["lastActiveDay"]

    # Certificate name: the new one if it is filled in
    if incoming["studentName"] != "":
        merged["studentName"] = incoming["studentName"]
    else:
        merged["studentName"] = stored["studentName"]

    return merged


def calculate_lesson_xp(lesson_id, progress):
    """XP for a finished lesson. Same rules as completeLesson() in progress.js:
    full XP, +10 bonus with no help, half XP if the solution was used."""
    base_xp = LESSON_XP[lesson_id]
    entry = progress["completed"][lesson_id]

    if entry["noHelp"]:
        return base_xp + NO_HELP_BONUS_XP
    if progress["solutionsSeen"].get(lesson_id):
        return round(base_xp / 2)
    return base_xp
