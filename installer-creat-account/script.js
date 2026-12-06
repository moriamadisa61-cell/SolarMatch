// GETTING THE HTML ELEMENTS

const customerRole = document.getElementById("customerRole");
const installerRole = document.getElementById("installerRole");

const registerTab = document.getElementById("registerTab");
const loginTab = document.getElementById("loginTab");

const registerFields = document.getElementById("registerFields");
const loginFields = document.getElementById("loginFields");

const submitButton = document.getElementById("submitButton");
const buttonText = document.getElementById("buttonText");

const accountForm = document.getElementById("accountForm");

const terms = document.getElementById("terms");

// DEFAULT ACCOUNT ROLE

let selectedRole = "Installer";
let selectedTab = "Register";

// CUSTOMER AND INSTALLER SELECTION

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

  document.getElementById("fullName").required = true;
  document.getElementById("businessName").required = true;
  document.getElementById("email").required = true;
  document.getElementById("phone").required = true;
  document.getElementById("state").required = true;
  document.getElementById("password").required = true;
  document.getElementById("confirmPassword").required = true;

  document.getElementById("loginEmail").required = false;
  document.getElementById("loginPassword").required = false;

  terms.parentElement.style.display = "flex";
  terms.required = true;

  updateButton();
});

// LOGIN TAB

loginTab.addEventListener("click", function () {
  selectedTab = "Login";

  loginTab.classList.add("active");
  registerTab.classList.remove("active");

  registerFields.classList.add("hidden");
  loginFields.classList.remove("hidden");

  document.getElementById("fullName").required = false;
  document.getElementById("businessName").required = false;
  document.getElementById("email").required = false;
  document.getElementById("phone").required = false;
  document.getElementById("state").required = false;
  document.getElementById("password").required = false;
  document.getElementById("confirmPassword").required = false;

  document.getElementById("loginEmail").required = true;
  document.getElementById("loginPassword").required = true;

  terms.parentElement.style.display = "none";
  terms.required = false;

  updateButton();
});

// UPDATE THE BUTTON TEXT

function updateButton() {
  if (selectedTab === "Register") {
    buttonText.textContent = "Create " + selectedRole + " Account";
  } else {
    buttonText.textContent = "Login as " + selectedRole;
  }
}

// PASSWORD CONFIRMATION AND FORM SUBMISSION

accountForm.addEventListener("submit", function (event) {
  event.preventDefault();

  if (selectedTab === "Register") {
    const password = document.getElementById("password").value;

    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
      alert("Your passwords do not match.");

      return;
    }

    if (!terms.checked) {
      alert("Please agree to the Terms of Service and Privacy Policy.");

      return;
    }

    alert(selectedRole + " registration form submitted successfully!");
  } else {
    alert(selectedRole + " login form submitted successfully!");
  }
});
