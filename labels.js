/**
 * SolarMatch — shared code→label maps.
 * The API stores coded values (e.g. "apartment_flat", "NG-LA",
 * "within_one_month"); these turn them into human-readable labels.
 * Confirmed against real API responses on 2026-12-10.
 */

export const RESIDENTIAL_TYPE_LABELS = {
  apartment_flat: "Apartment / Flat",
  bungalow: "Bungalow",
  detached_duplex: "Detached Duplex",
  semi_detached_duplex: "Semi-detached Duplex",
  terrace: "Terrace",
  self_contained: "Self-contained",
  room_and_parlour: "Room & Parlour",
  other: "Other",
};

export const COMMERCIAL_TYPE_LABELS = {
  office: "Office",
  shop_retail: "Shop / Retail",
  clinic: "Clinic",
  restaurant: "Restaurant",
  hotel: "Hotel / Guesthouse",
  school: "School",
  warehouse: "Warehouse",
  factory: "Factory / Workshop",
  other: "Other",
};

export const TIMELINE_LABELS = {
  within_one_week: "Within 1 week",
  within_two_weeks: "Within 2 weeks",
  within_one_month: "Within 1 month",
  within_three_months: "Within 3 months",
  flexible: "Flexible",
  just_exploring: "Just exploring",
};

// State code (ISO 3166-2:NG) → name. Matches the calculator's list.
export const NG_STATE_LABELS = {
  "NG-LA": "Lagos", "NG-FC": "FCT (Abuja)", "NG-AB": "Abia",
  "NG-AD": "Adamawa", "NG-AK": "Akwa Ibom", "NG-AN": "Anambra",
  "NG-BA": "Bauchi", "NG-BY": "Bayelsa", "NG-BE": "Benue",
  "NG-BO": "Borno", "NG-CR": "Cross River", "NG-DE": "Delta",
  "NG-EB": "Ebonyi", "NG-ED": "Edo", "NG-EK": "Ekiti",
  "NG-EN": "Enugu", "NG-GO": "Gombe", "NG-IM": "Imo",
  "NG-JI": "Jigawa", "NG-KD": "Kaduna", "NG-KN": "Kano",
  "NG-KT": "Katsina", "NG-KE": "Kebbi", "NG-KO": "Kogi",
  "NG-KW": "Kwara", "NG-NA": "Nasarawa", "NG-NI": "Niger",
  "NG-OG": "Ogun", "NG-ON": "Ondo", "NG-OS": "Osun",
  "NG-OY": "Oyo", "NG-PL": "Plateau", "NG-RI": "Rivers",
  "NG-SO": "Sokoto", "NG-TA": "Taraba", "NG-YO": "Yobe",
  "NG-ZA": "Zamfara",
};

/** Look up a label, falling back to a tidied version of the raw code. */
export function labelFor(map, code) {
  if (!code) return "";
  return map[code] || String(code).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Human property-type label from a propertyDetails object. */
export function propertyTypeLabel(pd) {
  if (!pd) return "Property";
  if (pd.propertyUse === "commercial") {
    return labelFor(COMMERCIAL_TYPE_LABELS, pd.commercialFacilityType) || "Commercial";
  }
  return labelFor(RESIDENTIAL_TYPE_LABELS, pd.residentialPropertyType) || "Residential";
}

/** "City, State" from a propertyDetails object. */
export function locationLabel(pd) {
  if (!pd) return "—";
  return [pd.cityArea, labelFor(NG_STATE_LABELS, pd.stateCode)].filter(Boolean).join(", ") || "—";
}
