import { api, endpoints, setToken, setUser, goToDashboard } from "../api.js";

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

// BUTTON LOADING STATE

function setLoading(isLoading, labelWhenDone) {
  submitButton.disabled = isLoading;
  buttonText.textContent = isLoading ? "Please wait..." : labelWhenDone;
}

// FORM SUBMISSION

customerForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  // The API expects the role in lowercase ("customer" / "installer").
  const role = selectedRole.toLowerCase();

  // REGISTRATION

  if (selectedTab === "Register") {
    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const state = document.getElementById("state").value.trim();
const lga = document.getElementById("lga").value.trim();
const location = `${state} / ${lga}`;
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

    const label = "Create " + selectedRole + " Account";
    setLoading(true, label);

    try {
      await api(endpoints.users.register, {
        method: "POST",
        auth: false,
        body: { fullName, email, phone, location, password, confirmPassword, role },
      });

      alert(selectedRole + " account created successfully! Please log in.");

      // Move the user to the Login tab and prefill their email.
      loginTab.click();
      document.getElementById("loginEmail").value = email;
    } catch (err) {
      // 409 => email already registered; other codes carry their own message.
      alert(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false, label);
    }
  }

  // LOGIN
  else {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (email === "" || password === "") {
      alert("Please enter your email and password.");
      return;
    }

    const label = "Login as " + selectedRole + " Account";
    setLoading(true, label);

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

      // Land on the dashboard that matches the account's role.
      goToDashboard(user);
    } catch (err) {
      // 401 => wrong credentials; 403 => not allowed (e.g. unverified).
      alert(err.message || "Login failed. Please check your details.");
    } finally {
      setLoading(false, label);
    }
  }
});

// FORGOT PASSWORD

document.getElementById("forgotPassword").addEventListener("click", async function (event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();

  if (email === "") {
    alert("Please enter your email address first.");
    return;
  }

  try {
    await api(endpoints.users.forgotPassword, {
      method: "POST",
      auth: false,
      body: { email },
    });
    alert("If an account exists for " + email + ", a reset link has been sent.");
  } catch (err) {
    alert(err.message || "Could not send the reset email. Please try again.");
  }
});
