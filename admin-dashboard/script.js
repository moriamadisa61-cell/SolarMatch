import { api, endpoints, requireAuth, logout, getUser } from "../api.js";

const user = requireAuth({ roles: "admin", loginUrl: "/admin-login/" });
if (user) document.getElementById("adminName").textContent = user.fullName || "Admin Reviewer";
document.getElementById("logoutBtn")?.addEventListener("click", () => logout("/admin-login/"));

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

function toArray(payload) {
  const d = payload?.data ?? payload;
  return Array.isArray(d) ? d : (Array.isArray(d?.installers) ? d.installers : []);
}

function appIdOf(p) {
  const year = p.createdAt ? new Date(p.createdAt).getFullYear() : new Date().getFullYear();
  return `SM-INS-${year}-${String(p.id ?? 0).padStart(4, "0")}`;
}

const STATUS_BADGE = {
  inreview: ["badge-blue", "In Review"],
  pending: ["badge-amber", "Pending"],
  verified: ["badge-green", "Approved"],
  rejected: ["badge-grey", "Rejected"],
};
function statusBadge(s) {
  const [cls, label] = STATUS_BADGE[String(s || "").toLowerCase()] || ["badge-grey", s || "—"];
  return `<span class="badge ${cls}">${esc(label)}</span>`;
}

// ---------------------------------------------------------------
// Load counts (all three buckets) + the current tab's list.
// ---------------------------------------------------------------
let currentStatus = "inReview";

async function loadCounts() {
  const [p, v, r] = await Promise.allSettled([
    api(endpoints.admin.installers, { query: { status: "inReview" } }),
    api(endpoints.admin.installers, { query: { status: "verified" } }),
    api(endpoints.admin.installers, { query: { status: "rejected" } }),
  ]);
  $("countPending").textContent = p.status === "fulfilled" ? toArray(p.value).length : "—";
  $("countApproved").textContent = v.status === "fulfilled" ? toArray(v.value).length : "—";
  $("countRejected").textContent = r.status === "fulfilled" ? toArray(r.value).length : "—";
}

async function loadList(status) {
  currentStatus = status;
  $("loadingState").classList.remove("hidden");
  $("tableWrap").classList.add("hidden");
  $("emptyState").classList.add("hidden");
  $("errorState").classList.add("hidden");
  $("queueTitle").textContent =
    status === "verified" ? "Approved Installers"
    : status === "rejected" ? "Rejected Applications"
    : "Pending Applications";

  try {
    const res = await api(endpoints.admin.installers, { query: { status } });
    const rows = toArray(res);
    $("loadingState").classList.add("hidden");

    if (!rows.length) { $("emptyState").classList.remove("hidden"); return; }

    $("queueBody").innerHTML = rows
      .map((p) => `
        <tr>
          <td class="appid">${esc(appIdOf(p))}</td>
          <td class="biz">${esc(p.businessName || "—")}</td>
          <td>${esc(p.contactPersonName || "—")}</td>
          <td class="muted">${esc([p.serviceState, p.serviceLga].filter(Boolean).join(", ") || "—")}</td>
          <td>${statusBadge(p.verificationStatus)}</td>
          <td class="right"><a class="btn-primary" href="/admin-review/?id=${encodeURIComponent(p.id)}">Open Application</a></td>
        </tr>`)
      .join("");
    $("tableWrap").classList.remove("hidden");
  } catch (err) {
    if (err.status === 401) return logout("/admin-login/");
    $("loadingState").classList.add("hidden");
    $("errorState").textContent = err.message || "Could not load applications.";
    $("errorState").classList.remove("hidden");
  }
}

$("tabs").addEventListener("click", (e) => {
  const tab = e.target.closest(".tab");
  if (!tab) return;
  document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
  tab.classList.add("active");
  loadList(tab.dataset.status);
});

if (user) {
  loadCounts();
  loadList("inReview");
}
