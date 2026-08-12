import type { Feather } from "@expo/vector-icons";

export type FeatherIcon = keyof typeof Feather.glyphMap;

export type BucketCategory =
  | "Travel"
  | "Food"
  | "Adventure"
  | "Entertainment"
  | "Fitness"
  | "Culture"
  | "Business"
  | "Other";

export type Visibility = "public" | "private";

export interface BucketMedia {
  uri: string;
  kind: "image" | "video";
  /** Intrinsic pixel size — captured at upload so surfaces can auto-fit. */
  width?: number;
  height?: number;
}

export interface BucketListItem {
  id: string;
  title: string;
  description?: string;
  category: BucketCategory;
  targetDate?: string;
  location?: string;
  completed: boolean;
  completedDate?: string;
  media?: BucketMedia[];
  notes?: string;
  visibility: Visibility;
  order: number;
  createdAt: string;
}

export type PassportSource = "bucket" | "experience" | "event" | "venue";

export interface PassportEntry {
  id: string;
  name: string;
  category: string;
  emoji: string;
  dateCompleted: string;
  location?: string;
  media?: BucketMedia[];
  notes?: string;
  rating?: number;
  hidden: boolean;
  source: PassportSource;
  sourceId?: string;
}

export interface BucketCategoryMeta {
  key: BucketCategory;
  color: string;
  icon: FeatherIcon;
}

export const BUCKET_CATEGORIES: BucketCategoryMeta[] = [
  { key: "Travel", color: "#248B3E", icon: "map" },
  { key: "Food", color: "#B3622E", icon: "coffee" },
  { key: "Adventure", color: "#B32922", icon: "compass" },
  { key: "Entertainment", color: "#4C29B3", icon: "film" },
  { key: "Fitness", color: "#34659E", icon: "activity" },
  { key: "Culture", color: "#7A3EB1", icon: "book-open" },
  { key: "Business", color: "#15101F", icon: "briefcase" },
  { key: "Other", color: "#6B6473", icon: "star" },
];

export function bucketCategoryMeta(cat: BucketCategory): BucketCategoryMeta {
  return BUCKET_CATEGORIES.find((c) => c.key === cat) ?? BUCKET_CATEGORIES[BUCKET_CATEGORIES.length - 1];
}

/**
 * Deterministic passport stamp emoji from an experience name / category.
 * Keyword match first, then category fallback, then a generic stamp.
 */
const STAMP_KEYWORDS: { match: string[]; emoji: string }[] = [
  { match: ["wine", "vineyard", "tasting"], emoji: "🍷" },
  { match: ["pizza"], emoji: "🍕" },
  { match: ["sushi", "japanese"], emoji: "🍣" },
  { match: ["bowl"], emoji: "🎳" },
  { match: ["theatre", "theater", "play", "musical"], emoji: "🎭" },
  { match: ["camp"], emoji: "🏕" },
  { match: ["beach", "seaside"], emoji: "🏖" },
  { match: ["festival"], emoji: "🎶" },
  { match: ["hike", "hiking", "mountain", "trail"], emoji: "🏔" },
  { match: ["cycle", "cycling", "bike"], emoji: "🚲" },
  { match: ["art", "gallery", "museum"], emoji: "🎨" },
  { match: ["live music", "concert", "gig"], emoji: "🎤" },
  { match: ["coffee", "cafe", "café"], emoji: "☕️" },
  { match: ["dinner", "restaurant", "brunch", "food"], emoji: "🍽" },
  { match: ["escape room"], emoji: "🧩" },
  { match: ["ski", "skydiv"], emoji: "🪂" },
  { match: ["paris", "travel", "trip", "flight"], emoji: "✈️" },
  { match: ["cocktail", "bar", "rooftop"], emoji: "🍸" },
  { match: ["spa", "wellness"], emoji: "💆" },
];

const CATEGORY_STAMP: Record<string, string> = {
  Travel: "✈️",
  Food: "🍽",
  Adventure: "🧭",
  Entertainment: "🎬",
  Fitness: "🏋️",
  Culture: "🎨",
  Business: "💼",
  Other: "⭐️",
  Experience: "🎟",
  Event: "📅",
  Venue: "📍",
};

export function stampFor(name: string, category?: string): string {
  const n = (name || "").toLowerCase();
  for (const k of STAMP_KEYWORDS) {
    if (k.match.some((m) => n.includes(m))) return k.emoji;
  }
  if (category && CATEGORY_STAMP[category]) return CATEGORY_STAMP[category];
  return "⭐️";
}

