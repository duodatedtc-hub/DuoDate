// ── DuoDate Business Hub — mock data ───────────────────────────────────
// Frontend-only mock for the verified business networking space.

export type BusinessPostType =
  | "update"
  | "product"
  | "service"
  | "offer"
  | "collab"
  | "story";

export interface BusinessCard {
  id: string;
  /** Links a business to the duo's main DuoDate (couple) profile. */
  coupleId?: string;
  name: string;
  owners: string;
  industry: string;
  location: string;
  description: string;
  website?: string;
  gradient: [string, string];
  logoEmoji: string;
  rating: number;
  reviews: number;
  verified: boolean;
}

export interface BusinessPost {
  id: string;
  businessId: string;
  type: BusinessPostType;
  title: string;
  body: string;
  image?: string;
  gradient: [string, string];
  timestamp: string;
  likes: number;
  comments: number;
  /** When true, this ad is also featured in its own section near the top of the owner's profile. */
  onProfile?: boolean;
}

export interface BusinessComment {
  id: string;
  text: string;
  timestamp: string;
}

export const BUSINESS_INDUSTRIES: string[] = [
  "Hospitality",
  "Food & Drink",
  "Health & Wellness",
  "Beauty",
  "Fashion",
  "Technology",
  "Events",
  "Marketing",
  "Property",
  "Finance",
  "Education",
  "Creative",
  "Fitness",
  "Travel",
  "Other",
];

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

export const MOCK_BUSINESSES: BusinessCard[] = [
  {
    id: "b1",
    coupleId: "c1",
    name: "Clapham Coffee Co.",
    owners: "Marcus & Sofia",
    industry: "Food & Drink",
    location: "Clapham, SW4",
    description:
      "Independent speciality coffee roastery run by a couple. Beans sourced direct from farmers, roasted in South London.",
    website: "claphamcoffee.co",
    gradient: ["#6C3BFF", "#4A90E2"],
    logoEmoji: "☕",
    rating: 4.9,
    reviews: 218,
    verified: true,
  },
  {
    id: "b2",
    coupleId: "c2",
    name: "Bloom & Co Events",
    owners: "Priya & James",
    industry: "Events",
    location: "Brixton, SW9",
    description:
      "Boutique event styling and floristry for weddings, launches and intimate gatherings across London.",
    website: "bloomandco.events",
    gradient: ["#FF8C42", "#FF5E8A"],
    logoEmoji: "🌸",
    rating: 4.8,
    reviews: 96,
    verified: true,
  },
  {
    id: "b3",
    coupleId: "c3",
    name: "Northside Studio",
    owners: "Aisha & Tom",
    industry: "Creative",
    location: "Peckham, SE15",
    description:
      "Brand and product photography studio. We help small businesses tell their story through striking visuals.",
    website: "northside.studio",
    gradient: ["#4A90E2", "#36D1A0"],
    logoEmoji: "📷",
    rating: 5.0,
    reviews: 54,
    verified: true,
  },
  {
    id: "b4",
    coupleId: "c4",
    name: "Wellness Duo",
    owners: "Oliver & Amara",
    industry: "Health & Wellness",
    location: "Wimbledon, SW19",
    description:
      "Couples wellness coaching, sound baths and breathwork sessions. Reconnect, recharge, realign.",
    website: "wellnessduo.uk",
    gradient: ["#9B6BFF", "#6C3BFF"],
    logoEmoji: "🧘",
    rating: 4.7,
    reviews: 132,
    verified: true,
  },
];

export const MOCK_BUSINESS_POSTS: BusinessPost[] = [
  {
    id: "bp1",
    businessId: "b1",
    type: "offer",
    title: "Double-date discount ☕",
    body: "Bring another duo this weekend and get 2-for-1 on all flat whites. Show your DuoDate profile at the till.",
    gradient: ["#6C3BFF", "#4A90E2"],
    timestamp: hoursAgo(3),
    likes: 64,
    comments: 12,
  },
  {
    id: "bp2",
    businessId: "b3",
    type: "service",
    title: "Brand shoots for duos",
    body: "Launching couple-founder brand packages — 2 hours, 40 edited images, same-week turnaround. Limited September slots.",
    gradient: ["#4A90E2", "#36D1A0"],
    timestamp: hoursAgo(9),
    likes: 41,
    comments: 7,
  },
  {
    id: "bp3",
    businessId: "b2",
    type: "collab",
    title: "Looking to collaborate 🌸",
    body: "We're styling a winter launch event and would love to partner with a local coffee or dessert duo. DM to chat!",
    gradient: ["#FF8C42", "#FF5E8A"],
    timestamp: hoursAgo(26),
    likes: 88,
    comments: 19,
  },
  {
    id: "bp4",
    businessId: "b4",
    type: "story",
    title: "From side-hustle to studio",
    body: "Two years ago we ran sessions from our living room. This month we opened our Wimbledon space. Grateful for this community 💜",
    gradient: ["#9B6BFF", "#6C3BFF"],
    timestamp: hoursAgo(50),
    likes: 153,
    comments: 34,
  },
];

export function getBusiness(id: string): BusinessCard | undefined {
  return MOCK_BUSINESSES.find((b) => b.id === id);
}

export const POST_TYPE_LABEL: Record<BusinessPostType, string> = {
  update: "Update",
  product: "Product",
  service: "Service",
  offer: "Offer",
  collab: "Collaboration",
  story: "Success Story",
};
