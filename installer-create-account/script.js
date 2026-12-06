// Account role buttons
const roleButtons = document.querySelectorAll(".role-btn");

// Account tabs
const signInTab = document.getElementById("signInTab");
const createTab = document.getElementById("createTab");

// Forms
const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");

// Messages
const registerMessage = document.getElementById("registerMessage");
const loginMessage = document.getElementById("loginMessage");

// Selected role
let selectedRole = "Installer";

// Change account role
roleButtons.forEach((button) => {
  button.addEventListener("click", function () {
    roleButtons.forEach((item) => {
      item.classList.remove("active");
    });

    this.classList.add("active");

    selectedRole = this.dataset.role;

    updateButtons();
  });
});

// Update button wording
function updateButtons() {
  const registerButton = registerForm.querySelector(".main-button");

  const googleButton = registerForm.querySelector(".google-button");

  registerButton.textContent = `Create account as ${selectedRole.toLowerCase()}`;

  googleButton.textContent = `Continue with Google as ${selectedRole.toLowerCase()}`;

  const loginButton = loginForm.querySelector(".main-button");

  loginButton.textContent = `Sign in as ${selectedRole.toLowerCase()}`;
}

// Switch to create account
createTab.addEventListener("click", function () {
  createTab.classList.add("active");
  signInTab.classList.remove("active");

  registerForm.classList.remove("hidden");
  loginForm.classList.add("hidden");

  registerMessage.textContent = "";

  updateButtons();
});

// Switch to sign in
signInTab.addEventListener("click", function () {
  signInTab.classList.add("active");
  createTab.classList.remove("active");

  loginForm.classList.remove("hidden");
  registerForm.classList.add("hidden");

  loginMessage.textContent = "";
});

// Register account
registerForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const password = document.getElementById("password").value;

  registerMessage.classList.remove("success");

  if (password.length < 8) {
    registerMessage.textContent = "Password must be at least 8 characters.";

    return;
  }

  registerMessage.textContent = `${selectedRole} account details validated successfully!`;

  registerMessage.classList.add("success");

  console.log({
    fullName: document.getElementById("fullName").value,
    businessName: document.getElementById("businessName").value,
    businessEmail: document.getElementById("businessEmail").value,
    phone: document.getElementById("phone").value,
    role: selectedRole,
  });
});

// Sign in
loginForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value;

  const password = document.getElementById("loginPassword").value;

  loginMessage.classList.remove("success");

  if (!email || !password) {
    loginMessage.textContent = "Please enter your email and password.";

    return;
  }

  loginMessage.textContent = "Login details entered. Connect your backend to authenticate.";

  loginMessage.classList.add("success");
});

// Google sign-in
document.querySelectorAll(".google-button").forEach((button) => {
  button.addEventListener("click", function () {
    alert("Google authentication will be connected here.");
  });
});

// Set Installer as the default account
updateButtons();
