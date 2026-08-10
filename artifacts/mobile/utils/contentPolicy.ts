import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Frontend-only content/copyright policy helpers.
 *
 * - OWNERSHIP_CONFIRM_TEXT: the confirmation every upload composer must show.
 * - scanForCopyright: naive keyword scan simulating automated copyright
 *   detection (real detection is a backend feature — see Content Policy).
 * - Strike system: persisted strike records with a render-derived ladder
 *   (warning → upload restriction → account review → suspension).
 */

export const OWNERSHIP_CONFIRM_TEXT =
  "I confirm I own this content or have permission to share it";

export const BUSINESS_OWNERSHIP_CONFIRM_TEXT =
  "I confirm my business owns or is licensed to use this logo, imagery and promotional content";

// Obvious unlicensed-media signals for the simulated scan.
const COPYRIGHT_TERMS = [
  "full movie",
  "full episode",
  "hd movie",
  "official music video",
  "no copyright intended",
  "credits to the owner",
  "i do not own this",
  "leaked",
  "free download",
  "camrip",
  "live broadcast",
  "pay-per-view",
];

export interface CopyrightScanResult {
  flagged: boolean;
  term?: string;
}

export function scanForCopyright(text: string): CopyrightScanResult {
  const lower = (text || "").toLowerCase();
  const term = COPYRIGHT_TERMS.find((t) => lower.includes(t));
  return term ? { flagged: true, term } : { flagged: false };
}

// ── Strikes ──

export interface StrikeRecord {
  id: string;
  reason: string;
  timestamp: number;
}

const STRIKES_KEY = "@duodate:copyrightStrikes";

export async function getStrikes(): Promise<StrikeRecord[]> {
  const raw = await AsyncStorage.getItem(STRIKES_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as StrikeRecord[];
  } catch {
    return [];
  }
}

export async function addStrike(reason: string): Promise<StrikeRecord[]> {
  const strikes = await getStrikes();
  strikes.push({ id: `strike-${Date.now()}`, reason, timestamp: Date.now() });
  await AsyncStorage.setItem(STRIKES_KEY, JSON.stringify(strikes));
  return strikes;
}

export type AccountStanding =
  | "good"
  | "warning"
  | "upload_restricted"
  | "under_review"
  | "suspended";

const UPLOAD_RESTRICTION_MS = 72 * 60 * 60 * 1000; // 72h after 2nd strike

export function deriveStanding(strikes: StrikeRecord[]): AccountStanding {
  if (strikes.length === 0) return "good";
  if (strikes.length === 1) return "warning";
  if (strikes.length === 2) {
    const second = strikes[1];
    return Date.now() - second.timestamp < UPLOAD_RESTRICTION_MS
      ? "upload_restricted"
      : "warning";
  }
  if (strikes.length === 3) return "under_review";
  return "suspended";
}

export function standingLabel(standing: AccountStanding): string {
  switch (standing) {
    case "good": return "Good standing";
    case "warning": return "Warning issued";
    case "upload_restricted": return "Uploads temporarily restricted";
    case "under_review": return "Account under review";
    case "suspended": return "Suspended (repeated violations)";
  }
}

/** True while the strike ladder blocks new uploads. */
export function isUploadRestricted(strikes: StrikeRecord[]): boolean {
  const s = deriveStanding(strikes);
  return s === "upload_restricted" || s === "suspended";
}

/**
 * Strikes that still count against the account: a strike whose appeal was
 * upheld is excluded. This is THE effective-strike calculation — the
 * Moderation Centre and the publish guard must both use it.
 */
export async function getEffectiveStrikes(): Promise<StrikeRecord[]> {
  const [strikes, appeals] = await Promise.all([getStrikes(), getAppeals()]);
  return strikes.filter((st) => {
    const appeal = appeals.find((a) => a.caseId === st.id);
    return !(appeal && deriveCaseStatus(st.id, st.timestamp, appeal) === "appeal_upheld");
  });
}

/**
 * Central pre-publish policy guard. Every media publishing route (feed
 * composer, direct story, profile uploads, business posts, bucket/challenge
 * shares) must call this before publishing.
 */
export async function checkUploadAllowed(): Promise<{ allowed: boolean; reason?: string }> {
  const effective = await getEffectiveStrikes();
  const standing = deriveStanding(effective);
  if (standing === "suspended") {
    return {
      allowed: false,
      reason:
        "Your account is suspended for repeated content violations. See the Moderation Centre in Settings.",
    };
  }
  if (standing === "upload_restricted") {
    return {
      allowed: false,
      reason:
        "Uploads are temporarily restricted after repeated copyright strikes. Check the Moderation Centre in Settings.",
    };
  }
  return { allowed: true };
}

// ── Appeals (per moderation case / strike) ──

const APPEALS_KEY = "@duodate:moderationAppeals";

export interface AppealRecord {
  caseId: string;
  timestamp: number;
}

export async function getAppeals(): Promise<AppealRecord[]> {
  const raw = await AsyncStorage.getItem(APPEALS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as AppealRecord[];
  } catch {
    return [];
  }
}

export async function addAppeal(caseId: string): Promise<AppealRecord[]> {
  const appeals = await getAppeals();
  if (!appeals.some((a) => a.caseId === caseId)) {
    appeals.push({ caseId, timestamp: Date.now() });
    await AsyncStorage.setItem(APPEALS_KEY, JSON.stringify(appeals));
  }
  return appeals;
}

// ── Render-derived moderation case status ──
// Simulates the review pipeline without a backend: cases resolve a short
// while after they're filed, deterministically per-case.

export type CaseStatus = "under_review" | "removed" | "dismissed" | "appeal_review" | "appeal_upheld" | "appeal_denied";

const REVIEW_MS = 90 * 1000; // simulated review window
const APPEAL_MS = 90 * 1000;

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function deriveCaseStatus(
  caseId: string,
  filedAt: number,
  appeal?: AppealRecord
): CaseStatus {
  if (Date.now() - filedAt < REVIEW_MS) return "under_review";
  const removed = hashId(caseId) % 3 !== 0; // ~2/3 of reports are upheld
  if (!removed) return "dismissed";
  if (!appeal) return "removed";
  if (Date.now() - appeal.timestamp < APPEAL_MS) return "appeal_review";
  return hashId(caseId + "appeal") % 2 === 0 ? "appeal_upheld" : "appeal_denied";
}

export function caseStatusLabel(status: CaseStatus): string {
  switch (status) {
    case "under_review": return "Under review";
    case "removed": return "Content removed";
    case "dismissed": return "Reviewed — no action";
    case "appeal_review": return "Appeal under review";
    case "appeal_upheld": return "Appeal upheld — restored";
    case "appeal_denied": return "Appeal denied";
  }
}
