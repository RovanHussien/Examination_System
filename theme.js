"use strict";
(() => {
    const THEME_KEY = "siteTheme";
    const root = document.documentElement;
    function applyTheme(theme) {
        root.setAttribute("data-theme", theme);
        localStorage.setItem(THEME_KEY, theme);
        const btn = document.getElementById("themeToggleBtn");
        if (btn) {
            btn.textContent = theme === "dark" ? "☀️" : "🌙";
            btn.title = theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode";
            btn.setAttribute("aria-label", btn.title);
            btn.setAttribute("aria-pressed", String(theme === "dark"));
        }
    }
    const saved = localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    applyTheme(saved);
    const toggleBtn = document.createElement("button");
    toggleBtn.id = "themeToggleBtn";
    toggleBtn.type = "button";
    toggleBtn.className = "theme-toggle-btn";
    toggleBtn.setAttribute("aria-label", saved === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode");
    toggleBtn.setAttribute("aria-pressed", String(saved === "dark"));
    toggleBtn.textContent = saved === "dark" ? "☀️" : "🌙";
    toggleBtn.addEventListener("click", () => {
        const current = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
        applyTheme(current === "dark" ? "light" : "dark");
    });
    document.body.appendChild(toggleBtn);
})();
