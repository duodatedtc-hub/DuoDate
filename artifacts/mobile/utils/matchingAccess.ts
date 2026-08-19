/**
 * Matching can only stay paused while Premium is active. A successful
 * entitlement refresh must restore matching when a subscription ends.
 */
export function shouldRestoreMatchingForFreeAccount(input: {
  hasPremium: boolean;
  statusVerified: boolean;
  matchingEnabled: boolean;
}): boolean {
  return input.statusVerified && !input.hasPremium && !input.matchingEnabled;
}