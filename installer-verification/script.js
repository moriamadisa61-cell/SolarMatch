import { api, endpoints, requireAuth, logout } from "../api.js";

// ---------------------------------------------------------------
// Guard + header
// ---------------------------------------------------------------
const user = requireAuth({ roles: "installer" });
document.getElementById("logoutBtn")?.addEventListener("click", () => logout());

// Document categories (the API's 9 fixed types).
// Required set confirmed live via POST /installers/submit 400:
// government_id, proof_of_address, training_certificate, previous_projects
// are always required; cac_certificate is required for a registered business.
const DOC_TYPES = [
  { key: "government_id", label: "Government ID", required: true },
  { key: "proof_of_address", label: "Proof of Address", required: true },
  { key: "training_certificate", label: "Training Certificate", required: true },
  { key: "previous_projects", label: "Previous Projects", required: true },
  { key: "cac_certificate", label: "CAC Certificate", requiredIfRegistered: true },
  { key: "tin", label: "Tax ID (TIN)" },
  { key: "professional_membership", label: "Professional Membership" },
  { key: "manufacturer_authorisation", label: "Manufacturer Authorisation" },
  { key: "customer_reference", label: "Customer Reference" },
];
const MAX_BYTES = 5 * 1024 * 1024;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));
const fmtSize = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.round(b / 1024) + " KB");

let profile = null;
let documents = []; // profile.documents

function busy(on, text = "Working…") {
  $("busyText").textContent = text;
  $("busy").classList.toggle("hidden", !on);
}
function setError(el, msg) {
  if (!msg) { el.classList.add("hidden"); el.textContent = ""; return; }
  el.textContent = msg; el.classList.remove("hidden");
}

