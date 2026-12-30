// ---------- Types ----------
interface Answer {
  text: string;
  isCorrect: boolean;
}

interface Question {
  id: number;
  text: string;
  answers: Answer[];
}

interface User {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

interface ExamState {
  current: number;
  selected: Record<number, number>; // questionId -> answerIndex
  flagged: number[];                // questionIds
  startedAt: number;
  finished: boolean;
}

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

// ---------- 1. Question / Answer objects ----------
const QUESTIONS: Question[] = [
  {
    id: 1,
    text: "I wish I ___ those words. But now it's too late.",
    answers: [
      { text: "not having said", isCorrect: false },
      { text: "have never said", isCorrect: false },
      { text: "never said", isCorrect: false },
      { text: "had never said", isCorrect: true },
    ],
  },
  {
    id: 2,
    text: "___ in trying to solve this problem. It's clearly unsolvable.",
    answers: [
      { text: "There's no point", isCorrect: true },
      { text: "It's no point", isCorrect: false },
      { text: "There isn't point", isCorrect: false },
      { text: "It's no need", isCorrect: false },
    ],
  },
  {
    id: 3,
    text: "By the time we arrived, the film ___.",
    answers: [
      { text: "already started", isCorrect: false },
      { text: "had already started", isCorrect: true },
      { text: "has already started", isCorrect: false },
      { text: "was already start", isCorrect: false },
    ],
  },
  {
    id: 4,
    text: "She suggested ___ a short break.",
    answers: [
      { text: "to take", isCorrect: false },
      { text: "taking", isCorrect: true },
      { text: "take", isCorrect: false },
      { text: "took", isCorrect: false },
    ],
  },
  {
    id: 5,
    text: "If I ___ you, I would apologize immediately.",
    answers: [
      { text: "am", isCorrect: false },
      { text: "was", isCorrect: false },
      { text: "were", isCorrect: true },
      { text: "be", isCorrect: false },
    ],
  },
  {
    id: 6,
    text: "The report ___ by the end of the week.",
    answers: [
      { text: "will finish", isCorrect: false },
      { text: "will be finished", isCorrect: true },
      { text: "finishes", isCorrect: false },
      { text: "is finishing", isCorrect: false },
    ],
  },
  {
    id: 7,
    text: "He denied ___ the money.",
    answers: [
      { text: "to steal", isCorrect: false },
      { text: "stealing", isCorrect: true },
      { text: "steal", isCorrect: false },
      { text: "stole", isCorrect: false },
    ],
  },
  {
    id: 8,
    text: "It's the first time I ___ such a beautiful sunset.",
    answers: [
      { text: "see", isCorrect: false },
      { text: "saw", isCorrect: false },
      { text: "have seen", isCorrect: true },
      { text: "had seen", isCorrect: false },
    ],
  },
];

const EXAM_DURATION_SECONDS = 5 * 60;
const STORAGE_USER_KEY = "registeredUser";
const REGISTERED_KEY = "isRegistered";
const EXAM_STATE_KEY = "examState";
const EXAM_ORDER_KEY = "examOrder";

// ---------- 2. Guard: must be logged in ----------
(function guard(): void {
  const rawUser = localStorage.getItem(STORAGE_USER_KEY); // "user"

  if (!rawUser) {
    window.location.replace("login.html");
    return;
  }

  let user: Partial<User> = {};
  try {
    user = JSON.parse(rawUser) as Partial<User>;
  } catch {
    localStorage.removeItem(STORAGE_USER_KEY);
    window.location.replace("login.html");
    return;
  }

  // Must look like a real logged-in user
  if (!user.email || !user.firstName || !user.lastName) {
    localStorage.removeItem(STORAGE_USER_KEY);
    window.location.replace("login.html");
    return;
  }

  const nameEl = document.getElementById("userName");
  const avatarEl = document.getElementById("avatar");
  const chipEl = document.getElementById("userChip");

  if (nameEl) {
    nameEl.textContent =
      `${user.firstName} ${user.lastName}`.trim() || "Student";
  }
  if (avatarEl) {
    avatarEl.textContent = user.firstName.charAt(0).toUpperCase();
  }
  if (chipEl) chipEl.hidden = false;
})();

// ---------- 3. Shuffle ----------
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i]!;
    a[i] = a[j]!;
    a[j] = tmp;
  }
  return a;
}

function getOrCreateQuestionOrder(): Question[] {
  const saved = sessionStorage.getItem(EXAM_ORDER_KEY);
  if (saved) {
    try {
      const ids = JSON.parse(saved) as number[];
      const byId = new Map<number, Question>(QUESTIONS.map((q) => [q.id, q]));
      const ordered = ids
        .map((id) => byId.get(id))
        .filter((q): q is Question => Boolean(q));
      if (ordered.length === QUESTIONS.length) return ordered;
    } catch {
      /* ignore */
    }
  }
  const ordered = shuffle(QUESTIONS);
  sessionStorage.setItem(
    EXAM_ORDER_KEY,
    JSON.stringify(ordered.map((q) => q.id))
  );
  return ordered;
}

