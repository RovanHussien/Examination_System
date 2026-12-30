interface ReviewItem {
  questionText: string;
  userAnswer: string | null;
  correctAnswer: string;
  isCorrect: boolean;
}

interface ExamResult {
  reason: "submitted" | "timeout";
  fullName: string;
  correct: number;
  total: number;
  scorePct: number;
  answered: number;
  flagged: number;
  elapsedSeconds: number;
  review: ReviewItem[];
}

(function init(): void {
  // 1. Auth Guard
  const isLoggedIn = sessionStorage.getItem("isLoggedIn") === "true";
  const isRegistered = localStorage.getItem("isRegistered") === "true";
  if (!isLoggedIn || !isRegistered) {
    window.location.replace("login.html");
    return;
  }

  const raw = sessionStorage.getItem("examResult");
  if (!raw) {
    window.location.replace("dashboard.html");
    return;
  }

  let r: ExamResult;
  try {
    r = JSON.parse(raw) as ExamResult;
  } catch {
    window.location.replace("dashboard.html");
    return;
  }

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
    ring.style.background = `conic-gradient(${color} ${pct}%, #e9ecf7 ${pct}% 100%)`;
  }

  if (pct < 50) {
    const icon = document.getElementById("resultIcon");
    if (icon) {
      icon.className = "result-icon bad";
      icon.textContent = "!";
    }
  }

  // 2. Render Answers Review
  const reviewList = document.getElementById("reviewList");
  if (reviewList && Array.isArray(r.review)) {
    reviewList.innerHTML = "";
    r.review.forEach((item, idx) => {
      const card = document.createElement("div");
      const statusClass = item.isCorrect
        ? "is-correct"
        : item.userAnswer === null
          ? "is-unanswered"
          : "is-wrong";
      const statusLabel = item.isCorrect
        ? "Correct"
        : item.userAnswer === null
          ? "Unanswered"
          : "Wrong";

      card.className = `review-card ${statusClass}`;
      card.innerHTML = `
        <div class="review-head">
          <span>Question ${idx + 1}</span>
          <span class="review-badge ${statusClass}">${statusLabel}</span>
        </div>
        <p class="review-q">${item.questionText}</p>
        <p class="review-ans"><strong>Your answer:</strong> ${item.userAnswer ?? "Not answered"}</p>
        <p class="review-correct"><strong>Correct answer:</strong> ${item.correctAnswer}</p>
      `;
      reviewList.appendChild(card);
    });
  }

  // 3. Dashboard & Logout Buttons
  const dashboardBtn = document.getElementById("dashboardBtn");
  dashboardBtn?.addEventListener("click", () => {
    window.location.replace("dashboard.html");
  });

  const logoutBtn = document.getElementById("logoutBtn");
  logoutBtn?.addEventListener("click", () => {
    sessionStorage.clear();
    window.location.replace("login.html");
  });

  // Clear result so a refresh doesn't show stale data
  sessionStorage.removeItem("examResult");
})();