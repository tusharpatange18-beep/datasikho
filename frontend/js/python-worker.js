// =====================================================================
// python-worker.js
// This runs in a "web worker" (a background thread).
// It loads Pyodide (real Python compiled for the browser) and runs code.
// Running in the background means the page never freezes, and the
// Stop button can kill an endless loop by stopping this worker.
// =====================================================================

// Where Pyodide is downloaded from
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";

// Load the Pyodide loader script
importScripts(PYODIDE_URL + "pyodide.js");

// Start loading Python right away. We keep the promise so every run can wait for it.
const pyodidePromise = setUpPython();

// If loading fails (for example no internet), tell the main page
pyodidePromise.catch(function (error) {
  self.postMessage({ type: "load-failed", text: String(error) });
});

// Load Python and our helper functions
async function setUpPython() {
  self.postMessage({ type: "loading", text: "Loading Python..." });

  // Download and start Python
  const pyodide = await loadPyodide({ indexURL: PYODIDE_URL });

  // Load our helper code (run_student_code etc.)
  const response = await fetch("../python/helpers.py");
  const helperCode = await response.text();
  pyodide.runPython(helperCode);

  self.postMessage({ type: "ready" });
  return pyodide;
}

// The main page sends us code to run
self.onmessage = async function (event) {
  const runId = event.data.runId;
  const studentCode = event.data.code;
  const checkCode = event.data.checkCode;

  let result;

  try {
    // Wait until Python has finished loading
    const pyodide = await pyodidePromise;

    // Download libraries the code imports (numpy, pandas, sklearn...)
    await pyodide.loadPackagesFromImports(studentCode + "\n" + checkCode, {
      messageCallback: function (text) {
        self.postMessage({ type: "status", runId: runId, text: text });
      },
      errorCallback: function (text) {
        self.postMessage({ type: "status", runId: runId, text: text });
      },
    });

    self.postMessage({ type: "status", runId: runId, text: "Running your code..." });

    // Call the Python function run_student_code(code, check)
    const runStudentCode = pyodide.globals.get("run_student_code");
    const resultText = runStudentCode(studentCode, checkCode);
    runStudentCode.destroy();

    result = JSON.parse(resultText);
  } catch (error) {
    // Something went wrong outside the student's code (e.g. a package failed to download)
    result = {
      output: "",
      error: "Bitto's Python engine had a problem:\n" + String(error),
      checked: false,
      passed: false,
      message: "",
      images: [],
    };
  }

  self.postMessage({ type: "result", runId: runId, result: result });
};
