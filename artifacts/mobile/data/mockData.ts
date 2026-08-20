import type { BusinessLink } from "@/constants/businessLinks";

export interface FeedMedia {
  key: string;
  kind: "image" | "video";
}

export interface Couple {
  id: string;
  names: [string, string];
  ages: [number, number];
  location: string;
  distance: string;
  bio: string;
  interests: string[];
  vibe: string;
  verified: boolean;
  /** Server-authoritative founder claim. Never inferred from client-editable profile fields. */
  foundingMember?: boolean;
  coupleLevel: number;
  gradientColors: [string, string];
  matchTypes: Array<"social" | "double-date" | "friendship" | "networking">;
  streakDays: number;
  lat: number;
  lng: number;
  photoUrl?: string;
  /** Up to 2 Live Story cover images (picked from profile posts) shown as the
   *  two circles of the duo story icon others see. [left, right], image URIs. */
  storyCovers?: string[];
  /** Multiple media (photos + video clips) shown story-style in the Discover feed. */
  media?: FeedMedia[];
  /** Optional shared handle/name for the duo or group (e.g. "The Brixton Two"). */
  duoName?: string;
  accountType?: "couple" | "friends" | "group" | "business";
  careers?: string[];
  dateBudget?: string;
  relationshipStatus?: string;
  togetherSince?: string;
  kids?: string;
  faith?: string;
  duoAnswers?: string[];
  /** Group accounts: names of all members shown to visitors. */
  groupMembers?: string[];
  /** Interests this duo specifically hopes to share with matches. */
  matchingInterests?: string[];
  /** Weekly availability slots (e.g. "Sunday Brunch") shown to visitors. */
  availability?: string[];
  /** Business accounts: public details + external links (registration number is never shown). */
  business?: { name?: string; industry?: string; description?: string; links?: BusinessLink[]; logo?: string; email?: string; phone?: string };
  /** Verified Creator: shows the Creator Badge + category labels on the public profile. */
  creator?: { categories: string[]; description?: string; links?: BusinessLink[] };
}

export interface Experience {
  id: string;
  name: string;
  venue: string;
  category: "bar" | "restaurant" | "games" | "bowling" | "outdoor" | "networking";
  price: number;
  rating: number;
  reviews: number;
  distance: string;
  imageAsset: string | null;
  available: boolean;
  duration: string;
  location: string;
}

/**
 * A snapshot of any DuoDate content shared into a conversation (feed posts,
 * photos, videos, recommendations, creator content, business posts, memories…).
 * Rendered as an interactive preview card inside chat bubbles.
 */
export interface SharedContentPreview {
  contentType:
    | "post"
    | "photo"
    | "video"
    | "recommendation"
    | "creator"
    | "business"
    | "memory"
     | "travel"
    | "community";
  /** Original content id, when one exists. */
  refId?: string;
  title: string;
  subtitle?: string;
  /** Resolved image URI for the thumbnail (already resolved from assets). */
  imageUri?: string;
  mediaKind?: "image" | "video";
  /** In-app route to open the original content, when one exists. */
  route?: string;
  /** Credit line, e.g. the duo or business that created the content. */
  creator?: string;
}

export interface MessageItem {
  id: string;
  text: string;
  senderId: "me" | string;
  timestamp: string;
  /** Business messaging upgrade — structured business attachments. */
  kind?: "collab-request" | "product-share" | "product-request" | "shared-content";
  meta?: {
    collabType?: string;
    productName?: string;
    price?: string;
    url?: string;
    /** Present when kind === "shared-content". */
    shared?: SharedContentPreview;
  };
  /** Emoji reactions on this message (any member can react). */
  reactions?: string[];
  /** Server read receipt — true once the recipient opened the chat. */
  read?: boolean;
  /**
   * Delivery state for server-backed sends. "pending" until the server
   * confirms, "failed" after a definitive rejection or exhausted retries.
   * Absent on mock/local messages and confirmed server messages.
   */
  status?: "pending" | "failed";
}

