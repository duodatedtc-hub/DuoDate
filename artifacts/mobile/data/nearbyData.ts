import type { Feather } from "@expo/vector-icons";
import type { BucketMedia } from "./bucketData";

export type FeatherIcon = keyof typeof Feather.glyphMap;

export type NearbyKind =
  | "visit"
  | "challenge"
  | "experience"
  | "event"
  | "checkin"
  | "recommendation";

export type NearbyVisibility = "everyone" | "connections" | "hidden";

export interface NearbyActor {
  id: string;
  name: string;
  accountType?: string;
  verified?: boolean;
  business?: boolean;
}

export interface NearbyComment {
  id: string;
  author: NearbyActor;
  text: string;
  timestamp: string;
}

export interface NearbyActivity {
  id: string;
  actor: NearbyActor;
  kind: NearbyKind;
  text: string;
  venue?: string;
  distanceKm: number;
  timestamp: string;
  media?: BucketMedia[];
  likes: number;
  likedByMe: boolean;
  savedByMe: boolean;
  comments: NearbyComment[];
}

export interface NearbyKindMeta {
  key: NearbyKind;
  label: string;
  color: string;
  icon: FeatherIcon;
}

export const NEARBY_KINDS: NearbyKindMeta[] = [
  { key: "visit", label: "Visits", color: "#B3622E", icon: "map-pin" },
  { key: "challenge", label: "Challenges", color: "#4C29B3", icon: "flag" },
  { key: "experience", label: "Experiences", color: "#248B3E", icon: "compass" },
  { key: "event", label: "Events", color: "#E85D9E", icon: "calendar" },
  { key: "checkin", label: "Check-ins", color: "#34659E", icon: "navigation" },
  { key: "recommendation", label: "Recommends", color: "#7A3EB1", icon: "star" },
];

export function nearbyKindMeta(kind: NearbyKind): NearbyKindMeta {
  return NEARBY_KINDS.find((k) => k.key === kind) ?? NEARBY_KINDS[0];
}

/** Approximate distance label — never an exact address. */
export function distanceLabel(km: number): string {
  if (km < 1) return "under 1 km away";
  return `about ${Math.round(km)} km away`;
}

const now = Date.now();
const h = 60 * 60 * 1000;

export const SEED_NEARBY_ACTIVITY: NearbyActivity[] = [
  {
    id: "na-1",
    actor: { id: "c2", name: "Maya & Jordan", accountType: "couple", verified: true },
    kind: "visit",
    text: "visited a rooftop restaurant",
    venue: "Skylight, Tobacco Dock",
    distanceKm: 2,
    timestamp: new Date(now - 2 * h).toISOString(),
    media: [
      { uri: "nb_rooftop", kind: "image" },
      { uri: "clip_1", kind: "video" },
    ],
    likes: 11,
    likedByMe: false,
    savedByMe: false,
    comments: [],
  },
  {
    id: "na-2",
    actor: { id: "c3", name: "The Brixton Two", accountType: "friends", verified: false },
    kind: "challenge",
    text: "completed this week's bowling challenge",
    venue: "All Star Lanes",
    distanceKm: 4,
    timestamp: new Date(now - 6 * h).toISOString(),
    media: [
      { uri: "clip_2", kind: "video" },
      { uri: "nb_bowling", kind: "image" },
    ],
    likes: 7,
    likedByMe: false,
    savedByMe: false,
    comments: [
      {
        id: "nac-1",
        author: { id: "c5", name: "Priya & Sam", accountType: "couple", verified: true },
        text: "Legends 🎳",
        timestamp: new Date(now - 5 * h).toISOString(),
      },
    ],
  },
  {
    id: "na-3",
    actor: { id: "b1", name: "The Vault Bar", accountType: "business", business: true, verified: true },
    kind: "event",
    text: "hosted a couples cocktail night",
    venue: "The Vault Bar, Clapham",
    distanceKm: 3,
    timestamp: new Date(now - 10 * h).toISOString(),
    media: [
      { uri: "nb_cocktail", kind: "image" },
      { uri: "nb_bar", kind: "image" },
    ],
    likes: 22,
    likedByMe: false,
    savedByMe: false,
    comments: [],
  },
  {
    id: "na-4",
    actor: { id: "c7", name: "Kofi & Ama", accountType: "couple", verified: false },
    kind: "experience",
    text: "booked a wine tasting experience",
    venue: "Brixton Wine Club",
    distanceKm: 1,
    timestamp: new Date(now - 26 * h).toISOString(),
    media: [
      { uri: "clip_3", kind: "video" },
      { uri: "nb_wine", kind: "image" },
    ],
    likes: 15,
    likedByMe: false,
    savedByMe: false,
    comments: [],
  },
  {
    id: "na-5",
    actor: { id: "c8", name: "The Power Couple", accountType: "couple", verified: true },
    kind: "checkin",
    text: "checked into a live music night",
    venue: "Peckham Audio",
    distanceKm: 5,
    timestamp: new Date(now - 30 * h).toISOString(),
    media: [
      { uri: "nb_music", kind: "image" },
      { uri: "clip_1", kind: "video" },
    ],
    likes: 9,
    likedByMe: false,
    savedByMe: false,
    comments: [],
  },
  {
    id: "na-6",
    actor: { id: "c6", name: "Alex & Chris", accountType: "couple", verified: false },
    kind: "recommendation",
    text: "recommended a hidden gem café",
    venue: "Little Nan's, Deptford",
    distanceKm: 6,
    timestamp: new Date(now - 40 * h).toISOString(),
    media: [
      { uri: "nb_cafe", kind: "image" },
      { uri: "nb_restaurant", kind: "image" },
    ],
    likes: 13,
    likedByMe: false,
    savedByMe: false,
    comments: [],
  },
];
