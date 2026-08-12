// ── DuoDate Business Hub — mock data ───────────────────────────────────
// Frontend-only mock for the verified business networking space.

export type BusinessPostType =
  | "update"
  | "product"
  | "service"
  | "offer"
  | "collab"
  | "swap"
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

export interface BusinessPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface BusinessProductShowcase {
  name: string;
  price?: string;
  url?: string;
}

export interface BusinessPost {
  id: string;
  businessId: string;
  type: BusinessPostType;
  title: string;
  body: string;
  image?: string;
  /** Optional video URI (mutually exclusive with a static image banner). */
  video?: string;
  /** Full ordered media list (photos/videos). Falls back to image/video for legacy posts. */
  mediaItems?: { uri: string; kind: "image" | "video"; width?: number; height?: number }[];
  gradient: [string, string];
  timestamp: string;
  likes: number;
  comments: number;
  shares?: number;
  /** Product showcase variant — a named product with optional price + link. */
  product?: BusinessProductShowcase;
  /** Poll variant — voters pick one option; counts are display + in-app votes. */
  poll?: BusinessPollOption[];
  /** Offer variant — a promotional code + human-readable validity (DuoDate Deals). */
  offer?: { code?: string; validUntil?: string };
  /** Collaboration variant — what the business is looking for (Marketplace). */
  collab?: { lookingFor: string; budget?: string; collabType?: string };
  /** Service swap variant — barter: a service offered in exchange for another. */
  swap?: { offering: string; seeking: string; terms?: string };
  /** When true, this ad is also featured in its own section near the top of the owner's profile. */
  onProfile?: boolean;
}

// ── Collaboration Marketplace ──────────────────────────────────────────
export type CollabType =
  | "Photographer"
  | "Venue partnership"
  | "Cross-promotion"
  | "Supplier"
  | "Event collab"
  | "Content creator"
  | "Other";

export const COLLAB_TYPES: CollabType[] = [
  "Photographer",
  "Venue partnership",
  "Cross-promotion",
  "Supplier",
  "Event collab",
  "Content creator",
  "Other",
];

export interface CollabOpportunity {
  id: string;
  businessId: string;
  title: string;
  description: string;
  collabType: CollabType;
  industry: string;
  location: string;
  budget?: string;
  timestamp: string;
  /** Seeded display count of duos who already expressed interest. */
  interested: number;
}

// ── DuoDate Deals ──────────────────────────────────────────────────────
export interface BusinessDeal {
  id: string;
  businessId: string;
  title: string;
  description: string;
  code?: string;
  /** ISO timestamp; deals past this point drop off the active list. */
  expiresAt: string;
  timestamp: string;
  /** Seeded display count of duos who already claimed the deal. */
  claimed: number;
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
    gradient: ["#4C29B3", "#34659E"],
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
    gradient: ["#B3622E", "#FF5E8A"],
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
    gradient: ["#34659E", "#36D1A0"],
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
    gradient: ["#9B6BFF", "#4C29B3"],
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
    gradient: ["#4C29B3", "#34659E"],
    timestamp: hoursAgo(3),
    likes: 64,
    comments: 12,
    offer: { code: "DUODATE241", validUntil: "Ends Sunday" },
  },
  {
    id: "bp2",
    businessId: "b3",
    type: "service",
    title: "Brand shoots for duos",
    body: "Launching couple-founder brand packages — 2 hours, 40 edited images, same-week turnaround. Limited September slots.",
    gradient: ["#34659E", "#36D1A0"],
    timestamp: hoursAgo(9),
    likes: 41,
    comments: 7,
    product: { name: "Couple-founder brand package", price: "From £450", url: "northside.studio/duos" },
  },
  {
    id: "bp3",
    businessId: "b2",
    type: "collab",
    title: "Looking to collaborate 🌸",
    body: "We're styling a winter launch event and would love to partner with a local coffee or dessert duo. DM to chat!",
    gradient: ["#B3622E", "#FF5E8A"],
    timestamp: hoursAgo(26),
    likes: 88,
    comments: 19,
    collab: { lookingFor: "A coffee or dessert duo", budget: "Revenue share", collabType: "Cross-promotion" },
  },
  {
    id: "bp4",
    businessId: "b4",
    type: "story",
    title: "From side-hustle to studio",
    body: "Two years ago we ran sessions from our living room. This month we opened our Wimbledon space. Grateful for this community 💜",
    gradient: ["#9B6BFF", "#4C29B3"],
    timestamp: hoursAgo(50),
    likes: 153,
    comments: 34,
  },
];

