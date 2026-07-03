import type { Feather } from "@expo/vector-icons";
import type { BucketMedia } from "./bucketData";

export type FeatherIcon = keyof typeof Feather.glyphMap;

export type RecommendCategory =
  | "Restaurants"
  | "Cafés"
  | "Bars"
  | "Walks"
  | "Attractions"
  | "Activities"
  | "Gyms"
  | "Parks"
  | "Beaches"
  | "Hidden Gems"
  | "Family Activities"
  | "Business Services";

export type PriceRange = "£" | "££" | "£££" | "££££";

export type SuitableFor = "Couples" | "Duos" | "Groups" | "Families" | "Business Networking";

export interface RecommendAuthor {
  id: string;
  name: string;
  accountType?: string;
  verified?: boolean;
  business?: boolean;
}

export interface RecommendComment {
  id: string;
  author: RecommendAuthor;
  text: string;
  timestamp: string;
}

export interface RecommendTags {
  familyFriendly?: boolean;
  dogFriendly?: boolean;
  indoor?: boolean;
  outdoor?: boolean;
  accessible?: boolean;
  openNow?: boolean;
}

export interface Recommendation {
  id: string;
  author: RecommendAuthor;
  sponsored?: boolean;
  venueName: string;
  category: RecommendCategory;
  location: string;
  description: string;
  media?: BucketMedia[];
  priceRange?: PriceRange;
  suitableFor: SuitableFor[];
  tags: RecommendTags;
  likes: number;
  likedByMe: boolean;
  saves: number;
  savedByMe: boolean;
  followingAuthor: boolean;
  comments: RecommendComment[];
  createdAt: string;
}

export interface RecommendCategoryMeta {
  key: RecommendCategory;
  color: string;
  icon: FeatherIcon;
}

export const RECOMMEND_CATEGORIES: RecommendCategoryMeta[] = [
  { key: "Restaurants", color: "#B3622E", icon: "star" },
  { key: "Cafés", color: "#B3622E", icon: "coffee" },
  { key: "Bars", color: "#7A3EB1", icon: "wind" },
  { key: "Walks", color: "#248B3E", icon: "map" },
  { key: "Attractions", color: "#4C29B3", icon: "camera" },
  { key: "Activities", color: "#B32922", icon: "compass" },
  { key: "Gyms", color: "#34659E", icon: "activity" },
  { key: "Parks", color: "#248B3E", icon: "sun" },
  { key: "Beaches", color: "#34659E", icon: "umbrella" },
  { key: "Hidden Gems", color: "#E85D9E", icon: "gift" },
  { key: "Family Activities", color: "#248B3E", icon: "smile" },
  { key: "Business Services", color: "#15101F", icon: "briefcase" },
];

export function recommendCategoryMeta(cat: RecommendCategory): RecommendCategoryMeta {
  return (
    RECOMMEND_CATEGORIES.find((c) => c.key === cat) ??
    RECOMMEND_CATEGORIES[RECOMMEND_CATEGORIES.length - 1]
  );
}

export const SUITABLE_OPTIONS: SuitableFor[] = [
  "Couples",
  "Duos",
  "Groups",
  "Families",
  "Business Networking",
];

export const PRICE_OPTIONS: PriceRange[] = ["£", "££", "£££", "££££"];

export type RecommendSort = "Trending" | "Most Saved" | "Most Liked" | "Recently Added";

export const RECOMMEND_SORTS: RecommendSort[] = [
  "Trending",
  "Most Saved",
  "Most Liked",
  "Recently Added",
];

const now = Date.now();
const day = 24 * 60 * 60 * 1000;

