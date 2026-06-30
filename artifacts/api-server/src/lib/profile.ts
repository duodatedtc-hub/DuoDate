import type { Profile as DbProfile } from "@workspace/db";

const DEFAULT_GRADIENT = ["#6C3BFF", "#4A90E2"];

/**
 * Maps a DB profile row to the public API Profile shape (Couple-compatible).
 * The public `id` is the owning account id, since likes/passes/follows all
 * target account ids.
 */
export function toApiProfile(p: DbProfile) {
  const ages = [p.age1, p.age2].filter(
    (a): a is number => typeof a === "number",
  );

  const business =
    p.accountType === "business" && p.businessName
      ? {
          name: p.businessName,
          description: p.businessDescription ?? "",
          industry: p.businessIndustry ?? "",
          website: p.businessWebsite ?? null,
          logo: p.businessLogo ?? null,
          verified: p.verified,
        }
      : null;

  return {
    id: p.accountId,
    accountType: p.accountType,
    names: [p.name1, p.name2],
    ages,
    accountName: p.accountName ?? null,
    groupMembers: p.groupMembers ?? [],
    bio: p.about ?? "",
    about: p.about ?? null,
    interests: p.interests ?? [],
    vibe: p.vibe ?? "",
    matchTypes: p.matchTypes ?? [],
    matchingInterests: p.matchingInterests ?? [],
    availability: p.availability ?? [],
    careers: p.careers ?? [],
    location: p.location ?? "",
    distance: "",
    lat: p.lat ?? null,
    lng: p.lng ?? null,
    photoUrl: p.profilePhoto ?? null,
    coverPhoto: p.coverPhoto ?? null,
    gradientColors:
      p.gradientColors && p.gradientColors.length > 0
        ? p.gradientColors
        : DEFAULT_GRADIENT,
    verified: p.verified,
    coupleLevel: p.coupleLevel,
    streakDays: 0,
    business,
  };
}
