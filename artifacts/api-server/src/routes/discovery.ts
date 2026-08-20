import { Router, type IRouter } from "express";
import { and, eq, inArray, ne, notInArray, or } from "drizzle-orm";
import { db, profiles, likes, passes, matches, follows, founderClaims } from "@workspace/db";
import { CreateLikeBody, CreatePassBody, CreateFollowBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { toApiProfile } from "../lib/profile";
import {
  accountInteractionForbidden,
  blockedEitherWay,
  restrictedOwnersForViewer,
} from "../lib/safety";
import { recordActivity } from "../lib/activity";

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

async function foundingAccountIds(accountIds: string[]): Promise<Set<string>> {
  if (accountIds.length === 0) return new Set();
  const rows = await db
    .select({ accountId: founderClaims.accountId })
    .from(founderClaims)
    .where(inArray(founderClaims.accountId, accountIds));
  return new Set(rows.map((row) => row.accountId));
}

// Discovery directory — every other account that has a profile.
router.get("/feed", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const [blocked, restrictedOwners] = await Promise.all([
    blockedEitherWay(accountId),
    restrictedOwnersForViewer(accountId, "profile"),
  ]);
  const conds = [ne(profiles.accountId, accountId)];
  if (blocked.size > 0) conds.push(notInArray(profiles.accountId, [...blocked]));
  if (restrictedOwners.size > 0) {
    conds.push(notInArray(profiles.accountId, [...restrictedOwners]));
  }
  const rows = await db.select().from(profiles).where(and(...conds));
  const founderIds = await foundingAccountIds(rows.map((row) => row.accountId));
  res.json({
    couples: rows.map((row) =>
      toApiProfile(row, false, founderIds.has(row.accountId)),
    ),
  });
});

router.get("/interactions", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const [
    likedRows,
    passedRows,
    followRows,
    matchedIds,
    blocked,
    restrictedOwners,
  ] = await Promise.all([
    db.select().from(likes).where(eq(likes.fromAccountId, accountId)),
    db.select().from(passes).where(eq(passes.fromAccountId, accountId)),
    db.select().from(follows).where(eq(follows.followerId, accountId)),
    matchedAccountIds(accountId),
    blockedEitherWay(accountId),
    restrictedOwnersForViewer(accountId, "profile"),
  ]);
  const visible = (id: string) => !blocked.has(id) && !restrictedOwners.has(id);
  res.json({
    liked: likedRows.map((r) => r.toAccountId).filter(visible),
    passed: passedRows.map((r) => r.toAccountId).filter(visible),
    following: followRows.map((r) => r.followingId).filter(visible),
    matchedIds: matchedIds.filter(visible),
  });
});

router.get("/matches", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const [allIds, blocked, restrictedOwners] = await Promise.all([
    matchedAccountIds(accountId),
    blockedEitherWay(accountId),
    restrictedOwnersForViewer(accountId, "profile"),
  ]);
  const ids = allIds.filter((i) => !blocked.has(i) && !restrictedOwners.has(i));
  if (ids.length === 0) {
    res.json({ couples: [] });
    return;
  }
  const rows = await db.select().from(profiles).where(inArray(profiles.accountId, ids));
  const founderIds = await foundingAccountIds(rows.map((row) => row.accountId));
  res.json({
    couples: rows.map((row) =>
      toApiProfile(row, false, founderIds.has(row.accountId)),
    ),
  });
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
  if (await accountInteractionForbidden(accountId, toId)) {
    res.status(403).json({ error: "You can't interact with this account" });
    return;
  }

  const insertedLike = await db
    .insert(likes)
    .values({ fromAccountId: accountId, toAccountId: toId })
    .onConflictDoNothing()
    .returning();
  // Remove any prior pass so a re-like is consistent.
  await db
    .delete(passes)
    .where(and(eq(passes.fromAccountId, accountId), eq(passes.toAccountId, toId)));

  // Mutual like → match.
  const reciprocal = await db.query.likes.findFirst({
    where: and(eq(likes.fromAccountId, toId), eq(likes.toAccountId, accountId)),
  });

  let matched = false;
  let newMatch = false;
  if (reciprocal) {
    const [a, b] = pair(accountId, toId);
    const insertedMatch = await db
      .insert(matches)
      .values({ accountAId: a, accountBId: b })
      .onConflictDoNothing()
      .returning();
    matched = true;
    newMatch = insertedMatch.length > 0;
  }

  // Only record activity when something actually changed — retries and
  // repeat likes must not flood the recipient's notification feed.
  if (newMatch) {
    recordActivity(toId, accountId, "match");
    recordActivity(accountId, toId, "match");
  } else if (!matched && insertedLike.length > 0) {
    recordActivity(toId, accountId, "like");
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
  if (await accountInteractionForbidden(accountId, toId)) {
    res.status(403).json({ error: "You can't interact with this account" });
    return;
  }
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
  if (await accountInteractionForbidden(accountId, toId)) {
    res.status(403).json({ error: "You can't interact with this account" });
    return;
  }
  const inserted = await db
    .insert(follows)
    .values({ followerId: accountId, followingId: toId })
    .onConflictDoNothing()
    .returning();
  if (inserted.length > 0) recordActivity(toId, accountId, "follow");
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