export const MOCK_COUPLES: Couple[] = [
  {
    id: "c1",
    names: ["Marcus", "Sofia"],
    ages: [29, 27],
    location: "Brixton, London",
    distance: "1.2 mi",
    bio: "We love exploring hidden gems and trying new restaurants. Always up for a games night or rooftop adventures. Moved to South London 2 years ago and still discovering amazing places.",
    interests: ["Food", "Travel", "Board Games", "Photography", "Wine"],
    careers: ["Architecture", "Marketing"],
    vibe: "Social Explorers",
    verified: true,
    coupleLevel: 5,
    gradientColors: ["#4C29B3", "#34659E"],
    matchTypes: ["social", "double-date", "friendship"],
    streakDays: 14,
    accountType: "couple",
    relationshipStatus: "Engaged",
    togetherSince: "2019-05",
    kids: "Hoping someday",
    faith: "Non-religious",
    lat: 51.4613,
    lng: -0.1156,
    photoUrl: "couple_1",
    duoName: "The Brixton Two",
    media: [
      { key: "couple_1", kind: "image" },
      { key: "clip_1", kind: "video" },
      { key: "venue_1", kind: "image" },
    ],
  },
  {
    id: "c2",
    names: ["Priya", "James"],
    ages: [31, 33],
    location: "Clapham, London",
    distance: "0.8 mi",
    bio: "Entrepreneurs who love fitness, brunch, and meeting ambitious people. We host monthly networking dinners and are always looking for our next adventure.",
    interests: ["Fitness", "Brunch", "Business", "Yoga", "Tech"],
    careers: ["Entrepreneurship", "Technology"],
    vibe: "Power Networkers",
    verified: true,
    coupleLevel: 8,
    gradientColors: ["#B3622E", "#FFB347"],
    matchTypes: ["networking", "social"],
    streakDays: 42,
    accountType: "business",
    lat: 51.4617,
    lng: -0.1381,
    photoUrl: "couple_2",
    duoName: "Clapham Collective",
    media: [
      { key: "couple_2", kind: "image" },
      { key: "venue_2", kind: "image" },
      { key: "clip_2", kind: "video" },
    ],
    business: {
      links: [
        { type: "website", url: "claphamcollective.co.uk" },
        { type: "instagram", url: "instagram.com/claphamcollective" },
        { type: "linkedin", url: "linkedin.com/company/clapham-collective" },
        { type: "etsy", url: "etsy.com/shop/claphamcollective" },
      ],
    },
  },
  {
    id: "c3",
    names: ["Aisha", "Tom"],
    ages: [26, 28],
    location: "Peckham, London",
    distance: "2.1 mi",
    bio: "Creative couple — she's a designer, he's a musician. We're into art galleries, live music, and finding the best hidden bars in South London.",
    interests: ["Art", "Music", "Cocktails", "Design", "Culture"],
    careers: ["Design", "Music"],
    vibe: "Creative Souls",
    verified: false,
    coupleLevel: 3,
    gradientColors: ["#FF6B6B", "#FFA07A"],
    matchTypes: ["social", "double-date"],
    streakDays: 7,
    accountType: "friends",
    relationshipStatus: "Best friends",
    togetherSince: "2017-03",
    faith: "Spiritual",
    lat: 51.4736,
    lng: -0.0695,
    photoUrl: "couple_3",
    media: [
      { key: "couple_3", kind: "image" },
      { key: "venue_3", kind: "image" },
    ],
  },
  {
    id: "c4",
    names: ["Oliver", "Amara"],
    ages: [34, 32],
    location: "Battersea, London",
    distance: "3.4 mi",
    bio: "Foodies and fitness fanatics. We do parkrun on Saturdays then brunch after. Looking for couples who enjoy the finer things without taking themselves too seriously.",
    interests: ["Running", "Brunch", "Cooking", "Cycling", "Markets"],
    careers: ["Finance", "Healthcare"],
    vibe: "Weekend Warriors",
    verified: true,
    coupleLevel: 6,
    gradientColors: ["#2ECC71", "#1ABC9C"],
    matchTypes: ["social", "double-date", "friendship"],
    streakDays: 28,
    accountType: "group",
    lat: 51.4780,
    lng: -0.1612,
    photoUrl: "couple_4",
    duoName: "The Battersea Crew",
    media: [
      { key: "couple_4", kind: "image" },
      { key: "clip_3", kind: "video" },
      { key: "venue_4", kind: "image" },
    ],
  },
  {
    id: "c5",
    names: ["Zara", "Daniel"],
    ages: [27, 29],
    location: "Herne Hill, London",
    distance: "1.8 mi",
    bio: "Travellers at heart, homebody when we need to be. We've been to 30 countries together and love sharing stories over good food and even better drinks.",
    interests: ["Travel", "Hiking", "Street Food", "Photography", "Dogs"],
    careers: ["Photography", "Education"],
    vibe: "Global Adventurers",
    verified: true,
    coupleLevel: 7,
    gradientColors: ["#9B59B6", "#8E44AD"],
    matchTypes: ["social", "friendship"],
    streakDays: 21,
    accountType: "friends",
    relationshipStatus: "Long-time friends",
    togetherSince: "2015-06",
    faith: "Non-religious",
    lat: 51.4516,
    lng: -0.0994,
    photoUrl: "couple_5",
    media: [
      { key: "couple_5", kind: "image" },
      { key: "venue_5", kind: "image" },
    ],
  },
  {
    id: "c6",
    names: ["Sophie", "Kwame"],
    ages: [30, 31],
    location: "Dulwich, London",
    distance: "4.2 mi",
    bio: "Parents of a rescue dog named Biscuit. We love farmers markets, Sunday roasts, and any excuse to find a good pub garden. Down to earth, fun people.",
    interests: ["Dogs", "Pubs", "Cooking", "Markets", "Gardening"],
    careers: ["Hospitality", "Engineering"],
    vibe: "Laid-back Locals",
    verified: false,
    coupleLevel: 4,
    gradientColors: ["#F39C12", "#E67E22"],
    matchTypes: ["social", "double-date", "friendship"],
    streakDays: 9,
    accountType: "group",
    lat: 51.4408,
    lng: -0.0886,
    photoUrl: "couple_1",
    media: [
      { key: "couple_1", kind: "image" },
      { key: "venue_1", kind: "image" },
    ],
  },
  {
    id: "c7",
    names: ["Leila", "Noah"],
    ages: [25, 26],
    location: "Stockwell, London",
    distance: "1.5 mi",
    bio: "Recently moved to London from Manchester. Still figuring out our favourite spots but loving every minute. Looking for couples to explore with!",
    interests: ["Nightlife", "Live Music", "Comedy Shows", "Film", "Coffee"],
    careers: ["Media", "Hospitality"],
    vibe: "City Newcomers",
    verified: false,
    coupleLevel: 2,
    gradientColors: ["#3498DB", "#2980B9"],
    matchTypes: ["social", "friendship"],
    streakDays: 3,
    accountType: "couple",
    relationshipStatus: "Dating",
    togetherSince: "2022-08",
    kids: "Not yet",
    lat: 51.4723,
    lng: -0.1245,
    photoUrl: "couple_2",
    media: [
      { key: "couple_2", kind: "image" },
      { key: "clip_1", kind: "video" },
    ],
  },
  {
    id: "c8",
    names: ["Chloe", "Raj"],
    ages: [35, 36],
    location: "Streatham, London",
    distance: "2.7 mi",
    bio: "Finance professionals who love fine dining, theatre, and anything cultural. Always looking for refined experiences and interesting conversations.",
    interests: ["Fine Dining", "Theatre", "Wine", "Art", "Travel"],
    careers: ["Finance", "Law"],
    vibe: "Culture Connoisseurs",
    verified: true,
    coupleLevel: 9,
    gradientColors: ["#1C2833", "#2C3E50"],
    matchTypes: ["networking", "double-date", "social"],
    streakDays: 56,
    accountType: "business",
    lat: 51.4240,
    lng: -0.1271,
    photoUrl: "couple_3",
    duoName: "Streatham Fine & Co.",
    media: [
      { key: "couple_3", kind: "image" },
      { key: "venue_2", kind: "image" },
      { key: "clip_2", kind: "video" },
    ],
    business: {
      links: [
        { type: "website", url: "streathamfine.com" },
        { type: "instagram", url: "instagram.com/streathamfine" },
        { type: "amazon", url: "amazon.co.uk/shops/streathamfine" },
        { type: "facebook", url: "facebook.com/streathamfine" },
      ],
    },
  },
];

