import { api, endpoints, setToken, setUser, goToDashboard } from "../api.js";

// Account role buttons
const roleButtons = document.querySelectorAll(".role-btn");

// Account tabs
const signInTab = document.getElementById("signInTab");
const createTab = document.getElementById("createTab");

// Forms
const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");

// Messages
const formMessage = document.getElementById("formMessage");
const loginMessage = document.getElementById("loginMessage");

// Selected account role
let selectedRole = "Customer";

// CHANGE ACCOUNT ROLE
roleButtons.forEach((button) => {
  button.addEventListener("click", function () {
    roleButtons.forEach((item) => {
      item.classList.remove("active");
    });

    this.classList.add("active");

    selectedRole = this.dataset.role;

    updateButtonText();
  });
});

// UPDATE BUTTON TEXT
function updateButtonText() {
  const registerButton = registerForm.querySelector(".main-button");

  const googleButton = registerForm.querySelector(".google-button");

  registerButton.innerHTML = `Create ${selectedRole} Account <span>→</span>`;

  googleButton.textContent = `Continue with Google as ${selectedRole}`;

  const loginButton = loginForm.querySelector(".main-button");

  loginButton.textContent = `Sign in as ${selectedRole}`;
}

// OPEN CREATE ACCOUNT
createTab.addEventListener("click", function () {
  createTab.classList.add("active");
  signInTab.classList.remove("active");

  registerForm.classList.remove("hidden");
  loginForm.classList.add("hidden");

  formMessage.textContent = "";

  updateButtonText();
});

// OPEN SIGN IN
signInTab.addEventListener("click", function () {
  signInTab.classList.add("active");
  createTab.classList.remove("active");

  loginForm.classList.remove("hidden");
  registerForm.classList.add("hidden");

  loginMessage.textContent = "";
});

// CREATE ACCOUNT
registerForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const fullName = document.getElementById("fullName").value.trim();
  const email = document.getElementById("email").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const location = document.getElementById("state").value;
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  // The API expects the role in lowercase ("customer" / "installer").
  const role = selectedRole.toLowerCase();

  formMessage.classList.remove("success");

  // Check password length
  if (password.length < 8) {
    formMessage.textContent = "Password must contain at least 8 characters.";
    return;
  }

  // Confirm password
  if (password !== confirmPassword) {
    formMessage.textContent = "Passwords do not match. Please try again.";
    return;
  }

  const registerButton = registerForm.querySelector(".main-button");
  registerButton.disabled = true;

  try {
    await api(endpoints.users.register, {
      method: "POST",
      auth: false,
      body: { fullName, email, phone, location, password, confirmPassword, role },
    });

    formMessage.textContent = `${selectedRole} account created successfully! Please sign in.`;
    formMessage.classList.add("success");

    // Move to the sign-in tab and prefill the email.
    signInTab.click();
    document.getElementById("loginEmail").value = email;
  } catch (err) {
    // 409 => email already registered; other codes carry their own message.
    formMessage.textContent = err.message || "Registration failed. Please try again.";
  } finally {
    registerButton.disabled = false;
  }
});

// SIGN IN
loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;
  const role = selectedRole.toLowerCase();

  loginMessage.classList.remove("success");

  if (!email || !password) {
    loginMessage.textContent = "Please enter your email and password.";
    return;
  }

  const loginButton = loginForm.querySelector(".main-button");
  loginButton.disabled = true;

  try {
    const res = await api(endpoints.users.login, {
      method: "POST",
      auth: false,
      body: { email, password, role },
    });

    // Login response: data.token + data.user
    const token = res?.data?.token;
    const user = res?.data?.user;
    if (token) setToken(token);
    if (user) setUser(user);

    loginMessage.textContent = `Welcome back! Signed in as ${selectedRole}.`;
    loginMessage.classList.add("success");

    // Land on the dashboard that matches the account's role.
    goToDashboard(user);
  } catch (err) {
    // 401 => wrong credentials; 403 => not allowed (e.g. unverified).
    loginMessage.textContent = err.message || "Login failed. Please check your details.";
  } finally {
    loginButton.disabled = false;
  }
});

// GOOGLE AUTHENTICATION PLACEHOLDER
document.querySelectorAll(".google-button").forEach((button) => {
  button.addEventListener("click", function () {
    alert("Google authentication will be connected here.");
  });
});

// INITIAL SETUP
updateButtonText();