// A product showcase + a poll seeded into the feed so every variant renders.
MOCK_BUSINESS_POSTS.push(
  {
    id: "bp5",
    businessId: "b3",
    type: "product",
    title: "New: the Founder Brand Kit",
    body: "A done-for-you visual identity bundle for couple-run businesses — logo refresh, 20 social templates and a mini brand guide.",
    gradient: ["#34659E", "#36D1A0"],
    timestamp: hoursAgo(15),
    likes: 37,
    comments: 5,
    shares: 4,
    product: { name: "Founder Brand Kit", price: "£480", url: "northside.studio/brand-kit" },
  },
  {
    id: "bp6",
    businessId: "b2",
    type: "update",
    title: "Help us pick our winter pop-up theme 🌿",
    body: "We're planning a seasonal styling pop-up for duos and want your vote on the direction.",
    gradient: ["#B3622E", "#FF5E8A"],
    timestamp: hoursAgo(20),
    likes: 52,
    comments: 9,
    shares: 6,
    poll: [
      { id: "o1", label: "Nordic minimal", votes: 48 },
      { id: "o2", label: "Botanical glasshouse", votes: 71 },
      { id: "o3", label: "Candlelit supper club", votes: 39 },
    ],
  },
  {
    id: "bp7",
    businessId: "b3",
    type: "swap",
    title: "Photos for social content 🔁",
    body: "Barter idea for a fellow duo — we'll shoot your brand, you keep our socials looking sharp. Fair trade, no invoices.",
    gradient: ["#34659E", "#36D1A0"],
    timestamp: hoursAgo(12),
    likes: 29,
    comments: 6,
    shares: 3,
    swap: {
      offering: "A 2hr brand photo session + 25 edits",
      seeking: "One month of social content & scheduling",
      terms: "Flexible timing, South London",
    },
  },
);

export const MOCK_COLLABS: CollabOpportunity[] = [
  {
    id: "co1",
    businessId: "b2",
    title: "Looking for a photographer for a winter launch",
    description:
      "Styling a botanical winter launch event in January and need a duo photographer to capture the evening — stills + a few reels.",
    collabType: "Photographer",
    industry: "Events",
    location: "Brixton, SW9",
    budget: "£300–500",
    timestamp: hoursAgo(5),
    interested: 7,
  },
  {
    id: "co2",
    businessId: "b1",
    title: "Coffee + dessert venue partnership",
    description:
      "Want to partner with a dessert or bakery duo to run a weekend 'sweet & flat white' pairing in our Clapham space.",
    collabType: "Venue partnership",
    industry: "Food & Drink",
    location: "Clapham, SW4",
    budget: "Revenue share",
    timestamp: hoursAgo(28),
    interested: 12,
  },
  {
    id: "co3",
    businessId: "b4",
    title: "Cross-promo: wellness x events",
    description:
      "Seeking an events or hospitality duo to co-host a 'reset & celebrate' new year experience. We bring the breathwork, you bring the space.",
    collabType: "Cross-promotion",
    industry: "Health & Wellness",
    location: "Wimbledon, SW19",
    timestamp: hoursAgo(40),
    interested: 4,
  },
  {
    id: "co4",
    businessId: "b3",
    title: "Content creator for behind-the-scenes reels",
    description:
      "Building a series of founder-story reels for South London couple businesses. Looking for a creator duo to collaborate with monthly.",
    collabType: "Content creator",
    industry: "Creative",
    location: "Peckham, SE15",
    budget: "£150/reel",
    timestamp: hoursAgo(60),
    interested: 9,
  },
];

const daysFromNow = (d: number) => new Date(Date.now() + d * 24 * 3600 * 1000).toISOString();

export const MOCK_DEALS: BusinessDeal[] = [
  {
    id: "d1",
    businessId: "b1",
    title: "2-for-1 flat whites",
    description: "Bring another duo any weekday before noon and the second round of flat whites is on us.",
    code: "DUODATE241",
    expiresAt: daysFromNow(12),
    timestamp: hoursAgo(6),
    claimed: 38,
  },
  {
    id: "d2",
    businessId: "b3",
    title: "20% off your first brand shoot",
    description: "New couple-founder clients get 20% off a 2-hour brand photography session booked this season.",
    code: "FOUNDER20",
    expiresAt: daysFromNow(25),
    timestamp: hoursAgo(18),
    claimed: 16,
  },
  {
    id: "d3",
    businessId: "b4",
    title: "Free intro sound bath for two",
    description: "First-time duos can join a 30-minute intro sound bath on the house — no strings, just a reset.",
    expiresAt: daysFromNow(8),
    timestamp: hoursAgo(30),
    claimed: 24,
  },
  {
    id: "d4",
    businessId: "b2",
    title: "£50 off event styling consults",
    description: "Book a winter event styling consultation and take £50 off when you mention DuoDate.",
    code: "BLOOM50",
    expiresAt: daysFromNow(20),
    timestamp: hoursAgo(44),
    claimed: 11,
  },
];

export function getBusiness(id: string): BusinessCard | undefined {
  return MOCK_BUSINESSES.find((b) => b.id === id);
}

/** Matching candidate pool — every mock business except the viewer's own. */
export function matchingCandidates(): BusinessCard[] {
  return MOCK_BUSINESSES.filter((b) => b.id !== "me");
}

