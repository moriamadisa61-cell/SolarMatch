
// Account role buttons
const roleButtons = document.querySelectorAll(".role-btn");

// Account tabs
const signInTab = document.getElementById("signInTab");
const createTab = document.getElementById("createTab");

// Forms
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

// Messages
const loginMessage = document.getElementById("loginMessage");
const registerMessage = document.getElementById("registerMessage");

// Selected role
let selectedRole = "Installer";


// CHANGE ACCOUNT ROLE
roleButtons.forEach(button => {

    button.addEventListener("click", function () {

        roleButtons.forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");

        selectedRole = this.dataset.role;

        updateButtonText();

    });

});


// UPDATE BUTTON TEXT
function updateButtonText() {

    const loginButton =
        loginForm.querySelector(".main-button");

    const googleButton =
        loginForm.querySelector(".google-button");

    loginButton.textContent =
        `Sign in as ${selectedRole.toLowerCase()}`;

    googleButton.textContent =
        `Continue with Google as ${selectedRole.toLowerCase()}`;

}


// SWITCH TO SIGN IN
signInTab.addEventListener("click", function () {

    signInTab.classList.add("active");
    createTab.classList.remove("active");

    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");

    loginMessage.textContent = "";

});


// SWITCH TO CREATE ACCOUNT
createTab.addEventListener("click", function () {

    createTab.classList.add("active");
    signInTab.classList.remove("active");

    registerForm.classList.remove("hidden");
    loginForm.classList.add("hidden");

    registerMessage.textContent = "";

});


// SIGN IN FORM
loginForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const email =
        document.getElementById("email").value;

    const password =
        document.getElementById("password").value;

    const rememberMe =
        document.getElementById("rememberMe").checked;

    loginMessage.classList.remove("success");

    if (!email || !password) {

        loginMessage.textContent =
            "Please enter your email and password.";

        return;

    }

    loginMessage.textContent =
        "Login details validated. Connect your backend to sign in.";

    loginMessage.classList.add("success");

    console.log({
        email: email,
        role: selectedRole,
        rememberMe: rememberMe
    });

});


// FORGOT PASSWORD
document.getElementById("forgotPassword")
    .addEventListener("click", function (event) {

        event.preventDefault();

        const email =
            document.getElementById("email").value;

        if (!email) {

            alert("Please enter your email address first.");

            return;

        }

        alert("Password reset will be connected to your backend.");

    });


// CREATE ACCOUNT FORM
registerForm.addEventListener("submit", function (event) {

    event.preventDefault();

    registerMessage.classList.remove("success");

    const password =
        document.getElementById("newPassword").value;

    if (password.length < 8) {

        registerMessage.textContent =
            "Password must contain at least 8 characters.";

        return;

    }

    registerMessage.textContent =
        `${selectedRole} registration details validated successfully.`;

    registerMessage.classList.add("success");

});


// GOOGLE SIGN IN
document.querySelectorAll(".google-button").forEach(button => {

    button.addEventListener("click", function () {

        alert("Google authentication will be connected here.");

    });

});


// INITIAL SETUP
updateButtonText();
