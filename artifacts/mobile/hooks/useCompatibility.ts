import type { MyProfile } from "@/context/AppContext";
import type { Couple } from "@/data/mockData";

/**
 * Calculates a compatibility score (0–100) between the user's couple profile
 * and another couple, based on shared interests, match-type alignment, and vibe.
 *
 * Weighting:
 *  - 50% shared interests  (Jaccard-style: shared / max of either side's count)
 *  - 30% match-type overlap
 *  - 20% vibe match (exact or category similarity)
 *
 * The raw score is scaled to 58–99 so all scores feel meaningful in demo mode.
 */
export function calcCompatibility(profile: MyProfile, couple: Couple): number {
  // --- Interest score ---
  const myInterests = profile.interests.map((i) => i.toLowerCase());
  const theirInterests = couple.interests.map((i) => i.toLowerCase());
  const sharedInterests = myInterests.filter((i) => theirInterests.includes(i));
  const maxInterests = Math.max(myInterests.length, theirInterests.length, 1);
  const interestScore = sharedInterests.length / maxInterests;

  // --- Match-type score ---
  const myMatchTypes = profile.matchTypes.map((m) => m.toLowerCase());
  const theirMatchTypes = couple.matchTypes.map((m) => m.toLowerCase());
  const sharedMatchTypes = myMatchTypes.filter((m) =>
    theirMatchTypes.includes(m)
  );
  const maxMatchTypes = Math.max(myMatchTypes.length, theirMatchTypes.length, 1);
  const matchTypeScore = sharedMatchTypes.length / maxMatchTypes;

  // --- Vibe score ---
  // Exact match = 1.0. Partial match by social category = 0.5.
  const SOCIAL_VIBES = [
    "social explorers",
    "laid-back locals",
    "city newcomers",
  ];
  const ACTIVE_VIBES = ["weekend warriors", "global adventurers"];
  const AMBITIOUS_VIBES = ["power networkers", "culture connoisseurs"];
  const CREATIVE_VIBES = ["creative souls"];

  const myVibe = profile.vibe?.toLowerCase() ?? "";
  const theirVibe = couple.vibe.toLowerCase();

  function vibeCategory(v: string) {
    if (SOCIAL_VIBES.includes(v)) return "social";
    if (ACTIVE_VIBES.includes(v)) return "active";
    if (AMBITIOUS_VIBES.includes(v)) return "ambitious";
    if (CREATIVE_VIBES.includes(v)) return "creative";
    return "other";
  }

  let vibeScore = 0;
  if (myVibe === theirVibe) {
    vibeScore = 1;
  } else if (
    myVibe &&
    theirVibe &&
    vibeCategory(myVibe) === vibeCategory(theirVibe)
  ) {
    vibeScore = 0.5;
  }

  // --- Weighted raw score (0–1) ---
  const raw = 0.5 * interestScore + 0.3 * matchTypeScore + 0.2 * vibeScore;

  // --- Scale to 58–99 range for demo realism ---
  return Math.round(58 + raw * 41);
}

/**
 * Feed ranking score for the immersive Discover feed.
 *
 * Blends multiple signals so the most relevant duos surface first:
 *  - Base compatibility (shared interests, match types, vibe) — the dominant factor.
 *  - Location proximity — closer duos rank higher when GPS distance is known.
 *  - Follow relationship — duos you already follow get a small boost.
 *  - Verification — verified duos get a slight credibility boost.
 *  - Activity — recent-streak duos are nudged up so active profiles surface.
 *
 * Returns an unbounded relative score; only ordering matters.
 */
export function feedScore(
  profile: MyProfile,
  couple: Couple,
  opts: { distanceMi?: number | null; isFollowing?: boolean } = {}
): number {
  let score = calcCompatibility(profile, couple);

  // Proximity: up to +12 for very close, fading out by ~6 miles.
  if (opts.distanceMi != null) {
    score += Math.max(0, 12 - opts.distanceMi * 2);
  }

  // Previous interaction signal: you already follow them.
  if (opts.isFollowing) score += 6;

  // Credibility + activity nudges.
  if (couple.verified) score += 3;
  score += Math.min(couple.streakDays, 30) * 0.1;

  return score;
}

/** Badge colour tier based on score */
export function compatTier(score: number): "high" | "mid" | "low" {
  if (score >= 88) return "high";
  if (score >= 74) return "mid";
  return "low";
}

