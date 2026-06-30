// Personal detail options for duo (couple / friends) accounts.
// Shared across onboarding, edit-profile, and profile displays so the
// option lists and "Together for" parsing stay in one place.

export const PREFER_NOT = "Prefer not to say";

// Relationship status — couple accounts only.
export const RELATIONSHIP_STATUSES = ["Partners", "Married", PREFER_NOT];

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

// Faith / religion — major faiths plus "No faith" and "Prefer not to say".
export const FAITHS = [
  "Christianity",
  "Islam",
  "Hinduism",
  "Buddhism",
  "Judaism",
  "Sikhism",
  "Jainism",
  "Bahá'í",
  "Shinto",
  "Taoism",
  "Spiritual",
  "No faith",
  PREFER_NOT,
];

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
  "How long have you been a duo?",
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
