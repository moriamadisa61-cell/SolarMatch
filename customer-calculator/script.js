import { api, endpoints, requireAuth, logout } from "../api.js";

// ---------------------------------------------------------------
// Guard + header (energy endpoints require a signed-in customer)
// ---------------------------------------------------------------
const user = requireAuth({ roles: "customer" });
const userNameEl = document.getElementById("userName");
if (user && userNameEl) userNameEl.textContent = user.fullName || "Account";
document.getElementById("logoutBtn")?.addEventListener("click", () => logout());

// ===============================================================
// CURATED CODE LISTS — the spec gives only examples for these
// (`apartment_flat`, `NG-LA`, …), not enumerations. If the backend
// rejects a value it will surface as a validation error on step 1.
// Adjust the codes here once the accepted values are confirmed.
// ===============================================================
const RESIDENTIAL_TYPES = [
  ["apartment_flat", "Apartment / Flat"],
  ["bungalow", "Bungalow"],
  ["detached_duplex", "Detached Duplex"],
  ["semi_detached_duplex", "Semi-detached Duplex"],
  ["terrace", "Terrace"],
  ["self_contained", "Self-contained"],
  ["room_and_parlour", "Room & Parlour"],
  ["other", "Other"],
];

const COMMERCIAL_TYPES = [
  ["office", "Office"],
  ["shop_retail", "Shop / Retail"],
  ["clinic", "Clinic"],
  ["restaurant", "Restaurant"],
  ["hotel", "Hotel / Guesthouse"],
  ["school", "School"],
  ["warehouse", "Warehouse"],
  ["factory", "Factory / Workshop"],
  ["other", "Other"],
];

const OPERATING_SCHEDULES = [
  ["daytime_business", "Daytime business hours"],
  ["extended_hours", "Extended hours"],
  ["evening", "Evening / night"],
  ["24_7", "24/7"],
];

// Nigerian states with ISO 3166-2:NG codes (spec example: NG-LA).
const NG_STATES = [
  ["NG-LA", "Lagos"], ["NG-FC", "FCT (Abuja)"], ["NG-AB", "Abia"],
  ["NG-AD", "Adamawa"], ["NG-AK", "Akwa Ibom"], ["NG-AN", "Anambra"],
  ["NG-BA", "Bauchi"], ["NG-BY", "Bayelsa"], ["NG-BE", "Benue"],
  ["NG-BO", "Borno"], ["NG-CR", "Cross River"], ["NG-DE", "Delta"],
  ["NG-EB", "Ebonyi"], ["NG-ED", "Edo"], ["NG-EK", "Ekiti"],
  ["NG-EN", "Enugu"], ["NG-GO", "Gombe"], ["NG-IM", "Imo"],
  ["NG-JI", "Jigawa"], ["NG-KD", "Kaduna"], ["NG-KN", "Kano"],
  ["NG-KT", "Katsina"], ["NG-KE", "Kebbi"], ["NG-KO", "Kogi"],
  ["NG-KW", "Kwara"], ["NG-NA", "Nasarawa"], ["NG-NI", "Niger"],
  ["NG-OG", "Ogun"], ["NG-ON", "Ondo"], ["NG-OS", "Osun"],
  ["NG-OY", "Oyo"], ["NG-PL", "Plateau"], ["NG-RI", "Rivers"],
  ["NG-SO", "Sokoto"], ["NG-TA", "Taraba"], ["NG-YO", "Yobe"],
  ["NG-ZA", "Zamfara"],
];

// ---------------------------------------------------------------
// State
// ---------------------------------------------------------------
const state = {
  property: null,       // PropertyDetailsInput
  appliances: [],       // [{ variantId, applianceName, variantLabel, wattsTypical, quantity, hoursPerDay }]
  calculation: null,
};
let catalog = [];       // flat list of variants for the picker

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

function fillSelect(sel, pairs, { placeholder } = {}) {
  sel.innerHTML =
    (placeholder ? `<option value="">${esc(placeholder)}</option>` : "") +
    pairs.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("");
}

