/**
 * DuoDate badge & achievement system.
 *
 * Badges are achievement/status rewards (NOT levels). They are awarded
 * automatically by a pure engine that evaluates an ActivitySnapshot. Adding a
 * future badge only requires appending a new BadgeDef — the storage shape
 * (id -> dateEarned) never changes.
 */
export type BadgeCategory = "achievement" | "status";

export interface ActivitySnapshot {
  profileComplete: boolean;
  hasProfilePhoto: boolean;
  interestsCount: number;
  postCount: number;
  storyCount: number;
  vibesSent: number;
  vibesReceived: number;
  followerCount: number;
  followingCount: number;
  connectionCount: number;
  messageCount: number;
  activeDays: number;
  verified: boolean;
  businessEnabled: boolean;
  locationsVisited: number;
  reportsReceived: number;
  foundingMember: boolean;
  trending: boolean;
  creator: boolean;
}

export interface BadgeDef {
  id: string;
  emoji: string;
  name: string;
  /** Short tagline shown under the badge name. */
  meaning: string;
  description: string;
  category: BadgeCategory;
  /** Human-readable requirement lines for the detail sheet. */
  requirements: string[];
  color: string;
  /** Returns true when this badge's requirements are met. */
  check: (a: ActivitySnapshot) => boolean;
}

