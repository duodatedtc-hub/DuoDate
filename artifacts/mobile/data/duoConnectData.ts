// Duo Connect — a private, members-only space where the holders of a single
// DuoDate account (couple / duo / group / business) answer fun, meaningful
// questions and take on weekly challenges together. Frontend-only: everything
// here is static content; live state lives in AppContext and persists to
// AsyncStorage.
//
// Questions are account-type specific. Couple / friends / group accounts share
// the universal ("all") pool plus their own audience-tagged questions. Business
// accounts are a separate track: they see ONLY business-audience questions
// (team / brand / growth prompts) and never the couple-flavoured universal pool.

export type DuoAudience = "all" | "couple" | "friends" | "group" | "business";

export type DuoQuestionType =
  | "text" // free-text response
  | "choice" // pick one of several options (multiple choice / poll)
  | "this-or-that" // pick one of exactly two options
  | "emoji" // answer using only emoji
  | "photo" // take/upload a photo
  | "video"; // record/upload a short video

export interface DuoCategory {
  key: string;
  label: string;
  emoji: string;
}

export interface DuoConnectQuestion {
  id: string;
  category: string; // DuoCategory.key
  type: DuoQuestionType;
  prompt: string;
  /** Options for "choice" / "this-or-that" question types. */
  options?: string[];
  /** Which account types this question is suitable for. */
  audience: DuoAudience;
}

export interface WeeklyDuoChallenge {
  id: string;
  title: string;
  emoji: string;
  description: string;
}

export const DUO_CATEGORIES: DuoCategory[] = [
  { key: "relationship", label: "Relationship", emoji: "❤️" },
  { key: "funny", label: "Funny", emoji: "😂" },
  { key: "travel", label: "Travel", emoji: "🌍" },
  { key: "food", label: "Food", emoji: "🍕" },
  { key: "entertainment", label: "Entertainment", emoji: "🎬" },
  { key: "music", label: "Music", emoji: "🎵" },
  { key: "home", label: "Home", emoji: "🏡" },
  { key: "family", label: "Family", emoji: "👶" },
  { key: "goals", label: "Goals", emoji: "🎯" },
  { key: "career", label: "Career", emoji: "💼" },
  { key: "deep", label: "Deep Conversations", emoji: "🧠" },
  { key: "memories", label: "Memories", emoji: "💭" },
  { key: "dreams", label: "Dream Experiences", emoji: "✈️" },
  { key: "would-you-rather", label: "Would You Rather", emoji: "🎲" },
  { key: "this-or-that", label: "This or That", emoji: "🔥" },
  { key: "random", label: "Random", emoji: "🎉" },
  { key: "personality", label: "Personality", emoji: "🧩" },
  { key: "friendship", label: "Friendship", emoji: "🤝" },
  { key: "teamwork", label: "Teamwork", emoji: "🏆" },
];

const CATEGORY_MAP: Record<string, DuoCategory> = Object.fromEntries(
  DUO_CATEGORIES.map((c) => [c.key, c]),
);

export function duoCategoryMeta(key: string): DuoCategory {
  return CATEGORY_MAP[key] ?? { key, label: "Random", emoji: "🎉" };
}

