/**
 * DuoDate "Send Vibe" gesture system.
 *
 * A vibe is a small social gesture sent from one duo to another — NOT a dating
 * reaction. Each vibe carries a friendly meaning. Vibes are a stronger signal
 * than a Follow but lighter than a full connection/match.
 */
export interface VibeOption {
  id: string;
  emoji: string;
  title: string;
  meaning: string;
  purpose: string;
}

export const VIBE_OPTIONS: VibeOption[] = [
  {
    id: "coffee",
    emoji: "☕",
    title: "Coffee",
    meaning: "Let's chat",
    purpose: "A casual, low-pressure way to show interest and start a conversation.",
  },
  {
    id: "wine",
    emoji: "🍷",
    title: "Wine",
    meaning: "Let's socialise",
    purpose: "For duos who feel they would get along and want to connect.",
  },
  {
    id: "snack",
    emoji: "🍿",
    title: "Snack",
    meaning: "We like your vibe",
    purpose: "A friendly interaction showing appreciation for another duo's profile.",
  },
  {
    id: "puzzle",
    emoji: "🧩",
    title: "Puzzle Piece",
    meaning: "Same energy",
    purpose: "For duos with shared interests, personalities, or lifestyles.",
  },
  {
    id: "spark",
    emoji: "✨",
    title: "Spark",
    meaning: "You stood out",
    purpose: "A stronger signal that the duo caught their attention.",
  },
  {
    id: "handshake",
    emoji: "🤝",
    title: "Handshake",
    meaning: "Let's connect",
    purpose: "A direct social connection request.",
  },
  {
    id: "plant",
    emoji: "🌱",
    title: "Plant",
    meaning: "Grow the connection",
    purpose: "For duos interested in building a longer-term friendship/community connection.",
  },
];

export function getVibe(id: string): VibeOption | undefined {
  return VIBE_OPTIONS.find((v) => v.id === id);
}

export interface SentVibe {
  id: string;
  coupleId: string;
  vibeId: string;
  timestamp: string;
}

export interface ReceivedVibe {
  id: string;
  /** The duo who sent it. Hidden from free users in the UI. */
  fromCoupleId: string;
  vibeId: string;
  timestamp: string;
}
