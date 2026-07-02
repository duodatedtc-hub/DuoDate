import type { Feather } from "@expo/vector-icons";

export type FeatherIcon = keyof typeof Feather.glyphMap;

export type CommunityCategory =
  | "Restaurants"
  | "Travel"
  | "Relationships"
  | "Friendships"
  | "Activities"
  | "Parenting"
  | "Business"
  | "Fitness"
  | "Entertainment"
  | "General";

export interface CommunityAuthor {
  id: string;
  name: string;
  accountType?: string;
  verified?: boolean;
  business?: boolean;
}

export interface CommunityReply {
  id: string;
  author: CommunityAuthor;
  text: string;
  timestamp: string;
  likes: number;
  likedByMe: boolean;
}

export interface CommunityQuestion {
  id: string;
  author: CommunityAuthor;
  category: CommunityCategory;
  title: string;
  body?: string;
  timestamp: string;
  lastActivity: string;
  likes: number;
  likedByMe: boolean;
  followedByMe: boolean;
  savedByMe: boolean;
  reported: boolean;
  replies: CommunityReply[];
}

export interface CommunityCategoryMeta {
  key: CommunityCategory;
  color: string;
  icon: FeatherIcon;
}

export const COMMUNITY_CATEGORIES: CommunityCategoryMeta[] = [
  { key: "Restaurants", color: "#B3622E", icon: "coffee" },
  { key: "Travel", color: "#248B3E", icon: "map" },
  { key: "Relationships", color: "#B32922", icon: "heart" },
  { key: "Friendships", color: "#4C29B3", icon: "users" },
  { key: "Activities", color: "#7A3EB1", icon: "compass" },
  { key: "Parenting", color: "#34659E", icon: "smile" },
  { key: "Business", color: "#15101F", icon: "briefcase" },
  { key: "Fitness", color: "#248B3E", icon: "activity" },
  { key: "Entertainment", color: "#4C29B3", icon: "film" },
  { key: "General", color: "#6B6473", icon: "message-circle" },
];

export function communityCategoryMeta(cat: CommunityCategory): CommunityCategoryMeta {
  return (
    COMMUNITY_CATEGORIES.find((c) => c.key === cat) ??
    COMMUNITY_CATEGORIES[COMMUNITY_CATEGORIES.length - 1]
  );
}

const now = Date.now();
const h = 60 * 60 * 1000;

export const MOCK_COMMUNITY_QUESTIONS: CommunityQuestion[] = [
  {
    id: "cq1",
    author: { id: "c2", name: "Maya & Jordan", accountType: "couple", verified: true },
    category: "Restaurants",
    title: "Best rooftop restaurant in South London for a double date?",
    body: "We want somewhere with a view and a good cocktail list. Budget is flexible!",
    timestamp: new Date(now - 3 * h).toISOString(),
    lastActivity: new Date(now - 1 * h).toISOString(),
    likes: 24,
    likedByMe: false,
    followedByMe: false,
    savedByMe: false,
    reported: false,
    replies: [
      {
        id: "cr1",
        author: { id: "c5", name: "Priya & Sam", accountType: "couple", verified: true },
        text: "Skylight in Tobacco Dock is unreal at sunset. Book ahead!",
        timestamp: new Date(now - 2 * h).toISOString(),
        likes: 12,
        likedByMe: false,
      },
      {
        id: "cr2",
        author: { id: "b1", name: "The Vault Bar", accountType: "business", business: true, verified: true },
        text: "We do a couples cocktail experience on Thursdays — DM us for the double date package.",
        timestamp: new Date(now - 1.5 * h).toISOString(),
        likes: 8,
        likedByMe: false,
      },
    ],
  },
  {
    id: "cq2",
    author: { id: "c3", name: "The Brixton Two", accountType: "friends", verified: false },
    category: "Activities",
    title: "Fun group activities for 4 couples on a Saturday?",
    body: "Looking for something interactive — not just dinner.",
    timestamp: new Date(now - 8 * h).toISOString(),
    lastActivity: new Date(now - 5 * h).toISOString(),
    likes: 17,
    likedByMe: false,
    followedByMe: false,
    savedByMe: false,
    reported: false,
    replies: [
      {
        id: "cr3",
        author: { id: "c6", name: "Alex & Chris", accountType: "couple", verified: false },
        text: "Escape rooms then bottomless brunch. Never fails.",
        timestamp: new Date(now - 6 * h).toISOString(),
        likes: 5,
        likedByMe: false,
      },
    ],
  },
  {
    id: "cq3",
    author: { id: "c4", name: "Nia & Tom", accountType: "couple", verified: true },
    category: "Relationships",
    title: "How do you keep date nights fresh after a few years together?",
    timestamp: new Date(now - 26 * h).toISOString(),
    lastActivity: new Date(now - 20 * h).toISOString(),
    likes: 41,
    likedByMe: false,
    followedByMe: false,
    savedByMe: false,
    reported: false,
    replies: [
      {
        id: "cr4",
        author: { id: "c2", name: "Maya & Jordan", accountType: "couple", verified: true },
        text: "We take turns planning a surprise date each month. Total game changer.",
        timestamp: new Date(now - 22 * h).toISOString(),
        likes: 19,
        likedByMe: false,
      },
    ],
  },
  {
    id: "cq4",
    author: { id: "c7", name: "Kofi & Ama", accountType: "couple", verified: false },
    category: "Travel",
    title: "Weekend trip ideas within 2 hours of London?",
    body: "First mini-break as a couple, want somewhere romantic but not too touristy.",
    timestamp: new Date(now - 40 * h).toISOString(),
    lastActivity: new Date(now - 30 * h).toISOString(),
    likes: 33,
    likedByMe: false,
    followedByMe: false,
    savedByMe: false,
    reported: false,
    replies: [],
  },
  {
    id: "cq5",
    author: { id: "c8", name: "The Power Couple", accountType: "couple", verified: true },
    category: "Friendships",
    title: "How do you meet other couples to double date with?",
    timestamp: new Date(now - 52 * h).toISOString(),
    lastActivity: new Date(now - 48 * h).toISOString(),
    likes: 28,
    likedByMe: false,
    followedByMe: false,
    savedByMe: false,
    reported: false,
    replies: [
      {
        id: "cr5",
        author: { id: "c3", name: "The Brixton Two", accountType: "friends", verified: false },
        text: "Honestly this app has been the best for it — join a few Circles!",
        timestamp: new Date(now - 50 * h).toISOString(),
        likes: 14,
        likedByMe: false,
      },
    ],
  },
  {
    id: "cq6",
    author: { id: "c5", name: "Priya & Sam", accountType: "couple", verified: true },
    category: "Fitness",
    title: "Couples fitness classes in South London?",
    body: "Want something we can do together weekly.",
    timestamp: new Date(now - 70 * h).toISOString(),
    lastActivity: new Date(now - 66 * h).toISOString(),
    likes: 12,
    likedByMe: false,
    followedByMe: false,
    savedByMe: false,
    reported: false,
    replies: [],
  },
];
