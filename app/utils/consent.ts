// Consent rules shared by the onboarding page and the server, so the checklist
// a merchant sees always matches what the server accepts.

// Change this whenever the Terms & Policy text changes (v2, v3, ...), and keep a
// copy of each version so a saved consent can be matched to its text.
export const TERMS_VERSION = "v1";

export type PermissionKey = "orders" | "customers" | "analytics";

// One entry per Shopify scope the app requests:
// read_orders, read_customers, read_reports.
export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  orders: "Orders",
  customers: "Customers",
  analytics: "Reports & Analytics",
};

export const PERMISSION_KEYS = Object.keys(PERMISSION_LABELS) as PermissionKey[];

export const CONSENT_REQUIRED_ERROR = "Please complete the consent checklist first.";

/**
 * Returns the permissions only when the form has exactly the expected keys,
 * every box is ticked and the terms are accepted. Otherwise returns null.
 */
export function parseConsent(formData: FormData): Record<PermissionKey, boolean> | null {
  if (formData.get("termsAccepted") !== "true") return null;

  const raw = formData.get("permissions");
  if (typeof raw !== "string") return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;

  const values = parsed as Record<string, unknown>;
  const hasExactKeys =
    Object.keys(values).length === PERMISSION_KEYS.length &&
    PERMISSION_KEYS.every((key) => Object.hasOwn(values, key));
  if (!hasExactKeys || !PERMISSION_KEYS.every((key) => values[key] === true)) return null;

  return { orders: true, customers: true, analytics: true };
}
