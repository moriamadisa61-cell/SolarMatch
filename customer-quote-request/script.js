import { api, endpoints, requireAuth, logout, getUser } from "../api.js";
import { TIMELINE_LABELS, RESIDENTIAL_TYPE_LABELS, COMMERCIAL_TYPE_LABELS, NG_STATE_LABELS, labelFor } from "../labels.js";

const CONSENT_VERSION = "v1";

const user = requireAuth({ roles: "customer" });
if (user) document.getElementById("userName").textContent = user.fullName || "Account";
document.getElementById("logoutBtn")?.addEventListener("click", () => logout());

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

// ---------------------------------------------------------------
// Read the energy profile handed over by the calculator.
// ---------------------------------------------------------------
let attached = null;
try {
  attached = JSON.parse(sessionStorage.getItem("solarmatch_quote_profile") || "null");
} catch { attached = null; }

if (!attached || !attached.profileId) {
  $("noProfile").classList.remove("hidden");
} else {
  $("requestView").classList.remove("hidden");
  renderSidebar();
  fillTimelines();
  // Prefill WhatsApp from the account phone if present.
  const u = getUser();
  if (u?.phone) $("whatsapp").value = u.phone;
}

function fillTimelines() {
  $("timeline").innerHTML = Object.entries(TIMELINE_LABELS)
    .map(([v, l]) => `<option value="${v}"${v === "within_one_month" ? " selected" : ""}>${esc(l)}</option>`)
    .join("");
}

function renderSidebar() {
  const kwh = attached.dailyWhTypical != null ? (Number(attached.dailyWhTypical) / 1000).toFixed(1) : "—";
  $("sideDemand").textContent = kwh;

  const typeLabel = attached.propertyUse === "commercial"
    ? labelFor(COMMERCIAL_TYPE_LABELS, attached.commercialFacilityType)
    : labelFor(RESIDENTIAL_TYPE_LABELS, attached.residentialPropertyType);
  const location = [attached.cityArea, labelFor(NG_STATE_LABELS, attached.stateCode)].filter(Boolean).join(", ");
  const appliances = (attached.appliances || [])
    .map((a) => `${a.label}${a.quantity ? ` (${a.quantity})` : ""}`).join(", ") || "—";

  $("sideDetails").innerHTML = `
    <div class="sd-row"><span>Property use</span><span>${esc((attached.propertyUse || "").replace(/^\w/, (m) => m.toUpperCase()) || "—")}</span></div>
    <div class="sd-row"><span>Property type</span><span>${esc(typeLabel || "—")}</span></div>
    <div class="sd-row"><span>Location</span><span>${esc(location || "—")}</span></div>
    <div class="sd-row"><span>Appliances</span><span>${esc(appliances)}</span></div>`;
}

// ---------------------------------------------------------------
// Submit
// ---------------------------------------------------------------
$("submitRequest")?.addEventListener("click", async () => {
  const whatsappPhone = $("whatsapp").value.trim();
  if (!whatsappPhone) return setError("Please enter your WhatsApp phone number.");
  if (!$("consent").checked) return setError("Please confirm and consent to continue.");
  setError("");

  $("busy").classList.remove("hidden");
  try {
    const res = await api(endpoints.quotes.requests, {
      method: "POST",
      body: {
        profileId: attached.profileId,
        preferredTimelineCode: $("timeline").value,
        whatsappPhone,
        siteNotes: $("notes").value.trim() || undefined,
        consentVersion: CONSENT_VERSION,
      },
    });
    const created = res?.data ?? res;
    // Clear the handoff so a refresh doesn't resubmit the same profile.
    try { sessionStorage.removeItem("solarmatch_quote_profile"); } catch { /* ignore */ }

    $("confirmRef").textContent = created?.referenceNumber || created?.reference || "submitted";
    $("requestView").classList.add("hidden");
    $("confirmView").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    if (err.status === 401) return logout();
    setError(err.message || "Could not submit your quote request. Please try again.");
  } finally {
    $("busy").classList.add("hidden");
  }
});

function setError(msg) {
  const el = $("reqError");
  if (!msg) { el.classList.add("hidden"); el.textContent = ""; return; }
  el.textContent = msg; el.classList.remove("hidden");
}