const examQuestions: Question[] = getOrCreateQuestionOrder();

// ---------- 4. State ----------
function loadState(): ExamState | null {
  try {
    const raw = sessionStorage.getItem(EXAM_STATE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<ExamState>;
    if (typeof s.current !== "number") return null;
    return {
      current: s.current,
      selected: (s.selected ?? {}) as Record<number, number>,
      flagged: Array.isArray(s.flagged) ? s.flagged : [],
      startedAt: typeof s.startedAt === "number" ? s.startedAt : Date.now(),
      finished: Boolean(s.finished),
    };
  } catch {
    return null;
  }
}

function saveState(): void {
  sessionStorage.setItem(EXAM_STATE_KEY, JSON.stringify(state));
}

const state: ExamState =
  loadState() ?? {
    current: 0,
    selected: {},
    flagged: [],
    startedAt: Date.now(),
    finished: false,
  };

const isAnswered = (id: number): boolean =>
  Object.prototype.hasOwnProperty.call(state.selected, id);
const isFlagged = (id: number): boolean => state.flagged.includes(id);

// ---------- 5. DOM ----------
function $<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
}

const el = {
  timer: $<HTMLSpanElement>("timer"),
  progressFill: $<HTMLDivElement>("progressFill"),
  questionCounter: $<HTMLSpanElement>("questionCounter"),
  answeredCount: $<HTMLSpanElement>("answeredCount"),
  questionText: $<HTMLHeadingElement>("questionText"),
  choices: $<HTMLDivElement>("choices"),
  prevBtn: $<HTMLButtonElement>("prevBtn"),
  nextBtn: $<HTMLButtonElement>("nextBtn"),
  markBtn: $<HTMLButtonElement>("markBtn"),
  submitBtn: $<HTMLButtonElement>("submitBtn"),
  confirmModal: $<HTMLDivElement>("confirmModal"),
  confirmText: $<HTMLParagraphElement>("confirmText"),
  cancelSubmit: $<HTMLButtonElement>("cancelSubmit"),
  confirmSubmit: $<HTMLButtonElement>("confirmSubmit"),
  navGrid: $<HTMLDivElement>("navGrid"),
  flaggedCount: $<HTMLSpanElement>("flaggedCount"),
};

// ---------- 6. Render ----------
function render(): void {
  if (state.current < 0) state.current = 0;
  if (state.current >= examQuestions.length)
    state.current = examQuestions.length - 1;

  const q = examQuestions[state.current];
  if (!q) return;

  el.questionCounter.textContent = `Question ${state.current + 1} of ${examQuestions.length}`;
  el.answeredCount.textContent = `${Object.keys(state.selected).length} answered`;
  el.questionText.textContent = q.text;

  el.choices.innerHTML = "";
  q.answers.forEach((ans, idx) => {
    const id = `q${q.id}-a${idx}`;
    const label = document.createElement("label");
    label.className = "choice";
    label.setAttribute("for", id);

    const input = document.createElement("input");
    input.type = "radio";
    input.name = `question-${q.id}`;
    input.id = id;
    input.value = String(idx);
    input.checked = state.selected[q.id] === idx;
    input.addEventListener("change", () => {
      state.selected[q.id] = idx;
      saveState();
      render();
    });

    const bullet = document.createElement("span");
    bullet.className = "bullet";

    const text = document.createElement("span");
    text.className = "label";
    text.textContent = ans.text;

    if (input.checked) label.classList.add("selected");
    label.append(input, bullet, text);
    el.choices.appendChild(label);
  });

  el.prevBtn.disabled = state.current === 0;
  el.nextBtn.disabled = state.current === examQuestions.length - 1;

  const flagged = isFlagged(q.id);
  el.markBtn.setAttribute("aria-pressed", String(flagged));
  el.markBtn.textContent = flagged ? "★ Flagged" : "★ Flag question";

  renderNavGrid();
  saveState();
}

function renderNavGrid(): void {
  el.navGrid.innerHTML = "";

  examQuestions.forEach((q, i) => {
    const square = document.createElement("button");
    square.type = "button";
    square.className = "nav-square";
    square.textContent = String(i + 1);
    square.setAttribute("aria-label", `Go to question ${i + 1}`);
    square.setAttribute("aria-current", i === state.current ? "true" : "false");

    if (i === state.current) square.classList.add("current");
    if (isAnswered(q.id)) square.classList.add("answered");
    if (isFlagged(q.id)) square.classList.add("flagged");

    if (isFlagged(q.id)) {
      const badge = document.createElement("span");
      badge.className = "flag-badge";
      badge.textContent = "⚑";
      badge.setAttribute("aria-hidden", "true");
      square.appendChild(badge);
    }

    square.addEventListener("click", () => {
      if (state.current === i) return;
      state.current = i;
      render();
    });

    el.navGrid.appendChild(square);
  });

  el.flaggedCount.textContent = `${state.flagged.length} flagged`;
}

