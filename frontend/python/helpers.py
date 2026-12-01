# =====================================================================
# helpers.py
# This Python file runs INSIDE the browser (using Pyodide).
# It runs the student's code, catches errors, collects printed output
# and charts, and then runs the lesson's check code.
# =====================================================================

import io
import os
import sys
import json
import base64
import builtins
import warnings
import traceback
import contextlib

# Draw charts as pictures (there is no window to show them in)
os.environ["MPLBACKEND"] = "AGG"

# Hide the warning matplotlib shows when plt.show() has no window
warnings.filterwarnings("ignore", message=".*non-interactive.*")
warnings.filterwarnings("ignore", message=".*FigureCanvasAgg.*")


def input_is_not_supported(prompt=""):
    """input() cannot work here, so we explain that nicely."""
    raise RuntimeError("input() does not work in this editor. Put the value directly in a variable instead, for example: age = 20")


# Replace the real input() with our friendly version
builtins.input = input_is_not_supported


def execute_code(code, namespace, file_name):
    """Run code inside namespace. Return "" if it worked, or the error text."""
    try:
        # Turn the text into Python code, then run it
        compiled_code = compile(code, file_name, "exec")
        exec(compiled_code, namespace)
        return ""
    except SyntaxError as error:
        # For syntax errors we only show the error message (no long traceback)
        error_lines = traceback.format_exception_only(type(error), error)
        return "".join(error_lines)
    except BaseException as error:
        # Skip the first step of the traceback (it is this helper, not the student's code)
        student_traceback = error.__traceback__.tb_next
        error_lines = traceback.format_exception(type(error), error, student_traceback)
        return "".join(error_lines)


def collect_figures():
    """Turn every open matplotlib chart into a PNG picture (as base64 text)."""
    pictures = []

    # If matplotlib was never used, there are no charts
    if "matplotlib.pyplot" not in sys.modules:
        return pictures

    import matplotlib.pyplot as plt

    # Save each open chart as a PNG picture
    for figure_number in plt.get_fignums():
        figure = plt.figure(figure_number)
        buffer = io.BytesIO()
        figure.savefig(buffer, format="png", dpi=100, bbox_inches="tight")
        picture_text = base64.b64encode(buffer.getvalue()).decode("ascii")
        pictures.append(picture_text)

    # Close all charts so the next run starts clean
    plt.close("all")
    return pictures


def run_student_code(student_code, check_code):
    """Run the student's code, then the check code. Return the result as JSON text."""
    result = {
        "output": "",       # everything the code printed
        "error": "",        # error text if the code crashed
        "checked": False,   # True if the check code ran
        "passed": False,    # True if all checks passed
        "message": "",      # why the check failed
        "images": [],       # charts as base64 PNG pictures
    }

    # A fresh, empty set of variables for every run
    namespace = {"__name__": "__main__"}

    # Capture everything that is printed
    output_buffer = io.StringIO()
    with contextlib.redirect_stdout(output_buffer), contextlib.redirect_stderr(output_buffer):
        result["error"] = execute_code(student_code, namespace, "<your code>")
    result["output"] = output_buffer.getvalue()

    # Hide matplotlib's one-time setup message (it would confuse students)
    font_cache_message = "Matplotlib is building the font cache; this may take a moment."
    result["output"] = result["output"].replace(font_cache_message + "\n", "")

    # Run the checks only if there is check code and the student's code did not crash
    if check_code != "" and result["error"] == "":
        result["checked"] = True

        # Give the check code access to the output and the source code
        namespace["__output__"] = result["output"]
        namespace["__source__"] = student_code

        check_buffer = io.StringIO()
        try:
            with contextlib.redirect_stdout(check_buffer):
                exec(check_code, namespace)
            result["passed"] = True
        except AssertionError as error:
            # A failed assert: show its friendly message
            result["message"] = str(error)
        except Exception as error:
            # Something else went wrong while checking (e.g. a variable is missing)
            result["message"] = "Almost! Something is not right yet: " + type(error).__name__ + ": " + str(error)

    # Collect charts last, so the check code could look at them first
    result["images"] = collect_figures()

    return json.dumps(result)