// ── Ask the Community ──────────────────────────────────────────────────
// A peer-to-peer Q&A board where entrepreneurs ask questions, converse and
// help each other. Answers are embedded on each question so a question and
// its thread persist together.
export interface BizCommunityAnswer {
  id: string;
  authorId: string;
  authorName: string;
  authorEmoji?: string;
  body: string;
  timestamp: string;
  upvotes: number;
}

export interface BizCommunityQuestion {
  id: string;
  authorId: string;
  authorName: string;
  authorEmoji?: string;
  industry?: string;
  topic: BizCommunityTopic;
  title: string;
  body: string;
  timestamp: string;
  upvotes: number;
  answers: BizCommunityAnswer[];
  /** When true the question is also published to the main community Feed. */
  sharedToFeed?: boolean;
}

export type BizCommunityTopic =
  | "Marketing"
  | "Funding"
  | "Operations"
  | "Legal & Tax"
  | "Hiring"
  | "Product"
  | "Growth"
  | "General";

export const BIZ_COMMUNITY_TOPICS: BizCommunityTopic[] = [
  "Marketing",
  "Funding",
  "Operations",
  "Legal & Tax",
  "Hiring",
  "Product",
  "Growth",
  "General",
];

export const BIZ_COMMUNITY_TOPIC_FILTERS = ["All", ...BIZ_COMMUNITY_TOPICS] as const;

export const MOCK_BIZ_COMMUNITY_QUESTIONS: BizCommunityQuestion[] = [
  {
    id: "cq1",
    authorId: "b1",
    authorName: "Maya & Theo",
    authorEmoji: "🌿",
    industry: "Health & Wellness",
    topic: "Marketing",
    title: "Best way to get our first 100 local customers?",
    body: "We just opened a wellness studio in Clapham. Word of mouth is slow — what actually worked for you when starting out in South London?",
    timestamp: hoursAgo(3),
    upvotes: 14,
    answers: [
      {
        id: "ca1",
        authorId: "b2",
        authorName: "Sofia & Dan",
        authorEmoji: "☕",
        body: "Partner with 2–3 nearby businesses and cross-promote. We swapped flyers with a café next door and it filled our first month.",
        timestamp: hoursAgo(2),
        upvotes: 9,
      },
      {
        id: "ca2",
        authorId: "b3",
        authorName: "Priya & Ben",
        authorEmoji: "💐",
        body: "Run a launch event and post it in the local Facebook & Nextdoor groups. Free class → email signups → convert later.",
        timestamp: hoursAgo(1),
        upvotes: 5,
      },
    ],
  },
  {
    id: "cq2",
    authorId: "b2",
    authorName: "Sofia & Dan",
    authorEmoji: "☕",
    industry: "Food & Drink",
    topic: "Funding",
    title: "Grants for small hospitality businesses in London?",
    body: "Looking to fit out a second site. Has anyone had luck with local council grants or startup loans recently?",
    timestamp: hoursAgo(9),
    upvotes: 21,
    answers: [
      {
        id: "ca3",
        authorId: "b4",
        authorName: "Aisha & Tom",
        authorEmoji: "🎨",
        body: "The Start Up Loans Company (govt-backed) was straightforward for us — up to £25k at 6% and you get a mentor. Worth a look.",
        timestamp: hoursAgo(7),
        upvotes: 12,
      },
    ],
  },
  {
    id: "cq3",
    authorId: "b3",
    authorName: "Priya & Ben",
    authorEmoji: "💐",
    industry: "Events",
    topic: "Operations",
    title: "What tools do you use to manage bookings + payments?",
    body: "Currently juggling spreadsheets and DMs. Would love recommendations that won't break the bank.",
    timestamp: hoursAgo(26),
    upvotes: 8,
    answers: [],
  },
];

export const COLLAB_TYPE_FILTERS = ["All", ...COLLAB_TYPES] as const;

export const POST_TYPE_LABEL: Record<BusinessPostType, string> = {
  update: "Update",
  product: "Product",
  service: "Service",
  offer: "Offer",
  collab: "Collaboration",
  swap: "Service Swap",
  story: "Success Story",
};

/** Picker metadata for the "Create a post" type selector. `icon` is a Feather glyph name. */
export const POST_TYPE_META: Record<BusinessPostType, { label: string; icon: string; hint: string }> = {
  update: { label: "Update", icon: "edit-3", hint: "Share news, or add a quick poll" },
  product: { label: "Product", icon: "shopping-bag", hint: "Showcase an item with price & link" },
  service: { label: "Service", icon: "briefcase", hint: "Promote a bookable service" },
  offer: { label: "Offer", icon: "tag", hint: "A deal with a code & expiry" },
  collab: { label: "Collab", icon: "git-merge", hint: "Find a partner duo to work with" },
  swap: { label: "Swap", icon: "repeat", hint: "Trade a service for another (barter)" },
  story: { label: "Story", icon: "book-open", hint: "Tell your founder story" },
};
