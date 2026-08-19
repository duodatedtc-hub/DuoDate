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

/** Whether RevenueCat conclusively verified this customer's entitlement state. */
export type RevenueCatEntitlementState = "active" | "inactive" | "unverified";

/** Resolve the entitlement resource ID for a lookup key from the project's entitlement list. */
export function resolveEntitlementId(
  items: RcEntitlement[] | undefined,
  lookupKey: string,
): string | null {
  return items?.find((e) => e.lookup_key === lookupKey)?.id ?? null;
}

/**
 * Interpret an active_entitlements response without turning an outage into a
 * false subscription expiry. The caller can still fail closed for authorization
 * when the result is unverified.
 */
export function evaluateRevenueCatEntitlements(
  status: number,
  body: { items?: RcActiveEntitlement[] } | null | undefined,
  entitlementId: string | null,
  lookupKey: string,
  now: number = Date.now(),
): RevenueCatEntitlementState {
  // A customer that RevenueCat does not know cannot have an entitlement.
  if (status === 404) return "inactive";
  if (status !== 200 || !body || !Array.isArray(body.items)) return "unverified";

  // Without the project entitlement ID, an empty or ID-only response cannot
  // prove the customer is free. A lookup-key match is still conclusive.
  if (entitlementId == null) {
    const lookupMatches = body.items.filter((e) => e.lookup_key === lookupKey);
    if (lookupMatches.length === 0) return "unverified";
    return lookupMatches.some((e) => e.expires_at == null || e.expires_at > now)
      ? "active"
      : "inactive";
  }

  const matches = body.items.filter((e) => {
    const matches =
      e.entitlement_id === entitlementId ||
      e.lookup_key === lookupKey;
    return matches;
  });
  if (matches.length === 0) return "inactive";
  return matches.some((e) => e.expires_at == null || e.expires_at > now)
    ? "active"
    : "inactive";
}

/** Backward-compatible boolean helper for authorization call sites. */
export function evaluateActiveEntitlements(
  status: number,
  body: { items?: RcActiveEntitlement[] } | null | undefined,
  entitlementId: string | null,
  lookupKey: string,
  now: number = Date.now(),
): boolean {
  return (
    evaluateRevenueCatEntitlements(status, body, entitlementId, lookupKey, now) === "active"
  );
}
