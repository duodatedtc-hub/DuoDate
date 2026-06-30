// ── DuoDate Business Hub — mock data ───────────────────────────────────
// Frontend-only mock for the verified business networking space.

export type BusinessPostType =
  | "update"
  | "product"
  | "service"
  | "offer"
  | "collab"
  | "story"
  | "poll";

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

export interface BusinessPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface BusinessPost {
  id: string;
  businessId: string;
  type: BusinessPostType;
  title: string;
  body: string;
  image?: string;
  /** Whether `image` is a still photo or a video clip. Defaults to image. */
  mediaKind?: "image" | "video";
  /** Product showcase price tag, e.g. "£24". */
  price?: string;
  /** Poll choices — present only on `poll` posts. */
  poll?: BusinessPollOption[];
  gradient: [string, string];
  timestamp: string;
  likes: number;
  comments: number;
  /** Running share count (seeded for mock posts). */
  shares?: number;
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
  poll: "Poll",
};

// ── Collaboration Marketplace ──────────────────────────────────────────
export const COLLAB_TYPES: string[] = [
  "Brand collaboration",
  "Joint event",
  "Cross-promotion",
  "Supplier / Wholesale",
  "Photographer / Content",
  "Marketing / PR",
  "Venue partnership",
  "Pop-up / Market stall",
  "Other",
];

export interface Collab {
  id: string;
  /** "me" for the signed-in business, otherwise a MOCK_BUSINESSES id. */
  businessId: string;
  title: string;
  description: string;
  collabType: string;
  industry: string;
  location: string;
  timestamp: string;
  /** Seeded interest count (the user's own interest is tracked separately). */
  interested: number;
}

export const MOCK_COLLABS: Collab[] = [
  {
    id: "co1",
    businessId: "b2",
    title: "Coffee or dessert duo for winter launch",
    description:
      "Styling an intimate winter launch event in January and looking to partner with a local coffee or dessert duo to cater 40 guests. Cross-promo to both audiences.",
    collabType: "Joint event",
    industry: "Events",
    location: "Brixton, SW9",
    timestamp: hoursAgo(5),
    interested: 12,
  },
  {
    id: "co2",
    businessId: "b3",
    title: "Brand shoot trade for wellness duo",
    description:
      "Offering a half-day brand photography session in exchange for a couples wellness package. Great for building both portfolios.",
    collabType: "Cross-promotion",
    industry: "Creative",
    location: "Peckham, SE15",
    timestamp: hoursAgo(20),
    interested: 7,
  },
  {
    id: "co3",
    businessId: "b1",
    title: "Wholesale beans for South London cafés",
    description:
      "We roast weekly and have capacity for two more wholesale partners. Ideal for cafés, restaurants or studios wanting speciality beans.",
    collabType: "Supplier / Wholesale",
    industry: "Food & Drink",
    location: "Clapham, SW4",
    timestamp: hoursAgo(34),
    interested: 18,
  },
  {
    id: "co4",
    businessId: "b4",
    title: "Sound bath + supper club pop-up",
    description:
      "Planning a monthly wellness supper club and seeking a chef duo and an intimate venue. Let's build something restorative together.",
    collabType: "Pop-up / Market stall",
    industry: "Health & Wellness",
    location: "Wimbledon, SW19",
    timestamp: hoursAgo(52),
    interested: 9,
  },
];

export function getCollab(id: string): Collab | undefined {
  return MOCK_COLLABS.find((c) => c.id === id);
}

// ── DuoDate Deals ──────────────────────────────────────────────────────
const daysFromNow = (d: number) =>
  new Date(Date.now() + d * 24 * 3600 * 1000).toISOString();

export interface Deal {
  id: string;
  /** "me" for the signed-in business, otherwise a MOCK_BUSINESSES id. */
  businessId: string;
  title: string;
  description: string;
  /** Headline saving, e.g. "2-for-1" or "20% off". */
  discount: string;
  /** Optional redemption code shown to members. */
  code?: string;
  /** ISO date the offer expires. */
  expiresAt: string;
  timestamp: string;
}

export const MOCK_DEALS: Deal[] = [
  {
    id: "d1",
    businessId: "b1",
    title: "2-for-1 flat whites for duos",
    description:
      "Bring another couple this weekend and enjoy two-for-one on all flat whites. Show your DuoDate profile at the till.",
    discount: "2-for-1",
    code: "DUODATE2",
    expiresAt: daysFromNow(6),
    timestamp: hoursAgo(4),
  },
  {
    id: "d2",
    businessId: "b4",
    title: "20% off couples sound baths",
    description:
      "Reconnect midweek — 20% off any couples sound bath or breathwork session booked through DuoDate.",
    discount: "20% off",
    code: "RESET20",
    expiresAt: daysFromNow(14),
    timestamp: hoursAgo(28),
  },
  {
    id: "d3",
    businessId: "b3",
    title: "Free extra edits on brand shoots",
    description:
      "Book a couple-founder brand shoot this month and receive 10 extra edited images, on the house.",
    discount: "Bonus edits",
    expiresAt: daysFromNow(21),
    timestamp: hoursAgo(46),
  },
];

export function getDeal(id: string): Deal | undefined {
  return MOCK_DEALS.find((d) => d.id === id);
}
