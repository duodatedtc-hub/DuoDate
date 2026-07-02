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
  /** Number of other duos this couple has vibed with. */
  vibes: number;
  /** Number of Circles this couple belongs to. */
  circles: number;
  /** Number of DuoDates (bookings/experiences) this couple has been on. */
  duodates: number;
}

/** Stable, deterministic social/activity counts per mock couple. */
export const COUPLE_SOCIAL: Record<string, SocialStats> = {
  c1: { followers: 1284, following: 312, vibes: 42, circles: 6, duodates: 18 },
  c2: { followers: 642, following: 198, vibes: 27, circles: 4, duodates: 9 },
  c3: { followers: 3920, following: 87, vibes: 88, circles: 9, duodates: 31 },
  c4: { followers: 156, following: 203, vibes: 12, circles: 2, duodates: 4 },
  c5: { followers: 845, following: 421, vibes: 35, circles: 5, duodates: 14 },
  c6: { followers: 2310, following: 144, vibes: 61, circles: 7, duodates: 22 },
  c7: { followers: 78, following: 96, vibes: 6, circles: 1, duodates: 2 },
  c8: { followers: 512, following: 267, vibes: 23, circles: 3, duodates: 11 },
};

export function coupleSocial(id: string): SocialStats {
  return (
    COUPLE_SOCIAL[id] ?? {
      followers: 0,
      following: 0,
      vibes: 0,
      circles: 0,
      duodates: 0,
    }
  );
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
