import type { SharedContentPreview } from "./mockData";

export type CircleType = "social" | "business";
export type CircleVisibility = "public" | "private";

export interface CircleMember {
  id: string;
  name: string;
}

export interface CircleRoom {
  id: string;
  name: string;
  type: CircleType;
  visibility: CircleVisibility;
  memberCount: number;
  description?: string;
  members?: CircleMember[];
}

export interface CircleMessage {
  id: string;
  text?: string;
  media?: { uri: string; kind: "image" | "video"; width?: number; height?: number };
  shared?: SharedContentPreview;
  reactions?: string[];
  senderId: string; // "me" for the current user, otherwise a member id
  senderName: string;
  timestamp: string;
}

export const INITIAL_CIRCLE_ROOMS: CircleRoom[] = [
  {
    id: "c1",
    name: "South London Socialites",
    type: "social",
    visibility: "public",
    memberCount: 6,
    members: [
      { id: "me", name: "You" },
      { id: "c1", name: "Marcus & Sofia" },
      { id: "c3", name: "Aisha & Tom" },
      { id: "c5", name: "Zara & Daniel" },
      { id: "c6", name: "Sophie & Kwame" },
      { id: "c7", name: "Leila & Noah" },
    ],
  },
  {
    id: "c2",
    name: "Brixton Founders",
    type: "business",
    visibility: "private",
    memberCount: 10,
    members: [
      { id: "me", name: "You" },
      { id: "c2", name: "Priya & James" },
      { id: "c4", name: "Oliver & Amara" },
      { id: "c8", name: "Chloe & Raj" },
    ],
  },
];

/**
 * Public circles a couple can discover and join. Private circles are NEVER
 * suggested — they require an invite from the circle admin, so they are
 * intentionally excluded from this pool.
 */
export const SUGGESTED_CIRCLE_ROOMS: CircleRoom[] = [
  { id: "s1", name: "Clapham Date Night Club", type: "social", visibility: "public", memberCount: 24, description: "Couples swapping the best date spots across Clapham & Battersea." },
  { id: "s2", name: "Peckham Creatives", type: "social", visibility: "public", memberCount: 18, description: "Art, music & gallery nights for creative couples in SE15." },
  { id: "s3", name: "South London Foodies", type: "social", visibility: "public", memberCount: 41, description: "Restaurant crawls, supper clubs and tasting menus." },
  { id: "s4", name: "Founders & Partners", type: "business", visibility: "public", memberCount: 15, description: "Couples building businesses — intros, advice and accountability." },
  { id: "s5", name: "Brixton Property Network", type: "business", visibility: "public", memberCount: 12, description: "Investors and first-time buyers sharing South London deals." },
];

const now = Date.now();
const mins = (m: number) => new Date(now - m * 60000).toISOString();

export const INITIAL_CIRCLE_MESSAGES: Record<string, CircleMessage[]> = {
  c1: [
    { id: "m1", text: "Welcome to South London Socialites! 🎉 So glad to have more couples in here.", senderId: "c1", senderName: "Marcus & Sofia", timestamp: mins(240) },
    { id: "m2", text: "Anyone up for a rooftop sunset at Sky Garden this Saturday?", senderId: "c3", senderName: "Aisha & Tom", timestamp: mins(180) },
    { id: "m3", text: "We're in! 🙌 What time works for everyone?", senderId: "c5", senderName: "Zara & Daniel", timestamp: mins(120) },
  ],
  c2: [
    { id: "m1", text: "Great to connect with fellow founders. Let's share wins and intros here.", senderId: "c2", senderName: "Priya & James", timestamp: mins(300) },
    { id: "m2", text: "Hosting a casual networking dinner in Brixton next week — details soon.", senderId: "c4", senderName: "Oliver & Amara", timestamp: mins(90) },
  ],
};
