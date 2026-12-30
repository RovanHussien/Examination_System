(function () {
  interface LogoutOptions {
    confirmIfInExam?: boolean;
    redirect?: string;
  }

  function signOut(opts: LogoutOptions = {}): void {
    const { confirmIfInExam = true, redirect = "login.html" } = opts;

    if (confirmIfInExam && sessionStorage.getItem("examState")) {
      const ok = window.confirm(
        "You have an exam in progress. Signing out will end your session. Continue?"
      );
      if (!ok) return;
    }

    // Wipe session-scoped state
    sessionStorage.clear();

    // Remove only the "active logged-in" marker — keep registeredUser + isRegistered
    localStorage.removeItem("user");

    // Redirect to login
    window.location.replace(redirect);
  }

  // Attach to any button with id="logoutBtn"
  window.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("logoutBtn");
    if (btn) btn.addEventListener("click", () => signOut());
  });

  // Expose for programmatic use (e.g. from other scripts)
  (window as unknown as { signOut?: typeof signOut }).signOut = signOut;
})();