import { api, endpoints, requireAuth, logout } from "../api.js";

const user = requireAuth({ roles: "admin", loginUrl: "/admin-login/" });
if (user) document.getElementById("adminName").textContent = user.fullName || "Admin Reviewer";
document.getElementById("logoutBtn")?.addEventListener("click", () => logout("/admin-login/"));

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));
const fmtSize = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.round(b / 1024) + " KB");

const id = new URLSearchParams(location.search).get("id");

const DOC_LABELS = {
  government_id: "Government ID", proof_of_address: "Proof of Address",
  training_certificate: "Training Certificate", previous_projects: "Previous Projects",
  cac_certificate: "CAC Certificate", tin: "Tax ID (TIN)",
  professional_membership: "Professional Membership",
  manufacturer_authorisation: "Manufacturer Authorisation", customer_reference: "Customer Reference",
};
const STATUS_BADGE = {
  inreview: ["badge-blue", "Pending Review"], pending: ["badge-amber", "Pending"],
  verified: ["badge-green", "Approved"], rejected: ["badge-grey", "Rejected"],
};

let profile = null;

function row(label, value) {
  return `<div><div class="d-label">${esc(label)}</div><div class="d-value">${esc(value || "—")}</div></div>`;
}

async function load() {
  if (!user) return;
  if (!id) return showError("No application selected.");
  try {
    const res = await api(endpoints.admin.installer(id));
    profile = res?.data ?? res;

    $("reviewTitle").textContent = "Review Application: " + (profile.businessName || "Installer");
    const year = profile.createdAt ? new Date(profile.createdAt).getFullYear() : new Date().getFullYear();
    $("appId").textContent = `Application ID: SM-INS-${year}-${String(profile.id ?? 0).padStart(4, "0")}`;

    const [cls, label] = STATUS_BADGE[String(profile.verificationStatus || "").toLowerCase()] || ["badge-grey", profile.verificationStatus];
    $("statusBadge").className = "badge " + cls;
    $("statusBadge").textContent = label;

    $("bizDetails").innerHTML =
      row("Business Name", profile.businessName) +
      row("Contact Person", profile.contactPersonName) +
      row("Business Email", profile.businessEmail) +
      row("Phone / WhatsApp", profile.businessPhone) +
      row("Business Address", profile.businessAddress) +
      row("Service Locations", [profile.serviceState, profile.serviceLga].filter(Boolean).join(", ")) +
      row("Registered Business", profile.isRegisteredBusiness ? "Yes (CAC)" : "No");

    const a = profile.applicant || {};
    $("applicantDetails").innerHTML =
      row("Full Name", a.fullName) + row("Email", a.email) +
      row("Phone", a.phone) + row("Location", [a.lga, a.state].filter(Boolean).join(", "));

    const docs = Array.isArray(profile.documents) ? profile.documents : [];
    $("docList").innerHTML = docs.length
      ? docs.map((d) => `
          <div class="doc-row">
            <div>
              <div class="doc-name">${esc(DOC_LABELS[d.documentType] || d.documentType)}</div>
              <div class="doc-sub">${esc(d.fileName || "")}${d.fileSize ? " • " + fmtSize(d.fileSize) : ""}</div>
            </div>
            ${d.url ? `<a class="inspect-btn" href="${esc(d.url)}" target="_blank" rel="noopener">Inspect File</a>` : `<span class="doc-sub">No link</span>`}
          </div>`).join("")
      : `<p class="doc-sub">No documents submitted.</p>`;

    const history = Array.isArray(profile.reviewHistory) ? profile.reviewHistory : [];
    if (history.length) {
      $("historyList").innerHTML = history.map((h) => `
        <div class="history-row">
          <div><strong>${esc(h.decision || h.action || "Decision")}</strong>${h.rejectionReason ? " — " + esc(h.rejectionReason) : ""}</div>
          <div class="h-when">${esc(h.createdAt || h.reviewedAt || "")}</div>
        </div>`).join("");
      $("historyPanel").classList.remove("hidden");
    }

    // Already decided → hide the decision controls.
    const st = String(profile.verificationStatus || "").toLowerCase();
    if (st === "verified" || st === "rejected") {
      $("decisionBox").classList.add("hidden");
      $("decisionDone").innerHTML =
        `<span class="badge ${st === "verified" ? "badge-green" : "badge-grey"}">${st === "verified" ? "Approved" : "Rejected"}</span>` +
        (profile.rejectionReason ? `<div>Reason: ${esc(profile.rejectionReason)}</div>` : "") +
        `<div>This application has already been decided.</div>`;
      $("decisionDone").classList.remove("hidden");
    }

    $("loadingState").classList.add("hidden");
    $("reviewView").classList.remove("hidden");
  } catch (err) {
    if (err.status === 401) return logout("/admin-login/");
    showError(err.message || "Could not load the application.");
  }
}

async function decide(decision) {
  const body = { decision };
  if (decision === "rejected") {
    const reason = $("rejectReason").value.trim();
    if (!reason) return setError("A rejection reason is required.");
    body.rejectionReason = reason;
  }
  setError("");
  $("busy").classList.remove("hidden");
  try {
    const res = await api(endpoints.admin.reviewInstaller(id), { method: "PATCH", body });
    const updated = res?.data ?? res;
    $("decisionBox").classList.add("hidden");
    $("decisionDone").innerHTML =
      `<span class="badge ${decision === "verified" ? "badge-green" : "badge-grey"}">${decision === "verified" ? "Approved" : "Rejected"}</span>` +
      `<div>${esc(res?.message || (decision === "verified" ? "Installer verified." : "Application rejected."))}</div>` +
      `<div style="margin-top:12px;"><a class="inspect-btn" href="/admin-dashboard/">Back to queue</a></div>`;
    $("decisionDone").classList.remove("hidden");
    const [cls, label] = STATUS_BADGE[String(updated?.verificationStatus || decision).toLowerCase()] || ["badge-green", decision];
    $("statusBadge").className = "badge " + cls;
    $("statusBadge").textContent = label;
  } catch (err) {
    if (err.status === 401) return logout("/admin-login/");
    const detail = err.data?.errors ? " (" + Object.values(err.data.errors).flat().join("; ") + ")" : "";
    setError((err.message || "Could not save the decision.") + detail);
  } finally {
    $("busy").classList.add("hidden");
  }
}

$("approveBtn").addEventListener("click", () => {
  if (confirm("Approve this installer? They will gain marketplace access.")) decide("verified");
});
$("rejectBtn").addEventListener("click", () => decide("rejected"));

function setError(msg) {
  const el = $("decisionError");
  if (!msg) { el.classList.add("hidden"); el.textContent = ""; return; }
  el.textContent = msg; el.classList.remove("hidden");
}
function showError(msg) {
  $("loadingState").classList.add("hidden");
  $("errorState").textContent = msg;
  $("errorState").classList.remove("hidden");
}

load();
