import { api, endpoints, setToken, setUser, isLoggedIn, getUser } from "../api.js";

// If an admin is already signed in, go straight to the dashboard.
if (isLoggedIn() && String(getUser()?.role || "").toLowerCase() === "admin") {
  window.location.replace("/admin-dashboard/");
}

const form = document.getElementById("adminForm");
const errorEl = document.getElementById("loginError");
const btn = document.getElementById("loginBtn");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  if (!email || !password) {
    errorEl.textContent = "Please enter your admin email and password.";
    errorEl.classList.remove("hidden");
    return;
  }
  errorEl.classList.add("hidden");
  btn.disabled = true;
  const label = btn.textContent;
  btn.textContent = "Signing in…";

  try {
    const res = await api(endpoints.admin.login, {
      method: "POST",
      auth: false,
      body: { email, password },
    });
    const data = res?.data ?? res;
    const token = data?.token;
    // The admin user may arrive as data.admin or data.user.
    const admin = data?.admin || data?.user || {};
    if (token) setToken(token);
    // Force the admin role so page guards and routing work.
    setUser({ ...admin, role: "admin" });

    window.location.href = "/admin-dashboard/";
  } catch (err) {
    errorEl.textContent = err.message || "Sign in failed. Check your credentials.";
    errorEl.classList.remove("hidden");
    btn.disabled = false;
    btn.textContent = label;
  }
});
