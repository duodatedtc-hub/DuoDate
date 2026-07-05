import type { Feather } from "@expo/vector-icons";

export type FeatherIcon = keyof typeof Feather.glyphMap;

export type WeekendDay = "Friday" | "Saturday" | "Sunday";

export type TimeSlot = "Morning" | "Afternoon" | "Evening" | "Late Night";

export type WeekendActivity =
  | "Coffee"
  | "Drinks"
  | "Dinner"
  | "Walk"
  | "Sports"
  | "Live Music"
  | "Festival"
  | "Family Activities"
  | "Networking"
  | "Gaming"
  | "Other";

export type AvailabilityVisibility = "friends" | "connections" | "public" | "hidden";

export interface WeekendActor {
  id: string;
  name: string;
  accountType?: string;
  verified?: boolean;
  distanceKm?: number;
  interests?: string[];
}

export interface WeekendAvailability {
  id: string;
  actor: WeekendActor;
  weekendOf: string;
  days: WeekendDay[];
  slots: TimeSlot[];
  activities: WeekendActivity[];
  note?: string;
  visibility: AvailabilityVisibility;
  createdAt: string;
}

/** A duo signalling "we're free" (on specific days) toward another duo. */
export interface WeekendFreeSignal {
  id: string;
  actor: WeekendActor;
  weekendOf: string;
  days: WeekendDay[];
  note?: string;
  createdAt: string;
}

/** A "we're free" signal you've sent toward a duo, scoped to a weekend. */
export interface WeekendFreeSent {
  weekendOf: string;
  days: WeekendDay[];
}

export const WEEKEND_DAYS: WeekendDay[] = ["Friday", "Saturday", "Sunday"];

export const TIME_SLOTS: TimeSlot[] = ["Morning", "Afternoon", "Evening", "Late Night"];

export interface WeekendActivityMeta {
  key: WeekendActivity;
  icon: FeatherIcon;
  color: string;
}

export const WEEKEND_ACTIVITIES: WeekendActivityMeta[] = [
  { key: "Coffee", icon: "coffee", color: "#B3622E" },
  { key: "Drinks", icon: "wind", color: "#7A3EB1" },
  { key: "Dinner", icon: "star", color: "#B32922" },
  { key: "Walk", icon: "map", color: "#248B3E" },
  { key: "Sports", icon: "activity", color: "#34659E" },
  { key: "Live Music", icon: "music", color: "#4C29B3" },
  { key: "Festival", icon: "sun", color: "#E85D9E" },
  { key: "Family Activities", icon: "smile", color: "#248B3E" },
  { key: "Networking", icon: "briefcase", color: "#15101F" },
  { key: "Gaming", icon: "target", color: "#4C29B3" },
  { key: "Other", icon: "more-horizontal", color: "#6B6473" },
];

export function weekendActivityMeta(a: WeekendActivity): WeekendActivityMeta {
  return WEEKEND_ACTIVITIES.find((x) => x.key === a) ?? WEEKEND_ACTIVITIES[WEEKEND_ACTIVITIES.length - 1];
}

/** Saturday 00:00 (local) of the current/upcoming weekend, ISO. */
export function currentWeekendOf(d: Date = new Date()): string {
  const date = new Date(d);
  const day = date.getDay(); // 0 = Sun … 6 = Sat
  // Treat Sunday as still part of the weekend that started the day before.
  const untilSaturday = day === 0 ? -1 : (6 - day + 7) % 7;
  date.setDate(date.getDate() + untilSaturday);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

/** True while the weekend (its Sunday night) has not yet fully passed. */
export function isWeekendActive(weekendOf: string, d: Date = new Date()): boolean {
  const sat = new Date(weekendOf);
  const sundayEnd = new Date(sat);
  sundayEnd.setDate(sat.getDate() + 1);
  sundayEnd.setHours(23, 59, 59, 999);
  return d.getTime() <= sundayEnd.getTime();
}

export function weekendLabel(weekendOf: string): string {
  const sat = new Date(weekendOf);
  const sun = new Date(sat);
  sun.setDate(sat.getDate() + 1);
  const fmt = (x: Date) => x.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return `${fmt(sat)} – ${fmt(sun)}`;
}

const thisWeekend = currentWeekendOf();
const now = Date.now();
const h = 60 * 60 * 1000;

export const SEED_WEEKEND_AVAILABILITY: WeekendAvailability[] = [
  {
    id: "wa-1",
    actor: { id: "c2", name: "Maya & Jordan", accountType: "couple", verified: true, distanceKm: 2, interests: ["Food", "Live Music"] },
    weekendOf: thisWeekend,
    days: ["Saturday", "Sunday"],
    slots: ["Afternoon", "Evening"],
    activities: ["Dinner", "Drinks", "Live Music"],
    note: "Up for a double date if anyone's around!",
    visibility: "public",
    createdAt: new Date(now - 5 * h).toISOString(),
  },
  {
    id: "wa-2",
    actor: { id: "c5", name: "Priya & Sam", accountType: "couple", verified: true, distanceKm: 4, interests: ["Walk", "Coffee"] },
    weekendOf: thisWeekend,
    days: ["Sunday"],
    slots: ["Morning", "Afternoon"],
    activities: ["Walk", "Coffee"],
    note: "Fancy a park walk + brunch?",
    visibility: "public",
    createdAt: new Date(now - 8 * h).toISOString(),
  },
  {
    id: "wa-3",
    actor: { id: "c3", name: "The Brixton Two", accountType: "friends", verified: false, distanceKm: 3, interests: ["Gaming", "Drinks"] },
    weekendOf: thisWeekend,
    days: ["Friday", "Saturday"],
    slots: ["Evening", "Late Night"],
    activities: ["Drinks", "Gaming"],
    visibility: "public",
    createdAt: new Date(now - 12 * h).toISOString(),
  },
  {
    id: "wa-4",
    actor: { id: "c8", name: "The Power Couple", accountType: "couple", verified: true, distanceKm: 6, interests: ["Networking", "Dinner"] },
    weekendOf: thisWeekend,
    days: ["Saturday"],
    slots: ["Evening"],
    activities: ["Networking", "Dinner"],
    note: "Keen to meet other ambitious couples.",
    visibility: "public",
    createdAt: new Date(now - 20 * h).toISOString(),
  },
];

/** Duos who have clicked "We're free" toward you this weekend. */
export const SEED_WEEKEND_FREE_RECEIVED: WeekendFreeSignal[] = [
  {
    id: "wf-1",
    actor: { id: "c6", name: "Aisha & Tom", accountType: "couple", verified: true, distanceKm: 3, interests: ["Coffee", "Walk"] },
    weekendOf: thisWeekend,
    days: ["Saturday", "Sunday"],
    note: "We're around if you fancy meeting up!",
    createdAt: new Date(now - 3 * h).toISOString(),
  },
  {
    id: "wf-2",
    actor: { id: "c4", name: "Nadia & Leo", accountType: "couple", verified: false, distanceKm: 5, interests: ["Drinks", "Live Music"] },
    weekendOf: thisWeekend,
    days: ["Friday"],
    createdAt: new Date(now - 9 * h).toISOString(),
  },
  {
    id: "wf-3",
    actor: { id: "c7", name: "The Peckham Pair", accountType: "friends", verified: true, distanceKm: 2, interests: ["Gaming", "Coffee"] },
    weekendOf: thisWeekend,
    days: ["Saturday"],
    note: "Free Saturday afternoon — coffee?",
    createdAt: new Date(now - 26 * h).toISOString(),
  },
];