// ---------- 7. Navigation + Flag ----------
el.prevBtn.addEventListener("click", () => {
  if (state.current > 0) {
    state.current--;
    render();
  }
});

el.nextBtn.addEventListener("click", () => {
  if (state.current < examQuestions.length - 1) {
    state.current++;
    render();
  }
});

el.markBtn.addEventListener("click", () => {
  const q = examQuestions[state.current];
  if (!q) return;
  const idx = state.flagged.indexOf(q.id);
  if (idx === -1) state.flagged.push(q.id);
  else state.flagged.splice(idx, 1);
  saveState();
  render();
});

document.addEventListener("keydown", (e: KeyboardEvent) => {
  if (state.finished || !el.confirmModal.hidden) return;
  const target = e.target as HTMLElement | null;
  const tag = target?.tagName ?? "";
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  if (e.key === "ArrowLeft") el.prevBtn.click();
  if (e.key === "ArrowRight") el.nextBtn.click();
  if (e.key.toLowerCase() === "m") el.markBtn.click();

  const q = examQuestions[state.current];
  if (!q) return;
  if (/^[1-9]$/.test(e.key)) {
    const idx = Number(e.key) - 1;
    if (idx < q.answers.length) {
      state.selected[q.id] = idx;
      saveState();
      render();
    }
  }
});

// ---------- 8. Timer ----------
const deadline = state.startedAt + EXAM_DURATION_SECONDS * 1000;

function tick(): void {
  if (state.finished) return;

  const remaining = Math.max(0, Math.round((deadline - Date.now()) / 1000));
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  el.timer.textContent = `${mm}:${ss}`;

  el.timer.classList.toggle("warning", remaining <= 120 && remaining > 30);
  el.timer.classList.toggle("danger", remaining <= 30);

  const pct = (remaining / EXAM_DURATION_SECONDS) * 100;
  el.progressFill.style.width = `${pct}%`;

  if (remaining <= 0) {
    finish("timeout");
    return;
  }
  setTimeout(tick, 250);
}

// ---------- 9. Submit / Finish ----------
el.submitBtn.addEventListener("click", () => {
  const unanswered = examQuestions.length - Object.keys(state.selected).length;
  const flaggedUnanswered = examQuestions.filter(
    (q) => isFlagged(q.id) && !isAnswered(q.id)
  ).length;

  let msg: string;
  if (unanswered > 0 && flaggedUnanswered > 0) {
    msg =
      `You have ${unanswered} unanswered question${unanswered > 1 ? "s" : ""} ` +
      `(${flaggedUnanswered} flagged). Submit anyway?`;
  } else if (unanswered > 0) {
    msg = `You still have ${unanswered} unanswered question${unanswered > 1 ? "s" : ""}. Submit anyway?`;
  } else {
    msg = "All questions answered. Submit now?";
  }

  el.confirmText.textContent = msg;
  el.confirmModal.hidden = false;
});

el.cancelSubmit.addEventListener("click", () => {
  el.confirmModal.hidden = true;
});

el.confirmSubmit.addEventListener("click", () => {
  el.confirmModal.hidden = true;
  finish("submitted");
});

function finish(reason: "submitted" | "timeout"): void {
  if (state.finished) return;
  state.finished = true;
  saveState();

  let user: Partial<User> = {};
  try {
    user = JSON.parse(localStorage.getItem(STORAGE_USER_KEY) ?? "{}") as Partial<User>;
  } catch {
    user = {};
  }

  const fullName =
    `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "Student";

  // let correct = 0;
  // examQuestions.forEach((q) => {
  //   const picked = state.selected[q.id];
  //   if (picked !== undefined && q.answers[picked]?.isCorrect) correct++;
  // });

  let correct = 0;
  const review: ReviewItem[] = examQuestions.map((q) => {
    const picked = state.selected[q.id];
    const pickedAns = picked !== undefined ? q.answers[picked] : undefined;
    const correctAns = q.answers.find((a) => a.isCorrect);
    const isCorrect = Boolean(pickedAns?.isCorrect);

    if (isCorrect) correct++;

    return {
      questionText: q.text,
      userAnswer: pickedAns ? pickedAns.text : null,
      correctAnswer: correctAns ? correctAns.text : "",
      isCorrect,
    };
  });

   const result: ExamResult = {
    reason,
    fullName,
    correct,
    total: examQuestions.length,
    scorePct: Math.round((correct / examQuestions.length) * 100),
    answered: Object.keys(state.selected).length,
    flagged: state.flagged.length,
    elapsedSeconds: Math.round((Date.now() - state.startedAt) / 1000),
    review,
  };

  sessionStorage.setItem("examResult", JSON.stringify(result));
  sessionStorage.removeItem(EXAM_STATE_KEY);
  sessionStorage.removeItem(EXAM_ORDER_KEY);

  if (reason === "timeout") {
    window.location.replace("timeout.html");
  } else {
    window.location.replace("grades.html");
  }
}

// ---------- 10. Boot ----------
render();
tick();