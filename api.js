/**
 * SolarMatch — Central API reference
 * =================================================================
 * Single source of truth for every backend endpoint this project
 * consumes. Import from here instead of hard-coding URLs anywhere.
 *
 * Source spec: https://solar-main-app.onrender.com/api-docs/
 * API title:   Solar Capstone API (v1)
 *
 * Usage (from any page whose <script> is type="module"):
 *
 *   import { api, endpoints, setToken } from "../api.js";
 *
 *   // After login, store the token once:
 *   const data = await api(endpoints.users.login, {
 *     method: "POST",
 *     body: { email, password, role: "Customer" },
 *   });
 *   setToken(data.token);                    // persisted for later calls
 *
 *   // Protected call — bearer token is attached automatically:
 *   const profile = await api(endpoints.installers.profile);
 *
 *   // Parameterised endpoints are functions:
 *   const req = await api(endpoints.quotes.request(42));
 *
 * Each endpoint below is annotated with its METHOD, whether it needs
 * auth (bearer JWT), and the request body / query fields. A `*`
 * marks a required field.
 */

// -----------------------------------------------------------------
// Base configuration
// -----------------------------------------------------------------

/** API origin (host only). */
export const API_ORIGIN = "https://solar-main-app.onrender.com";

/** Version prefix from the spec's `servers` entry. */
export const API_VERSION = "/api/v1";

/** Full base URL every endpoint path is appended to. */
export const API_BASE_URL = `${API_ORIGIN}${API_VERSION}`;

/** localStorage key under which the JWT is stored. */
export const TOKEN_KEY = "solarmatch_token";

/** localStorage key under which the signed-in user object is stored. */
export const USER_KEY = "solarmatch_user";

// -----------------------------------------------------------------
// Endpoint catalogue
// Relative paths (base URL is added by `apiUrl` / `api`).
// -----------------------------------------------------------------

export const endpoints = {
  /** Authentication & account. */
  users: {
    // POST  body: fullName*, email*, phone*, location*, password*, confirmPassword*, role*
    register: "/users/register",
    // POST  body: email*, password*, role*
    login: "/users/login",
    // POST  body: email*
    forgotPassword: "/users/forgot-password",
    // POST  body: token*, password*, confirmPassword*
    resetPassword: "/users/reset-password",
    // POST  auth: bearer
    logout: "/users/logout",
  },

  /** Quote requests, marketplace & quotations. */
  quotes: {
    // POST (create) body: profileId*, preferredTimelineCode*, siteNotes, whatsappPhone*, consentVersion*  | auth
    // GET  (list my requests)                                                                             | auth
    requests: "/quotes/requests",
    // GET  one request with requirements/contact/quotations                                               | auth
    request: (requestId) => `/quotes/requests/${requestId}`,
    // POST cancel an open request                                                                         | auth
    cancelRequest: (requestId) => `/quotes/requests/${requestId}/cancel`,
    // POST customer accepts a quotation                                                                   | auth
    acceptQuotation: (quotationId) => `/quotes/quotations/${quotationId}/accept`,
    // GET  browse open requests (verified installer)                                                      | auth
    marketplace: "/quotes/marketplace",
    // GET  view a request's requirements (verified installer)                                             | auth
    marketplaceRequest: (requestId) => `/quotes/marketplace/${requestId}`,
    // POST submit a quotation  body: systemArchitecture*, currency, equipmentSubtotalMinor*,
    //      installationSubtotalMinor*, installationTimeline*, warrantySummary*, customerNotes, equipment* | auth
    submitQuotation: (requestId) => `/quotes/marketplace/${requestId}/quotations`,
    // GET  list my quotations (verified installer)                                                        | auth
    myQuotations: "/quotes/my-quotations",
    // GET  reveal customer contact (accepted quotation only)                                              | auth
    quotationContact: (quotationId) => `/quotes/quotations/${quotationId}/contact`,
  },

  /** Installer business profile & verification. */
  installers: {
    // GET  my profile with documents  |  POST create/update profile
    //      body: businessName*, businessEmail*, contactPersonName*, businessPhone*, isRegisteredBusiness,
    //      businessAddress, serviceState, serviceLga, businessDescription                                 | auth
    profile: "/installers/profile",
    // POST upload verification docs (multipart/form-data, PDF only, max 5MB each).
    //      fields: government_id, proof_of_address, training_certificate, previous_projects,
    //      cac_certificate, tin, professional_membership, manufacturer_authorisation, customer_reference  | auth
    documents: "/installers/documents",
    // DELETE one of my documents                                                                          | auth
    document: (documentId) => `/installers/documents/${documentId}`,
    // POST submit my profile for verification review                                                      | auth
    submit: "/installers/submit",
  },

  /** Energy profiles & the solar sizing calculator. */
  energy: {
    // GET  appliance catalog (with variants) for the picker                                               | auth
    appliances: "/energy/appliances",
    // GET  list my energy profiles  |  POST create (start) a profile  body: name                          | auth
    profiles: "/energy/profiles",
    // GET  profile with current revision, property, loads, latest calculation                             | auth
    profile: (profileId) => `/energy/profiles/${profileId}`,
    // PUT  step 1 property details  body: propertyUse*, residentialPropertyType, commercialFacilityType,
    //      operatingScheduleCode, countryCode, stateCode*, cityArea*, buildingPowerPhase                  | auth
    profileProperty: (profileId) => `/energy/profiles/${profileId}/property`,
    // POST add appliances (step 2/3)  body: loads*                                                        | auth
    profileLoads: (profileId) => `/energy/profiles/${profileId}/loads`,
    // POST calculate daily energy demand + per-appliance breakdown                                        | auth
    profileCalculate: (profileId) => `/energy/profiles/${profileId}/calculate`,
    // PATCH update an appliance  body: quantity, hoursPerDay, sortOrder  |  DELETE remove an appliance     | auth
    load: (loadId) => `/energy/loads/${loadId}`,
  },

  /** Admin: installer verification queue. */
  admin: {
    // POST login  body: email*, password*
    login: "/admin/login",
    // GET  list installer submissions  query: status (pending|approved|rejected)                          | auth
    installers: "/admin/installers",
    // GET  one submission with documents + review history                                                 | auth
    installer: (id) => `/admin/installers/${id}`,
    // PATCH review  body: decision* (verified|rejected), rejectionReason (required when rejected)          | auth
    reviewInstaller: (id) => `/admin/installers/${id}/review`,
  },
};

