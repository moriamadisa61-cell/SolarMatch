// GETTING HTML ELEMENTS

const customerRole = document.getElementById("customerRole");
const installerRole = document.getElementById("installerRole");

const registerTab = document.getElementById("registerTab");
const loginTab = document.getElementById("loginTab");

const registerFields = document.getElementById("registerFields");
const loginFields = document.getElementById("loginFields");

const submitButton = document.getElementById("submitButton");
const buttonText = document.getElementById("buttonText");
const googleText = document.getElementById("googleText");

const customerForm = document.getElementById("customerForm");

// DEFAULT SETTINGS

let selectedRole = "Customer";
let selectedTab = "Login";

// ACCOUNT ROLE SELECTION

customerRole.addEventListener("click", function () {
  selectedRole = "Customer";

  customerRole.classList.add("active");
  installerRole.classList.remove("active");

  updateButton();
});

installerRole.addEventListener("click", function () {
  selectedRole = "Installer";

  installerRole.classList.add("active");
  customerRole.classList.remove("active");

  updateButton();
});

// REGISTER TAB

registerTab.addEventListener("click", function () {
  selectedTab = "Register";

  registerTab.classList.add("active");
  loginTab.classList.remove("active");

  registerFields.classList.remove("hidden");
  loginFields.classList.add("hidden");

  // Registration fields become required

  document.getElementById("fullName").required = true;
  document.getElementById("registerEmail").required = true;
  document.getElementById("phone").required = true;
  document.getElementById("state").required = true;
  document.getElementById("password").required = true;
  document.getElementById("confirmPassword").required = true;
  document.getElementById("terms").required = true;

  // Login fields are no longer required

  document.getElementById("loginEmail").required = false;
  document.getElementById("loginPassword").required = false;

  updateButton();
});

// LOGIN TAB

loginTab.addEventListener("click", function () {
  selectedTab = "Login";

  loginTab.classList.add("active");
  registerTab.classList.remove("active");

  loginFields.classList.remove("hidden");
  registerFields.classList.add("hidden");

  // Login fields become required

  document.getElementById("loginEmail").required = true;
  document.getElementById("loginPassword").required = true;

  // Registration fields are no longer required

  document.getElementById("fullName").required = false;
  document.getElementById("registerEmail").required = false;
  document.getElementById("phone").required = false;
  document.getElementById("state").required = false;
  document.getElementById("password").required = false;
  document.getElementById("confirmPassword").required = false;
  document.getElementById("terms").required = false;

  updateButton();
});

// UPDATE BUTTON TEXT

function updateButton() {
  if (selectedTab === "Login") {
    buttonText.textContent = "Login as " + selectedRole + " Account";
  } else {
    buttonText.textContent = "Create " + selectedRole + " Account";
  }

  googleText.textContent = "Continue with Google as " + selectedRole;
}

// FORM SUBMISSION

customerForm.addEventListener("submit", function (event) {
  event.preventDefault();

  // REGISTRATION

  if (selectedTab === "Register") {
    const password = document.getElementById("password").value;

    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password.length < 8) {
      alert("Password must contain at least 8 characters.");

      return;
    }

    if (password !== confirmPassword) {
      alert("Your passwords do not match.");

      return;
    }

    if (!document.getElementById("terms").checked) {
      alert("Please agree to the Terms of Service and Privacy Policy.");

      return;
    }

    alert(selectedRole + " registration submitted successfully!");
  }

  // LOGIN
  else {
    const email = document.getElementById("loginEmail").value;

    const password = document.getElementById("loginPassword").value;

    if (email === "" || password === "") {
      alert("Please enter your email and password.");

      return;
    }

    alert(selectedRole + " login submitted successfully!");
  }
});

// FORGOT PASSWORD

document.getElementById("forgotPassword").addEventListener("click", function (event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value;

  if (email === "") {
    alert("Please enter your email address first.");
  } else {
    alert("Password reset request for: " + email);
  }
});