function showStep(n) {
  ["step1", "step2", "step3", "results"].forEach((id) => $(id).classList.add("hidden"));
  const target = n === "results" ? "results" : "step" + n;
  $(target).classList.remove("hidden");

  // Stepper visual state (results keeps all three done).
  document.querySelectorAll("#stepper .step").forEach((li) => {
    const s = Number(li.dataset.step);
    li.classList.remove("current", "done");
    const active = n === "results" ? 4 : n;
    if (s < active) li.classList.add("done");
    else if (s === active) li.classList.add("current");
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setError(el, msg) {
  if (!msg) { el.classList.add("hidden"); el.textContent = ""; return; }
  el.textContent = msg;
  el.classList.remove("hidden");
}

// ---------------------------------------------------------------
// Step 1 — property
// ---------------------------------------------------------------
fillSelect($("residentialPropertyType"), RESIDENTIAL_TYPES);
fillSelect($("commercialFacilityType"), COMMERCIAL_TYPES);
fillSelect($("operatingScheduleCode"), OPERATING_SCHEDULES);
fillSelect($("stateCode"), NG_STATES, { placeholder: "Select state" });

function currentUse() {
  return document.querySelector('input[name="propertyUse"]:checked').value;
}

function syncUseFields() {
  const use = currentUse();
  document.querySelectorAll("[data-use]").forEach((el) => {
    el.classList.toggle("hidden", el.dataset.use !== use);
  });
}
document.querySelectorAll('input[name="propertyUse"]').forEach((r) =>
  r.addEventListener("change", syncUseFields)
);
syncUseFields();

function collectProperty() {
  const use = currentUse();
  const stateCode = $("stateCode").value;
  const cityArea = $("cityArea").value.trim();

  if (!stateCode) return { error: "Please select your state." };
  if (!cityArea) return { error: "Please enter your city or area." };

  const property = {
    propertyUse: use,
    countryCode: "NG",
    stateCode,
    cityArea,
    buildingPowerPhase: "unknown",
  };

  if (use === "residential") {
    property.residentialPropertyType = $("residentialPropertyType").value;
  } else {
    property.commercialFacilityType = $("commercialFacilityType").value;
    property.operatingScheduleCode = $("operatingScheduleCode").value;
  }
  return { property };
}

$("toStep2").addEventListener("click", () => {
  const { property, error } = collectProperty();
  if (error) return setError($("step1Error"), error);
  setError($("step1Error"), "");
  state.property = property;
  showStep(2);
});

// ---------------------------------------------------------------
// Step 2 — appliances (from the catalog)
// ---------------------------------------------------------------
async function loadCatalog() {
  try {
    const res = await api(endpoints.energy.appliances);
    const appliances = Array.isArray(res?.data) ? res.data : (res?.data?.items ?? []);
    // Flatten to one option per variant.
    catalog = [];
    for (const a of appliances) {
      for (const v of a.variants || []) {
        catalog.push({
          variantId: v.id,
          applianceName: a.name,
          variantLabel: v.label || a.name,
          wattsTypical: v.wattsTypical ?? v.wattsMax ?? v.wattsMin ?? 0,
          defaultDutyCycle: v.defaultDutyCycle ?? 1,
        });
      }
      // Appliances with no variants: still offer the base item if it carries wattage.
      if (!(a.variants && a.variants.length) && a.id) {
        catalog.push({
          variantId: null, applianceName: a.name, variantLabel: a.name,
          wattsTypical: 0, defaultDutyCycle: 1,
        });
      }
    }

    const picker = $("appliancePicker");
    if (!catalog.length) {
      picker.innerHTML = `<option value="">No appliances available</option>`;
      $("catalogHint").textContent = "The appliance catalog is empty right now.";
      return;
    }
    picker.innerHTML =
      `<option value="">Select an appliance…</option>` +
      catalog
        .map((c, i) => `<option value="${i}">${esc(c.variantLabel)}${
          c.wattsTypical ? ` — ${c.wattsTypical}W` : ""
        }</option>`)
        .join("");
    $("catalogHint").textContent = `${catalog.length} appliance options available.`;
  } catch (err) {
    if (err.status === 401) return logout();
    $("appliancePicker").innerHTML = `<option value="">Could not load catalog</option>`;
    $("catalogHint").textContent = err.message || "Failed to load the appliance catalog.";
  }
}

$("addApplianceBtn").addEventListener("click", () => {
  const idx = $("appliancePicker").value;
  if (idx === "") return;
  const c = catalog[Number(idx)];
  // If already added, just bump quantity.
  const existing = state.appliances.find((a) => a.variantId === c.variantId && a.variantLabel === c.variantLabel);
  if (existing) existing.quantity += 1;
  else state.appliances.push({ ...c, quantity: 1, hoursPerDay: 5 });
  renderSelected();
});

function renderSelected() {
  const list = $("selectedList");
  if (!state.appliances.length) {
    list.innerHTML = `<p class="field-hint">No appliances added yet.</p>`;
    return;
  }
  list.innerHTML = state.appliances
    .map((a, i) => `
      <div class="selected-item">
        <div>
          <div class="sel-name">${esc(a.variantLabel)}</div>
          <div class="sel-meta">${a.wattsTypical ? a.wattsTypical + " W typical" : "Custom"}</div>
        </div>
        <div class="qty-control">
          <span class="sel-meta">Qty</span>
          <input type="number" min="1" value="${a.quantity}" data-qty="${i}" />
          <button type="button" class="remove-link" data-remove="${i}">Remove</button>
        </div>
      </div>`)
    .join("");
}
renderSelected();

$("selectedList").addEventListener("input", (e) => {
  const qtyIdx = e.target.getAttribute("data-qty");
  if (qtyIdx !== null) {
    const q = Math.max(1, Math.floor(Number(e.target.value) || 1));
    state.appliances[Number(qtyIdx)].quantity = q;
  }
});
$("selectedList").addEventListener("click", (e) => {
  const rm = e.target.getAttribute("data-remove");
  if (rm !== null) {
    state.appliances.splice(Number(rm), 1);
    renderSelected();
  }
});

$("backTo1").addEventListener("click", () => showStep(1));
$("toStep3").addEventListener("click", () => {
  if (!state.appliances.length) {
    return setError($("step2Error"), "Add at least one appliance to continue.");
  }
  setError($("step2Error"), "");
  renderUsage();
  showStep(3);
});

// ---------------------------------------------------------------
// Step 3 — usage hours
// ---------------------------------------------------------------
function renderUsage() {
  $("usageList").innerHTML = state.appliances
    .map((a, i) => `
      <div class="usage-item">
        <div class="u-name">${esc(a.variantLabel)}</div>
        <div>&times; ${a.quantity}</div>
        <div>
          <input type="number" min="0.5" max="24" step="0.5" value="${a.hoursPerDay}" data-hours="${i}" />
          <span class="sel-meta">hours/day</span>
        </div>
      </div>`)
    .join("");
}

$("usageList").addEventListener("input", (e) => {
  const h = e.target.getAttribute("data-hours");
  if (h !== null) state.appliances[Number(h)].hoursPerDay = Number(e.target.value);
});

$("backTo2").addEventListener("click", () => showStep(2));

// ---------------------------------------------------------------
// Calculate — the API sequence
// ---------------------------------------------------------------
$("calculateBtn").addEventListener("click", async () => {
  // Validate hours.
  for (const a of state.appliances) {
    if (!(a.hoursPerDay >= 0.5 && a.hoursPerDay <= 24)) {
      return setError($("step3Error"), `Daily hours for "${a.variantLabel}" must be between 0.5 and 24.`);
    }
  }
  setError($("step3Error"), "");

  const busy = $("busy");
  busy.classList.remove("hidden");

  try {
    // A fresh profile per calculation keeps loads clean (no duplicates).
    const created = await api(endpoints.energy.profiles, {
      method: "POST",
      body: { name: `Solar estimate ${new Date().toLocaleDateString()}` },
    });
    const profileId = created?.data?.id ?? created?.data?.profileId ?? created?.id;
    if (!profileId) throw new Error("Could not create an energy profile.");

    // Step 1 data.
    await api(endpoints.energy.profileProperty(profileId), {
      method: "PUT",
      body: state.property,
    });

    // Steps 2 + 3 data — one loads call with quantity + hoursPerDay.
    const loads = state.appliances.map((a, i) => {
      const load = {
        quantity: a.quantity,
        hoursPerDay: a.hoursPerDay,
        sortOrder: i,
      };
      if (a.variantId != null) load.applianceVariantId = a.variantId;
      else {
        load.nameSnapshot = a.applianceName;
        load.wattsTypical = a.wattsTypical;
      }
      return load;
    });
    await api(endpoints.energy.profileLoads(profileId), {
      method: "POST",
      body: { loads },
    });

    // Server-side calculation.
    const calcRes = await api(endpoints.energy.profileCalculate(profileId), { method: "POST" });
    state.calculation = calcRes?.data ?? calcRes;
    state.profileId = profileId;

    // Stash a compact summary so the Quote Request page can attach this
    // energy profile without recomputing it.
    try {
      const p = state.property || {};
      sessionStorage.setItem("solarmatch_quote_profile", JSON.stringify({
        profileId,
        dailyWhTypical: state.calculation?.dailyWhTypical ?? null,
        propertyUse: p.propertyUse,
        residentialPropertyType: p.residentialPropertyType,
        commercialFacilityType: p.commercialFacilityType,
        stateCode: p.stateCode,
        cityArea: p.cityArea,
        appliances: state.appliances.map((a) => ({ label: a.variantLabel, quantity: a.quantity })),
      }));
    } catch { /* sessionStorage unavailable — the request page falls back */ }

    renderResults();
    showStep("results");
  } catch (err) {
    if (err.status === 401) return logout();
    // Validation errors (e.g. an unrecognized property/state code) land here.
    const detail = err.data?.errors
      ? " (" + Object.values(err.data.errors).flat().join("; ") + ")"
      : "";
    alert((err.message || "Calculation failed. Please try again.") + detail);
  } finally {
    busy.classList.add("hidden");
  }
});

// ---------------------------------------------------------------
// Results
// ---------------------------------------------------------------
function whToKwh(wh) {
  return (Number(wh) / 1000);
}

function renderResults() {
  const c = state.calculation || {};
  const typical = c.dailyWhTypical;

  $("demandKwh").textContent =
    typical != null ? whToKwh(typical).toFixed(1) : "—";

  if (c.dailyWhMin != null && c.dailyWhMax != null) {
    $("demandRange").textContent =
      `(${Math.round(c.dailyWhMin).toLocaleString()}–${Math.round(c.dailyWhMax).toLocaleString()} Wh/day range)`;
  } else {
    $("demandRange").textContent = "";
  }

  // Per-appliance breakdown. calculation.items reference applianceLoadId;
  // we submitted loads in order and map by index, falling back to a
  // client-side estimate if the counts don't line up.
  const items = Array.isArray(c.items) ? c.items : [];
  $("breakdownList").innerHTML = state.appliances
    .map((a, i) => {
      let wh = items.length === state.appliances.length ? items[i]?.dailyWhTypical : undefined;
      if (wh == null) wh = a.wattsTypical * a.quantity * a.hoursPerDay * (a.defaultDutyCycle ?? 1);
      return `
        <div class="usage-item breakdown-item">
          <div class="u-name">${esc(a.variantLabel)}</div>
          <div>${a.quantity}</div>
          <div class="sel-meta">${a.hoursPerDay} hrs/day</div>
          <div class="u-demand">${Math.round(Number(wh)).toLocaleString()} Wh/day</div>
        </div>`;
    })
    .join("");

  // Submitted property summary.
  const p = state.property || {};
  const stateName = (NG_STATES.find(([v]) => v === p.stateCode) || [, p.stateCode])[1];
  const typeLabel = p.propertyUse === "residential"
    ? (RESIDENTIAL_TYPES.find(([v]) => v === p.residentialPropertyType) || [, "—"])[1]
    : (COMMERCIAL_TYPES.find(([v]) => v === p.commercialFacilityType) || [, "—"])[1];

  $("submittedProperty").innerHTML = `
    <h2 class="section-title" style="margin-top:0;">Submitted Property</h2>
    <div class="sp-row"><span>Property use</span><span>${esc((p.propertyUse || "").replace(/^\w/, (m) => m.toUpperCase()))}</span></div>
    <div class="sp-row"><span>${p.propertyUse === "commercial" ? "Facility type" : "Property type"}</span><span>${esc(typeLabel)}</span></div>
    <div class="sp-row"><span>Location</span><span>${esc(p.cityArea || "")}, ${esc(stateName || "")}</span></div>`;
}

$("editInputsBtn").addEventListener("click", () => showStep(1));

$("getQuotesBtn").addEventListener("click", () => {
  // Hand off to the Quote Request page with this calculated profile.
  window.location.href = "/customer-quote-request/";
});

// ---------------------------------------------------------------
// Init
// ---------------------------------------------------------------
if (user) {
  loadCatalog();
  showStep(1);
}
