import { api, endpoints, requireAuth, logout } from "../api.js";
import { propertyTypeLabel, locationLabel, labelFor, TIMELINE_LABELS } from "../labels.js";

// ---------------------------------------------------------------
// Guard + header
// ---------------------------------------------------------------
const user = requireAuth({ roles: "installer" });

document.getElementById("logoutBtn")?.addEventListener("click", () => logout());

// Elements
const statusBadge = document.getElementById("statusBadge");
const businessNameEl = document.getElementById("businessName");
const verifyBanner = document.getElementById("verifyBanner");
const openRequestsEl = document.getElementById("openRequests");
const submittedCountEl = document.getElementById("submittedCount");
const acceptedCountEl = document.getElementById("acceptedCount");
const handoffSection = document.getElementById("handoffSection");
const handoffList = document.getElementById("handoffList");
const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const emptyState = document.getElementById("emptyState");
const requestList = document.getElementById("requestList");

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------
function toArray(payload) {
  const d = payload?.data ?? payload;
  if (Array.isArray(d)) return d;
  for (const k of ["requests", "quotations", "items", "results"]) {
    if (Array.isArray(d?.[k])) return d[k];
  }
  return [];
}

function firstDefined(...vals) {
  return vals.find((v) => v !== undefined && v !== null && v !== "");
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

// Verification status → badge styling + label.
const STATUS_BADGE = {
  verified: { cls: "badge-green", label: "✓ Verified Installer" },
  inreview: { cls: "badge-blue", label: "In Review" },
  pending: { cls: "badge-amber", label: "Verification Pending" },
  rejected: { cls: "badge-grey", label: "Verification Rejected" },
};

function setStatusBadge(status) {
  const key = String(status || "pending").toLowerCase();
  const b = STATUS_BADGE[key] || STATUS_BADGE.pending;
  statusBadge.className = `badge ${b.cls}`;
  statusBadge.textContent = b.label;
}

function showVerifyBanner(status, reason) {
  const map = {
    pending: "Submit your business profile and documents to get verified, then you can view and quote on customer requests.",
    inreview: "Your submission is under review. You'll be able to view and quote on customer requests once an admin approves it.",
    rejected: reason
      ? `Your verification was rejected: ${reason}. Please update your profile and resubmit.`
      : "Your verification was rejected. Please update your profile and resubmit.",
  };
  const key = String(status || "pending").toLowerCase();
  verifyBanner.innerHTML = `
    <strong>You're not verified yet.</strong>
    <div style="margin-top:6px;">${escapeHtml(map[key] || map.pending)}</div>
    <div class="verify-actions">
      <a class="btn-primary" href="/installer-verification/">Go to Verification</a>
    </div>`;
  verifyBanner.classList.remove("hidden");
}

/**
 * =============================================================
 * FIELD MAPPING for `GET /quotes/marketplace`. The quote-request
 * structure is confirmed (referenceNumber + requirements.{propertyDetails,
 * calculation, loads}); the marketplace wrapper may nest these under
 * `requirements` or inline them, so both paths are handled. Confirm
 * against a real verified-installer response.
 * =============================================================
 */
function normalizeMarketplaceRequest(r) {
  const pd = r.requirements?.propertyDetails || r.propertyDetails || r;
  const calc = r.requirements?.calculation || r.calculation;
  const loads = r.requirements?.loads || r.loads || r.appliances || [];

  const wh = Number(calc?.dailyWhTypical);
  const demandKwh = Number.isFinite(wh) ? wh / 1000 : undefined;

  const timeline = labelFor(
    TIMELINE_LABELS,
    firstDefined(r.preferredTimelineCode, r.preferredTimeline, r.timeline)
  ) || "—";

  // "Ceiling fan (2), Refrigerator (1)…" from the load snapshots.
  let appliances = firstDefined(r.appliancesSummary, r.loadsSummary);
  if (!appliances && Array.isArray(loads) && loads.length) {
    appliances = loads
      .map((l) => `${firstDefined(l.nameSnapshot, l.variantLabelSnapshot, l.name, l.applianceName, "Appliance")}${
        l.quantity ? ` (${l.quantity})` : ""
      }`)
      .join(", ");
  }

  return {
    id: firstDefined(r.id, r.requestId, r.uuid),
    reference: firstDefined(r.referenceNumber, r.reference, r.requestNumber, r.code, "QR-—"),
    location: locationLabel(pd),
    propertyType: propertyTypeLabel(pd),
    demand: demandKwh,
    timeline,
    appliances: appliances || null,
  };
}

function isAccepted(q) {
  const s = String(firstDefined(q.status, q.state, "")).toLowerCase();
  return ["accepted", "approved", "won"].includes(s) || q.accepted === true;
}

function demandText(demand) {
  if (demand === undefined || demand === null || demand === "") {
    return "Est. Demand: [pending] kWh/day";
  }
  const n = Number(demand);
  return `Est. Demand: ${Number.isFinite(n) ? n.toFixed(1) : demand} kWh/day`;
}

function requestCard(req) {
  const appliances = req.appliances
    ? `<div class="appliance-line">Appliances: ${escapeHtml(req.appliances)} &bull; Timeline: ${escapeHtml(req.timeline)}</div>`
    : `<div class="appliance-line">Timeline: ${escapeHtml(req.timeline)}</div>`;

  return `
    <div class="item-card">
      <div class="item-main">
        <div class="item-title-row">
          <span class="item-ref">${escapeHtml(req.reference)}</span>
          <span class="badge badge-blue">${escapeHtml(req.location)}</span>
        </div>
        <div class="item-meta">${escapeHtml(req.propertyType)} &bull; <span class="item-demand">${escapeHtml(demandText(req.demand))}</span></div>
        ${appliances}
      </div>
      <div class="item-action">
        <button type="button" class="btn-primary" data-quote="${escapeHtml(req.id ?? "")}">
          Propose Equipment &amp; Quote
        </button>
      </div>
    </div>`;
}

function showError(message) {
  loadingState.classList.add("hidden");
  errorState.textContent = message;
  errorState.classList.remove("hidden");
}

function money(minor, currency = "NGN") {
  const v = Number(minor) / 100;
  if (!Number.isFinite(v)) return "—";
  return (currency === "NGN" ? "₦" : currency + " ") + v.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

// Accepted quotations → WhatsApp handoff cards (contact revealed on demand).
function renderHandoff(accepted) {
  if (!accepted.length) return;
  handoffList.innerHTML = accepted
    .map((q) => `
      <div class="item-card">
        <div class="item-main">
          <div class="item-title-row">
            <span class="item-ref">Request #${esc(q.quoteRequestId ?? "")}</span>
            <span class="badge badge-green">Accepted</span>
          </div>
          <div class="item-meta item-demand">${esc(money(q.totalMinor, q.currency))}</div>
          <div class="item-sub" data-contact-for="${esc(q.id ?? "")}">Contact hidden until revealed.</div>
        </div>
        <div class="item-action">
          <button type="button" class="btn-primary" data-contact="${esc(q.id ?? "")}">Reveal customer contact</button>
        </div>
      </div>`)
    .join("");
  handoffSection.classList.remove("hidden");

  handoffList.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-contact]");
    if (!btn) return;
    const id = btn.getAttribute("data-contact");
    btn.disabled = true;
    try {
      const res = await api(endpoints.quotes.quotationContact(id));
      const phone = (res?.data ?? res)?.whatsappPhone || "unavailable";
      const target = handoffList.querySelector(`[data-contact-for="${id}"]`);
      if (target) target.innerHTML = `WhatsApp: <strong>${esc(phone)}</strong>`;
      btn.remove();
    } catch (err) {
      if (err.status === 401) return logout();
      btn.disabled = false;
      alert(err.message || "Could not reveal the contact.");
    }
  });
}