export const SEED_RECOMMENDATIONS: Recommendation[] = [
  {
    id: "rec-1",
    author: { id: "c2", name: "Maya & Jordan", accountType: "couple", verified: true },
    venueName: "Skylight Rooftop",
    category: "Bars",
    location: "Tobacco Dock, London",
    description: "Best sunset cocktails in the city. Book the fire-pit seating for date night.",
    media: [
      { uri: "rec_skylight", kind: "image" },
      { uri: "clip_1", kind: "video" },
      { uri: "rec_bar", kind: "image" },
    ],
    priceRange: "£££",
    suitableFor: ["Couples", "Groups"],
    tags: { outdoor: true, accessible: true, openNow: true },
    likes: 48,
    likedByMe: false,
    saves: 62,
    savedByMe: false,
    followingAuthor: false,
    comments: [
      {
        id: "recc-1",
        author: { id: "c5", name: "Priya & Sam", accountType: "couple", verified: true },
        text: "Took our friends here — unreal views!",
        timestamp: new Date(now - 2 * day).toISOString(),
      },
    ],
    createdAt: new Date(now - 4 * day).toISOString(),
  },
  {
    id: "rec-2",
    author: { id: "c7", name: "Kofi & Ama", accountType: "couple", verified: false },
    venueName: "Little Nan's",
    category: "Hidden Gems",
    location: "Deptford, London",
    description: "Quirky retro cocktail bar tucked away in Deptford. Feels like a secret.",
    media: [
      { uri: "rec_littlenans", kind: "image" },
      { uri: "clip_2", kind: "video" },
    ],
    priceRange: "££",
    suitableFor: ["Couples", "Duos", "Groups"],
    tags: { indoor: true, openNow: false },
    likes: 31,
    likedByMe: false,
    saves: 40,
    savedByMe: false,
    followingAuthor: false,
    comments: [],
    createdAt: new Date(now - 6 * day).toISOString(),
  },
  {
    id: "rec-3",
    author: { id: "c5", name: "Priya & Sam", accountType: "couple", verified: true },
    venueName: "Crystal Palace Park",
    category: "Parks",
    location: "Crystal Palace, London",
    description: "Dinosaur sculptures, a maze and huge open lawns. Great for a lazy Sunday.",
    media: [
      { uri: "rec_crystalpalace", kind: "image" },
      { uri: "rec_brockwell", kind: "image" },
    ],
    priceRange: "£",
    suitableFor: ["Couples", "Families", "Groups"],
    tags: { outdoor: true, dogFriendly: true, familyFriendly: true, accessible: true, openNow: true },
    likes: 27,
    likedByMe: false,
    saves: 35,
    savedByMe: false,
    followingAuthor: false,
    comments: [],
    createdAt: new Date(now - 9 * day).toISOString(),
  },
  {
    id: "rec-4",
    author: { id: "b1", name: "The Vault Bar", accountType: "business", business: true, verified: true },
    sponsored: true,
    venueName: "The Vault Bar",
    category: "Bars",
    location: "Clapham, London",
    description: "Our couples cocktail experience runs every Thursday — perfect for double dates.",
    media: [
      { uri: "rec_vault", kind: "image" },
      { uri: "clip_3", kind: "video" },
      { uri: "rec_bar", kind: "image" },
    ],
    priceRange: "£££",
    suitableFor: ["Couples", "Business Networking"],
    tags: { indoor: true, accessible: true, openNow: true },
    likes: 19,
    likedByMe: false,
    saves: 24,
    savedByMe: false,
    followingAuthor: false,
    comments: [],
    createdAt: new Date(now - 3 * day).toISOString(),
  },
  {
    id: "rec-5",
    author: { id: "c8", name: "The Power Couple", accountType: "couple", verified: true },
    venueName: "Brockwell Lido",
    category: "Activities",
    location: "Herne Hill, London",
    description: "Outdoor pool + café. Early morning swims then brunch is the perfect combo.",
    media: [
      { uri: "rec_brockwell", kind: "image" },
      { uri: "rec_restaurant", kind: "image" },
    ],
    priceRange: "££",
    suitableFor: ["Couples", "Duos", "Families"],
    tags: { outdoor: true, familyFriendly: true, openNow: true },
    likes: 22,
    likedByMe: false,
    saves: 29,
    savedByMe: false,
    followingAuthor: false,
    comments: [],
    createdAt: new Date(now - 1 * day).toISOString(),
  },
];
