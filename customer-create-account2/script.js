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
registerForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const password = document.getElementById("password").value;

  const confirmPassword = document.getElementById("confirmPassword").value;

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

  // Display success message
  formMessage.textContent = `${selectedRole} registration details validated successfully!`;

  formMessage.classList.add("success");

  // Display submitted information in console
  console.log({
    fullName: document.getElementById("fullName").value,

    email: document.getElementById("email").value,

    phone: document.getElementById("phone").value,

    state: document.getElementById("state").value,

    role: selectedRole,
  });
});

// SIGN IN
loginForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value;

  const password = document.getElementById("loginPassword").value;

  loginMessage.classList.remove("success");

  if (!email || !password) {
    loginMessage.textContent = "Please enter your email and password.";

    return;
  }

  loginMessage.textContent = "Login details validated. Connect your backend to continue.";

  loginMessage.classList.add("success");
});

// GOOGLE AUTHENTICATION PLACEHOLDER
document.querySelectorAll(".google-button").forEach((button) => {
  button.addEventListener("click", function () {
    alert("Google authentication will be connected here.");
  });
});

// INITIAL SETUP
updateButtonText();
