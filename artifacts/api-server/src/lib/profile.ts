import type { Profile as DbProfile } from "@workspace/db";

const DEFAULT_GRADIENT = ["#6C3BFF", "#4A90E2"];

/**
 * Maps a DB profile row to the public API Profile shape (Couple-compatible).
 * The public `id` is the owning account id, since likes/passes/follows all
 * target account ids.
 *
 * `includePrivate` is set when serializing the profile back to its owner (e.g.
 * `/me`), so owner-only fields like a hidden date budget are returned in full.
 * For public surfaces (discovery feed, matches) it stays false and those fields
 * are redacted.
 */
export function toApiProfile(
  p: DbProfile,
  includePrivate = false,
  foundingMember = false,
) {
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
          location: p.businessLocation ?? null,
          // Owner-only: companies-house style registration numbers are
          // collected at onboarding but never shown publicly.
          registrationNumber: includePrivate
            ? (p.businessRegistrationNumber ?? null)
            : null,
          email: includePrivate ? (p.businessEmail ?? null) : null,
          phone: p.businessPhone ?? null,
          links: (p.businessLinks as { type: string; url: string }[]) ?? [],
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
    dateBudget: includePrivate || p.showDateBudget ? (p.dateBudget ?? null) : null,
    showDateBudget: p.showDateBudget ?? false,
    relationshipStatus: p.relationshipStatus ?? null,
    togetherSince: p.togetherSince ?? null,
    kids: p.kids ?? null,
    faith: p.faith ?? null,
    duoAnswers: p.duoAnswers ?? [],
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
    storyCovers: p.storyCovers ?? [],
    verified: p.verified,
    foundingMember,
    coupleLevel: p.coupleLevel,
    streakDays: 0,
    business,
  };
}
