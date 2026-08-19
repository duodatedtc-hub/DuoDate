export type PremiumSource = "revenuecat" | "founder" | null;

export interface PremiumStatus {
  premium: boolean;
  source: PremiumSource;
  founderPremiumUntil: string | null;
}

export type RevenueCatEntitlementState = "active" | "inactive" | "unverified";

/**
 * Combines the two server-verifiable Premium sources into the response the app
 * uses for feature gating. RevenueCat takes precedence when both are active,
 * because it is the active paid entitlement.
 */
export function resolvePremiumStatus(input: {
  revenueCatActive: boolean;
  founderPremiumUntil: string | null;
  now?: number;
}): PremiumStatus {
  const now = input.now ?? Date.now();
  const founderExpiresAt = input.founderPremiumUntil
    ? new Date(input.founderPremiumUntil).getTime()
    : Number.NaN;
  const founderActive = Number.isFinite(founderExpiresAt) && founderExpiresAt > now;

  return {
    premium: input.revenueCatActive || founderActive,
    source: input.revenueCatActive ? "revenuecat" : founderActive ? "founder" : null,
    founderPremiumUntil: input.founderPremiumUntil,
  };
}

/**
 * Returns null when neither Premium source can make an authoritative decision.
 * Callers must surface a retriable error rather than treating it as a downgrade.
 */
export function resolveVerifiedPremiumStatus(input: {
  revenueCatState: RevenueCatEntitlementState;
  founderPremiumUntil: string | null;
  now?: number;
}): PremiumStatus | null {
  const founderStatus = resolvePremiumStatus({
    revenueCatActive: false,
    founderPremiumUntil: input.founderPremiumUntil,
    now: input.now,
  });
  if (input.revenueCatState === "unverified" && !founderStatus.premium) return null;

  return resolvePremiumStatus({
    revenueCatActive: input.revenueCatState === "active",
    founderPremiumUntil: input.founderPremiumUntil,
    now: input.now,
  });
}

/** Matched duos can chat for free; an unmatched chat requires Premium. */
export function canSendChat(isMatched: boolean, hasPremium: boolean): boolean {
  return isMatched || hasPremium;
}