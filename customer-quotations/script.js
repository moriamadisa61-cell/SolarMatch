import { api, endpoints, requireAuth, logout } from "../api.js";
import { propertyTypeLabel, locationLabel } from "../labels.js";

const user = requireAuth({ roles: "customer" });
if (user) document.getElementById("userName").textContent = user.fullName || "Account";
document.getElementById("logoutBtn")?.addEventListener("click", () => logout());

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

const requestId = new URLSearchParams(location.search).get("request");

// ---------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------
function money(minor, currency = "NGN") {
  if (minor == null || minor === "") return "—";
  const major = Number(minor) / 100;
  if (!Number.isFinite(major)) return "—";
  const symbol = currency === "NGN" ? "₦" : currency + " ";
  return symbol + major.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function equipmentOf(q, category) {
  const list = Array.isArray(q.equipment) ? q.equipment : [];
  const items = list.filter((e) => e.category === category);
  if (!items.length) return "—";
  return items
    .map((e) => {
      const name = [e.brand, e.model].filter(Boolean).join(" ") || e.description || "Specified";
      return e.quantity ? `${name} ×${e.quantity}` : name;
    })
    .join(", ");
}

/**
 * Normalize a quotation. The QuotationInput fields are documented; the
 * response may add installer + status. Confirm against a real quotation
 * (none existed on the test account yet).
 */
function normalizeQuotation(q) {
  const totalMinor = q.totalMinor != null
    ? q.totalMinor
    : (Number(q.equipmentSubtotalMinor || 0) + Number(q.installationSubtotalMinor || 0)) || null;

  return {
    id: q.id ?? q.quotationId,
    installerName: q.installerName || q.businessName || q.installer?.businessName || "Verified Installer",
    currency: q.currency || "NGN",
    totalMinor,
    inverter: equipmentOf(q, "inverter"),
    battery: equipmentOf(q, "battery"),
    panels: equipmentOf(q, "solar_panel"),
    warranty: q.warrantySummary || "—",
    timeline: q.installationTimeline || "—",
    status: String(q.status || "").toLowerCase(),
  };
}

// ---------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------
const ROWS = [
  ["Total Quoted Price", (q) => `<span class="price-cell">${money(q.totalMinor, q.currency)}</span>`],
  ["Proposed Inverter", (q) => esc(q.inverter)],
  ["Proposed Battery", (q) => esc(q.battery)],
  ["Solar Panels", (q) => esc(q.panels)],
  ["Warranty Terms", (q) => esc(q.warranty)],
  ["Installation Timeline", (q) => esc(q.timeline)],
];

function renderTable(quotations, anyAccepted) {
  const head = `<thead><tr><th class="crit">Comparison Criteria</th>${
    quotations.map((q) => `<th>${esc(q.installerName)}<span class="verified">✓ Admin Verified</span></th>`).join("")
  }</tr></thead>`;

  const bodyRows = ROWS.map(([label, fn]) =>
    `<tr><td class="crit">${esc(label)}</td>${quotations.map((q) => `<td>${fn(q)}</td>`).join("")}</tr>`
  ).join("");

  const actionRow = `<tr><td class="crit">Action</td>${
    quotations.map((q) => {
      if (q.status === "accepted" || q.status === "approved") {
        return `<td class="accept-cell"><span class="q-accepted">✓ Accepted</span></td>`;
      }
      if (anyAccepted) {
        return `<td class="accept-cell"><span class="item-sub">Another quotation was accepted.</span></td>`;
      }
      return `<td class="accept-cell"><button type="button" class="btn-primary" data-accept="${esc(q.id ?? "")}">Accept Quotation</button></td>`;
    }).join("")
  }</tr>`;

  $("compareTable").innerHTML = head + "<tbody>" + bodyRows + actionRow + "</tbody>";
  $("tableWrap").classList.remove("hidden");
}

function showError(msg) {
  $("loadingState").classList.add("hidden");
  $("errorState").textContent = msg;
  $("errorState").classList.remove("hidden");
}

// ---------------------------------------------------------------
// Load
// ---------------------------------------------------------------
async function load() {
  if (!user) return;
  if (!requestId) return showError("No request selected. Open a request from your dashboard.");

  try {
    const res = await api(endpoints.quotes.request(requestId));
    const detail = res?.data ?? res;

    const pd = detail?.requirements?.propertyDetails;
    const kwh = Number(detail?.requirements?.calculation?.dailyWhTypical);
    const demand = Number.isFinite(kwh) ? (kwh / 1000).toFixed(1) + " kWh/day" : "demand pending";
    $("requestMeta").innerHTML =
      `Request <strong>${esc(detail?.referenceNumber || requestId)}</strong> &bull; Est. Demand: ${esc(demand)} &bull; ${esc(locationLabel(pd))}`;

    const quotations = (Array.isArray(detail?.quotations) ? detail.quotations : []).map(normalizeQuotation);
    $("loadingState").classList.add("hidden");

    if (!quotations.length) {
      $("emptyState").classList.remove("hidden");
      return;
    }

    const anyAccepted = quotations.some((q) => ["accepted", "approved"].includes(q.status));
    if (anyAccepted) {
      $("acceptedBanner").innerHTML =
        `<strong>✓ Quotation accepted.</strong> Your contact details have been shared with the installer for WhatsApp handoff. <a href="/customer-dashboard/">Back to dashboard</a>`;
      $("acceptedBanner").classList.remove("hidden");
    }

    renderTable(quotations, anyAccepted);

    $("compareTable").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-accept]");
      if (btn) acceptQuotation(btn.getAttribute("data-accept"));
    });
  } catch (err) {
    if (err.status === 401) return logout();
    showError(err.message || "Could not load quotations. Please try again.");
  }
}

async function acceptQuotation(quotationId) {
  if (!quotationId) return;
  if (!confirm("Accept this quotation? Your contact details will be shared with this installer.")) return;
  $("busy").classList.remove("hidden");
  try {
    await api(endpoints.quotes.acceptQuotation(quotationId), { method: "POST" });
    // Reload to reflect the accepted state.
    $("tableWrap").classList.add("hidden");
    $("loadingState").classList.remove("hidden");
    await load();
  } catch (err) {
    if (err.status === 401) return logout();
    alert(err.message || "Could not accept the quotation. Please try again.");
  } finally {
    $("busy").classList.add("hidden");
  }
}

load();
