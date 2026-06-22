/**
 * Follow system mock data.
 *
 * Follow = a lightweight social/interest connection (distinct from a Match).
 * Counts here are display-only mock numbers so profiles feel like a real social
 * platform. The user's own follower identities are gated behind Premium.
 */
export interface SocialStats {
  followers: number;
  following: number;
}

/** Stable, deterministic follower/following counts per mock couple. */
export const COUPLE_SOCIAL: Record<string, SocialStats> = {
  c1: { followers: 1284, following: 312 },
  c2: { followers: 642, following: 198 },
  c3: { followers: 3920, following: 87 },
  c4: { followers: 156, following: 203 },
  c5: { followers: 845, following: 421 },
  c6: { followers: 2310, following: 144 },
  c7: { followers: 78, following: 96 },
  c8: { followers: 512, following: 267 },
};

export function coupleSocial(id: string): SocialStats {
  return COUPLE_SOCIAL[id] ?? { followers: 0, following: 0 };
}

/**
 * Mock couples that follow the current user's duo. Free users only see the
 * count ("N duos are interested in your profile"); Premium users see who.
 */
export const USER_FOLLOWER_IDS: string[] = ["c3", "c5", "c7", "c2"];

/** A larger hidden base so the "you have followers" count feels realistic. */
export const USER_FOLLOWER_BASE = 0;

export function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return `${n}`;
}
