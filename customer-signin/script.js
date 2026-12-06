// ACCOUNT ROLE
const roleButtons = document.querySelectorAll(".role-btn");

let selectedRole = "Customer";

// ACCOUNT TABS
const signInTab = document.getElementById("signInTab");
const registerTab = document.getElementById("registerTab");

// FORMS
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

// MESSAGES
const loginMessage = document.getElementById("loginMessage");
const registerMessage = document.getElementById("registerMessage");

// CHANGE CUSTOMER / INSTALLER ROLE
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
  const loginButton = loginForm.querySelector(".main-button");

  const googleButton = loginForm.querySelector(".google-button");

  loginButton.textContent = `Sign in as ${selectedRole.toLowerCase()}`;

  googleButton.textContent = `Continue with Google as ${selectedRole.toLowerCase()}`;
}

// SIGN IN TAB
signInTab.addEventListener("click", function () {
  signInTab.classList.add("active");
  registerTab.classList.remove("active");

  loginForm.classList.remove("hidden");
  registerForm.classList.add("hidden");

  loginMessage.textContent = "";
});

// CREATE ACCOUNT TAB
registerTab.addEventListener("click", function () {
  registerTab.classList.add("active");
  signInTab.classList.remove("active");

  registerForm.classList.remove("hidden");
  loginForm.classList.add("hidden");

  registerMessage.textContent = "";
});

// LOGIN FORM
loginForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const rememberMe = document.getElementById("rememberMe").checked;

  loginMessage.classList.remove("success");

  if (!email || !password) {
    loginMessage.textContent = "Please enter your email and password.";

    return;
  }

  loginMessage.textContent = "Your details have been validated. Connect your backend to complete login.";

  loginMessage.classList.add("success");

  console.log({
    email: email,
    role: selectedRole,
    rememberMe: rememberMe,
  });
});

// FORGOT PASSWORD
document.getElementById("forgotPassword").addEventListener("click", function (event) {
  event.preventDefault();

  const email = document.getElementById("email").value;

  if (!email) {
    alert("Please enter your email address first.");

    return;
  }

  alert("Password recovery will be connected to your backend.");
});

// REGISTRATION FORM
registerForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const password = document.getElementById("newPassword").value;

  const confirmPassword = document.getElementById("confirmPassword").value;

  const terms = document.getElementById("terms").checked;

  registerMessage.classList.remove("success");

  if (password.length < 8) {
    registerMessage.textContent = "Password must contain at least 8 characters.";

    return;
  }

  if (password !== confirmPassword) {
    registerMessage.textContent = "Your passwords do not match.";

    return;
  }

  if (!terms) {
    registerMessage.textContent = "Please agree to the Terms of Service and Privacy Policy.";

    return;
  }

  registerMessage.textContent = "Your registration details have been validated successfully.";

  registerMessage.classList.add("success");
});

// GOOGLE LOGIN
document.querySelectorAll(".google-button").forEach((button) => {
  button.addEventListener("click", function () {
    alert("Google authentication will be connected here.");
  });
});

// INITIAL SETTINGS
updateButtonText();