export const DUO_QUESTION_BANK: DuoConnectQuestion[] = [
  // ── Universal (all account types) ──
  { id: "q_smile", category: "random", type: "text", prompt: "What made you smile today?", audience: "all" },
  { id: "q_weekend", category: "goals", type: "text", prompt: "What should we do this weekend?", audience: "all" },
  { id: "q_travel_next", category: "travel", type: "text", prompt: "Where should we travel next?", audience: "all" },
  { id: "q_million", category: "dreams", type: "text", prompt: "If we had £1 million, what would we do first?", audience: "all" },
  { id: "q_fav_memory", category: "memories", type: "text", prompt: "What's your favourite memory together?", audience: "all" },
  { id: "q_island", category: "funny", type: "text", prompt: "Who would survive longest on a deserted island?", audience: "all" },
  { id: "q_business", category: "career", type: "text", prompt: "If we opened a business tomorrow, what would it be?", audience: "all" },
  { id: "q_always_wanted", category: "dreams", type: "text", prompt: "What's one thing you've always wanted us to do?", audience: "all" },
  { id: "q_song", category: "music", type: "text", prompt: "What song describes us?", audience: "all" },
  { id: "q_dinner_tonight", category: "food", type: "text", prompt: "If we could eat anything tonight, what would it be?", audience: "all" },
  { id: "q_beach_mountains", category: "this-or-that", type: "this-or-that", prompt: "Which would you choose?", options: ["Beach 🏖", "Mountains 🏔"], audience: "all" },
  { id: "q_night_day", category: "this-or-that", type: "this-or-that", prompt: "You're more of a...", options: ["Night owl 🦉", "Early bird 🐦"], audience: "all" },
  { id: "q_stay_go", category: "this-or-that", type: "this-or-that", prompt: "Ideal Friday night?", options: ["Night in 🍿", "Night out 🌃"], audience: "all" },
  { id: "q_holiday_style", category: "travel", type: "choice", prompt: "Our perfect holiday is...", options: ["Adventure & hiking", "Relaxing by the sea", "City & culture", "Food & wine tour"], audience: "all" },
  { id: "q_cuisine", category: "food", type: "choice", prompt: "Vote for tonight's cuisine", options: ["Italian 🍝", "Japanese 🍣", "Indian 🍛", "Mexican 🌮"], audience: "all" },
  { id: "q_mood_emoji", category: "personality", type: "emoji", prompt: "Describe your mood right now — emoji only!", audience: "all" },
  { id: "q_us_emoji", category: "relationship", type: "emoji", prompt: "Sum up us in three emojis", audience: "all" },
  { id: "q_photo_place", category: "memories", type: "photo", prompt: "Take a photo of your favourite place right now", audience: "all" },
  { id: "q_photo_view", category: "random", type: "photo", prompt: "Snap whatever's in front of you", audience: "all" },
  { id: "q_video_hi", category: "funny", type: "video", prompt: "Record a 10-second hello to each other", audience: "all" },
  { id: "q_wyr_travel", category: "would-you-rather", type: "this-or-that", prompt: "Would you rather...", options: ["Travel the world for a year", "Own your dream home"], audience: "all" },
  { id: "q_wyr_talent", category: "would-you-rather", type: "this-or-that", prompt: "Would you rather have the ability to...", options: ["Fly ✈️", "Be invisible 👻"], audience: "all" },
  { id: "q_appreciate", category: "deep", type: "text", prompt: "What's one thing you appreciate about the other?", audience: "all" },
  { id: "q_goal_year", category: "goals", type: "text", prompt: "What's one goal we should smash this year?", audience: "all" },

  // ── Couples ──
  { id: "q_first_impression", category: "relationship", type: "text", prompt: "What was your first impression of me?", audience: "couple" },
  { id: "q_fav_together", category: "relationship", type: "text", prompt: "What's your favourite thing we do together?", audience: "couple" },
  { id: "q_recreate_date", category: "relationship", type: "text", prompt: "What date should we recreate?", audience: "couple" },
  { id: "q_first_smile", category: "relationship", type: "text", prompt: "What was the moment you knew?", audience: "couple" },
  { id: "q_love_language", category: "relationship", type: "choice", prompt: "Your love language is mostly...", options: ["Quality time", "Words of affirmation", "Acts of service", "Physical touch", "Gifts"], audience: "couple" },

  // ── Duos / friends ──
  { id: "q_book_trip", category: "friendship", type: "text", prompt: "Which trip should we book next?", audience: "friends" },
  { id: "q_competitive", category: "friendship", type: "text", prompt: "Who's more competitive?", audience: "friends" },
  { id: "q_funniest", category: "memories", type: "text", prompt: "What's our funniest memory?", audience: "friends" },
  { id: "q_who_pays", category: "funny", type: "text", prompt: "Who always ends up paying?", audience: "friends" },

  // ── Groups ──
  { id: "q_group_activity", category: "teamwork", type: "text", prompt: "What should our next group activity be?", audience: "group" },
  { id: "q_arrives_first", category: "funny", type: "text", prompt: "Who always arrives first?", audience: "group" },
  { id: "q_group_memory", category: "memories", type: "text", prompt: "What's our best group memory?", audience: "group" },
  { id: "q_group_trip", category: "travel", type: "choice", prompt: "Vote for our next group trip", options: ["Beach getaway", "City break", "Festival weekend", "Countryside escape"], audience: "group" },

  // ── Business (team / brand / growth — never mixed with the couple pool) ──
  { id: "q_biz_win", category: "career", type: "text", prompt: "What's one win we should celebrate this week?", audience: "business" },
  { id: "q_biz_goal90", category: "goals", type: "text", prompt: "What's our biggest goal for the next 90 days?", audience: "business" },
  { id: "q_biz_edge", category: "teamwork", type: "text", prompt: "What's one thing we do better than anyone else?", audience: "business" },
  { id: "q_biz_known", category: "deep", type: "text", prompt: "What do we want to be known for?", audience: "business" },
  { id: "q_biz_ideal_client", category: "career", type: "text", prompt: "Which couple or group would love what we offer?", audience: "business" },
  { id: "q_biz_focus", category: "goals", type: "choice", prompt: "Where should we focus next?", options: ["New customers", "Better product", "Partnerships", "Brand & marketing"], audience: "business" },
  { id: "q_biz_growth_style", category: "teamwork", type: "this-or-that", prompt: "Our growth style is more...", options: ["Move fast 🚀", "Build to last 🧱"], audience: "business" },
  { id: "q_biz_collab", category: "career", type: "text", prompt: "What's one collaboration we should chase?", audience: "business" },
  { id: "q_biz_popup", category: "random", type: "text", prompt: "If we ran a pop-up in South London, where would it be?", audience: "business" },
  { id: "q_biz_proud", category: "memories", type: "text", prompt: "What's a moment that made us proud of the business?", audience: "business" },
  { id: "q_biz_lunch", category: "food", type: "choice", prompt: "Team lunch this week?", options: ["Italian 🍝", "Japanese 🍣", "Street food 🌮", "Something new 🍽"], audience: "business" },
  { id: "q_biz_thanks", category: "deep", type: "text", prompt: "What's one thing our customers always thank us for?", audience: "business" },
  { id: "q_biz_ship", category: "goals", type: "text", prompt: "What's one small improvement we could ship this month?", audience: "business" },
  { id: "q_biz_viral", category: "would-you-rather", type: "this-or-that", prompt: "For the brand, would you rather...", options: ["Go viral once", "Steady loyal fans"], audience: "business" },
  { id: "q_biz_five_years", category: "dreams", type: "text", prompt: "Where do we want the business to be in five years?", audience: "business" },
  { id: "q_biz_brand_emoji", category: "personality", type: "emoji", prompt: "Sum up our brand in three emojis", audience: "business" },
  { id: "q_biz_dream_client", category: "career", type: "text", prompt: "Who's a dream client or partner to work with?", audience: "business" },
  { id: "q_biz_vibe", category: "this-or-that", type: "this-or-that", prompt: "Our brand vibe is more...", options: ["Premium & polished ✨", "Fun & approachable 😄"], audience: "business" },
];

