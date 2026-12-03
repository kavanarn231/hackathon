/* Login form validation and demo-only session handling. */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("login-form");
    if (!form) return;
    const username = document.getElementById("username");
    const password = document.getElementById("password");
    const usernameError = document.getElementById("username-error");
    const passwordError = document.getElementById("password-error");
    const formError = document.getElementById("login-error");
    const toggle = document.getElementById("toggle-password");

    toggle.addEventListener("click", function () {
      const showing = password.type === "text";
      password.type = showing ? "password" : "text";
      toggle.setAttribute("aria-label", showing ? "Show password" : "Hide password");
      toggle.innerHTML = '<i class="fa-solid ' + (showing ? "fa-eye" : "fa-eye-slash") + '" aria-hidden="true"></i>';
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      usernameError.textContent = "";
      passwordError.textContent = "";
      formError.textContent = "";
      let valid = true;
      const userValue = username.value.trim();
      const passwordValue = password.value;
      if (!userValue) {
        usernameError.textContent = "Enter your username.";
        valid = false;
      } else if (userValue.length < 3) {
        usernameError.textContent = "Username must be at least 3 characters.";
        valid = false;
      }
      if (!passwordValue) {
        passwordError.textContent = "Enter your password.";
        valid = false;
      } else if (passwordValue.length < 6) {
        passwordError.textContent = "Password must be at least 6 characters.";
        valid = false;
      }
      if (!valid) return;

      if (userValue !== "admin" || passwordValue !== "admin123") {
        formError.textContent = "Those demo credentials do not match. Please try again.";
        return;
      }
      if (!window.DRApp.setData(window.DRApp.keys.session, "active")) {
        formError.textContent = "Browser storage is unavailable. Enable local storage and try again.";
        return;
      }
      window.location.href = "dashboard.html";
    });
  });
}());
