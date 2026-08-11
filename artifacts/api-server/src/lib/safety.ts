import { eq, or } from "drizzle-orm";
import { db, blocks } from "@workspace/db";

/**
 * Accounts that must never see, or be seen by, `accountId` — blocking is
 * enforced in BOTH directions in every content/discovery query.
 */
export async function blockedEitherWay(accountId: string): Promise<Set<string>> {
  const rows = await db
    .select()
    .from(blocks)
    .where(or(eq(blocks.blockerId, accountId), eq(blocks.blockedId, accountId)));
  const set = new Set<string>();
  for (const r of rows) {
    set.add(r.blockerId === accountId ? r.blockedId : r.blockerId);
  }
  return set;
}
