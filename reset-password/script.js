import { api, endpoints } from "../api.js";

const $ = (id) => document.getElementById(id);
const token = new URLSearchParams(location.search).get("token");

const errEl = $("resetError");
const okEl = $("resetOk");

if (!token) {
  errEl.textContent =
    "This reset link is missing its token. Please use the link from your password-reset email.";
  errEl.classList.remove("hidden");
  $("resetBtn").disabled = true;
}

$("resetForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  errEl.classList.add("hidden");
  okEl.classList.add("hidden");

  const password = $("password").value;
  const confirmPassword = $("confirmPassword").value;

  if (password.length < 8) return fail("Password must be at least 8 characters.");
  if (password !== confirmPassword) return fail("Passwords do not match.");

  const btn = $("resetBtn");
  btn.disabled = true;
  const label = btn.textContent;
  btn.textContent = "Resetting…";

  try {
    await api(endpoints.users.resetPassword, {
      method: "POST",
      auth: false,
      body: { token, password, confirmPassword },
    });
    $("resetForm").querySelectorAll(".field, #resetBtn").forEach((el) => el.classList.add("hidden"));
    okEl.textContent = "Your password has been reset. You can now sign in with your new password.";
    okEl.classList.remove("hidden");
  } catch (err) {
    // 400 = invalid/expired token or weak password.
    fail(err.message || "Could not reset your password. The link may have expired.");
    btn.disabled = false;
    btn.textContent = label;
  }
});

function fail(msg) {
  errEl.textContent = msg;
  errEl.classList.remove("hidden");
}
