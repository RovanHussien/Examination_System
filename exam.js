"use strict";
(() => {
    // ---------- 1. Constants ----------
    const EXAM_DURATION_SECONDS = 5 * 60;
    const STORAGE_USER_KEY = "registeredUser";
    const EXAM_STATE_KEY = "examState";
    const EXAM_ORDER_KEY = "examOrder";
    const MCQ_COUNT = 7;
    const TF_COUNT = 3;
    const TOTAL_EXAM_QUESTIONS = MCQ_COUNT + TF_COUNT; // 10
    // ---------- 2. Auth Guard ----------
    const isLoggedIn = sessionStorage.getItem("isLoggedIn") === "true";
    const rawUser = localStorage.getItem(STORAGE_USER_KEY);
    if (!isLoggedIn || !rawUser) {
        window.location.replace("login.html");
        return;
    }
    let currentUser = null;
    try {
        currentUser = JSON.parse(rawUser);
    }
    catch {
        sessionStorage.removeItem("isLoggedIn");
        window.location.replace("login.html");
        return;
    }
    if (!currentUser || !currentUser.email || !currentUser.firstName || !currentUser.lastName) {
        sessionStorage.removeItem("isLoggedIn");
        window.location.replace("login.html");
        return;
    }
    const nameEl = document.getElementById("userName");
    const avatarEl = document.getElementById("avatar");
    const chipEl = document.getElementById("userChip");
    if (nameEl) {
        nameEl.textContent = `${currentUser.firstName} ${currentUser.lastName}`.trim();
    }
    if (avatarEl) {
        avatarEl.textContent = currentUser.firstName.charAt(0).toUpperCase();
    }
    if (chipEl)
        chipEl.hidden = false;
    // ---------- 3. Shuffle & Question Order ----------
    function shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = a[i];
            a[i] = a[j];
            a[j] = tmp;
        }
        return a;
    }
    function getOrCreateQuestionOrder(allQuestions) {
        const saved = sessionStorage.getItem(EXAM_ORDER_KEY);
        if (saved) {
            try {
                const ids = JSON.parse(saved);
                const byId = new Map(allQuestions.map((q) => [q.id, q]));
                const ordered = ids
                    .map((id) => byId.get(id))
                    .filter((q) => Boolean(q));
                if (ordered.length === TOTAL_EXAM_QUESTIONS)
                    return ordered;
            }
            catch {
                /* ignore */
            }
        }
        const mcqPool = shuffle(allQuestions.filter((q) => q.type === "mcq")).slice(0, MCQ_COUNT);
        const tfPool = shuffle(allQuestions.filter((q) => q.type === "tf")).slice(0, TF_COUNT);
        const ordered = shuffle([...mcqPool, ...tfPool]);
        sessionStorage.setItem(EXAM_ORDER_KEY, JSON.stringify(ordered.map((q) => q.id)));
        return ordered;
    }
    let examQuestions = [];
    // ---------- 4. State ----------
    function loadState() {
        try {
            const raw = sessionStorage.getItem(EXAM_STATE_KEY);
            if (!raw)
                return null;
            const s = JSON.parse(raw);
            if (typeof s.current !== "number")
                return null;
            return {
                current: s.current,
                selected: (s.selected ?? {}),
                flagged: Array.isArray(s.flagged) ? s.flagged : [],
                startedAt: typeof s.startedAt === "number" ? s.startedAt : Date.now(),
                finished: Boolean(s.finished),
            };
        }
        catch {
            return null;
        }
    }
    function saveState() {
        sessionStorage.setItem(EXAM_STATE_KEY, JSON.stringify(state));
    }
    const state = loadState() ?? {
        current: 0,
        selected: {},
        flagged: [],
        startedAt: Date.now(),
        finished: false,
    };
    const isAnswered = (id) => Object.prototype.hasOwnProperty.call(state.selected, id);
    const isFlagged = (id) => state.flagged.includes(id);
    // ---------- 5. DOM ----------
    function $(id) {
        const node = document.getElementById(id);
        if (!node)
            throw new Error(`Missing element #${id}`);
        return node;
    }
    const el = {
        timer: $("timer"),
        progressFill: $("progressFill"),
        questionCounter: $("questionCounter"),
        answeredCount: $("answeredCount"),
        questionText: $("questionText"),
        choices: $("choices"),
        prevBtn: $("prevBtn"),
        nextBtn: $("nextBtn"),
        markBtn: $("markBtn"),
        submitBtn: $("submitBtn"),
        confirmModal: $("confirmModal"),
        confirmText: $("confirmText"),
        cancelSubmit: $("cancelSubmit"),
        confirmSubmit: $("confirmSubmit"),
        navGrid: $("navGrid"),
        flaggedCount: $("flaggedCount"),
    };
    // ---------- 6. Render ----------
    function render() {
        if (examQuestions.length === 0)
            return;
        if (state.current < 0)
            state.current = 0;
        if (state.current >= examQuestions.length) {
            state.current = examQuestions.length - 1;
        }
        const q = examQuestions[state.current];
        if (!q)
            return;
        const answeredTotal = Object.keys(state.selected).length;
        el.questionCounter.textContent = `Question ${state.current + 1} of ${examQuestions.length}`;
        el.answeredCount.textContent = `${answeredTotal} answered`;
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
            if (input.checked)
                label.classList.add("selected");
            label.append(input, bullet, text);
            el.choices.appendChild(label);
        });
        el.prevBtn.disabled = state.current === 0;
        el.nextBtn.disabled = state.current === examQuestions.length - 1;
        // Submit button disabled until all questions are answered
        const allAnswered = answeredTotal === examQuestions.length;
        el.submitBtn.disabled = !allAnswered;
        el.submitBtn.title = allAnswered
            ? "Submit your exam"
            : `Answer all questions first (${answeredTotal}/${examQuestions.length})`;
        const flagged = isFlagged(q.id);
        el.markBtn.setAttribute("aria-pressed", String(flagged));
        el.markBtn.textContent = flagged ? "★ Flagged" : "★ Flag question";
        renderNavGrid();
        saveState();
    }
    function renderNavGrid() {
        el.navGrid.innerHTML = "";
        examQuestions.forEach((q, i) => {
            const square = document.createElement("button");
            square.type = "button";
            square.className = "nav-square";
            square.textContent = String(i + 1);
            square.setAttribute("aria-label", `Go to question ${i + 1}`);
            square.setAttribute("aria-current", i === state.current ? "true" : "false");
            if (i === state.current)
                square.classList.add("current");
            if (isAnswered(q.id))
                square.classList.add("answered");
            if (isFlagged(q.id))
                square.classList.add("flagged");
            if (isFlagged(q.id)) {
                const badge = document.createElement("span");
                badge.className = "flag-badge";
                badge.textContent = "⚑";
                badge.setAttribute("aria-hidden", "true");
                square.appendChild(badge);
            }
            square.addEventListener("click", () => {
                if (state.current === i)
                    return;
                state.current = i;
                render();
            });
            el.navGrid.appendChild(square);
        });
        el.flaggedCount.textContent = `${state.flagged.length} flagged`;
    }
    // ---------- 7. Navigation + Flag + Shortcuts ----------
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
        if (!q)
            return;
        const idx = state.flagged.indexOf(q.id);
        if (idx === -1)
            state.flagged.push(q.id);
        else
            state.flagged.splice(idx, 1);
        saveState();
        render();
    });
    document.addEventListener("keydown", (e) => {
        if (state.finished || !el.confirmModal.hidden)
            return;
        const target = e.target;
        const tag = target?.tagName ?? "";
        if (tag === "INPUT" || tag === "TEXTAREA")
            return;
        if (e.key === "ArrowLeft")
            el.prevBtn.click();
        if (e.key === "ArrowRight")
            el.nextBtn.click();
        if (e.key.toLowerCase() === "m")
            el.markBtn.click();
        const q = examQuestions[state.current];
        if (!q)
            return;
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
    function tick() {
        if (state.finished)
            return;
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
        if (el.submitBtn.disabled)
            return;
        el.confirmText.textContent = "All questions answered. Submit now?";
        el.confirmModal.hidden = false;
    });
    el.cancelSubmit.addEventListener("click", () => {
        el.confirmModal.hidden = true;
    });
    el.confirmSubmit.addEventListener("click", () => {
        el.confirmModal.hidden = true;
        finish("submitted");
    });
    function finish(reason) {
        if (state.finished)
            return;
        state.finished = true;
        saveState();
        const fullName = `${currentUser?.firstName ?? ""} ${currentUser?.lastName ?? ""}`.trim() || "Student";
        let correct = 0;
        const review = examQuestions.map((q) => {
            const picked = state.selected[q.id];
            const pickedAns = picked !== undefined ? q.answers[picked] : undefined;
            const correctAns = q.answers.find((a) => a.isCorrect);
            const isCorrect = Boolean(pickedAns?.isCorrect);
            if (isCorrect)
                correct++;
            return {
                questionText: q.text,
                userAnswer: pickedAns ? pickedAns.text : null,
                correctAnswer: correctAns ? correctAns.text : "",
                isCorrect,
            };
        });
        const result = {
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
        window.location.replace("grades.html");
    }
    // ---------- 10. Boot ----------
    async function boot() {
        try {
            const res = await fetch("questions.json");
            if (!res.ok)
                throw new Error(`HTTP ${res.status}`);
            const allQuestions = (await res.json());
            examQuestions = getOrCreateQuestionOrder(allQuestions);
            render();
            tick();
        }
        catch (err) {
            console.error("Failed to load questions:", err);
            el.questionText.textContent =
                "Failed to load questions. Please run the project using Live Server.";
        }
    }
    boot();
})();
