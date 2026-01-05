/* Minimal typing test (no dependencies).
   Metrics:
   - WPM = correctWords / minutes
   - Accuracy = correctChars / typedChars
*/

const PASSAGES = [
  { difficulty: "easy", text: "The quick brown fox jumps over the lazy dog." },
  { difficulty: "easy", text: "Practice makes progress." },
  { difficulty: "easy", text: "Keep your eyes on the screen." },

  {
    difficulty: "medium",
    text: "Typing is a skill you can improve with consistent practice and patience.",
  },
  { difficulty: "medium", text: "Focus on accuracy first; speed will follow." },
  { difficulty: "medium", text: "Good habits are built one session at a time." },

  { difficulty: "hard", text: "Make it work, make it right, make it fast." },
  {
    difficulty: "hard",
    text: "A good developer writes code for humans first and computers second.",
  },
  {
    difficulty: "hard",
    text: "Small improvements, repeated daily, compound into remarkable results over time.",
  },
];

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function splitToChars(text) {
  return Array.from(text);
}

function splitToWords(text) {
  return text.trim().split(/\s+/).filter(Boolean);
}

function normalizeWord(word) {
  // Compare words in a user-friendly way: ignore case and surrounding punctuation.
  return word
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .replace(/[^\p{L}\p{N}]+$/u, "");
}

function countCorrectWords(promptText, typedText) {
  const promptWords = splitToWords(promptText).map(normalizeWord);
  const typedWords = splitToWords(typedText).map(normalizeWord);

  const n = Math.min(promptWords.length, typedWords.length);
  let correctWords = 0;

  for (let i = 0; i < n; i++) {
    if (typedWords[i] && typedWords[i] === promptWords[i]) {
      correctWords++;
    }
  }

  return correctWords;
}

function getDifficultyLabel(difficultyValue) {
  if (difficultyValue === "easy") return "Easy";
  if (difficultyValue === "medium") return "Medium";
  if (difficultyValue === "hard") return "Hard";
  return "Easy";
}

function computeStats(promptText, typedText, elapsedMs) {
  const promptChars = splitToChars(promptText);
  const typedChars = splitToChars(typedText);

  const typedCount = typedChars.length;
  let correctCount = 0;

  for (let i = 0; i < typedChars.length; i++) {
    if (typedChars[i] === promptChars[i]) correctCount++;
  }

  const correctWords = countCorrectWords(promptText, typedText);

  const minutes = Math.max(elapsedMs / 60000, 1 / 60000);
  const wpm = correctWords / minutes;
  const accuracy = typedCount === 0 ? 100 : (correctCount / typedCount) * 100;

  return {
    typedCount,
    correctCount,
    correctWords,
    wpm,
    accuracy,
  };
}

function renderPrompt(promptEl, promptText, typedText) {
  const promptChars = splitToChars(promptText);
  const typedChars = splitToChars(typedText);

  const frag = document.createDocumentFragment();

  for (let i = 0; i < promptChars.length; i++) {
    const span = document.createElement("span");
    span.className = "promptChar";

    if (i < typedChars.length) {
      span.classList.add(typedChars[i] === promptChars[i] ? "correct" : "incorrect");
    } else if (i === typedChars.length) {
      span.classList.add("current");
    }

    span.textContent = promptChars[i];
    frag.appendChild(span);
  }

  promptEl.replaceChildren(frag);
}

const els = {
  durationSelect: document.getElementById("durationSelect"),
  difficultySelect: document.getElementById("difficultySelect"),
  startBtn: document.getElementById("startBtn"),
  stopBtn: document.getElementById("stopBtn"),
  newTextBtn: document.getElementById("newTextBtn"),
  restartBtn: document.getElementById("restartBtn"),

  prompt: document.getElementById("prompt"),
  typingInput: document.getElementById("typingInput"),
  statusHint: document.getElementById("statusHint"),

  timeLeft: document.getElementById("timeLeft"),
  wpm: document.getElementById("wpm"),
  accuracy: document.getElementById("accuracy"),
  correctChars: document.getElementById("correctChars"),

  results: document.getElementById("results"),
  resultsPlaceholder: document.getElementById("resultsPlaceholder"),
  finalTime: document.getElementById("finalTime"),
  finalWpm: document.getElementById("finalWpm"),
  finalDifficulty: document.getElementById("finalDifficulty"),
  finalAccuracy: document.getElementById("finalAccuracy"),
  finalCorrectChars: document.getElementById("finalCorrectChars"),
  finalTypedChars: document.getElementById("finalTypedChars"),
};

let promptText = "";
let startTs = null;
let endTs = null;
let timerId = null;

function getDurationMs() {
  const seconds = Number.parseInt(els.durationSelect.value, 10);
  return clamp(seconds, 5, 300) * 1000;
}

function isRunning() {
  return startTs !== null && endTs === null;
}

function isFinished() {
  return endTs !== null;
}

function setHint(text) {
  els.statusHint.textContent = text;
}

function setButtonStates({ isTestRunning, isTestFinished }) {
  // Per requirements:
  // - Start disabled once the test begins
  // - Stop disabled once the test has ended
  els.startBtn.disabled = isTestRunning || isTestFinished;
  els.stopBtn.disabled = !isTestRunning;
}

function formatSeconds(ms) {
  return (ms / 1000).toFixed(2);
}

