import { Router, type IRouter } from "express";
import { and, eq, inArray, ne, or } from "drizzle-orm";
import { db, profiles, likes, passes, matches, follows } from "@workspace/db";
import { CreateLikeBody, CreatePassBody, CreateFollowBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { toApiProfile } from "../lib/profile";

const router: IRouter = Router();

/** Canonical match pair so a single row covers both directions. */
function pair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

async function matchedAccountIds(accountId: string): Promise<string[]> {
  const rows = await db
    .select()
    .from(matches)
    .where(or(eq(matches.accountAId, accountId), eq(matches.accountBId, accountId)));
  return rows.map((r) => (r.accountAId === accountId ? r.accountBId : r.accountAId));
}

// Discovery directory — every other account that has a profile.
router.get("/feed", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const rows = await db.select().from(profiles).where(ne(profiles.accountId, accountId));
  res.json({ couples: rows.map((r) => toApiProfile(r)) });
});

router.get("/interactions", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const [likedRows, passedRows, followRows, matchedIds] = await Promise.all([
    db.select().from(likes).where(eq(likes.fromAccountId, accountId)),
    db.select().from(passes).where(eq(passes.fromAccountId, accountId)),
    db.select().from(follows).where(eq(follows.followerId, accountId)),
    matchedAccountIds(accountId),
  ]);
  res.json({
    liked: likedRows.map((r) => r.toAccountId),
    passed: passedRows.map((r) => r.toAccountId),
    following: followRows.map((r) => r.followingId),
    matchedIds,
  });
});

router.get("/matches", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const ids = await matchedAccountIds(accountId);
  if (ids.length === 0) {
    res.json({ couples: [] });
    return;
  }
  const rows = await db.select().from(profiles).where(inArray(profiles.accountId, ids));
  res.json({ couples: rows.map((r) => toApiProfile(r)) });
});

router.post("/likes", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const parsed = CreateLikeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid target" });
    return;
  }
  const toId = parsed.data.toId;
  if (toId === accountId) {
    res.status(400).json({ error: "Cannot like yourself" });
    return;
  }

  await db
    .insert(likes)
    .values({ fromAccountId: accountId, toAccountId: toId })
    .onConflictDoNothing();
  // Remove any prior pass so a re-like is consistent.
  await db
    .delete(passes)
    .where(and(eq(passes.fromAccountId, accountId), eq(passes.toAccountId, toId)));

  // Mutual like → match.
  const reciprocal = await db.query.likes.findFirst({
    where: and(eq(likes.fromAccountId, toId), eq(likes.toAccountId, accountId)),
  });

  let matched = false;
  if (reciprocal) {
    const [a, b] = pair(accountId, toId);
    await db
      .insert(matches)
      .values({ accountAId: a, accountBId: b })
      .onConflictDoNothing();
    matched = true;
  }

  res.json({ matched });
});

router.post("/passes", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const parsed = CreatePassBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid target" });
    return;
  }
  const toId = parsed.data.toId;
  await db
    .insert(passes)
    .values({ fromAccountId: accountId, toAccountId: toId })
    .onConflictDoNothing();
  res.json({ ok: true });
});

router.post("/follows", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const parsed = CreateFollowBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid target" });
    return;
  }
  const toId = parsed.data.toId;
  if (toId === accountId) {
    res.status(400).json({ error: "Cannot follow yourself" });
    return;
  }
  await db
    .insert(follows)
    .values({ followerId: accountId, followingId: toId })
    .onConflictDoNothing();
  res.json({ ok: true });
});

router.delete("/follows/:toId", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const toId = String(req.params.toId);
  await db
    .delete(follows)
    .where(and(eq(follows.followerId, accountId), eq(follows.followingId, toId)));
  res.json({ ok: true });
});

export default router;