export interface CompatInsight {
  icon: string;
  text: string;
  highlight?: boolean;
}

/**
 * Generates a list of human-readable "Why you'd get along" bullet points
 * by comparing the user's profile against another couple's data.
 */
export function buildInsights(
  profile: MyProfile,
  couple: Couple
): CompatInsight[] {
  const insights: CompatInsight[] = [];

  // --- Shared interests ---
  const myInterests = profile.interests.map((i) => i.toLowerCase());
  const shared = couple.interests.filter((i) =>
    myInterests.includes(i.toLowerCase())
  );

  if (shared.length >= 3) {
    const listed = [shared[0], shared[1], shared[2]].join(", ");
    const extra = shared.length > 3 ? ` + ${shared.length - 3} more` : "";
    insights.push({
      icon: "star",
      text: `You both love ${listed}${extra}`,
      highlight: true,
    });
  } else if (shared.length === 2) {
    insights.push({
      icon: "star",
      text: `You're both into ${shared[0]} and ${shared[1]}`,
      highlight: true,
    });
  } else if (shared.length === 1) {
    insights.push({
      icon: "star",
      text: `You share a love of ${shared[0]}`,
    });
  } else {
    insights.push({
      icon: "compass",
      text: "Your interests are different — great for discovering new things",
    });
  }

  // --- Shared match types ---
  const myMatchTypes = profile.matchTypes.map((m) => m.toLowerCase());
  const sharedTypes = couple.matchTypes.filter((m) =>
    myMatchTypes.includes(m.toLowerCase())
  );

  const matchTypeCopy: Record<string, string> = {
    "double-date": "You're both looking for double dates",
    networking: "You both value social networking",
    friendship: "Genuine friendship is important to both of you",
    social: "You're both up for fun social experiences",
  };

  if (sharedTypes.length > 0) {
    const primary = sharedTypes[0];
    const copy =
      matchTypeCopy[primary] ??
      `You're aligned on ${primary.replace("-", " ")}`;
    insights.push({ icon: "heart", text: copy, highlight: sharedTypes.length > 1 });
    if (sharedTypes.length > 1) {
      const secondary = sharedTypes[1];
      const copy2 =
        matchTypeCopy[secondary] ??
        `You also align on ${secondary.replace("-", " ")}`;
      insights.push({ icon: "heart", text: copy2 });
    }
  }

  // --- Vibe match ---
  const SOCIAL_VIBES = ["social explorers", "laid-back locals", "city newcomers"];
  const ACTIVE_VIBES = ["weekend warriors", "global adventurers"];
  const AMBITIOUS_VIBES = ["power networkers", "culture connoisseurs"];
  const CREATIVE_VIBES = ["creative souls"];

  const myVibe = profile.vibe?.toLowerCase() ?? "";
  const theirVibe = couple.vibe.toLowerCase();

  function vibeCategory(v: string) {
    if (SOCIAL_VIBES.includes(v)) return "social";
    if (ACTIVE_VIBES.includes(v)) return "active";
    if (AMBITIOUS_VIBES.includes(v)) return "ambitious";
    if (CREATIVE_VIBES.includes(v)) return "creative";
    return "other";
  }

  if (myVibe && theirVibe) {
    if (myVibe === theirVibe) {
      insights.push({
        icon: "zap",
        text: `Your vibes are perfectly aligned — you're both "${couple.vibe}"`,
        highlight: true,
      });
    } else if (vibeCategory(myVibe) === vibeCategory(theirVibe)) {
      insights.push({
        icon: "zap",
        text: `Similar energy — your "${profile.vibe}" vibe pairs well with their "${couple.vibe}"`,
      });
    }
  }

  // --- Couple credibility ---
  if (couple.verified && couple.coupleLevel >= 7) {
    insights.push({
      icon: "award",
      text: `Level ${couple.coupleLevel} verified couple — one of South London's most active`,
    });
  } else if (couple.verified) {
    insights.push({
      icon: "check-circle",
      text: "Verified couple — identity confirmed by DuoDate",
    });
  } else if (couple.coupleLevel >= 7) {
    insights.push({
      icon: "award",
      text: `Level ${couple.coupleLevel} couple — seriously experienced on DuoDate`,
    });
  }

  if (couple.streakDays >= 20) {
    insights.push({
      icon: "trending-up",
      text: `They're on a ${couple.streakDays}-day streak — highly active right now`,
    });
  }

  return insights.slice(0, 5);
}
