import { api, endpoints, requireAuth, logout } from "../api.js";
import { propertyTypeLabel, locationLabel } from "../labels.js";

const user = requireAuth({ roles: "installer" });
document.getElementById("logoutBtn")?.addEventListener("click", () => logout());

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

const requestId = new URLSearchParams(location.search).get("request");

// systemArchitecture has no enum in the spec (example: hybrid_solar_battery).
const SYSTEM_ARCHITECTURES = [
  ["hybrid_solar_battery", "Hybrid (solar + battery)"],
  ["solar_battery_backup", "Solar with battery backup"],
  ["off_grid_solar", "Off-grid solar"],
  ["grid_tied_solar", "Grid-tied solar"],
];
const EQUIP_CATEGORIES = [
  ["inverter", "Inverter"],
  ["battery", "Battery"],
  ["solar_panel", "Solar Panel"],
  ["balance_of_system", "Balance of System"],
];

// ---------------------------------------------------------------
// Load the request requirements for the sidebar.
// ---------------------------------------------------------------
async function load() {
  if (!user) return;
  if (!requestId) { showError("No request selected. Open a request from your dashboard."); return; }

  try {
    const res = await api(endpoints.quotes.marketplaceRequest(requestId));
    const r = res?.data ?? res;
    const pd = r?.requirements?.propertyDetails || r?.propertyDetails || r;
    const kwh = Number(r?.requirements?.calculation?.dailyWhTypical ?? r?.calculation?.dailyWhTypical);

    $("reqDemand").textContent = Number.isFinite(kwh) ? (kwh / 1000).toFixed(1) : "—";
    const loads = r?.requirements?.loads || r?.loads || [];
    const appliances = Array.isArray(loads) && loads.length
      ? loads.map((l) => `${l.nameSnapshot || l.variantLabelSnapshot || "Appliance"}${l.quantity ? ` (${l.quantity})` : ""}`).join(", ")
      : "—";
    $("reqDetails").innerHTML = `
      <div class="sd-row"><span>Reference</span><span>${esc(r?.referenceNumber || requestId)}</span></div>
      <div class="sd-row"><span>Property</span><span>${esc(propertyTypeLabel(pd))}</span></div>
      <div class="sd-row"><span>Location</span><span>${esc(locationLabel(pd))}</span></div>
      <div class="sd-row"><span>Appliances</span><span>${esc(appliances)}</span></div>`;

    $("businessName").textContent = user.fullName || "Account";
    initForm();
    $("loadingState").classList.add("hidden");
    $("quoteView").classList.remove("hidden");
  } catch (err) {
    if (err.status === 401) return logout();
    if (err.status === 403) return showError("Only verified installers can quote. Complete verification first.");
    showError(err.message || "Could not load this request.");
  }
}

function initForm() {
  $("systemArchitecture").innerHTML = SYSTEM_ARCHITECTURES
    .map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("");
  addEquipmentRow();
  $("equipmentSubtotal").addEventListener("input", updateTotal);
  $("installationSubtotal").addEventListener("input", updateTotal);
  updateTotal();
}

// ---------------------------------------------------------------
// Equipment rows
// ---------------------------------------------------------------
function addEquipmentRow() {
  const row = document.createElement("div");
  row.className = "equip-row";
  row.innerHTML = `
    <select class="e-category">${EQUIP_CATEGORIES.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select>
    <input class="e-desc" type="text" placeholder="Description / brand / model" />
    <input class="e-qty" type="number" min="1" value="1" placeholder="Qty" />
    <button type="button" class="equip-remove" aria-label="Remove">×</button>`;
  $("equipmentList").appendChild(row);
}

$("addEquipment").addEventListener("click", addEquipmentRow);
$("equipmentList").addEventListener("click", (e) => {
  if (e.target.classList.contains("equip-remove")) {
    if ($("equipmentList").children.length > 1) e.target.closest(".equip-row").remove();
  }
});

function updateTotal() {
  const eq = Number($("equipmentSubtotal").value) || 0;
  const inst = Number($("installationSubtotal").value) || 0;
  $("totalPreview").textContent = "₦" + (eq + inst).toLocaleString();
}

// ---------------------------------------------------------------
// Submit
// ---------------------------------------------------------------
$("submitQuote").addEventListener("click", async () => {
  const systemArchitecture = $("systemArchitecture").value;
  const installationTimeline = $("installationTimeline").value.trim();
  const warrantySummary = $("warrantySummary").value.trim();
  const equipmentNaira = Number($("equipmentSubtotal").value);
  const installationNaira = Number($("installationSubtotal").value);

  const equipment = [...$("equipmentList").querySelectorAll(".equip-row")]
    .map((row) => ({
      category: row.querySelector(".e-category").value,
      description: row.querySelector(".e-desc").value.trim(),
      quantity: Math.max(1, Number(row.querySelector(".e-qty").value) || 1),
    }))
    .filter((e) => e.description);

  if (!installationTimeline || !warrantySummary) return setError("Installation timeline and warranty summary are required.");
  if (!(equipmentNaira > 0) || !(installationNaira >= 0)) return setError("Enter valid equipment and installation amounts.");
  if (!equipment.length) return setError("Add at least one equipment line item with a description.");
  setError("");

  $("busy").classList.remove("hidden");
  try {
    await api(endpoints.quotes.submitQuotation(requestId), {
      method: "POST",
      body: {
        systemArchitecture,
        currency: "NGN",
        // API expects minor units (kobo).
        equipmentSubtotalMinor: Math.round(equipmentNaira * 100),
        installationSubtotalMinor: Math.round(installationNaira * 100),
        installationTimeline,
        warrantySummary,
        customerNotes: $("customerNotes").value.trim() || undefined,
        equipment,
      },
    });
    $("quoteView").classList.add("hidden");
    $("successView").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    if (err.status === 401) return logout();
    const detail = err.data?.errors ? " (" + Object.values(err.data.errors).flat().join("; ") + ")" : "";
    setError((err.message || "Could not submit the quotation.") + detail);
  } finally {
    $("busy").classList.add("hidden");
  }
});

function setError(msg) {
  const el = $("quoteError");
  if (!msg) { el.classList.add("hidden"); el.textContent = ""; return; }
  el.textContent = msg; el.classList.remove("hidden");
}
function showError(msg) {
  $("loadingState").classList.add("hidden");
  $("errorState").textContent = msg;
  $("errorState").classList.remove("hidden");
}

load();
