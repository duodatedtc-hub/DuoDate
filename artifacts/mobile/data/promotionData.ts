// ── Featured Placements & Sponsored Content ──
// Frontend-only monetisation sim: Business & Creator badge accounts promote
// content via paid campaigns (simulated Stripe-style checkout). Designed so a
// real backend + Stripe can slot in later: all money amounts are pence-safe
// numbers, campaign state is a serialisable record, and metrics are derived
// (never trusted client truth) so a server can replace `simulateMetrics`.

export type CampaignObjective =
  | "profile_visits"
  | "followers"
  | "website_clicks"
  | "messages"
  | "event_bookings"
  | "engagement";

export const OBJECTIVES: {
  key: CampaignObjective;
  label: string;
  icon: string; // Feather icon name
  desc: string;
  cta: string;
}[] = [
  { key: "profile_visits", label: "More Profile Visits", icon: "user", desc: "Send people to your profile", cta: "View profile" },
  { key: "followers", label: "More Followers", icon: "user-plus", desc: "Grow your audience", cta: "Follow" },
  { key: "website_clicks", label: "More Website Clicks", icon: "external-link", desc: "Drive traffic to your site", cta: "Learn more" },
  { key: "messages", label: "More Messages", icon: "message-circle", desc: "Start conversations", cta: "Message" },
  { key: "event_bookings", label: "More Event Bookings", icon: "calendar", desc: "Fill your event or experience", cta: "Book now" },
  { key: "engagement", label: "More Engagement", icon: "heart", desc: "Get likes, comments & shares", cta: "See post" },
];

export type PromotedContentType = "post" | "event" | "business" | "creator";

export type TargetAudience = "Couples" | "Duos" | "Groups" | "Businesses" | "Creators";
export const TARGET_AUDIENCES: TargetAudience[] = ["Couples", "Duos", "Groups", "Businesses", "Creators"];

export const DURATION_OPTIONS = [1, 3, 7, 14, 30] as const; // days
export const BUDGET_OPTIONS = [10, 25, 50, 100, 250] as const; // £ total

export const INTEREST_OPTIONS = [
  "Food & Drink", "Nightlife", "Live Music", "Outdoors", "Fitness", "Travel",
  "Arts & Culture", "Games", "Wellness", "Fashion", "Tech", "Family",
];

export type CampaignStatus =
  | "in_review" // moderation pass pending (simulated)
  | "active"
  | "paused"
  | "rejected"
  | "completed"
  | "cancelled";

export interface CampaignPayment {
  method: "card"; // Stripe-ready: becomes a PaymentIntent reference later
  last4: string;
  receiptId: string;
  paidAt: string;
}

export interface Campaign {
  id: string;
  contentType: PromotedContentType;
  contentId: string;
  contentTitle: string;
  contentSubtitle?: string;
  contentImageUri?: string;
  /** In-app route the sponsored card opens. */
  route?: string;
  websiteUrl?: string;
  objective: CampaignObjective;
  durationDays: number;
  budget: number; // £ total
  targetLocation: string;
  targetAudiences: TargetAudience[];
  ageMin: number;
  ageMax: number;
  interests: string[];
  createdAt: string;
  /** Persisted user/moderation state; live phase is derived via campaignPhase. */
  status: "in_review" | "paused" | "rejected" | "cancelled" | "approved";
  /** Set while paused — metrics freeze at this instant. */
  pausedAt?: string;
  /** Total ms spent paused so far; extends the campaign end accordingly. */
  pausedMs?: number;
  /** Set when cancelled — metrics accrued up to this instant are retained. */
  endedAt?: string;
  rejectionReason?: string;
  payment: CampaignPayment;
  advertiserName: string;
}

// Simulated moderation window before an approved ad goes live.
export const REVIEW_MS = 45 * 1000;

/** Words that fail DuoDate's Community Guidelines for paid placements. */
const BLOCKED_TERMS = [
  "crypto", "gambling", "casino", "escort", "adult content", "xxx", "nsfw",
  "weapons", "vape", "cigarette", "get rich", "guaranteed returns", "mlm",
];

/** Returns a rejection reason if the ad content violates guidelines, else null. */
export function moderateCampaignContent(text: string): string | null {
  const lower = text.toLowerCase();
  const hit = BLOCKED_TERMS.find((t) => lower.includes(t));
  return hit
    ? `Ads referencing "${hit}" aren't permitted under DuoDate's Community Guidelines.`
    : null;
}

/** Live phase, derived from persisted state + clock (server-replaceable). */
export function campaignPhase(c: Campaign, now = Date.now()): CampaignStatus {
  if (c.status === "rejected") return "rejected";
  if (c.status === "cancelled") return "cancelled";
  if (c.status === "paused") return "paused";
  const created = new Date(c.createdAt).getTime();
  if (c.status === "in_review" && now < created + REVIEW_MS) return "in_review";
  const liveStart = created + REVIEW_MS;
  // Paused time extends the delivery window — you get the days you paid for.
  const end = liveStart + c.durationDays * 24 * 60 * 60 * 1000 + (c.pausedMs ?? 0);
  return now >= end ? "completed" : "active";
}