export const MOCK_EXPERIENCES: Experience[] = [
  {
    id: "e1",
    name: "Rooftop Cocktail Experience",
    venue: "Sky Garden Bar",
    category: "bar",
    price: 45,
    rating: 4.8,
    reviews: 312,
    distance: "0.9 mi",
    imageAsset: "venue_bar",
    available: true,
    duration: "2 hrs",
    location: "Brixton",
  },
  {
    id: "e2",
    name: "Gourmet Tasting Menu",
    venue: "Acre Restaurant",
    category: "restaurant",
    price: 95,
    rating: 4.9,
    reviews: 187,
    distance: "1.4 mi",
    imageAsset: "venue_restaurant",
    available: true,
    duration: "3 hrs",
    location: "Clapham",
  },
  {
    id: "e3",
    name: "Neon Bowling Night",
    venue: "Strike Lanes",
    category: "bowling",
    price: 35,
    rating: 4.6,
    reviews: 428,
    distance: "0.6 mi",
    imageAsset: "venue_bowling",
    available: true,
    duration: "2 hrs",
    location: "Peckham",
  },
  {
    id: "e4",
    name: "Escape Room Challenge",
    venue: "Puzzle Rooms LDN",
    category: "games",
    price: 28,
    rating: 4.7,
    reviews: 256,
    distance: "2.1 mi",
    imageAsset: null,
    available: true,
    duration: "1.5 hrs",
    location: "Brixton",
  },
  {
    id: "e5",
    name: "Entrepreneur Brunch",
    venue: "The Collective Cafe",
    category: "networking",
    price: 25,
    rating: 4.5,
    reviews: 93,
    distance: "1.2 mi",
    imageAsset: null,
    available: false,
    duration: "2 hrs",
    location: "Clapham",
  },
  {
    id: "e6",
    name: "Outdoor Cinema Date",
    venue: "Luna Cinema",
    category: "outdoor",
    price: 22,
    rating: 4.8,
    reviews: 641,
    distance: "3.2 mi",
    imageAsset: null,
    available: true,
    duration: "3 hrs",
    location: "Battersea Park",
  },
  {
    id: "e7",
    name: "Cocktail Masterclass",
    venue: "Lyaness Bar",
    category: "bar",
    price: 65,
    rating: 4.9,
    reviews: 204,
    distance: "1.7 mi",
    imageAsset: "venue_bar",
    available: true,
    duration: "2.5 hrs",
    location: "Herne Hill",
  },
  {
    id: "e8",
    name: "Games Night Extravaganza",
    venue: "Draughts Board Game Cafe",
    category: "games",
    price: 18,
    rating: 4.7,
    reviews: 512,
    distance: "0.8 mi",
    imageAsset: null,
    available: true,
    duration: "3 hrs",
    location: "Peckham",
  },
];