export const WEEKLY_DUO_CHALLENGES: WeeklyDuoChallenge[] = [
  { id: "wc_cook", title: "Cook dinner together", emoji: "🍳", description: "Pick a recipe none of you have tried and make it together." },
  { id: "wc_film", title: "Watch a film together", emoji: "🎬", description: "Take turns choosing — no phones, popcorn required." },
  { id: "wc_new_place", title: "Visit somewhere new", emoji: "🗺", description: "Explore a spot in South London you've never been to." },
  { id: "wc_phonefree", title: "Have a phone-free evening", emoji: "📵", description: "Switch off and be fully present for one whole evening." },
  { id: "wc_walk", title: "Go for a walk together", emoji: "🚶", description: "Get outside, move, and talk about your week." },
  { id: "wc_gratitude", title: "Share three gratitudes", emoji: "🙏", description: "Each tell the others three things you're grateful for." },
  { id: "wc_playlist", title: "Build a shared playlist", emoji: "🎧", description: "Everyone adds five songs that remind you of each other." },
];

/** 48 hours in milliseconds — the cadence of the shared daily question. */
export const DAILY_PERIOD_MS = 48 * 60 * 60 * 1000;
/** 7 days in milliseconds — the cadence of the weekly challenge. */
export const WEEKLY_PERIOD_MS = 7 * 24 * 60 * 60 * 1000;

