// Get the main elements
const roleButtons = document.querySelectorAll(".role-btn");

const registerTab = document.getElementById("registerTab");
const loginTab = document.getElementById("loginTab");

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");

const submitButtons = document.querySelectorAll(".submit-btn");
const googleButtons = document.querySelectorAll(".google-btn");

const formMessage = document.getElementById("formMessage");
const loginMessage = document.getElementById("loginMessage");

let selectedRole = "Customer";

// Change account role
roleButtons.forEach((button) => {
  button.addEventListener("click", function () {
    roleButtons.forEach((btn) => {
      btn.classList.remove("active");
    });

    this.classList.add("active");

    selectedRole = this.dataset.role;

    updateButtonText();
  });
});

// Update button text based on account role
function updateButtonText() {
  if (!registerForm.classList.contains("hidden")) {
    submitButtons[0].innerHTML = `Create ${selectedRole} Account <span>→</span>`;

    googleButtons[0].textContent = `Continue with Google as ${selectedRole}`;
  }
}

// Switch to Register
registerTab.addEventListener("click", function () {
  registerTab.classList.add("active");
  loginTab.classList.remove("active");

  registerForm.classList.remove("hidden");
  loginForm.classList.add("hidden");

  formMessage.textContent = "";

  updateButtonText();
});

// Switch to Login
loginTab.addEventListener("click", function () {
  loginTab.classList.add("active");
  registerTab.classList.remove("active");

  loginForm.classList.remove("hidden");
  registerForm.classList.add("hidden");

  loginMessage.textContent = "";
});

// Register form validation
registerForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  const terms = document.getElementById("terms");

  formMessage.classList.remove("success");

  // Check password length
  if (password.length < 8) {
    formMessage.textContent = "Password must contain at least 8 characters.";

    return;
  }

  // Check password confirmation
  if (password !== confirmPassword) {
    formMessage.textContent = "Passwords do not match. Please try again.";

    return;
  }

  // Check terms and conditions
  if (!terms.checked) {
    formMessage.textContent = "Please agree to the Terms of Service and Privacy Policy.";

    return;
  }

  formMessage.textContent = `${selectedRole} account details validated successfully!`;

  formMessage.classList.add("success");

  console.log("Registration details:", {
    name: document.getElementById("fullName").value,
    email: document.getElementById("email").value,
    phone: document.getElementById("phone").value,
    state: document.getElementById("state").value,
    role: selectedRole,
  });
});

// Login form validation
loginForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;

  loginMessage.classList.remove("success");

  if (!email || !password) {
    loginMessage.textContent = "Please enter your email and password.";

    return;
  }

  loginMessage.textContent = "Login details entered successfully. Connect your backend to authenticate.";

  loginMessage.classList.add("success");
});

// Google sign-in placeholder
googleButtons.forEach((button) => {
  button.addEventListener("click", function () {
    alert("Google authentication will be connected here.");
  });
});
