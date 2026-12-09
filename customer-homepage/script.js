// Profile button
const profileBtn = document.getElementById("profileBtn");

// Calculate solar needs button
const calculateBtn = document.querySelector(".primary-btn");

// Quotations button
const quotationsBtn = document.querySelector(".secondary-btn");

// Profile button click
profileBtn.addEventListener("click", function () {
  alert("Customer profile will be available here.");
});



// See how quotations work
quotationsBtn.addEventListener("click", function (event) {
  event.preventDefault();

  document.getElementById("how-it-works").scrollIntoView({
    behavior: "smooth",
  });
});