export const INITIAL_MATCHES: string[] = ["c1", "c2"];

export const INITIAL_CONVERSATIONS: Record<string, MessageItem[]> = {
  c1: [
    {
      id: "m1",
      text: "Hey! We loved your profile — Marcus and Sofia here. Would you be up for a double date sometime? We know a great rooftop bar in Brixton!",
      senderId: "c1",
      timestamp: "2024-01-15T18:30:00Z",
    },
    {
      id: "m2",
      text: "That sounds amazing! We've been wanting to try that area. When were you thinking?",
      senderId: "me",
      timestamp: "2024-01-15T18:45:00Z",
    },
    {
      id: "m3",
      text: "How about this Saturday evening? Around 7pm? 🥂",
      senderId: "c1",
      timestamp: "2024-01-15T19:00:00Z",
    },
  ],
  c2: [
    {
      id: "m4",
      text: "Hi there! Priya and James here. Saw you're into networking too — we host monthly dinners. Would love to have you join us!",
      senderId: "c2",
      timestamp: "2024-01-14T12:00:00Z",
    },
  ],
};

// Popular interests are listed first — pickers show these by default and
// reveal the rest behind a "Show more" toggle (INTERESTS_PREVIEW_COUNT).
export const ALL_INTERESTS = [
  "Art", "Board Games", "Brunch", "Business", "Cocktails",
  "Coffee", "Cooking", "Cycling", "Dogs", "Film",
  "Fitness", "Food", "Hiking", "Markets", "Music",
  "Nightlife", "Photography", "Pubs", "Reading", "Running",
  "Tech", "Theatre", "Travel", "Wellness", "Wine", "Yoga",
  // Extended interests (behind "Show more")
  "Antiques", "Archery", "Astronomy", "Baking", "Ballet",
  "Basketball", "Beach Days", "Bird Watching", "Bouldering", "Bowling",
  "Camping", "Ceramics", "Chess", "Cigars", "Climbing", "Comedy",
  "Crafts", "Cricket", "Dancing", "Darts", "DIY",
  "Escape Rooms", "Fashion", "Festivals", "Fishing", "Football",
  "Foraging", "Gaming", "Gardening", "Golf", "Gigs",
  "History", "Home Decor", "Horse Riding", "Ice Skating", "Interior Design",
  "Karaoke", "Kayaking", "Knitting", "Languages", "Live Music",
  "Meditation", "Motorsport", "Museums", "Netball", "Padel",
  "Paddleboarding", "Painting", "Picnics", "Pilates", "Podcasts",
  "Poetry", "Pottery", "Quizzes", "Road Trips", "Rock Climbing",
  "Rugby", "Sailing", "Skiing", "Snowboarding", "Spa Days",
  "Squash", "Stand-up", "Street Food", "Surfing", "Swimming",
  "Tennis", "Thrifting", "Vegan Food", "Vintage", "Volunteering",
  "Walking", "Watersports", "Wild Swimming", "Woodwork", "Writing",
];

/** How many interests pickers show before the "Show more" toggle. */
export const INTERESTS_PREVIEW_COUNT = 26;

export const VIBES = [
  { label: "Adventure Seekers", icon: "map" },
  { label: "Chilled & Cosy",    icon: "cloud" },
  { label: "Creative Souls",    icon: "feather" },
  { label: "Culture Buffs",     icon: "book-open" },
  { label: "Fitness Fanatics",  icon: "zap" },
  { label: "Foodies",           icon: "coffee" },
  { label: "Game Night Crew",   icon: "target" },
  { label: "Homebodies",        icon: "home" },
  { label: "Nature Lovers",     icon: "sun" },
  { label: "Night Owls",        icon: "moon" },
  { label: "Power Networkers",  icon: "briefcase" },
  { label: "Social Explorers",  icon: "compass" },
  { label: "Trendsetters",      icon: "star" },
  { label: "Weekend Warriors",  icon: "activity" },
];