function audienceFor(accountType?: string): DuoAudience {
  if (accountType === "couple") return "couple";
  if (accountType === "friends") return "friends";
  if (accountType === "group") return "group";
  if (accountType === "business") return "business";
  return "all";
}

/** Swap "duo" → "group" wording for group accounts, mirroring Our Story Q&A. */
function phraseFor(prompt: string, accountType?: string): string {
  if (accountType !== "group") return prompt;
  return prompt
    .replace(/\bduo\b/gi, "group")
    .replace(/\bthe other\b/gi, "the group");
}

/**
 * Questions suitable for a given account type.
 * - Business accounts get ONLY business-audience questions (the couple-flavoured
 *   universal pool never applies to them).
 * - Everyone else gets the universal ("all") pool plus their own audience.
 */
export function duoConnectQuestions(accountType?: string): DuoConnectQuestion[] {
  const aud = audienceFor(accountType);
  const pool =
    aud === "business"
      ? DUO_QUESTION_BANK.filter((q) => q.audience === "business")
      : DUO_QUESTION_BANK.filter(
          (q) => q.audience === "all" || q.audience === aud,
        );
  return pool.map((q) => ({ ...q, prompt: phraseFor(q.prompt, accountType) }));
}

/** Questions in a specific category for a given account type. */
export function duoConnectQuestionsByCategory(
  categoryKey: string,
  accountType?: string,
): DuoConnectQuestion[] {
  return duoConnectQuestions(accountType).filter(
    (q) => q.category === categoryKey,
  );
}

/** The zero-based index of the current 48h period since the anchor. */
export function dailyPeriodIndex(anchor: number, now: number = Date.now()): number {
  return Math.max(0, Math.floor((now - anchor) / DAILY_PERIOD_MS));
}

/** The stable instance id for the current shared daily question. */
export function dailyInstanceId(anchor: number, now: number = Date.now()): string {
  return `daily-${dailyPeriodIndex(anchor, now)}`;
}

/** Deterministically rotate through the eligible pool every 48 hours. */
export function currentDailyQuestion(
  anchor: number,
  accountType?: string,
  now: number = Date.now(),
): DuoConnectQuestion {
  const pool = duoConnectQuestions(accountType);
  const idx = dailyPeriodIndex(anchor, now) % pool.length;
  return pool[idx];
}

/** Ms until the next 48h question unlocks. */
export function msUntilNextDaily(anchor: number, now: number = Date.now()): number {
  const next = anchor + (dailyPeriodIndex(anchor, now) + 1) * DAILY_PERIOD_MS;
  return Math.max(0, next - now);
}

/** The stable id for the current weekly challenge window. */
export function weeklyChallengeInstanceId(anchor: number, now: number = Date.now()): string {
  const idx = Math.max(0, Math.floor((now - anchor) / WEEKLY_PERIOD_MS));
  return `week-${idx}`;
}

/** Deterministically rotate through the challenge pool every week. */
export function currentWeeklyChallenge(
  anchor: number,
  now: number = Date.now(),
): WeeklyDuoChallenge {
  const idx = Math.max(0, Math.floor((now - anchor) / WEEKLY_PERIOD_MS));
  return WEEKLY_DUO_CHALLENGES[idx % WEEKLY_DUO_CHALLENGES.length];
}

/** Look up a question by id (used by sent questions referencing the bank). */
export function getDuoQuestion(id: string): DuoConnectQuestion | undefined {
  return DUO_QUESTION_BANK.find((q) => q.id === id);
}

/** Sentinel used by sent questions addressed to the whole account. */
export const DUO_EVERYONE = "everyone";

/**
 * The canonical set of members who must answer a sent question before it
 * reveals. Direct sends require BOTH the asker and the recipient; "everyone"
 * sends require all current members. Filtered to current members so a removed
 * member never blocks a reveal forever. Shared by the send + history screens so
 * gating never drifts between surfaces.
 */
export function sentQuestionResponders(
  sent: { fromMember: string; toMember: string },
  members: string[],
): string[] {
  if (sent.toMember === DUO_EVERYONE) return members;
  return Array.from(new Set([sent.fromMember, sent.toMember])).filter((m) =>
    members.includes(m),
  );
}
