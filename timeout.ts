interface ExamResult {
  reason: "submitted" | "timeout";
  fullName: string;
  correct: number;
  total: number;
  scorePct: number;
  answered: number;
  flagged: number;
  elapsedSeconds: number;
}

(function init(): void {
  const raw = sessionStorage.getItem("examResult");
  if (!raw) {
    window.location.replace("exam.html");
    return;
  }

  let r: ExamResult;
  try {
    r = JSON.parse(raw) as ExamResult;
  } catch {
    window.location.replace("exam.html");
    return;
  }

  // If reached here by submission → send to grades page
  if (r.reason && r.reason !== "timeout") {
    window.location.replace("grades.html");
    return;
  }

  const name = (r.fullName || "Student").trim();

  const msg = document.getElementById("timeoutMsg");
  if (msg) {
    msg.textContent =
      `Sorry, ${name}. The exam time has ended before you submitted, ` +
      `so your answers have been submitted automatically.`;
  }

  const answered = document.getElementById("answeredCount");
  if (answered) {
    answered.textContent = `${r.answered ?? 0} / ${r.total ?? 0}`;
  }

  const flagged = document.getElementById("flaggedCount");
  if (flagged) flagged.textContent = `${r.flagged ?? 0}`;

  const secs = Number(r.elapsedSeconds ?? 0);
  const m = Math.floor(secs / 60);
  const s = String(secs % 60).padStart(2, "0");
  const timeUsed = document.getElementById("timeUsed");
  if (timeUsed) timeUsed.textContent = `${m}:${s}`;

  sessionStorage.removeItem("examResult");
})();