import { Router, type IRouter } from "express";
import { and, eq, or } from "drizzle-orm";
import {
  accounts,
  audienceRestrictions,
  db,
  blocks,
  flagReports,
  follows,
  likes,
  matches,
  vibeSends,
} from "@workspace/db";
import {
  CreateBlockBody,
  CreateReportBody,
  PutAudienceRestrictionsBody,
  SendVibeBody,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import {
  accountInteractionForbidden,
  blockedEitherWay,
  restrictedOwnersForViewer,
} from "../lib/safety";
import { recordActivity } from "../lib/activity";

const router: IRouter = Router();
const AUDIENCE_SCOPES = ["post", "story", "profile"] as const;

async function readAudienceRestrictions(ownerId: string) {
  const rows = await db
    .select()
    .from(audienceRestrictions)
    .where(eq(audienceRestrictions.ownerId, ownerId));
  return {
    post: rows.filter((row) => row.scope === "post").map((row) => row.restrictedAccountId),
    story: rows.filter((row) => row.scope === "story").map((row) => row.restrictedAccountId),
    profile: rows.filter((row) => row.scope === "profile").map((row) => row.restrictedAccountId),
  };
}

function toApiVibe(r: typeof vibeSends.$inferSelect) {
  return {
    id: r.id,
    fromAccountId: r.fromAccountId,
    toAccountId: r.toAccountId,
    vibeId: r.vibeId,
    createdAt: r.createdAt.toISOString(),
  };
}

router.get("/vibes", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const [rows, blocked, restrictedOwners] = await Promise.all([
    db
      .select()
      .from(vibeSends)
      .where(
        or(eq(vibeSends.fromAccountId, accountId), eq(vibeSends.toAccountId, accountId)),
      ),
    blockedEitherWay(accountId),
    restrictedOwnersForViewer(accountId, "profile"),
  ]);
  const visible = rows.filter(
    (r) =>
      !blocked.has(r.fromAccountId) &&
      !blocked.has(r.toAccountId) &&
      !restrictedOwners.has(r.fromAccountId) &&
      !restrictedOwners.has(r.toAccountId),
  );
  res.json({
    sent: visible.filter((r) => r.fromAccountId === accountId).map(toApiVibe),
    received: visible.filter((r) => r.toAccountId === accountId).map(toApiVibe),
  });
});

router.post("/vibes", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const parsed = SendVibeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid vibe" });
    return;
  }
  const { toId, vibeId } = parsed.data;
  if (toId === accountId) {
    res.status(400).json({ error: "Cannot vibe yourself" });
    return;
  }
  if (await accountInteractionForbidden(accountId, toId)) {
    res.status(403).json({ error: "You can't interact with this account" });
    return;
  }
  // One active vibe per sender→target pair — a re-send replaces it.
  const existing = await db.query.vibeSends.findFirst({
    where: and(eq(vibeSends.fromAccountId, accountId), eq(vibeSends.toAccountId, toId)),
  });
  await db
    .insert(vibeSends)
    .values({ fromAccountId: accountId, toAccountId: toId, vibeId })
    .onConflictDoUpdate({
      target: [vibeSends.fromAccountId, vibeSends.toAccountId],
      set: { vibeId, createdAt: new Date() },
    });
  // Notify only when the vibe is new or actually changed (no retry flood).
  if (!existing || existing.vibeId !== vibeId) {
    recordActivity(toId, accountId, "vibe", { vibeId });
  }
  res.json({ ok: true });
});

router.delete("/vibes/:toId", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  await db
    .delete(vibeSends)
    .where(
      and(
        eq(vibeSends.fromAccountId, accountId),
        eq(vibeSends.toAccountId, String(req.params.toId)),
      ),
    );
  res.json({ ok: true });
});

router.get("/blocks", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const rows = await db.select().from(blocks).where(eq(blocks.blockerId, accountId));
  res.json({ blocked: rows.map((r) => r.blockedId) });
});

router.post("/blocks", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const parsed = CreateBlockBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid target" });
    return;
  }
  const toId = parsed.data.toId;
  if (toId === accountId) {
    res.status(400).json({ error: "Cannot block yourself" });
    return;
  }
  await db
    .insert(blocks)
    .values({ blockerId: accountId, blockedId: toId })
    .onConflictDoNothing();
  // Blocking severs the existing relationship in both directions.
  await Promise.all([
    db
      .delete(follows)
      .where(
        or(
          and(eq(follows.followerId, accountId), eq(follows.followingId, toId)),
          and(eq(follows.followerId, toId), eq(follows.followingId, accountId)),
        ),
      ),
    db
      .delete(matches)
      .where(
        or(
          and(eq(matches.accountAId, accountId), eq(matches.accountBId, toId)),
          and(eq(matches.accountAId, toId), eq(matches.accountBId, accountId)),
        ),
      ),
    db
      .delete(likes)
      .where(
        or(
          and(eq(likes.fromAccountId, accountId), eq(likes.toAccountId, toId)),
          and(eq(likes.fromAccountId, toId), eq(likes.toAccountId, accountId)),
        ),
      ),
    db
      .delete(vibeSends)
      .where(
        or(
          and(eq(vibeSends.fromAccountId, accountId), eq(vibeSends.toAccountId, toId)),
          and(eq(vibeSends.fromAccountId, toId), eq(vibeSends.toAccountId, accountId)),
        ),
      ),
  ]);
  res.json({ ok: true });
});

router.delete("/blocks/:toId", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  await db
    .delete(blocks)
    .where(
      and(eq(blocks.blockerId, accountId), eq(blocks.blockedId, String(req.params.toId))),
    );
  res.json({ ok: true });
});

router.get("/audience-restrictions", requireAuth, async (req, res) => {
  res.json(await readAudienceRestrictions(req.accountId!));
});

router.put("/audience-restrictions/:accountId", requireAuth, async (req, res) => {
  const ownerId = req.accountId!;
  const restrictedAccountId = String(req.params.accountId);
  const parsed = PutAudienceRestrictionsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid restriction scopes" });
    return;
  }
  if (restrictedAccountId === ownerId) {
    res.status(400).json({ error: "Cannot restrict your own account" });
    return;
  }
  const target = await db.query.accounts.findFirst({
    where: eq(accounts.id, restrictedAccountId),
  });
  if (!target) {
    res.status(400).json({ error: "Account not found" });
    return;
  }

  const scopes = parsed.data.scopes.filter((scope) =>
    AUDIENCE_SCOPES.includes(scope),
  );
  await db.transaction(async (tx) => {
    await tx
      .delete(audienceRestrictions)
      .where(
        and(
          eq(audienceRestrictions.ownerId, ownerId),
          eq(audienceRestrictions.restrictedAccountId, restrictedAccountId),
        ),
      );
    if (scopes.length > 0) {
      await tx.insert(audienceRestrictions).values(
        scopes.map((scope) => ({
          ownerId,
          restrictedAccountId,
          scope,
        })),
      );
    }
  });
  res.json(await readAudienceRestrictions(ownerId));
});

router.post("/reports", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const parsed = CreateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid report" });
    return;
  }
  const data = parsed.data;
  if (data.targetId === accountId) {
    res.status(400).json({ error: "Cannot report yourself" });
    return;
  }
  await db.insert(flagReports).values({
    reporterId: accountId,
    targetAccountId: data.targetId,
    reason: data.reason,
    description: data.description ?? null,
    contentType: data.contentType ?? null,
    contentId: data.contentId ?? null,
  });
  res.json({ ok: true });
});

export default router;
