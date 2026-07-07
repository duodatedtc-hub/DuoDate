import type { Feather } from "@expo/vector-icons";
import type { BucketMedia } from "./bucketData";

export type FeatherIcon = keyof typeof Feather.glyphMap;

export type ChallengeCategory =
  | "Food"
  | "Adventure"
  | "Culture"
  | "Fitness"
  | "Entertainment"
  | "Social"
  | "Nature"
  | "Other";

export type ChallengeDifficulty = "Easy" | "Medium" | "Hard";

export interface ChallengeAuthor {
  id: string;
  name: string;
  accountType?: string;
  verified?: boolean;
}

export interface ChallengeComment {
  id: string;
  author: ChallengeAuthor;
  text: string;
  timestamp: string;
}

export interface WeeklyChallenge {
  id: string;
  weekStart: string;
  emoji: string;
  title: string;
  description: string;
  category: ChallengeCategory;
  difficulty: ChallengeDifficulty;
  estimatedTime: string;
  suggestedLocations: string[];
}

export interface ChallengeCompletion {
  id: string;
  challengeId: string;
  author: ChallengeAuthor;
  caption?: string;
  media?: BucketMedia[];
  timestamp: string;
  likes: number;
  likedByMe: boolean;
  comments: ChallengeComment[];
}

export interface ChallengeCategoryMeta {
  key: ChallengeCategory;
  color: string;
  icon: FeatherIcon;
}

export const CHALLENGE_CATEGORIES: ChallengeCategoryMeta[] = [
  { key: "Food", color: "#B3622E", icon: "coffee" },
  { key: "Adventure", color: "#B32922", icon: "compass" },
  { key: "Culture", color: "#7A3EB1", icon: "book-open" },
  { key: "Fitness", color: "#248B3E", icon: "activity" },
  { key: "Entertainment", color: "#4C29B3", icon: "film" },
  { key: "Social", color: "#E85D9E", icon: "users" },
  { key: "Nature", color: "#34659E", icon: "sun" },
  { key: "Other", color: "#6B6473", icon: "star" },
];

export function challengeCategoryMeta(cat: ChallengeCategory): ChallengeCategoryMeta {
  return (
    CHALLENGE_CATEGORIES.find((c) => c.key === cat) ??
    CHALLENGE_CATEGORIES[CHALLENGE_CATEGORIES.length - 1]
  );
}

export const DIFFICULTY_COLORS: Record<ChallengeDifficulty, string> = {
  Easy: "#248B3E",
  Medium: "#B3622E",
  Hard: "#B32922",
};

