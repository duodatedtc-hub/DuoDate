export type CircleType = "social" | "business";
export type CircleVisibility = "public" | "private";

export interface CircleRoom {
  id: string;
  name: string;
  type: CircleType;
  visibility: CircleVisibility;
  memberCount: number;
}

export interface CircleMessage {
  id: string;
  text?: string;
  media?: { uri: string; kind: "image" | "video" };
  senderId: string; // "me" for the current user, otherwise a member id
  senderName: string;
  timestamp: string;
}

export const INITIAL_CIRCLE_ROOMS: CircleRoom[] = [
  { id: "c1", name: "South London Socialites", type: "social", visibility: "public", memberCount: 6 },
  { id: "c2", name: "Brixton Founders", type: "business", visibility: "private", memberCount: 10 },
];

const now = Date.now();
const mins = (m: number) => new Date(now - m * 60000).toISOString();

export const INITIAL_CIRCLE_MESSAGES: Record<string, CircleMessage[]> = {
  c1: [
    { id: "m1", text: "Welcome to South London Socialites! 🎉 So glad to have more couples in here.", senderId: "u1", senderName: "Marcus & Sofia", timestamp: mins(240) },
    { id: "m2", text: "Anyone up for a rooftop sunset at Sky Garden this Saturday?", senderId: "u2", senderName: "Aisha & Tom", timestamp: mins(180) },
    { id: "m3", text: "We're in! 🙌 What time works for everyone?", senderId: "u3", senderName: "Zara & Daniel", timestamp: mins(120) },
  ],
  c2: [
    { id: "m1", text: "Great to connect with fellow founders. Let's share wins and intros here.", senderId: "u4", senderName: "Priya & James", timestamp: mins(300) },
    { id: "m2", text: "Hosting a casual networking dinner in Brixton next week — details soon.", senderId: "u5", senderName: "Oliver & Amara", timestamp: mins(90) },
  ],
};
