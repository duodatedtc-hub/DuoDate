export type NotificationType = "match" | "vibe" | "like" | "message" | "system";

export interface MockNotification {
  id: string;
  type: NotificationType;
  coupleId?: string;
  minutesAgo: number;
}

/**
 * Incoming activity that isn't already derivable from AppContext state
 * (matches + conversations are derived live in the notifications screen).
 * These simulate other couples showing interest in you.
 */
export const MOCK_NOTIFICATIONS: MockNotification[] = [
  { id: "n_like_c5", type: "like", coupleId: "c5", minutesAgo: 18 },
  { id: "n_vibe_c3", type: "vibe", coupleId: "c3", minutesAgo: 47 },
  { id: "n_like_c6", type: "like", coupleId: "c6", minutesAgo: 95 },
  { id: "n_vibe_c7", type: "vibe", coupleId: "c7", minutesAgo: 210 },
  { id: "n_like_c8", type: "like", coupleId: "c8", minutesAgo: 320 },
  { id: "n_like_c4", type: "like", coupleId: "c4", minutesAgo: 1440 },
  { id: "n_welcome", type: "system", minutesAgo: 2880 },
];