const now = Date.now();
const day = 24 * 60 * 60 * 1000;

export const SEED_BUCKET_ITEMS: BucketListItem[] = [
  {
    id: "seed-bl-1",
    title: "Visit Paris together",
    description: "Eiffel Tower at sunset and a riverside dinner.",
    category: "Travel",
    location: "Paris, France",
    completed: false,
    visibility: "public",
    order: 0,
    createdAt: new Date(now - 12 * day).toISOString(),
  },
  {
    id: "seed-bl-2",
    title: "Go skydiving",
    category: "Adventure",
    completed: false,
    visibility: "public",
    order: 1,
    createdAt: new Date(now - 10 * day).toISOString(),
  },
  {
    id: "seed-bl-3",
    title: "Double date at a rooftop restaurant",
    category: "Food",
    location: "South London",
    completed: false,
    visibility: "public",
    order: 2,
    createdAt: new Date(now - 8 * day).toISOString(),
  },
  {
    id: "seed-bl-4",
    title: "Complete an escape room",
    category: "Entertainment",
    completed: false,
    visibility: "private",
    order: 3,
    createdAt: new Date(now - 6 * day).toISOString(),
  },
];

export const SEED_PASSPORT_ENTRIES: PassportEntry[] = [
  {
    id: "seed-pp-1",
    name: "Wine Tasting",
    category: "Food",
    emoji: "🍷",
    dateCompleted: new Date(now - 30 * day).toISOString(),
    location: "Brixton, London",
    hidden: false,
    source: "experience",
  },
  {
    id: "seed-pp-2",
    name: "Bowling Night",
    category: "Entertainment",
    emoji: "🎳",
    dateCompleted: new Date(now - 18 * day).toISOString(),
    location: "Clapham, London",
    hidden: false,
    source: "venue",
  },
];

// Pool used to build a couple's public passport for visitors. Mock couples have
// no real passport data, so we synthesise a deterministic, read-only set from
// their profile id + DuoDate count.
const COUPLE_PASSPORT_POOL: { name: string; category: string; location: string; note?: string }[] = [
  { name: "Wine Tasting", category: "Food", location: "Brixton, London", note: "The natural wine flight was unreal." },
  { name: "Rooftop Cocktails", category: "Food", location: "Peckham, London" },
  { name: "Escape Room", category: "Entertainment", location: "Clapham, London", note: "Got out with 4 minutes to spare!" },
  { name: "Bowling Night", category: "Entertainment", location: "Greenwich, London" },
  { name: "Sunday Brunch", category: "Food", location: "Dulwich, London" },
  { name: "Live Music Gig", category: "Culture", location: "Camden, London", note: "Front row — incredible set." },
  { name: "Art Gallery", category: "Culture", location: "Southbank, London" },
  { name: "Weekend in Paris", category: "Travel", location: "Paris, France", note: "First trip abroad as a foursome." },
  { name: "Coastal Hike", category: "Adventure", location: "Brighton" },
  { name: "Pizza & Games Night", category: "Food", location: "South London" },
  { name: "Comedy Club", category: "Entertainment", location: "Soho, London" },
  { name: "Spa Day", category: "Other", location: "Surrey" },
];

function hashSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h >>> 0;
}

/**
 * Build a deterministic, read-only passport for another couple, seeded by their
 * profile id so it stays stable across renders. `count` is their DuoDate stat.
 */
export function passportForCouple(seed: string, count: number): PassportEntry[] {
  const n = Math.max(0, Math.min(count, COUPLE_PASSPORT_POOL.length));
  if (n === 0) return [];
  const h = hashSeed(seed || "x");
  const start = h % COUPLE_PASSPORT_POOL.length;
  const dayMs = 24 * 60 * 60 * 1000;
  // Fixed epoch so generated dates depend only on seed + index, never on when
  // the screen is opened. 2026-06-01T00:00:00Z, nudged by the seed hash.
  const base = Date.UTC(2026, 5, 1) - (h % 30) * dayMs;
  const out: PassportEntry[] = [];
  for (let i = 0; i < n; i++) {
    const item = COUPLE_PASSPORT_POOL[(start + i) % COUPLE_PASSPORT_POOL.length];
    out.push({
      id: `cp-${seed}-${i}`,
      name: item.name,
      category: item.category,
      emoji: stampFor(item.name, item.category),
      dateCompleted: new Date(base - (i + 1) * 12 * dayMs).toISOString(),
      location: item.location,
      notes: item.note,
      rating: 3 + (((h >>> i) + i) % 3),
      hidden: false,
      source: "experience",
    });
  }
  return out;
}