/** Monday 00:00 (local) of the week containing `d`, as an ISO string. */
export function currentWeekStart(d: Date = new Date()): string {
  const date = new Date(d);
  const day = date.getDay(); // 0 = Sunday … 6 = Saturday
  const sinceMonday = (day + 6) % 7;
  date.setDate(date.getDate() - sinceMonday);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Deterministic "challenge of the week" — rotates every Monday through the pool
 * so the same week always yields the same challenge (stable across restarts).
 */
export function getWeeklyChallenge(d: Date = new Date()): WeeklyChallenge {
  const weekStart = currentWeekStart(d);
  const weekIndex = Math.floor(new Date(weekStart).getTime() / WEEK_MS);
  const base = CHALLENGE_POOL[((weekIndex % CHALLENGE_POOL.length) + CHALLENGE_POOL.length) % CHALLENGE_POOL.length];
  return { ...base, id: `wc-${weekStart}`, weekStart };
}

/** Deadline (next Monday 00:00 local) for a weekly challenge, as ms epoch. */
export function weeklyChallengeDeadline(challenge: WeeklyChallenge): number {
  return new Date(challenge.weekStart).getTime() + WEEK_MS;
}

type ChallengeSeed = Omit<WeeklyChallenge, "id" | "weekStart">;

export const CHALLENGE_POOL: ChallengeSeed[] = [
  {
    emoji: "☕",
    title: "Visit a new coffee shop",
    description: "Discover an independent café you've never tried and share your order.",
    category: "Food",
    difficulty: "Easy",
    estimatedTime: "1 hour",
    suggestedLocations: ["Brixton Village", "Peckham Levels", "Clapham Common"],
  },
  {
    emoji: "🍕",
    title: "Try a restaurant you've never been to",
    description: "Book somewhere new for dinner and step outside your usual spots.",
    category: "Food",
    difficulty: "Easy",
    estimatedTime: "2 hours",
    suggestedLocations: ["Brixton", "Battersea", "Dulwich"],
  },
  {
    emoji: "🎳",
    title: "Go bowling",
    description: "Grab another duo and settle it over ten pins.",
    category: "Entertainment",
    difficulty: "Easy",
    estimatedTime: "2 hours",
    suggestedLocations: ["Tenpin Croydon", "All Star Lanes"],
  },
  {
    emoji: "🥾",
    title: "Complete a local walk",
    description: "Find a green route near you and walk it together.",
    category: "Nature",
    difficulty: "Medium",
    estimatedTime: "2-3 hours",
    suggestedLocations: ["Crystal Palace Park", "Tooting Common", "Richmond Park"],
  },
  {
    emoji: "🎭",
    title: "Attend a theatre show",
    description: "Catch a play, musical or comedy night this week.",
    category: "Culture",
    difficulty: "Medium",
    estimatedTime: "3 hours",
    suggestedLocations: ["Old Vic", "Brixton House", "Southwark Playhouse"],
  },
  {
    emoji: "🌳",
    title: "Have a picnic",
    description: "Pack some food and claim a spot in the park.",
    category: "Nature",
    difficulty: "Easy",
    estimatedTime: "2 hours",
    suggestedLocations: ["Clapham Common", "Dulwich Park", "Greenwich Park"],
  },
  {
    emoji: "🎨",
    title: "Visit a museum",
    description: "Explore an exhibition and pick your favourite piece.",
    category: "Culture",
    difficulty: "Easy",
    estimatedTime: "2 hours",
    suggestedLocations: ["Horniman Museum", "Tate Modern", "Design Museum"],
  },
  {
    emoji: "🎶",
    title: "Attend a live music event",
    description: "See a gig, open mic or jazz night together.",
    category: "Entertainment",
    difficulty: "Medium",
    estimatedTime: "3 hours",
    suggestedLocations: ["Brixton Academy", "Peckham Audio", "Ronnie Scott's"],
  },
  {
    emoji: "🍣",
    title: "Try a new cuisine",
    description: "Order something from a cuisine neither of you has tried.",
    category: "Food",
    difficulty: "Easy",
    estimatedTime: "2 hours",
    suggestedLocations: ["Brixton Market", "Deptford", "Elephant & Castle"],
  },
  {
    emoji: "🚴",
    title: "Go cycling together",
    description: "Hire bikes or dust off your own and ride a scenic loop.",
    category: "Fitness",
    difficulty: "Medium",
    estimatedTime: "2 hours",
    suggestedLocations: ["Thames Path", "Wandsworth Common", "Battersea Park"],
  },
];

const now = Date.now();
const h = 60 * 60 * 1000;

export function seedChallengeCompletions(challengeId: string): ChallengeCompletion[] {
  return [
    {
      id: "cc-seed-1",
      challengeId,
      author: { id: "c2", name: "Maya & Jordan", accountType: "couple", verified: true },
      caption: "Nailed it — found the cosiest little spot in Brixton! 🙌",
      timestamp: new Date(now - 5 * h).toISOString(),
      likes: 14,
      likedByMe: false,
      comments: [
        {
          id: "ccm-1",
          author: { id: "c5", name: "Priya & Sam", accountType: "couple", verified: true },
          text: "Where is this?! Looks unreal.",
          timestamp: new Date(now - 4 * h).toISOString(),
        },
      ],
    },
    {
      id: "cc-seed-2",
      challengeId,
      author: { id: "c3", name: "The Brixton Two", accountType: "friends", verified: false },
      caption: "Challenge complete ✅",
      timestamp: new Date(now - 20 * h).toISOString(),
      likes: 8,
      likedByMe: false,
      comments: [],
    },
  ];
}