// ---------------------------------------------------------------
// View switching
// ---------------------------------------------------------------
function showStep(n) {
  ["step1", "step2", "step3", "statusView"].forEach((id) => $(id).classList.add("hidden"));
  $("stepper").classList.toggle("hidden", n === "status");
  if (n === "status") { $("statusView").classList.remove("hidden"); }
  else {
    $("step" + n).classList.remove("hidden");
    document.querySelectorAll("#stepper .step").forEach((li) => {
      const s = Number(li.dataset.step);
      li.classList.remove("current", "done");
      if (s < n) li.classList.add("done");
      else if (s === n) li.classList.add("current");
    });
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ---------------------------------------------------------------
// Load profile and decide the initial view
// ---------------------------------------------------------------
async function init() {
  if (!user) return;
  busy(true, "Loading your profile…");
  try {
    const res = await api(endpoints.installers.profile);
    profile = res?.data ?? res;
  } catch (err) {
    if (err.status === 401) return logout();
    profile = null; // no profile yet → start fresh
  } finally {
    busy(false);
  }

  documents = Array.isArray(profile?.documents) ? profile.documents : [];
  $("businessName").textContent = profile?.businessName || user.fullName || "Account";

  const status = String(profile?.verificationStatus || "pending").toLowerCase();
  const submitted = Boolean(profile?.submittedAt);

  if (status === "verified") return showStatus("verified");
  if (status === "inreview" || (submitted && status === "pending")) return showStatus("pending");
  if (status === "rejected") {
    const b = $("rejectedBanner");
    b.innerHTML = `<strong>Your previous application was rejected.</strong>${
      profile?.rejectionReason ? " Reason: " + esc(profile.rejectionReason) + "." : ""
    } Update your details and documents, then resubmit.`;
    b.classList.remove("hidden");
  }

  prefillBusiness();
  renderDocs();
  showStep(1);
}

// ---------------------------------------------------------------
// Step 1 — Business info
// ---------------------------------------------------------------
function prefillBusiness() {
  if (!profile) return;
  $("bizName").value = profile.businessName || "";
  $("contactName").value = profile.contactPersonName || "";
  $("bizEmail").value = profile.businessEmail || "";
  $("bizPhone").value = profile.businessPhone || "";
  $("bizAddress").value = profile.businessAddress || "";
  $("serviceLocations").value = [profile.serviceState, profile.serviceLga].filter(Boolean).join(", ");
  $("bizDescription").value = profile.businessDescription || "";
  if (typeof profile.isRegisteredBusiness === "boolean") $("isRegistered").checked = profile.isRegisteredBusiness;
}

function collectBusiness() {
  const businessName = $("bizName").value.trim();
  const contactPersonName = $("contactName").value.trim();
  const businessEmail = $("bizEmail").value.trim();
  const businessPhone = $("bizPhone").value.trim();
  if (!businessName || !contactPersonName || !businessEmail || !businessPhone) {
    return { error: "Business name, contact person, email and phone are all required." };
  }
  return {
    body: {
      businessName,
      contactPersonName,
      businessEmail,
      businessPhone,
      isRegisteredBusiness: $("isRegistered").checked,
      businessAddress: $("bizAddress").value.trim(),
      serviceState: $("serviceLocations").value.trim(),
      businessDescription: $("bizDescription").value.trim(),
    },
  };
}

$("saveBusiness").addEventListener("click", async () => {
  const { body, error } = collectBusiness();
  if (error) return setError($("step1Error"), error);
  setError($("step1Error"), "");
  busy(true, "Saving business profile…");
  try {
    const res = await api(endpoints.installers.profile, { method: "POST", body });
    profile = res?.data ?? res ?? profile;
    documents = Array.isArray(profile?.documents) ? profile.documents : documents;
    renderDocs();
    showStep(2);
  } catch (err) {
    if (err.status === 401) return logout();
    setError($("step1Error"), err.message || "Could not save your business profile.");
  } finally {
    busy(false);
  }
});

// ---------------------------------------------------------------
// Step 2 — Documents
// ---------------------------------------------------------------
function isRequired(d) {
  return d.required || (d.requiredIfRegistered && $("isRegistered").checked);
}
function docFor(key) {
  return documents.find((d) => d.documentType === key);
}

function renderDocs() {
  $("docList").innerHTML = DOC_TYPES.map((d) => {
    const existing = docFor(d.key);
    const tag = isRequired(d)
      ? `<span class="badge badge-amber">Required</span>`
      : `<span class="badge badge-grey">Optional</span>`;

    const body = existing
      ? `<div class="doc-body">
           <div class="doc-file">${esc(existing.fileName || d.label + ".pdf")}<small>${
             existing.fileSize ? fmtSize(existing.fileSize) + " • " : ""
           }Ready for review</small></div>
           <div class="doc-actions">
             <label class="replace-link">Replace<input type="file" accept="application/pdf" class="file-input" data-key="${d.key}" /></label>
             <button type="button" class="remove-link" data-remove="${existing.id}">Remove</button>
           </div>
         </div>`
      : `<div class="doc-body">
           <span class="doc-sub">No file uploaded yet.</span>
           <label class="file-btn">Choose PDF<input type="file" accept="application/pdf" class="file-input" data-key="${d.key}" /></label>
         </div>
         <div class="doc-err hidden" id="err-${d.key}"></div>`;

    return `
      <div class="doc-card ${existing ? "uploaded" : ""}" id="card-${d.key}">
        <div class="doc-head">
          <div>
            <div class="doc-title">${esc(d.label)}</div>
            <div class="doc-sub">PDF • Max 5 MB</div>
          </div>
          ${existing ? `<span class="badge badge-green">Uploaded</span>` : tag}
        </div>
        ${body}
      </div>`;
  }).join("");
}

$("docList").addEventListener("change", (e) => {
  const key = e.target.getAttribute?.("data-key");
  if (!key || !e.target.files?.length) return;
  uploadDoc(key, e.target.files[0]);
});
$("docList").addEventListener("click", (e) => {
  const id = e.target.getAttribute?.("data-remove");
  if (id) removeDoc(id);
});

async function uploadDoc(key, file) {
  const errEl = $("err-" + key);
  const showDocErr = (m) => {
    if (errEl) { errEl.textContent = m; errEl.classList.remove("hidden"); }
    else alert(m);
  };
  if (file.type !== "application/pdf") return showDocErr(`"${file.name}" is not a PDF. Please upload a PDF file.`);
  if (file.size > MAX_BYTES) return showDocErr(`"${file.name}" is larger than 5 MB.`);

  busy(true, "Uploading document…");
  try {
    const fd = new FormData();
    fd.append(key, file);
    await api(endpoints.installers.documents, { method: "POST", body: fd });
    // Refetch the profile for the authoritative documents list.
    const res = await api(endpoints.installers.profile);
    profile = res?.data ?? res ?? profile;
    documents = Array.isArray(profile?.documents) ? profile.documents : documents;
    renderDocs();
  } catch (err) {
    if (err.status === 401) return logout();
    showDocErr(err.message || "Upload failed. Please try again.");
  } finally {
    busy(false);
  }
}

async function removeDoc(id) {
  busy(true, "Removing document…");
  try {
    await api(endpoints.installers.document(id), { method: "DELETE" });
    documents = documents.filter((d) => String(d.id) !== String(id));
    renderDocs();
  } catch (err) {
    if (err.status === 401) return logout();
    alert(err.message || "Could not remove the document.");
  } finally {
    busy(false);
  }
}

$("backTo1").addEventListener("click", () => showStep(1));
$("toReview").addEventListener("click", () => {
  const missing = DOC_TYPES.filter((d) => isRequired(d) && !docFor(d.key)).map((d) => d.label);
  if (missing.length) {
    return setError($("step2Error"), "Please upload the required documents: " + missing.join(", ") + ".");
  }
  setError($("step2Error"), "");
  renderReview();
  showStep(3);
});

// ---------------------------------------------------------------
// Step 3 — Review & Submit
// ---------------------------------------------------------------
function renderReview() {
  const p = profile || {};
  const rows = [
    ["Business Name", p.businessName],
    ["Contact Person", p.contactPersonName],
    ["Business Email", p.businessEmail],
    ["Phone / WhatsApp", p.businessPhone],
    ["Address", p.businessAddress || "—"],
    ["Service Locations", [p.serviceState, p.serviceLga].filter(Boolean).join(", ") || "—"],
  ];
  $("reviewBusiness").innerHTML = rows
    .map(([l, v]) => `<div class="r-item"><div class="r-label">${esc(l)}</div><div class="r-value">${esc(v || "—")}</div></div>`)
    .join("");

  $("reviewDocs").innerHTML = documents.length
    ? documents
        .map((d) => {
          const label = (DOC_TYPES.find((t) => t.key === d.documentType) || {}).label || d.documentType;
          return `<div class="review-doc-row"><span class="r-name">${esc(label)}: ${esc(d.fileName || "")}</span><span class="badge badge-green">Ready</span></div>`;
        })
        .join("")
    : `<p class="doc-sub">No documents uploaded.</p>`;
}

$("backTo2").addEventListener("click", () => showStep(2));
$("editBusiness").addEventListener("click", () => showStep(1));
$("editDocs").addEventListener("click", () => showStep(2));

$("submitApplication").addEventListener("click", async () => {
  if (!$("confirmAccurate").checked) {
    return setError($("step3Error"), "Please confirm the information is accurate before submitting.");
  }
  setError($("step3Error"), "");
  busy(true, "Submitting your application…");
  try {
    const res = await api(endpoints.installers.submit, { method: "POST" });
    profile = res?.data ?? res ?? profile;
    showStatus("pending");
  } catch (err) {
    if (err.status === 401) return logout();
    // 400 = required documents missing (backend is the source of truth).
    const detail = err.data?.errors
      ? " (" + Object.values(err.data.errors).flat().join("; ") + ")"
      : "";
    setError($("step3Error"), (err.message || "Submission failed.") + detail);
  } finally {
    busy(false);
  }
});

// ---------------------------------------------------------------
// Status view
// ---------------------------------------------------------------
function showStatus(kind) {
  const p = profile || {};
  const badge = $("statusBadge2");
  const detail = $("statusDetail");
  const reapply = $("reapplyBtn");
  reapply.classList.add("hidden");

  const appId = `SM-INS-${new Date().getFullYear()}-${String(p.id ?? 0).padStart(4, "0")}`;
  $("appId").textContent = "App ID: " + appId;

  const docCount = (Array.isArray(p.documents) ? p.documents : documents).length;
  const locations = [p.serviceState, p.serviceLga].filter(Boolean).join(", ") || "—";

  if (kind === "verified") {
    badge.className = "badge badge-green";
    badge.textContent = "✓ Approved";
    $("statusTitle").textContent = "Your business is verified";
    $("statusMessage").textContent = "You now have full access to the marketplace. Open your dashboard to view customer quote requests.";
  } else {
    badge.className = "badge badge-amber";
    badge.textContent = "Pending Admin Review";
    $("statusTitle").textContent = "Your verification application has been submitted";
    $("statusMessage").textContent = "A SolarMatch admin is reviewing your business information and uploaded documents. You'll gain access to the Installer Dashboard once approved.";
  }

  detail.innerHTML = `
    <div><div class="r-label">Business Name</div><div class="r-value">${esc(p.businessName || "—")}</div></div>
    <div><div class="r-label">Service Locations</div><div class="r-value">${esc(locations)}</div></div>
    <div><div class="r-label">Documents Uploaded</div><div class="r-value">${docCount} file${docCount === 1 ? "" : "s"} ready for review</div></div>
    <div><div class="r-label">Dashboard Access</div><div class="r-value ${kind === "verified" ? "" : "locked"}">${kind === "verified" ? "Unlocked" : "Locked until approved"}</div></div>`;

  showStep("status");
}

init();
