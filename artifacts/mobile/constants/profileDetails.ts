// Personal detail options for duo (couple / friends) accounts.
// Shared across onboarding, edit-profile, and profile displays so the
// option lists and "Together for" parsing stay in one place.

export const PREFER_NOT = "Prefer not to say";

// Relationship status options, per account type.
// - Couple: romantic pair.
// - Duo (friends): platonic pairings.
// - Business: social pairings plus romantic (reps may be a couple too).
// - Group: any mix — chosen as MULTIPLE, stored comma-joined like faith.
export const COUPLE_RELATIONSHIP_STATUSES = ["Married", "Engaged"];
export const DUO_RELATIONSHIP_STATUSES = [
  "Friends",
  "Siblings",
  "Family",
  "Business partners",
];
export const BUSINESS_RELATIONSHIP_STATUSES = [
  "Friends",
  "Siblings",
  "Family",
  "Business partners",
  "Married",
  "Engaged",
  "Partners",
];
export const GROUP_RELATIONSHIP_STATUSES = [
  "Friends",
  "Family",
  "Business partners",
  "Married",
  "Engaged",
  "Partners",
  "Siblings",
];

// Back-compat alias — couple accounts. Existing imports keep working.
export const RELATIONSHIP_STATUSES = COUPLE_RELATIONSHIP_STATUSES;

export function relationshipStatusesFor(accountType?: string): string[] {
  switch (accountType) {
    case "friends":
      return DUO_RELATIONSHIP_STATUSES;
    case "business":
      return BUSINESS_RELATIONSHIP_STATUSES;
    case "group":
      return GROUP_RELATIONSHIP_STATUSES;
    case "couple":
    default:
      return COUPLE_RELATIONSHIP_STATUSES;
  }
}

// Group accounts may select several relationships at once; everyone else picks one.
export function relationshipIsMulti(accountType?: string): boolean {
  return accountType === "group";
}

// Multi-select relationships share the comma-joined storage format used by faith.
export function parseRelationships(value?: string | null): string[] {
  return parseFaiths(value);
}

export function toggleRelationship(
  current: string | undefined,
  opt: string,
): string {
  const list = parseRelationships(current);
  const idx = list.indexOf(opt);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(opt);
  }
  return joinFaiths(list);
}

// Family / children. Stored verbatim so displays need no extra formatting.
export const KIDS_OPTIONS = [
  "No kids",
  "1 kid",
  "2 kids",
  "3 kids",
  "4 kids",
  "5 kids",
  "6 kids",
  "7 kids",
  "8 kids",
  "9 kids",
  "10 kids",
  PREFER_NOT,
];

// Religion / belief options ordered for UK users. The first five are shown by
// default in pickers, with the remaining choices behind "Show more".
export const FAITH_PREVIEW_COUNT = 5;
export const FAITHS = [
  "Christianity",
  "Islam",
  "Hinduism",
  "Sikhism",
  "Judaism",
  "Buddhism",
  "Paganism",
  "Spiritual",
  "Bahá'í",
  "Jainism",
  "Zoroastrianism",
  "Rastafarianism",
  "Shinto",
  "Taoism",
  "Confucianism",
  "Scientology",
  "Unitarianism",
  "Jehovah's Witnesses",
  "Latter-day Saints",
  "No faith",
  "Other",
  PREFER_NOT,
];

// Faith is multi-select and stored as a comma-joined string so the existing
// single-value data (and API spec) stay valid. Duo/couple accounts may pick up
// to 2 faiths; group accounts up to 5.
export function faithMax(accountType?: string): number {
  return accountType === "group" ? 5 : 2;
}

export function parseFaiths(value?: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function joinFaiths(list: string[]): string {
  return list.join(", ");
}

// Toggles a faith option within the stored comma-joined string, honouring the
// per-account cap. When already at the cap, adding a new option is a no-op.
export function toggleFaith(
  current: string | undefined,
  opt: string,
  max: number,
): string {
  const list = parseFaiths(current);
  const idx = list.indexOf(opt);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else if (list.length < max) {
    list.push(opt);
  }
  return joinFaiths(list);
}

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Years for the "Together for" picker: current year down to 70 years back.
export function togetherYears(): number[] {
  const now = new Date().getFullYear();
  const years: number[] = [];
  for (let y = now; y >= now - 70; y--) years.push(y);
  return years;
}

// togetherSince is stored as "YYYY-MM" (1-based month).
export function parseTogether(
  value?: string | null,
): { year: number; month: number } | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{1,2})$/.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

export function makeTogether(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

// "March 2020" — the selected month + year.
export function togetherMonthYearLabel(value?: string | null): string | null {
  const p = parseTogether(value);
  if (!p) return null;
  return `${MONTHS[p.month - 1]} ${p.year}`;
}

// Friendly elapsed duration, e.g. "4 yrs 3 mos", "1 yr", "5 mos".
export function togetherDurationLabel(value?: string | null): string | null {
  const p = parseTogether(value);
  if (!p) return null;
  const now = new Date();
  let months = (now.getFullYear() - p.year) * 12 + (now.getMonth() + 1 - p.month);
  if (months < 0) months = 0;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "yr" : "yrs"}`);
  if (rem > 0) parts.push(`${rem} ${rem === 1 ? "mo" : "mos"}`);
  if (parts.length === 0) return "Just started";
  return parts.join(" ");
}

// "Our Story" Q&A — shown below the about section. Answers are stored as a
// string[] aligned to this question order (index = question index); an empty
// string means unanswered. The word "duo" is swapped to "group" for group
// accounts via duoQuestions().
export const DUO_QUESTION_COUNT = 5;
export const DUO_MAX_ANSWER = 50;

const DUO_QUESTIONS_BASE = [
  "What is your goal as a duo?",
  "How did you two first meet?",
  "What’s something you’ve learned from each other?",
  "What’s your “we can’t believe we did that” story?",
  "What’s one thing that has kept your duo strong?",
];

// Returns the question list for the given account type. For group accounts the
// word "duo" is replaced with "group".
export function duoQuestions(accountType?: string): string[] {
  if (accountType === "group") {
    return DUO_QUESTIONS_BASE.map((q) => q.replace(/duo/g, "group"));
  }
  return DUO_QUESTIONS_BASE;
}

// Pairs each question with its answer, filtering to answered entries only.
export function answeredDuoQA(
  answers: string[] | undefined,
  accountType?: string,
): { question: string; answer: string }[] {
  const questions = duoQuestions(accountType);
  return questions
    .map((question, i) => ({ question, answer: (answers?.[i] ?? "").trim() }))
    .filter((qa) => qa.answer.length > 0);
}

// True when none of the questions have been answered.
export function hasNoDuoAnswers(answers: string[] | undefined): boolean {
  return !answers || answers.every((a) => !a || !a.trim());
}
