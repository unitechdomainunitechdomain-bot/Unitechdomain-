"use strict";
const loginView = document.querySelector("#login-view");
const adminView = document.querySelector("#admin-view");
const loginForm = document.querySelector("#login-form");
const contentForm = document.querySelector("#content-form");
const passwordForm = document.querySelector("#password-form");
const loginMessage = document.querySelector("#login-message");
const saveMessage = document.querySelector("#save-message");
const passwordMessage = document.querySelector("#password-message");
const listFields = ["brands"];

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...options.headers },
    ...options
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Request failed");
  return result;
}

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("error", isError);
}

function showLogin() {
  loginView.hidden = false;
  adminView.hidden = true;
}

async function showAdmin() {
  const content = await api("/api/admin/content");
  for (const [name, value] of Object.entries(content)) {
    const field = contentForm.elements.namedItem(name);
    if (!field) continue;
    field.value = listFields.includes(name) ? value.join("\n") : value;
  }
  loginView.hidden = true;
  adminView.hidden = false;
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  showMessage(loginMessage, "Signing in...");
  const form = new FormData(loginForm);
  try {
    await api("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") })
    });
    loginForm.reset();
    await showAdmin();
  } catch (error) {
    showMessage(loginMessage, error.message, true);
  }
});

contentForm.addEventListener("submit", async event => {
  event.preventDefault();
  const form = new FormData(contentForm);
  const content = Object.fromEntries(form.entries());
  for (const name of listFields) {
    content[name] = String(content[name] || "").split("\n").map(value => value.trim()).filter(Boolean);
  }
  showMessage(saveMessage, "Saving...");
  try {
    await api("/api/admin/content", { method: "PUT", body: JSON.stringify(content) });
    showMessage(saveMessage, "Website changes saved.");
  } catch (error) {
    showMessage(saveMessage, error.message, true);
  }
});

passwordForm.addEventListener("submit", async event => {
  event.preventDefault();
  const form = new FormData(passwordForm);
  if (form.get("newPassword") !== form.get("confirmPassword")) {
    return showMessage(passwordMessage, "New passwords do not match.", true);
  }
  showMessage(passwordMessage, "Changing password...");
  try {
    await api("/api/admin/password", {
      method: "PUT",
      body: JSON.stringify({
        currentPassword: form.get("currentPassword"),
        newPassword: form.get("newPassword")
      })
    });
    passwordForm.reset();
    showLogin();
    showMessage(loginMessage, "Password changed. Sign in with the new password.");
  } catch (error) {
    showMessage(passwordMessage, error.message, true);
  }
});

document.querySelector("#logout-button").addEventListener("click", async () => {
  await api("/api/admin/logout", { method: "POST", body: "{}" }).catch(() => {});
  showLogin();
});

api("/api/admin/session")
  .then(showAdmin)
  .catch(showLogin);
