// Find the elements we need from the HTML page.
const applianceList = document.getElementById("applianceList");
const addButton = document.getElementById("addAppliance");
const calculateButton = document.getElementById("calculateButton");
const resetButton = document.getElementById("resetButton");
const results = document.getElementById("results");
const errorMessage = document.getElementById("errorMessage");

// These assumptions are used for a simple solar panel estimate.
const SUNLIGHT_HOURS = 5;
const SYSTEM_EFFICIENCY = 0.75;

// Add a new appliance row when the user clicks the Add button.
addButton.addEventListener("click", function () {
    const newRow = document.createElement("div");
    newRow.className = "appliance-row";

    newRow.innerHTML = `
        <input class="appliance-name" type="text" placeholder="e.g. Fan">
        <input class="appliance-watts" type="number" min="1" placeholder="Watts">
        <input class="appliance-quantity" type="number" min="1" value="1" placeholder="Qty">
        <input class="appliance-hours" type="number" min="0" max="24" step="0.5" placeholder="Hours">
        <button class="remove-button" type="button" aria-label="Remove row">×</button>
    `;

    applianceList.appendChild(newRow);
    updateRemoveButtons();
});

// Remove a row when its X button is clicked.
applianceList.addEventListener("click", function (event) {
    if (event.target.classList.contains("remove-button")) {
        event.target.parentElement.remove();
        updateRemoveButtons();
    }
});

// Do not allow the user to remove the only remaining row.
function updateRemoveButtons() {
    const buttons = document.querySelectorAll(".remove-button");

    buttons.forEach(function (button) {
        button.disabled = buttons.length === 1;
    });
}

// Calculate the energy used by all the listed appliances.
calculateButton.addEventListener("click", function () {
    const rows = document.querySelectorAll(".appliance-row");

    let totalWattHours = 0;
    let totalPeakWatts = 0;
    let hasError = false;

    errorMessage.textContent = "";

    rows.forEach(function (row) {
        const name = row.querySelector(".appliance-name").value.trim();
        const wattsInput = row.querySelector(".appliance-watts").value;
        const quantityInput = row.querySelector(".appliance-quantity").value;
        const hoursInput = row.querySelector(".appliance-hours").value;

        const watts = Number(wattsInput);
        const quantity = Number(quantityInput);
        const hours = Number(hoursInput);

        // Check that the user has entered valid values.
        if (name === "" || wattsInput === "" || quantityInput === "" ||
            hoursInput === "" || watts <= 0 || quantity <= 0 ||
            hours < 0 || hours > 24) {
            hasError = true;
        }

        // Energy = power in watts x quantity x hours used.
        totalWattHours += watts * quantity * hours;

        // Peak load is the total power if all appliances run together.
        totalPeakWatts += watts * quantity;
    });

    if (hasError) {
        errorMessage.textContent =
            "Please complete every row. Use positive numbers and enter daily hours from 0 to 24.";
        results.classList.add("hidden");
        return;
    }

    // Convert watt-hours to kilowatt-hours.
    const dailyKwh = totalWattHours / 1000;

    // Estimate monthly energy use using 30 days.
    const monthlyKwh = dailyKwh * 30;

    // Estimated panel size = daily energy / sunlight hours / efficiency.
    const panelSizeKw = dailyKwh / SUNLIGHT_HOURS / SYSTEM_EFFICIENCY;

    // Put the calculated answers into the results section.
    document.getElementById("dailyEnergy").textContent =
        dailyKwh.toFixed(2) + " kWh";

    document.getElementById("monthlyEnergy").textContent =
        monthlyKwh.toFixed(1) + " kWh";

    document.getElementById("peakLoad").textContent =
        totalPeakWatts.toLocaleString() + " W";

    document.getElementById("panelSize").textContent =
        panelSizeKw.toFixed(2) + " kW";

    document.getElementById("recommendationText").textContent =
        "Your appliances use about " + dailyKwh.toFixed(2) +
        " kWh per day. Based on the assumptions in this calculator, " +
        "a solar panel system of approximately " + panelSizeKw.toFixed(2) +
        " kW is a starting estimate. An installer should also check your battery, " +
        "inverter, appliance starting surges and actual sunlight conditions.";

    // Show the results and scroll down to them.
    results.classList.remove("hidden");
    results.scrollIntoView({ behavior: "smooth" });
});

// Reset the calculator to its original example row.
resetButton.addEventListener("click", function () {
    applianceList.innerHTML = `
        <div class="appliance-row">
            <input class="appliance-name" type="text" value="Television" placeholder="Appliance">
            <input class="appliance-watts" type="number" min="1" value="100" placeholder="Watts">
            <input class="appliance-quantity" type="number" min="1" value="1" placeholder="Qty">
            <input class="appliance-hours" type="number" min="0" max="24" step="0.5" value="5" placeholder="Hours">
            <button class="remove-button" type="button" disabled aria-label="Remove row">×</button>
        </div>
    `;

    errorMessage.textContent = "";
    results.classList.add("hidden");
    updateRemoveButtons();
});