export interface CampaignMetrics {
  reach: number;
  impressions: number;
  profileVisits: number;
  linkClicks: number;
  messages: number;
  followersGained: number;
  bookings: number;
  engagements: number;
  engagementRate: number; // 0..1
  spend: number; // £
  progress: number; // 0..1 of campaign duration elapsed
}

function seedFrom(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
  return h / 997; // 0..1
}

/**
 * Deterministic render-derived performance sim (no persistence churn):
 * scales with budget and elapsed time, boosted toward the chosen objective.
 */
export function simulateMetrics(c: Campaign, now = Date.now()): CampaignMetrics {
  const phase = campaignPhase(c, now);
  if (phase === "in_review" || phase === "rejected") {
    return {
      reach: 0, impressions: 0, profileVisits: 0, linkClicks: 0, messages: 0,
      followersGained: 0, bookings: 0, engagements: 0, engagementRate: 0,
      spend: 0, progress: 0,
    };
  }
  const seed = seedFrom(c.id);
  const liveStart = new Date(c.createdAt).getTime() + REVIEW_MS;
  const totalMs = c.durationDays * 24 * 60 * 60 * 1000;
  // Delivery clock freezes while paused and stops permanently at cancellation;
  // accrued metrics/spend are retained (you keep what already ran).
  const freezeAt =
    phase === "paused" && c.pausedAt
      ? new Date(c.pausedAt).getTime()
      : phase === "cancelled"
        ? c.endedAt
          ? new Date(c.endedAt).getTime()
          : liveStart
        : now;
  const elapsed = Math.max(0, Math.min(freezeAt - liveStart - (c.pausedMs ?? 0), totalMs));
  const progress = totalMs === 0 ? 1 : elapsed / totalMs;
  const hours = elapsed / (60 * 60 * 1000);

  // ~90–150 impressions per £ per day, front-loaded slightly by seed.
  const impressionsPerHour = (c.budget * (90 + seed * 60)) / (c.durationDays * 24);
  const impressions = Math.round(impressionsPerHour * hours);
  const reach = Math.round(impressions * (0.62 + seed * 0.14));
  const boost = (obj: CampaignObjective) => (c.objective === obj ? 2.2 : 1);
  const profileVisits = Math.round(impressions * 0.045 * boost("profile_visits"));
  const linkClicks = Math.round(impressions * 0.028 * boost("website_clicks"));
  const messages = Math.round(impressions * 0.011 * boost("messages"));
  const followersGained = Math.round(impressions * 0.016 * boost("followers"));
  const bookings = Math.round(impressions * 0.007 * boost("event_bookings"));
  const engagements = Math.round(impressions * 0.06 * boost("engagement"));
  const engagementRate = impressions === 0 ? 0 : Math.min(1, engagements / impressions);
  const spend = Math.round(c.budget * progress * 100) / 100;
  return {
    reach, impressions, profileVisits, linkClicks, messages, followersGained,
    bookings, engagements, engagementRate, spend, progress,
  };
}

/** Rough pre-purchase estimate shown in the composer. */
export function estimateReach(budget: number, durationDays: number): [number, number] {
  const lo = Math.round(budget * 90 * 0.62);
  const hi = Math.round(budget * 150 * 0.76);
  return [lo, hi];
}

// ── Platform sponsored inventory (mock advertisers) ──
// Keeps every placement surface populated even before the user runs ads.
export interface SponsoredItem {
  id: string;
  advertiserName: string;
  advertiserEmoji: string;
  title: string;
  body: string;
  imageKey?: string; // resolved via mediaImage()
  objective: CampaignObjective;
  route?: string;
  interests: string[];
}

export const MOCK_SPONSORED: SponsoredItem[] = [
  {
    id: "sp1",
    advertiserName: "The Vinyl Room",
    advertiserEmoji: "🎷",
    title: "Jazz & small plates — duo tables from £30",
    body: "Thursday late sessions for couples & duos. Book your candlelit corner.",
    imageKey: "venue_1",
    objective: "event_bookings",
    route: "/experiences",
    interests: ["Live Music", "Nightlife", "Food & Drink"],
  },
  {
    id: "sp2",
    advertiserName: "Peak & Paddle Co.",
    advertiserEmoji: "🛶",
    title: "Double-date kayak adventures on the Thames",
    body: "Group discounts for 4+. All gear included, zero experience needed.",
    imageKey: "venue_3",
    objective: "website_clicks",
    route: "/experiences",
    interests: ["Outdoors", "Fitness", "Travel"],
  },
  {
    id: "sp3",
    advertiserName: "Aria Supper Club",
    advertiserEmoji: "🍝",
    title: "New tasting menu — follow for weekly duo deals",
    body: "Modern Italian in Shoreditch. Followers get first access to tables.",
    imageKey: "venue_2",
    objective: "followers",
    interests: ["Food & Drink", "Nightlife"],
  },
];
