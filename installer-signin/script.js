// Selecting HTML elements

const customerBtn = document.getElementById("customerBtn");
const installerBtn = document.getElementById("installerBtn");

const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");

const submitBtn = document.getElementById("submitBtn");
const googleBtn = document.getElementById("googleBtn");

const loginForm = document.getElementById("loginForm");

const forgotPassword = document.getElementById("forgotPassword");

// Default account role

let accountRole = "Installer";

// CUSTOMER BUTTON

customerBtn.addEventListener("click", function () {
  accountRole = "Customer";

  customerBtn.classList.add("active");
  installerBtn.classList.remove("active");

  updateButtons();
});

// INSTALLER BUTTON

installerBtn.addEventListener("click", function () {
  accountRole = "Installer";

  installerBtn.classList.add("active");
  customerBtn.classList.remove("active");

  updateButtons();
});

// UPDATE BUTTON TEXT

function updateButtons() {
  const currentTab = registerTab.classList.contains("active");

  if (currentTab) {
    submitBtn.innerHTML = "Register as " + accountRole + " Account →";
    googleBtn.textContent = "Continue with Google as " + accountRole;
  } else {
    submitBtn.innerHTML = "Login as " + accountRole + " Account →";
    googleBtn.textContent = "Continue with Google as " + accountRole;
  }
}

// LOGIN TAB

loginTab.addEventListener("click", function () {
  loginTab.classList.add("active");
  registerTab.classList.remove("active");

  updateButtons();
});

// REGISTER TAB

registerTab.addEventListener("click", function () {
  registerTab.classList.add("active");
  loginTab.classList.remove("active");

  updateButtons();
});

// FORM SUBMISSION

loginForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  if (email === "" || password === "") {
    alert("Please fill in all required fields.");
  } else {
    alert("Your " + accountRole + " form has been submitted.");
  }
});

// FORGOT PASSWORD

forgotPassword.addEventListener("click", function (event) {
  event.preventDefault();

  alert("Password recovery will be available soon.");
});

// GOOGLE BUTTON

googleBtn.addEventListener("click", function () {
  alert("Google authentication will be connected soon.");
});