// -----------------------------------------------------------------
// Token helpers (JWT persisted in localStorage)
// -----------------------------------------------------------------

/** Save the bearer token (call after a successful login). */
export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
}

/** Read the stored bearer token, or null. */
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

/** Remove the stored token (call on logout). */
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// -----------------------------------------------------------------
// Session helpers (the signed-in user + role-based routing)
// The login response carries `data.user` (see the User schema), which
// we persist so pages can greet the user and guard by role without a
// second round-trip.
// -----------------------------------------------------------------

/** Save the signed-in user object (call after a successful login). */
export function setUser(user) {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/** Read the stored user object, or null. */
export function getUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Remove the stored user (call on logout). */
export function clearUser() {
  localStorage.removeItem(USER_KEY);
}

/** True when a bearer token is present. */
export function isLoggedIn() {
  return Boolean(getToken());
}

/**
 * The landing page for a given role, relative to the site root.
 * Folders are Vite multipage entries (each an index.html).
 */
export const DASHBOARD_PATHS = {
  customer: "/customer-homepage/",
  installer: "/installer-dashboard/",
  admin: "/admin-dashboard/",
};

/** Resolve the dashboard path for a role (defaults to the customer home). */
export function dashboardPathForRole(role) {
  return DASHBOARD_PATHS[String(role || "").toLowerCase()] || DASHBOARD_PATHS.customer;
}

/** Send the user to the dashboard that matches their stored role. */
export function goToDashboard(user = getUser()) {
  window.location.href = dashboardPathForRole(user && user.role);
}

/**
 * Page guard: ensure someone is signed in (optionally with an allowed
 * role) before a protected page renders. On failure it redirects and
 * returns null; on success it returns the user object.
 *
 * @param {object} [opts]
 * @param {string|string[]} [opts.roles]   Allowed role(s); omit to allow any.
 * @param {string} [opts.loginUrl="/customer-login/customer-login.html"]
 * @returns {object|null} The signed-in user, or null (after redirecting).
 */
export function requireAuth(opts = {}) {
  const { roles, loginUrl = "/customer-login/customer-login.html" } = opts;

  if (!isLoggedIn()) {
    window.location.replace(loginUrl);
    return null;
  }

  const user = getUser();

  if (roles) {
    const allowed = Array.isArray(roles) ? roles : [roles];
    const role = String(user && user.role || "").toLowerCase();
    if (!allowed.map((r) => r.toLowerCase()).includes(role)) {
      // Signed in but on the wrong dashboard — send them to their own.
      window.location.replace(dashboardPathForRole(role));
      return null;
    }
  }

  return user;
}

/**
 * Log out: tell the server (best effort), clear local session, redirect.
 * @param {string} [redirectTo="/customer-login/customer-login.html"]
 */
export async function logout(redirectTo = "/customer-login/customer-login.html") {
  try {
    if (isLoggedIn()) await api(endpoints.users.logout, { method: "POST" });
  } catch {
    // Ignore network/40x errors — we clear the local session regardless.
  } finally {
    clearToken();
    clearUser();
    window.location.href = redirectTo;
  }
}

// -----------------------------------------------------------------
// Request helpers
// -----------------------------------------------------------------

/** Turn a relative endpoint path into a full URL. */
export function apiUrl(path) {
  return `${API_BASE_URL}${path}`;
}

/**
 * Thin fetch wrapper around the API.
 *
 * @param {string} path    An endpoint from `endpoints` (relative path).
 * @param {object} [opts]
 * @param {string} [opts.method="GET"]
 * @param {object|FormData} [opts.body]  Plain object => JSON; FormData sent as-is.
 * @param {object} [opts.headers]
 * @param {boolean} [opts.auth=true]     Attach the stored bearer token if present.
 * @param {object} [opts.query]          Appended as a query string.
 * @returns {Promise<any>} Parsed JSON response.
 * @throws  {Error} On non-2xx responses; `err.status` and `err.data` are attached.
 */
export async function api(path, opts = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    auth = true,
    query,
  } = opts;

  let url = apiUrl(path);
  if (query && Object.keys(query).length) {
    url += "?" + new URLSearchParams(query).toString();
  }

  const finalHeaders = { ...headers };
  let finalBody;

  if (body instanceof FormData) {
    // Let the browser set the multipart boundary.
    finalBody = body;
  } else if (body !== undefined) {
    finalHeaders["Content-Type"] = "application/json";
    finalBody = JSON.stringify(body);
  }

  if (auth) {
    const token = getToken();
    if (token) finalHeaders["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, { method, headers: finalHeaders, body: finalBody });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const message =
      (data && data.message) || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export default {
  API_BASE_URL,
  endpoints,
  api,
  apiUrl,
  setToken,
  getToken,
  clearToken,
  setUser,
  getUser,
  clearUser,
  isLoggedIn,
  dashboardPathForRole,
  goToDashboard,
  requireAuth,
  logout,
};
