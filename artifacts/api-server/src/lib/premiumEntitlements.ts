/**
 * Pure helpers for interpreting RevenueCat REST API v2 responses.
 * Kept dependency-free so they can be unit-tested without the server.
 */

/** Item shape from GET /v2/projects/{id}/entitlements */
export interface RcEntitlement {
  id?: string;
  lookup_key?: string;
}

/** Item shape from GET /v2/projects/{id}/customers/{cid}/active_entitlements */
export interface RcActiveEntitlement {
  /** Resource ID of the granted entitlement (e.g. "entl..."). */
  entitlement_id?: string;
  /** Some API variants include the lookup key directly — accept it too. */
  lookup_key?: string;
  /** Epoch ms; null = lifetime. */
  expires_at?: number | null;
}

/** Resolve the entitlement resource ID for a lookup key from the project's entitlement list. */
export function resolveEntitlementId(
  items: RcEntitlement[] | undefined,
  lookupKey: string,
): string | null {
  return items?.find((e) => e.lookup_key === lookupKey)?.id ?? null;
}

/**
 * Evaluate an active_entitlements response.
 * - 200: premium iff an item matches the entitlement (by resource ID or lookup
 *   key) and is not already expired.
 * - 404: customer unknown to RevenueCat — not premium.
 * - anything else (or a malformed body): fail CLOSED (not premium), the caller
 *   logs it.
 */
export function evaluateActiveEntitlements(
  status: number,
  body: { items?: RcActiveEntitlement[] } | null | undefined,
  entitlementId: string | null,
  lookupKey: string,
  now: number = Date.now(),
): boolean {
  if (status !== 200 || !body) return false;
  return !!body.items?.some((e) => {
    const matches =
      (entitlementId != null && e.entitlement_id === entitlementId) ||
      e.lookup_key === lookupKey;
    if (!matches) return false;
    return e.expires_at == null || e.expires_at > now;
  });
}
