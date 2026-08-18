import { desc, eq, inArray, isNull, and } from "drizzle-orm";
import { db, activityEvents, profiles } from "@workspace/db";
import { publish } from "./realtime";

export type ActivityType = "like" | "vibe" | "follow" | "match" | "message";

/**
 * Record an inbound activity event for `recipientId` (best-effort — activity
 * is a side effect and must never fail the interaction that triggered it).
 */
export function recordActivity(
  recipientId: string,
  actorId: string,
  type: ActivityType,
  data: Record<string, unknown> = {},
): void {
  db.insert(activityEvents)
    .values({ accountId: recipientId, actorId, type, data })
    .then(() => publish(recipientId, { type: "activity" }))
    .catch(() => {});
}

export async function listActivity(accountId: string, limit = 100) {
  const rows = await db
    .select()
    .from(activityEvents)
    .where(eq(activityEvents.accountId, accountId))
    .orderBy(desc(activityEvents.createdAt))
    .limit(limit);
  const actorIds = [...new Set(rows.map((r) => r.actorId))];
  const actorRows = actorIds.length
    ? await db.select().from(profiles).where(inArray(profiles.accountId, actorIds))
    : [];
  const byId = new Map(actorRows.map((p) => [p.accountId, p]));
  return rows.map((r) => {
    const p = byId.get(r.actorId);
    const name = p
      ? p.accountType === "business" && p.businessName
        ? p.businessName
        : p.accountName || [p.name1, p.name2].filter(Boolean).join(" & ")
      : "A DuoDate member";
    return {
      id: r.id,
      type: r.type,
      actorId: r.actorId,
      actorName: name || "A DuoDate member",
      data: (r.data as Record<string, unknown>) ?? {},
      createdAt: r.createdAt.toISOString(),
      read: !!r.readAt,
    };
  });
}

export async function markAllActivityRead(accountId: string): Promise<void> {
  await db
    .update(activityEvents)
    .set({ readAt: new Date() })
    .where(and(eq(activityEvents.accountId, accountId), isNull(activityEvents.readAt)));
}
