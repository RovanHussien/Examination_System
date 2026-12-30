(function () {
  // 1. If a user is already logged in → send to dashboard
  if (
    localStorage.getItem("user") &&
    sessionStorage.getItem("isLoggedIn") === "true"
  ) {
    window.location.replace("dashboard.html");
    return;
  }

  // 2. If someone has already registered → send to login
  if (localStorage.getItem("isRegistered") === "true") {
    window.location.replace("login.html");
    return;
  }

  interface User {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }

  const registerForm = document.getElementById("registerForm") as HTMLFormElement;
  const firstName = document.getElementById("firstName") as HTMLInputElement;
  const lastName = document.getElementById("lastName") as HTMLInputElement;
  const email = document.getElementById("email") as HTMLInputElement;
  const password = document.getElementById("password") as HTMLInputElement;
  const confirmPassword = document.getElementById("confirmPassword") as HTMLInputElement;

  const firstNameError = document.getElementById("firstNameError") as HTMLSpanElement;
  const lastNameError = document.getElementById("lastNameError") as HTMLSpanElement;
  const emailError = document.getElementById("emailError") as HTMLSpanElement;
  const passwordError = document.getElementById("passwordError") as HTMLSpanElement;
  const rePasswordError = document.getElementById("rePasswordError") as HTMLSpanElement;

  async function hashPassword(pw: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(pw);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  const nameRegex = /^[A-Za-z]+$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function checkFirstName(): boolean {
    if (firstName.value.trim() === "") {
      firstNameError.textContent = "First name is required";
      return false;
    }
    if (!nameRegex.test(firstName.value.trim())) {
      firstNameError.textContent = "Only alphabetical characters are allowed";
      return false;
    }
    firstNameError.textContent = "";
    return true;
  }

  function checkLastName(): boolean {
    if (lastName.value.trim() === "") {
      lastNameError.textContent = "Last name is required";
      return false;
    }
    if (!nameRegex.test(lastName.value.trim())) {
      lastNameError.textContent = "Only alphabetical characters are allowed";
      return false;
    }
    lastNameError.textContent = "";
    return true;
  }

  function checkEmail(): boolean {
    if (email.value.trim() === "") {
      emailError.textContent = "Email is required";
      return false;
    }
    if (!emailRegex.test(email.value.trim())) {
      emailError.textContent =
        "Please enter a valid email (e.g. example@gmail.com)";
      return false;
    }
    emailError.textContent = "";
    return true;
  }

  function checkPassword(): boolean {
    if (password.value === "") {
      passwordError.textContent = "Password is required";
      return false;
    }
    if (password.value.length < 8) {
      passwordError.textContent = "Password must be at least 8 characters long";
      return false;
    }
    passwordError.textContent = "";
    return true;
  }

  function checkConfirmPassword(): boolean {
    if (confirmPassword.value === "") {
      rePasswordError.textContent = "Please confirm your password";
      return false;
    }
    if (confirmPassword.value !== password.value) {
      rePasswordError.textContent = "Passwords do not match";
      return false;
    }
    rePasswordError.textContent = "";
    return true;
  }

  firstName.addEventListener("input", checkFirstName);
  lastName.addEventListener("input", checkLastName);
  email.addEventListener("input", checkEmail);
  password.addEventListener("input", () => {
    checkPassword();
    if (confirmPassword.value !== "") checkConfirmPassword();
  });
  confirmPassword.addEventListener("input", checkConfirmPassword);

  registerForm.addEventListener("submit", async (e: Event) => {
    e.preventDefault();

    const isFirstValid = checkFirstName();
    const isLastValid = checkLastName();
    const isEmailValid = checkEmail();
    const isPassValid = checkPassword();
    const isConfirmValid = checkConfirmPassword();

    if (
      isFirstValid &&
      isLastValid &&
      isEmailValid &&
      isPassValid &&
      isConfirmValid
    ) {
      const hashedPassword = await hashPassword(password.value);
      const newUser: User = {
        firstName: firstName.value.trim(),
        lastName: lastName.value.trim(),
        email: email.value.trim(),
        password: hashedPassword,
      };

      localStorage.setItem("registeredUser", JSON.stringify(newUser));
      localStorage.setItem("isRegistered", "true");

      window.location.replace("login.html");
    }
  });
})();