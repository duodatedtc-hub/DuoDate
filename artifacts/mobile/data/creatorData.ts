/**
 * DuoDate Creator Badge — shared content categories and guidelines.
 *
 * The Creator Badge is a free, application-based verification for Couples, Duos
 * and Groups who make public content on DuoDate. Advanced creator tools are
 * gated behind DuoDate Premium; verification itself is always free.
 */

export interface CreatorCategory {
  id: string;
  label: string;
  emoji: string;
}

export const CREATOR_CATEGORIES: CreatorCategory[] = [
  { id: "lifestyle", label: "Lifestyle", emoji: "✨" },
  { id: "travel", label: "Travel", emoji: "✈️" },
  { id: "fitness", label: "Fitness", emoji: "💪" },
  { id: "food", label: "Food", emoji: "🍽️" },
  { id: "business", label: "Business", emoji: "💼" },
  { id: "education", label: "Education", emoji: "🎓" },
  { id: "comedy", label: "Comedy", emoji: "😂" },
  { id: "entertainment", label: "Entertainment", emoji: "🎭" },
  { id: "family", label: "Family", emoji: "👨‍👩‍👧" },
  { id: "relationships", label: "Relationships", emoji: "💞" },
  { id: "community", label: "Community", emoji: "🤝" },
  { id: "wellness", label: "Wellness", emoji: "🧘" },
];

export function creatorCategoryLabel(id: string): string {
  return CREATOR_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

/** Free features every verified Creator receives. */
export const CREATOR_FEATURES: string[] = [
  "Creator Badge on your profile & public content",
  "Public creator profile",
  "Creator category labels",
  "Eligibility for future Creator recommendations",
  "Access to future creator campaigns & partnerships",
];

/** Advanced tools included with DuoDate Premium. */
export const CREATOR_PREMIUM_FEATURES: string[] = [
  "Advanced analytics & audience insights",
  "Content performance metrics",
  "Priority placement in Discover",
  "Creator growth tools",
  "Featured Creator opportunities",
  "Future monetisation features",
  "Early access to new creator tools",
  "Extra creator profile customisation",
];

/** Short summary of the DuoDate Creator Guidelines shown on the apply screen. */
export const CREATOR_GUIDELINES: string[] = [
  "Share authentic, original content that you have the rights to post.",
  "Keep content respectful, safe and in line with DuoDate's premium, social tone.",
  "No hateful, explicit or misleading content — DuoDate is not a hookup platform.",
  "Be transparent about paid partnerships and sponsored content.",
  "Any breach of these guidelines may result in your Creator status being removed.",
];
