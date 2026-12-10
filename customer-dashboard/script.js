import { api, endpoints, requireAuth, logout } from "../api.js";
import { propertyTypeLabel, locationLabel } from "../labels.js";

// ---------------------------------------------------------------
// Guard + header
// ---------------------------------------------------------------
const user = requireAuth({ roles: "customer" });

const userNameEl = document.getElementById("userName");
if (user && userNameEl) userNameEl.textContent = user.fullName || "Account";

document.getElementById("logoutBtn")?.addEventListener("click", () => logout());

// ---------------------------------------------------------------
// Elements
// ---------------------------------------------------------------
const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const emptyState = document.getElementById("emptyState");
const requestsSection = document.getElementById("requestsSection");
const recordsSection = document.getElementById("recordsSection");
const requestList = document.getElementById("requestList");
const recordList = document.getElementById("recordList");
const activeRequestsEl = document.getElementById("activeRequests");
const quotesReceivedEl = document.getElementById("quotesReceived");

const COMPLETED_STATUSES = ["completed", "installed", "closed", "fulfilled"];

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------
function toArray(payload) {
  const d = payload?.data ?? payload;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.requests)) return d.requests;
  if (Array.isArray(d?.items)) return d.items;
  return [];
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function demandKwh(calculation) {
  const wh = Number(calculation?.dailyWhTypical);
  return Number.isFinite(wh) ? wh / 1000 : null;
}

/**
 * Map a FULL request detail (GET /quotes/requests/:id) to the fields the
 * card needs. The list endpoint only carries referenceNumber/status/etc.,
 * so property, demand and quotations come from the detail.
 */
function normalizeRequest(detail) {
  const pd = detail?.requirements?.propertyDetails;
  const kwh = demandKwh(detail?.requirements?.calculation);
  const quotations = Array.isArray(detail?.quotations) ? detail.quotations : [];
  const accepted = quotations.find((q) =>
    ["accepted", "approved"].includes(String(q.status || "").toLowerCase())
  );

  return {
    id: detail?.id,
    reference: detail?.referenceNumber || "QR-—",
    status: String(detail?.status || "open").toLowerCase(),
    quotationsCount: quotations.length,
    propertyType: propertyTypeLabel(pd),
    location: locationLabel(pd),
    demandKwh: kwh,
    installerName: accepted?.installerName || accepted?.businessName || null,
  };
}

function demandText(kwh) {
  if (kwh == null) return "Est. Demand: pending kWh/day";
  return `Est. Demand: ${kwh.toFixed(1)} kWh/day`;
}

// ---------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------
function requestCard(req) {
  const hasQuotes = req.quotationsCount > 0;
  const badge = hasQuotes
    ? `<span class="badge badge-blue">${req.quotationsCount} Quote${req.quotationsCount === 1 ? "" : "s"}</span>`
    : `<span class="badge badge-grey">Awaiting quotes</span>`;

  const action = hasQuotes
    ? `<button type="button" class="btn-primary" data-compare="${escapeHtml(req.id ?? "")}">
         Compare ${req.quotationsCount} Quotation${req.quotationsCount === 1 ? "" : "s"}
       </button>`
    : `<span class="item-sub">Verified installers are reviewing your request.</span>`;

  // Only open (not yet accepted/cancelled) requests can be cancelled.
  const cancel = req.status === "open"
    ? `<button type="button" class="cancel-link" data-cancel="${escapeHtml(req.id ?? "")}">Cancel request</button>`
    : "";

  return `
    <div class="item-card">
      <div class="item-main">
        <div class="item-title-row">
          <span class="item-ref">${escapeHtml(req.reference)}</span>
          ${badge}
        </div>
        <div class="item-meta">${escapeHtml(req.propertyType)} &bull; ${escapeHtml(req.location)}</div>
        <div class="item-sub item-demand">${escapeHtml(demandText(req.demandKwh))}</div>
      </div>
      <div class="item-action">${action}${cancel}</div>
    </div>`;
}

function recordCard(req) {
  return `
    <div class="item-card">
      <div class="item-main">
        <div class="item-title-row">
          <span class="item-ref">${escapeHtml(req.reference)}</span>
          <span class="badge badge-green">Completed</span>
        </div>
        <div class="item-meta">
          ${req.installerName ? escapeHtml(req.installerName) : "Installer on record"}
        </div>
        <div class="item-sub">Warranty details are provided by your installer.</div>
      </div>
    </div>`;
}

function showError(message) {
  loadingState.classList.add("hidden");
  errorState.textContent = message;
  errorState.classList.remove("hidden");
}

// ---------------------------------------------------------------
// Load
// ---------------------------------------------------------------
async function load() {
  if (!user) return; // requireAuth already redirected

  try {
    // 1) Lean list of the customer's requests.
    const listRes = await api(endpoints.quotes.requests);
    const summaries = toArray(listRes);

    loadingState.classList.add("hidden");

    if (summaries.length === 0) {
      activeRequestsEl.textContent = "0";
      quotesReceivedEl.textContent = "0";
      emptyState.classList.remove("hidden");
      return;
    }

    // 2) Fetch each request's detail for property / demand / quotations.
    const details = await Promise.all(
      summaries.slice(0, 25).map((s) =>
        api(endpoints.quotes.request(s.id))
          .then((r) => r?.data ?? r)
          .catch(() => ({ ...s })) // fall back to the lean summary on error
      )
    );
    const requests = details.map(normalizeRequest);

    // 3) Stats.
    const completed = requests.filter((r) => COMPLETED_STATUSES.includes(r.status));
    const active = requests.filter((r) => !COMPLETED_STATUSES.includes(r.status));

    activeRequestsEl.textContent = String(active.length);
    quotesReceivedEl.textContent = String(
      requests.reduce((sum, r) => sum + r.quotationsCount, 0)
    );

    // 4) Render.
    if (active.length) {
      requestList.innerHTML = active.map(requestCard).join("");
      requestsSection.classList.remove("hidden");
    }
    if (completed.length) {
      recordList.innerHTML = completed.map(recordCard).join("");
      recordsSection.classList.remove("hidden");
    }

    requestList.addEventListener("click", async (e) => {
      const compareBtn = e.target.closest("[data-compare]");
      if (compareBtn) {
        const id = compareBtn.getAttribute("data-compare");
        window.location.href = `/customer-quotations/?request=${encodeURIComponent(id)}`;
        return;
      }

      const cancelBtn = e.target.closest("[data-cancel]");
      if (cancelBtn) {
        const id = cancelBtn.getAttribute("data-cancel");
        if (!confirm("Cancel this quote request? Installers will no longer see it.")) return;
        cancelBtn.disabled = true;
        try {
          await api(endpoints.quotes.cancelRequest(id), { method: "POST" });
          window.location.reload();
        } catch (err) {
          if (err.status === 401) return logout();
          alert(err.message || "Could not cancel the request. Please try again.");
          cancelBtn.disabled = false;
        }
      }
    });
  } catch (err) {
    if (err.status === 401) return logout();
    showError(err.message || "Could not load your dashboard. Please try again.");
  }
}

load();