function resetStatsUI(durationMs) {
  els.timeLeft.textContent = String(Math.round(durationMs / 1000));
  els.wpm.textContent = "0";
  els.accuracy.textContent = "100";
  els.correctChars.textContent = "0";
}

function updateLiveStats() {
  if (!startTs) return;

  const now = Date.now();
  const durationMs = getDurationMs();
  const elapsedMs = clamp(now - startTs, 0, durationMs);
  const remainingMs = Math.max(0, durationMs - elapsedMs);

  els.timeLeft.textContent = String(Math.ceil(remainingMs / 1000));

  const typedText = els.typingInput.value;
  const stats = computeStats(promptText, typedText, elapsedMs);

  els.wpm.textContent = String(Math.round(stats.wpm));
  els.accuracy.textContent = String(Math.round(stats.accuracy));
  els.correctChars.textContent = String(stats.correctCount);

  renderPrompt(els.prompt, promptText, typedText);

  if (remainingMs <= 0) {
    stopTest();
  }
}

function stopTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

function startTimer() {
  stopTimer();
  timerId = setInterval(updateLiveStats, 100);
}

function getSelectedDifficulty() {
  return (els.difficultySelect?.value || "easy").toLowerCase();
}

function getPassagesForDifficulty(difficultyValue) {
  return PASSAGES.filter((p) => p.difficulty === difficultyValue);
}

function newPrompt() {
  const difficultyValue = getSelectedDifficulty();
  const options = getPassagesForDifficulty(difficultyValue);
  const pickFrom = options.length > 0 ? options : PASSAGES;
  promptText = pickRandom(pickFrom).text;
  renderPrompt(els.prompt, promptText, "");
}

function restartTest({ keepText } = { keepText: true }) {
  stopTimer();

  startTs = null;
  endTs = null;

  if (!keepText) newPrompt();

  els.typingInput.value = "";
  els.typingInput.disabled = true;

  els.results.hidden = true;
  if (els.resultsPlaceholder) els.resultsPlaceholder.hidden = false;
  resetStatsUI(getDurationMs());
  setHint("Press Start to begin.");
  renderPrompt(els.prompt, promptText, "");

  setButtonStates({ isTestRunning: false, isTestFinished: false });
}

function startTest() {
  if (isRunning() || isFinished()) return;

  startTs = Date.now();
  endTs = null;

  els.typingInput.disabled = false;
  els.typingInput.focus();

  setHint("Typing…");
  setButtonStates({ isTestRunning: true, isTestFinished: false });
  startTimer();
  updateLiveStats();
}

function stopTest() {
  if (!startTs || isFinished()) return;

  endTs = Date.now();
  stopTimer();

  const durationMs = getDurationMs();
  const elapsedMs = clamp(endTs - startTs, 0, durationMs);
  const typedText = els.typingInput.value;
  const stats = computeStats(promptText, typedText, elapsedMs);

  els.typingInput.disabled = true;

  if (els.finalTime) els.finalTime.textContent = formatSeconds(elapsedMs);
  els.finalWpm.textContent = String(Math.round(stats.wpm));
  if (els.finalDifficulty) {
    els.finalDifficulty.textContent = getDifficultyLabel(getSelectedDifficulty());
  }
  els.finalAccuracy.textContent = String(Math.round(stats.accuracy));
  els.finalCorrectChars.textContent = String(stats.correctCount);
  els.finalTypedChars.textContent = String(stats.typedCount);
  els.results.hidden = false;
  if (els.resultsPlaceholder) els.resultsPlaceholder.hidden = true;

  setButtonStates({ isTestRunning: false, isTestFinished: true });
  setHint("Finished. Press Restart to try again.");
}

function handleTypingInput() {
  if (isFinished()) return;
  if (!isRunning()) return;

  // Stop people from typing far beyond the prompt; keeps stats meaningful.
  const maxLen = splitToChars(promptText).length;
  const current = els.typingInput.value;
  const currentLen = splitToChars(current).length;
  if (currentLen > maxLen) {
    els.typingInput.value = splitToChars(current).slice(0, maxLen).join("");
  }

  updateLiveStats();
}

function handleStartButtonClick() {
  startTest();
}

function handleStopButtonClick() {
  stopTest();
}

function handleNewTextClick() {
  newPrompt();
  restartTest({ keepText: true });
}

function handleRestartClick() {
  restartTest({ keepText: true });
}

function handleDurationChange() {
  // Changing duration should reset and not keep running mid-test.
  restartTest({ keepText: true });
}

function handleDifficultyChange() {
  // Pick a new passage appropriate for the selected difficulty.
  newPrompt();
  restartTest({ keepText: true });
}

els.startBtn.addEventListener("click", handleStartButtonClick);
els.stopBtn.addEventListener("click", handleStopButtonClick);
els.newTextBtn.addEventListener("click", handleNewTextClick);
els.restartBtn.addEventListener("click", handleRestartClick);
els.durationSelect.addEventListener("change", handleDurationChange);
els.difficultySelect.addEventListener("change", handleDifficultyChange);
els.typingInput.addEventListener("input", handleTypingInput);

// Initialize
newPrompt();
resetStatsUI(getDurationMs());
setHint("Press Start to begin.");
renderPrompt(els.prompt, promptText, "");
els.typingInput.disabled = true;
setButtonStates({ isTestRunning: false, isTestFinished: false });
