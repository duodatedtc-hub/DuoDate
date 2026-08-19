import { and, eq, or } from "drizzle-orm";
import { audienceRestrictions, blocks, db } from "@workspace/db";

export type AudienceRestrictionScope = "post" | "story" | "profile";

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

/** Owners whose selected scope is hidden from this viewer. */
export async function restrictedOwnersForViewer(
  viewerId: string,
  scope: AudienceRestrictionScope,
): Promise<Set<string>> {
  const rows = await db
    .select({ ownerId: audienceRestrictions.ownerId })
    .from(audienceRestrictions)
    .where(
      and(
        eq(audienceRestrictions.restrictedAccountId, viewerId),
        eq(audienceRestrictions.scope, scope),
      ),
    );
  return new Set(rows.map((row) => row.ownerId));
}

/** Whether one owner has hidden a selected scope from this viewer. */
export async function isAudienceRestricted(
  ownerId: string,
  viewerId: string,
  scope: AudienceRestrictionScope,
): Promise<boolean> {
  if (ownerId === viewerId) return false;
  const row = await db.query.audienceRestrictions.findFirst({
    where: and(
      eq(audienceRestrictions.ownerId, ownerId),
      eq(audienceRestrictions.restrictedAccountId, viewerId),
      eq(audienceRestrictions.scope, scope),
    ),
  });
  return !!row;
}

/** Blocks and owner-controlled profile restrictions both prevent discovery interactions. */
export async function accountInteractionForbidden(
  actorId: string,
  targetOwnerId: string,
): Promise<boolean> {
  const [blocked, restricted] = await Promise.all([
    blockedEitherWay(actorId),
    isAudienceRestricted(targetOwnerId, actorId, "profile"),
  ]);
  return blocked.has(targetOwnerId) || restricted;
}
