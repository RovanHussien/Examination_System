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

  // If reached here by timeout → send to timeout page
  if (r.reason === "timeout") {
    window.location.replace("timeout.html");
    return;
  }

  const name = (r.fullName || "Student").trim();

  const resultMsg = document.getElementById("resultMsg");
  if (resultMsg) {
    resultMsg.textContent = `Well done, ${name}! You submitted before time ended.`;
  }

  const scorePct = document.getElementById("scorePct");
  if (scorePct) scorePct.textContent = `${r.scorePct ?? 0}%`;

  const correctCount = document.getElementById("correctCount");
  if (correctCount) correctCount.textContent = `${r.correct ?? 0} / ${r.total ?? 0}`;

  const answeredCount = document.getElementById("answeredCount");
  if (answeredCount) {
    answeredCount.textContent = `${r.answered ?? 0} / ${r.total ?? 0}`;
  }

  const secs = Number(r.elapsedSeconds ?? 0);
  const m = Math.floor(secs / 60);
  const s = String(secs % 60).padStart(2, "0");
  const timeUsed = document.getElementById("timeUsed");
  if (timeUsed) timeUsed.textContent = `${m}:${s}`;

  const pct = Number(r.scorePct ?? 0);
  const ring = document.getElementById("scoreRing");
  if (ring) {
    const color = pct >= 50 ? "var(--success-green)" : "var(--danger-red)";
    ring.style.background =
      `conic-gradient(${color} ${pct}%, #e9ecf7 ${pct}% 100%)`;
  }

  if (pct < 50) {
    const icon = document.getElementById("resultIcon");
    if (icon) {
      icon.className = "result-icon bad";
      icon.textContent = "!";
    }
  }

  // Clear result so a refresh doesn't show stale data
  sessionStorage.removeItem("examResult");
})();