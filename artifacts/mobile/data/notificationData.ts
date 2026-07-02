export type NotificationType =
  | "match"
  | "vibe"
  | "like"
  | "message"
  | "system"
  | "challenge"
  | "weekend"
  | "recommendation"
  | "nearby"
  | "duoconnect";

export interface MockNotification {
  id: string;
  type: NotificationType;
  coupleId?: string;
  minutesAgo: number;
  /** Custom copy for system-style notifications (challenge/weekend/etc). */
  title?: string;
  body?: string;
  /** Optional in-app route to open when tapped. */
  route?: string;
}

/**
 * Incoming activity that isn't already derivable from AppContext state
 * (matches + conversations are derived live in the notifications screen).
 * These simulate other couples showing interest in you.
 */
export const MOCK_NOTIFICATIONS: MockNotification[] = [
  { id: "n_like_c5", type: "like", coupleId: "c5", minutesAgo: 18 },
  {
    id: "n_challenge_week",
    type: "challenge",
    minutesAgo: 30,
    title: "New weekly challenge",
    body: "This week's dare just dropped — take it on together.",
    route: "/challenges",
  },
  { id: "n_vibe_c3", type: "vibe", coupleId: "c3", minutesAgo: 47 },
  {
    id: "n_duoconnect_daily",
    type: "duoconnect",
    minutesAgo: 55,
    title: "A new Duo Connect question",
    body: "A fresh question is ready — answer it together to reveal.",
    route: "/duo-connect",
  },
  {
    id: "n_weekend_free",
    type: "weekend",
    minutesAgo: 80,
    title: "Duos are free this weekend",
    body: "Several couples near you are free — see who's about.",
    route: "/weekend",
  },
  { id: "n_like_c6", type: "like", coupleId: "c6", minutesAgo: 95 },
  {
    id: "n_reco_new",
    type: "recommendation",
    minutesAgo: 140,
    title: "New local recommendation",
    body: "A couple near you shared a spot worth checking out.",
    route: "/recommendations",
  },
  { id: "n_vibe_c7", type: "vibe", coupleId: "c7", minutesAgo: 210 },
  {
    id: "n_nearby_activity",
    type: "nearby",
    minutesAgo: 260,
    title: "Activity near you",
    body: "Duos around you have been out and about — take a look.",
    route: "/nearby",
  },
  { id: "n_like_c8", type: "like", coupleId: "c8", minutesAgo: 320 },
  { id: "n_like_c4", type: "like", coupleId: "c4", minutesAgo: 1440 },
  { id: "n_welcome", type: "system", minutesAgo: 2880 },
];