// ---------------------------------------------------------------
// Load
// ---------------------------------------------------------------
async function load() {
  if (!user) return;

  // 1) Profile first — documented shape: { success, data: InstallerProfile }
  let profile;
  try {
    const res = await api(endpoints.installers.profile);
    profile = res?.data ?? res;
  } catch (err) {
    if (err.status === 401) return logout();
    // No profile yet (e.g. 404) → treat as brand-new, unverified installer.
    profile = null;
  }

  businessNameEl.textContent = firstDefined(
    profile?.businessName, user.fullName, "Account"
  );
  const status = firstDefined(profile?.verificationStatus, "pending");
  setStatusBadge(status);

  // 2) Marketplace + quotations are verified-only. If not verified, show
  //    the banner and stop (those calls would 403).
  if (String(status).toLowerCase() !== "verified") {
    showVerifyBanner(status, profile?.rejectionReason);
    loadingState.classList.add("hidden");
    openRequestsEl.textContent = "0";
    submittedCountEl.textContent = "0";
    acceptedCountEl.textContent = "0";
    emptyState.classList.remove("hidden");
    return;
  }

  // 3) Verified → load open requests + my quotations in parallel.
  const [marketRes, quotesRes] = await Promise.allSettled([
    api(endpoints.quotes.marketplace),
    api(endpoints.quotes.myQuotations),
  ]);

  // My quotations → submitted / accepted counts + handoff list.
  if (quotesRes.status === "fulfilled") {
    const quotations = toArray(quotesRes.value);
    submittedCountEl.textContent = String(quotations.length);
    const accepted = quotations.filter(isAccepted);
    acceptedCountEl.textContent = String(accepted.length);
    renderHandoff(accepted);
  } else {
    submittedCountEl.textContent = "0";
    acceptedCountEl.textContent = "0";
  }

  // Marketplace → open requests list.
  loadingState.classList.add("hidden");
  if (marketRes.status !== "fulfilled") {
    const err = marketRes.reason || {};
    if (err.status === 401) return logout();
    openRequestsEl.textContent = "0";
    return showError(err.message || "Could not load open requests. Please try again.");
  }

  // The marketplace list is lean (id/referenceNumber/status only); fetch
  // each request's detail for property / demand / appliances.
  const summaries = toArray(marketRes.value);
  openRequestsEl.textContent = String(summaries.length);

  if (summaries.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }

  const details = await Promise.all(
    summaries.slice(0, 25).map((s) =>
      api(endpoints.quotes.marketplaceRequest(s.id))
        .then((r) => r?.data ?? r)
        .catch(() => ({ ...s })) // fall back to the lean summary on error
    )
  );
  const requests = details.map(normalizeMarketplaceRequest);
  requestList.innerHTML = requests.map(requestCard).join("");

  // "Propose Equipment & Quote" → quotes phase (submit page built later).
  requestList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-quote]");
    if (!btn) return;
    const id = btn.getAttribute("data-quote");
    // TODO (quotes phase): open the quotation submission page.
    window.location.href = `/installer-quote/?request=${encodeURIComponent(id)}`;
  });
}

load();
