"use strict";
(function () {
    // Redirect away if already logged in
    if (localStorage.getItem("user") &&
        sessionStorage.getItem("isLoggedIn") === "true") {
        window.location.replace("dashboard.html");
        return;
    }
    // Clear any stale session markers left from earlier attempts
    if (!localStorage.getItem("user")) {
        sessionStorage.removeItem("isLoggedIn");
        sessionStorage.removeItem("loggedInUser");
    }
    // If nobody has registered yet → go to registration
    if (localStorage.getItem("isRegistered") !== "true") {
        window.location.replace("registration.html");
        return;
    }
    const loginForm = document.getElementById("loginForm");
    const email = document.getElementById("email");
    const password = document.getElementById("password");
    const emailError = document.getElementById("emailError");
    const passwordError = document.getElementById("passwordError");
    const loginError = document.getElementById("loginError");
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    async function hashPassword(pw) {
        const encoder = new TextEncoder();
        const data = encoder.encode(pw);
        const hashBuffer = await crypto.subtle.digest("SHA-256", data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    function checkEmail() {
        const value = email.value.trim();
        if (value === "") {
            emailError.textContent = "Email is required";
            email.classList.remove("valid");
            email.classList.add("invalid");
            return false;
        }
        if (!emailRegex.test(value)) {
            emailError.textContent = "Please enter a valid email address";
            email.classList.remove("valid");
            email.classList.add("invalid");
            return false;
        }
        emailError.textContent = "";
        email.classList.remove("invalid");
        email.classList.add("valid");
        return true;
    }
    function checkPassword() {
        const value = password.value;
        if (value === "") {
            passwordError.textContent = "Password is required";
            password.classList.remove("valid");
            password.classList.add("invalid");
            return false;
        }
        if (value.length < 8) {
            passwordError.textContent = "Password must be at least 8 characters";
            password.classList.remove("valid");
            password.classList.add("invalid");
            return false;
        }
        passwordError.textContent = "";
        password.classList.remove("invalid");
        password.classList.add("valid");
        return true;
    }
    function clearLoginError() {
        loginError.textContent = "";
    }
    email.addEventListener("input", () => {
        checkEmail();
        clearLoginError();
    });
    password.addEventListener("input", () => {
        checkPassword();
        clearLoginError();
    });
    email.addEventListener("blur", checkEmail);
    password.addEventListener("blur", checkPassword);
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        loginError.textContent = "";
        const isEmailValid = checkEmail();
        const isPasswordValid = checkPassword();
        if (!isEmailValid || !isPasswordValid)
            return;
        const storedUser = localStorage.getItem("registeredUser");
        if (!storedUser) {
            loginError.textContent = "No registered account found. Please sign up first.";
            return;
        }
        try {
            const user = JSON.parse(storedUser);
            if (!user.email || !user.password || !user.firstName || !user.lastName) {
                loginError.textContent =
                    "Stored account data is invalid. Please register again.";
                return;
            }
            const hashedPassword = await hashPassword(password.value);
            const isEmailCorrect = email.value.trim().toLowerCase() === user.email.trim().toLowerCase();
            const isPasswordCorrect = hashedPassword === user.password;
            if (!isEmailCorrect || !isPasswordCorrect) {
                loginError.textContent = "Incorrect email or password. Please try again.";
                return;
            }
            // --- Write the session in ALL the places guards look for ---
            const activeUser = {
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                password: user.password,
            };
            // Active logged-in user (used by dashboard / exam / grades / timeout guards)
            localStorage.setItem("user", JSON.stringify(activeUser));
            // Optional: session markers your code may also use
            sessionStorage.setItem("isLoggedIn", "true");
            sessionStorage.setItem("loggedInUser", JSON.stringify({
                firstName: activeUser.firstName,
                lastName: activeUser.lastName,
                email: activeUser.email,
            }));
            window.location.replace("dashboard.html");
        }
        catch (err) {
            loginError.textContent = "Something went wrong. Please try again later.";
            console.error("Login error:", err);
        }
    });
})();
