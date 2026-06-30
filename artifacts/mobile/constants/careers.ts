// Career / profession options — selectable by ALL account types
// (couples, friends, groups and businesses). Multi-select; stored verbatim
// on the profile so displays need no extra formatting.

export const CAREERS: string[] = [
  "Accounting & Finance",
  "Architecture",
  "Arts & Design",
  "Beauty & Cosmetics",
  "Business & Management",
  "Construction & Trades",
  "Consulting",
  "Customer Service",
  "Education & Teaching",
  "Engineering",
  "Entrepreneur / Founder",
  "Events & Hospitality",
  "Fashion",
  "Film, TV & Media",
  "Fitness & Sport",
  "Food & Drink",
  "Government & Public Sector",
  "Healthcare & Medicine",
  "Human Resources",
  "Law & Legal",
  "Marketing & Advertising",
  "Music & Performing Arts",
  "Nonprofit & Charity",
  "Photography",
  "Product & Project Management",
  "Property & Real Estate",
  "Recruitment",
  "Retail",
  "Sales",
  "Science & Research",
  "Social Care",
  "Software & Technology",
  "Travel & Tourism",
  "Wellness & Coaching",
  "Writing & Journalism",
];

// Sentinel options appended after the preset list. "Other" reveals a free-text
// box; "Prefer not to say" stores nothing for that person.
export const CAREER_OTHER = "Other";
export const CAREER_PREFER_NOT = "Prefer not to say";
export const CAREER_OTHER_MAX = 30;
