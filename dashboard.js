"use strict";
(function () {
    // Only the active logged-in user key counts.
    const rawUser = localStorage.getItem("user");
    const loggedIn = sessionStorage.getItem("isLoggedIn") === "true";
    if (!rawUser || !loggedIn) {
        window.location.replace("login.html");
        return;
    }
    let user = {};
    try {
        user = JSON.parse(rawUser);
    }
    catch {
        localStorage.removeItem("user");
        sessionStorage.removeItem("isLoggedIn");
        sessionStorage.removeItem("loggedInUser");
        window.location.replace("login.html");
        return;
    }
    // Minimal shape check
    if (!user.email || !user.firstName || !user.lastName) {
        localStorage.removeItem("user");
        sessionStorage.removeItem("isLoggedIn");
        window.location.replace("login.html");
        return;
    }
    const fullName = `${user.firstName} ${user.lastName}`.trim() || "Student";
    // Header
    const userNameEl = document.getElementById("userName");
    const avatarEl = document.getElementById("avatar");
    if (userNameEl)
        userNameEl.textContent = fullName;
    if (avatarEl)
        avatarEl.textContent = user.firstName.charAt(0).toUpperCase();
    // Hero greeting
    const greeting = document.getElementById("greeting");
    if (greeting)
        greeting.textContent = `Welcome, ${fullName}!`;
    // Profile card
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    if (profileName)
        profileName.textContent = fullName;
    if (profileEmail)
        profileEmail.textContent = user.email ?? "—";
    // Start exam button
    const startBtn = document.getElementById("startBtn");
    startBtn?.addEventListener("click", () => {
        // Start a fresh attempt instead of restoring answers from a previous attempt.
        sessionStorage.removeItem("examState");
        sessionStorage.removeItem("examOrder");
        sessionStorage.removeItem("examResult");
        sessionStorage.setItem("examStarted", "true");
        window.location.href = "exam.html";
    });
    // Sign out (add a button in the header if you want it)
    const logoutBtn = document.getElementById("logoutBtn");
    logoutBtn?.addEventListener("click", () => {
        localStorage.removeItem("user");
        sessionStorage.clear();
        window.location.replace("login.html");
    });
})();
