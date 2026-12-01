// =====================================================================
// runner.js
// Talks to the Python worker (python-worker.js).
// Main functions:
//   startPythonWorker()  - start Python in the background
//   runPythonCode()      - send code, get back the result
//   stopPythonCode()     - kill a running program (e.g. an endless loop)
//   isPythonReady()      - true when Python has finished loading
// =====================================================================

let pythonWorker = null;      // the background worker
let pythonReady = false;      // has Python finished loading?
let nextRunId = 1;            // every run gets its own number
let waitingRuns = {};         // runId -> { resolve, onStatus }

// The app can set this function to show "Python loading / ready" in the header
let onPythonStateChange = function (state, text) {};

// An empty result, used when something stops the run early
function makeEmptyResult(errorText) {
  return {
    output: "",
    error: errorText,
    checked: false,
    passed: false,
    message: "",
    images: [],
  };
}

// Start the background worker that holds Python
function startPythonWorker() {
  pythonReady = false;
  onPythonStateChange("loading", "Loading Python...");

  pythonWorker = new Worker("js/python-worker.js");
  pythonWorker.onmessage = handleWorkerMessage;

  // If the worker itself crashes, finish all waiting runs with an error
  pythonWorker.onerror = function (event) {
    onPythonStateChange("failed", "Python failed to load");
    finishAllWaitingRuns("Python could not start. Check your internet connection and refresh the page.");
  };
}

// Handle a message coming back from the worker
function handleWorkerMessage(event) {
  const message = event.data;

  // Messages about Python loading
  if (message.type === "loading") {
    onPythonStateChange("loading", message.text);
    return;
  }
  if (message.type === "ready") {
    pythonReady = true;
    onPythonStateChange("ready", "Python ready");
    return;
  }
  if (message.type === "load-failed") {
    onPythonStateChange("failed", "Python failed to load");
    finishAllWaitingRuns("Python could not load: " + message.text + "\nCheck your internet connection and refresh the page.");
    return;
  }

  // Messages about a specific run
  const waitingRun = waitingRuns[message.runId];
  if (!waitingRun) {
    return;
  }

  if (message.type === "status") {
    waitingRun.onStatus(message.text);
  }

  if (message.type === "result") {
    delete waitingRuns[message.runId];
    waitingRun.resolve(message.result);
  }
}

// Send code to Python. Returns a promise that gives the result object.
function runPythonCode(code, checkCode, onStatus) {
  return new Promise(function (resolve) {
    const runId = nextRunId;
    nextRunId = nextRunId + 1;

    // Remember who is waiting for this run
    waitingRuns[runId] = {
      resolve: resolve,
      onStatus: onStatus || function () {},
    };

    // Tell the user if Python is still loading
    if (!pythonReady) {
      waitingRuns[runId].onStatus("Waking up Bitto's Python brain... (first time takes a few seconds)");
    }

    pythonWorker.postMessage({ runId: runId, code: code, checkCode: checkCode });
  });
}

// Finish every waiting run with the same error text
function finishAllWaitingRuns(errorText) {
  const runIds = Object.keys(waitingRuns);
  for (let index = 0; index < runIds.length; index++) {
    const waitingRun = waitingRuns[runIds[index]];
    waitingRun.resolve(makeEmptyResult(errorText));
  }
  waitingRuns = {};
}

// Stop the running code by killing the worker, then start a fresh one
function stopPythonCode() {
  pythonWorker.terminate();
  finishAllWaitingRuns("Stopped! Your code was taking too long (maybe an endless loop?).");
  startPythonWorker();
}

// Is Python loaded and ready?
function isPythonReady() {
  return pythonReady;
}
