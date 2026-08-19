import { eq } from "drizzle-orm";
import { db, founderClaims } from "@workspace/db";
import { ReplitConnectors } from "@replit/connectors-sdk";
import { logger } from "./logger";
import {
  evaluateActiveEntitlements,
  resolveEntitlementId,
  type RcActiveEntitlement,
  type RcEntitlement,
} from "./premiumEntitlements";

/**
 * Server-side Premium check with two verifiable sources:
 *  1. RevenueCat: an active "premium" entitlement for the account
 *     (customer app_user_id = our accountId, verified via the REST API).
 *  2. Founder Programme: a founder claim grants 12 months of complimentary
 *     Premium from the claim date.
 */

const RC_ENTITLEMENT = "premium";
const RC_PROJECT_ID = process.env.REVENUECAT_PROJECT_ID;

const connectors = new ReplitConnectors();

// Short-lived cache so hot paths (e.g. chat sends) don't hit RevenueCat's
// REST API on every request. Negative results are cached briefly too.
const CACHE_TTL_MS = 60 * 1000;
const rcCache = new Map<string, { value: boolean; expires: number }>();

// The v2 active_entitlements items reference the entitlement by resource ID
// ("entl…"), not by lookup key — resolve the ID for our lookup key once and
// cache it for the process lifetime (retried on failure).
let entitlementIdPromise: Promise<string | null> | null = null;
function getPremiumEntitlementId(): Promise<string | null> {
  if (!entitlementIdPromise) {
    entitlementIdPromise = (async () => {
      try {
        const res = await connectors.proxy(
          "revenuecat",
          `/v2/projects/${RC_PROJECT_ID}/entitlements`,
          { method: "GET" },
        );
        if (!res.ok) throw new Error(`entitlements list returned ${res.status}`);
        const data = (await res.json()) as { items?: RcEntitlement[] };
        const id = resolveEntitlementId(data.items, RC_ENTITLEMENT);
        if (!id) throw new Error(`no entitlement with lookup_key "${RC_ENTITLEMENT}"`);
        return id;
      } catch (err) {
        logger.warn({ err }, "Failed to resolve RevenueCat entitlement ID");
        entitlementIdPromise = null; // retry on the next check
        return null;
      }
    })();
  }
  return entitlementIdPromise;
}

async function hasRevenueCatPremium(accountId: string, fresh = false): Promise<boolean> {
  if (!RC_PROJECT_ID) return false;

  // `fresh` bypasses (and replaces) the cache — used by the status endpoint so
  // a just-completed purchase is visible immediately instead of after the TTL.
  if (fresh) rcCache.delete(accountId);
  const cached = rcCache.get(accountId);
  if (cached && cached.expires > Date.now()) return cached.value;

  let value = false;
  try {
    const entitlementId = await getPremiumEntitlementId();
    const res = await connectors.proxy(
      "revenuecat",
      `/v2/projects/${RC_PROJECT_ID}/customers/${encodeURIComponent(accountId)}/active_entitlements`,
      { method: "GET" },
    );
    if (res.ok) {
      const data = (await res.json()) as { items?: RcActiveEntitlement[] };
      value = evaluateActiveEntitlements(res.status, data, entitlementId, RC_ENTITLEMENT);
    } else if (res.status !== 404) {
      // 404 = customer never seen by RevenueCat (not premium). Anything else
      // is unexpected — log it but fail closed (no premium).
      logger.warn(
        { status: res.status, accountId },
        "RevenueCat entitlement check returned non-OK status",
      );
    }
  } catch (err) {
    logger.warn({ err, accountId }, "RevenueCat entitlement check failed");
  }

  rcCache.set(accountId, { value, expires: Date.now() + CACHE_TTL_MS });
  return value;
}

async function hasFounderPremium(accountId: string): Promise<boolean> {
  const claim = await db.query.founderClaims.findFirst({
    where: eq(founderClaims.accountId, accountId),
  });
  if (!claim) return false;
  const expires = new Date(claim.claimedAt);
  expires.setFullYear(expires.getFullYear() + 1);
  return expires.getTime() > Date.now();
}

/** True when the account has server-verifiable Premium from any source. */
export async function hasServerPremium(accountId: string): Promise<boolean> {
  // Founder check is a local DB read — do it first, it's cheap.
  if (await hasFounderPremium(accountId)) return true;
  return hasRevenueCatPremium(accountId);
}

/**
 * Immediately removes a cached entitlement result for the given accountId so
 * the next call to hasRevenueCatPremium fetches a fresh value from RevenueCat.
 * Called by the webhook handler when RevenueCat notifies us of a subscription
 * change (renewal, expiration, refund, cancellation, etc.).
 */
export function invalidatePremiumCache(accountId: string): void {
  rcCache.delete(accountId);
  logger.info({ accountId }, "Premium cache invalidated via webhook");
}

/** Detailed premium status for the /premium/status endpoint. */
export async function getPremiumStatus(accountId: string): Promise<{
  premium: boolean;
  source: "revenuecat" | "founder" | null;
  founderPremiumUntil: string | null;
}> {
  const claim = await db.query.founderClaims.findFirst({
    where: eq(founderClaims.accountId, accountId),
  });
  let founderPremiumUntil: string | null = null;
  let founderActive = false;
  if (claim) {
    const expires = new Date(claim.claimedAt);
    expires.setFullYear(expires.getFullYear() + 1);
    founderPremiumUntil = expires.toISOString();
    founderActive = expires.getTime() > Date.now();
  }

  // Always check fresh: this endpoint is hit right after purchases/restores,
  // where a cached negative result would lock a paying user out for the TTL.
  const rcActive = await hasRevenueCatPremium(accountId, true);

  return {
    premium: rcActive || founderActive,
    source: rcActive ? "revenuecat" : founderActive ? "founder" : null,
    founderPremiumUntil,
  };
}
