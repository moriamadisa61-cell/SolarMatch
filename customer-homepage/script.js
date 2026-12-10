import { requireAuth, logout } from "../api.js";

// Guard: only signed-in customers can see this page. If someone isn't
// logged in (or is an installer/admin) they're redirected away before
// the page is used.
const user = requireAuth({ roles: "customer" });

// `requireAuth` redirects on failure; bail out if it returned null.
if (user) {
  // Greet the customer by their first name.
  const firstName = (user.fullName || "").trim().split(/\s+/)[0] || "there";
  const greetingName = document.getElementById("greetingName");
  if (greetingName) greetingName.textContent = firstName;

  // Show the full name in the header chip.
  const userName = document.getElementById("userName");
  if (userName) userName.textContent = user.fullName || "Account";
}

// Log out.
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => logout());
}

// "See how quotations work" — smooth-scroll to the explainer section.
const quotationsBtn = document.querySelector(".secondary-btn");
if (quotationsBtn) {
  quotationsBtn.addEventListener("click", function (event) {
    event.preventDefault();
    document.getElementById("how-it-works").scrollIntoView({ behavior: "smooth" });
  });
}
