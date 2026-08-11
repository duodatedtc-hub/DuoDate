import { count, eq } from "drizzle-orm";
import { db, strikes } from "@workspace/db";

/**
 * Server-side copyright/content policy — mirrors the mobile keyword scan so
 * captions are checked authoritatively on upload, not just in the client.
 */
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

export function scanForCopyright(text: string): { flagged: boolean; term?: string } {
  const lower = (text || "").toLowerCase();
  const term = COPYRIGHT_TERMS.find((t) => lower.includes(t));
  return term ? { flagged: true, term } : { flagged: false };
}

/** Strikes at which uploads are refused outright (account under review). */
const STRIKE_UPLOAD_BLOCK = 3;

export async function recordStrike(accountId: string, reason: string, term?: string) {
  await db.insert(strikes).values({ accountId, reason, term: term ?? null });
}

export async function uploadsBlocked(accountId: string): Promise<boolean> {
  const [row] = await db
    .select({ n: count() })
    .from(strikes)
    .where(eq(strikes.accountId, accountId));
  return (row?.n ?? 0) >= STRIKE_UPLOAD_BLOCK;
}

/**
 * Run the copyright policy for an upload: refuses when the account already
 * has too many strikes, and records a new strike when the caption trips the
 * scan. Returns an error message to send as 422, or null when allowed.
 */
export async function enforceUploadPolicy(
  accountId: string,
  caption: string,
): Promise<string | null> {
  if (await uploadsBlocked(accountId)) {
    return "Uploads are restricted while your account is under review";
  }
  const scan = scanForCopyright(caption);
  if (scan.flagged) {
    await recordStrike(accountId, "Copyright policy: flagged caption", scan.term);
    return `This looks like copyrighted content ("${scan.term}") — it can't be posted`;
  }
  return null;
}
