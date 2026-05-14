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

/** Badge colour tier based on score */
export function compatTier(score: number): "high" | "mid" | "low" {
  if (score >= 88) return "high";
  if (score >= 74) return "mid";
  return "low";
}