export const BADGES: BadgeDef[] = [
  // ── Achievement badges ──────────────────────────────────────────────
  {
    id: "starter",
    emoji: "🌱",
    name: "Starter Duo",
    meaning: "Active duo ready to connect",
    description:
      "Awarded for completing your profile and taking your first social steps on DuoDate.",
    category: "achievement",
    color: "#248B3E",
    requirements: [
      "Profile completed 100%",
      "Profile image uploaded",
      "Interests added",
      "First post or story created",
      "First vibe sent",
      "First connection made",
    ],
    check: (a) =>
      a.profileComplete &&
      a.hasProfilePhoto &&
      a.interestsCount > 0 &&
      a.postCount + a.storyCount > 0 &&
      a.vibesSent > 0 &&
      a.connectionCount > 0,
  },
  {
    id: "social",
    emoji: "🤝",
    name: "Social Duo",
    meaning: "Getting noticed by the community",
    description:
      "Awarded once your duo builds real momentum — followers, vibes, conversations, and consistent activity.",
    category: "achievement",
    color: "#34659E",
    requirements: [
      "50 followers reached, or",
      "25 vibes received, or",
      "10 conversations started, or",
      "Active for 30+ days",
    ],
    check: (a) =>
      a.followerCount >= 50 ||
      a.vibesReceived >= 25 ||
      a.messageCount >= 10 ||
      a.activeDays >= 30,
  },
  {
    id: "dynamic",
    emoji: "⭐",
    name: "Dynamic Duo",
    meaning: "Creating real connections",
    description:
      "Awarded to duos with strong reach and engagement across the community.",
    category: "achievement",
    color: "#4C29B3",
    requirements: [
      "500 followers, or",
      "250 vibes received, or",
      "25 successful connections",
    ],
    check: (a) =>
      a.followerCount >= 500 ||
      a.vibesReceived >= 250 ||
      a.connectionCount >= 25,
  },
  {
    id: "champion",
    emoji: "🏆",
    name: "Connection Champion",
    meaning: "A pillar of the community",
    description:
      "Awarded to highly engaged duos with an excellent trust score and positive community reputation.",
    category: "achievement",
    color: "#B3622E",
    requirements: [
      "1,000 followers",
      "500 vibes received",
      "High engagement & positive reputation",
    ],
    check: (a) =>
      a.followerCount >= 1000 && a.vibesReceived >= 500 && a.reportsReceived === 0,
  },
  {
    id: "legend",
    emoji: "👑",
    name: "DuoDate Legend",
    meaning: "Recognised community leader",
    description: "The highest achievement on DuoDate, reserved for community leaders.",
    category: "achievement",
    color: "#B39600",
    requirements: [
      "5,000 followers",
      "250+ successful connections",
      "Long-term active account",
      "Excellent community standing",
    ],
    check: (a) =>
      a.followerCount >= 5000 &&
      a.connectionCount >= 250 &&
      a.activeDays >= 180 &&
      a.reportsReceived === 0,
  },
  // ── Special status badges ───────────────────────────────────────────
  {
    id: "trusted",
    emoji: "🛡️",
    name: "Trusted Duo",
    meaning: "Verified & in good standing",
    description:
      "A verified trust badge for duos who have completed verification and have no serious community violations.",
    category: "status",
    color: "#34659E",
    requirements: [
      "Age verification complete",
      "Identity verification complete",
      "No serious community violations",
    ],
    check: (a) => a.verified && a.reportsReceived === 0,
  },
  {
    id: "business",
    emoji: "💼",
    name: "Business Duo",
    meaning: "Networking & entrepreneurship",
    description:
      "Displayed on duos with a business/networking profile and verified business details.",
    category: "status",
    color: "#15101F",
    requirements: [
      "Business / networking profile enabled",
      "Business details completed",
      "Active business posts",
    ],
    check: (a) => a.businessEnabled && a.postCount > 0,
  },
  {
    id: "explorer",
    emoji: "🌍",
    name: "Explorer Duo",
    meaning: "Out making memories",
    description:
      "Awarded to duos who get out and about — visiting venues and sharing experiences.",
    category: "status",
    color: "#248B3E",
    requirements: [
      "Multiple locations visited",
      "Travel / activity posts created",
      "Shared experiences uploaded",
    ],
    check: (a) => a.locationsVisited >= 3,
  },
  {
    id: "trending",
    emoji: "🔥",
    name: "Trending Duo",
    meaning: "On the rise this week",
    description:
      "A dynamic badge based on recent activity — high views, follower growth and engagement. Expires if activity drops.",
    category: "status",
    color: "#B32922",
    requirements: [
      "High profile views (last 7 days)",
      "Strong follower growth",
      "Increased vibes & engagement",
    ],
    check: (a) => a.trending,
  },
  {
    id: "founding",
    emoji: "✦",
    name: "Founding Duo",
    meaning: "Here from the start",
    description:
      "A permanent badge for the first 1,000 verified members of DuoDate. Once earned, it is always yours.",
    category: "status",
    color: "#4C29B3",
    requirements: [
      "Be one of the first 1,000 verified accounts",
      "Complete onboarding & verification",
      "Accept the Founder Programme terms",
    ],
    check: (a) => a.foundingMember,
  },
  {
    id: "creator",
    emoji: "🎬",
    name: "Creator",
    meaning: "Verified content creator",
    description:
      "A verified badge for duos and groups approved to create public content on DuoDate — influencers, educators, entertainers and community leaders.",
    category: "status",
    color: "#B3622E",
    requirements: [
      "Creator application approved",
      "Creator profile & content categories completed",
      "Accepted the DuoDate Creator Guidelines",
    ],
    check: (a) => a.creator,
  },
];

export function getBadge(id: string): BadgeDef | undefined {
  return BADGES.find((b) => b.id === id);
}

/** Prestige order (lowest → highest) for achievement badges. */
const ACHIEVEMENT_ORDER = ["starter", "social", "dynamic", "champion", "legend"];

/** The single highest achievement badge id from a set of earned ids, if any. */
export function highestAchievement(earnedIds: string[]): string | null {
  let best: string | null = null;
  let bestRank = -1;
  for (const id of earnedIds) {
    const rank = ACHIEVEMENT_ORDER.indexOf(id);
    if (rank > bestRank) {
      bestRank = rank;
      best = id;
    }
  }
  return best;
}

/** Status badges that are safe to surface on compact cards (Discover, etc). */
export const CARD_STATUS_BADGES = ["trusted", "business", "founding"];

/** Pure engine: which badge ids are currently earned for this activity. */
export function computeEarnedBadges(a: ActivitySnapshot): string[] {
  return BADGES.filter((b) => b.check(a)).map((b) => b.id);
}
