"use strict";

const auth = document.getElementById("auth");
const formModes = ["login", "signup"];
const storageKey = "activeForm";
const eyeButtons = document.querySelectorAll(".auth__eye");
const forms = document.querySelectorAll(".auth__fields");
const inputs = document.querySelectorAll(".auth__input");

// localStorage can be blocked by browser privacy settings
function readSavedMode() {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

function saveMode(mode) {
  try {
    localStorage.setItem(storageKey, mode);
  } catch {
    // The page works without remembering the choice
  }
}

function setPasswordVisible(button, isVisible) {
  const input = document.getElementById(button.getAttribute("aria-controls"));
  input.type = isVisible ? "text" : "password";
  button.setAttribute("aria-pressed", isVisible);
}

function hidePasswords() {
  eyeButtons.forEach((button) => setPasswordVisible(button, false));
}

/*
  validation messages
*/

// Returns an empty string when the field is filled in correctly. The rules
// themselves are the "required" and "pattern" attributes in the HTML.
function getErrorMessage(input) {
  const { field } = input.dataset;
  const isPassword = field === "password";
  const value = isPassword ? input.value : input.value.trim();

  if (value === "") return `Please enter your ${field}`;
  if (input.validity.valid) return "";
  if (!isPassword) return "Use a format like name@example.com";
  if (/\s/.test(value)) return "Spaces are not allowed";
  if (/[^!-~]/.test(value)) return "Use English characters only";
  if (value.length < 8) return "Use at least 8 characters";
  return "Include both letters and numbers";
}

function setError(input, message) {
  input.setAttribute("aria-invalid", message !== "");
  document.getElementById(`${input.id}-error`).textContent = message;
}

function validateField(input) {
  const message = getErrorMessage(input);
  setError(input, message);
  return message === "";
}

function showForm(mode) {
  auth.dataset.mode = mode;
  // A password revealed in one form shouldn't stay visible after leaving it
  hidePasswords();
  inputs.forEach((input) => setError(input, ""));

  formModes.forEach((name) => {
    const isActive = name === mode;
    // inert removes hidden content from clicks, Tab order and screen readers
    document.getElementById(`${name}-form`).inert = !isActive;
    // A panel leads to its form, so it is hidden while that form is open
    document.getElementById(`${name}-panel`).inert = isActive;
  });

  document.title = `${mode === "login" ? "Log In" : "Sign Up"} | Mr. Donald`;
  saveMode(mode);
}

// Keep the address in step with the open form, so a refresh doesn't undo it
function updateURL(mode) {
  const url = new URL(window.location.href);
  url.searchParams.set("form", mode);
  window.history.replaceState(null, "", url);
}

document.querySelectorAll("[data-show]").forEach((button) => {
  button.addEventListener("click", (e) => {
    const mode = button.dataset.show;
    showForm(mode);
    updateURL(mode);

    // Keyboard users (click without a pointer) continue in the new form
    if (e.detail === 0) {
      document
        .querySelector(`#${mode}-form input`)
        .focus({ preventScroll: true });
    }
  });
});

eyeButtons.forEach((button) => {
  // Clicking the eye shouldn't count as leaving the password field
  button.addEventListener("mousedown", (e) => e.preventDefault());

  button.addEventListener("click", () => {
    const isVisible = button.getAttribute("aria-pressed") === "true";
    setPasswordVisible(button, !isVisible);
  });
});

inputs.forEach((input) => {
  // The password's eye button belongs to the field too
  const field = input.closest(".auth__password") || input;

  // Warn when the user leaves a field, not as soon as it is focused
  field.addEventListener("focusout", (e) => {
    const next = e.relatedTarget;
    // Still in the field, switching forms, or only switching browser tabs
    if (field.contains(next) || next?.dataset.show || !document.hasFocus()) {
      return;
    }
    validateField(input);
  });

  // Update a visible warning while the user is correcting it
  input.addEventListener("input", () => {
    if (input.getAttribute("aria-invalid") === "true") validateField(input);
  });
});

forms.forEach((form) => {
  // Replace the browser's bubbles with the messages under the fields
  form.noValidate = true;

  form.addEventListener("submit", (e) => {
    const invalid = [...form.querySelectorAll(".auth__input")].filter(
      (input) => !validateField(input),
    );

    if (invalid.length > 0) {
      e.preventDefault();
      invalid[0].focus({ preventScroll: false });
      return;
    }
    hidePasswords();
  });
});

// Priority: URL parameter, then the saved choice, then sign up
const urlMode = new URLSearchParams(window.location.search).get("form");
const initialMode = [urlMode, readSavedMode()].find((mode) =>
  formModes.includes(mode),
);
showForm(initialMode || "signup");

// Turn animations on only after the first form is on screen
requestAnimationFrame(() => {
  requestAnimationFrame(() => auth.classList.add("auth--animate"));
});
