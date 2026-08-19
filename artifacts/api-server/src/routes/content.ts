import { Router, type IRouter } from "express";
import { and, desc, eq, gt, inArray, lt, ne, notInArray, or, sql } from "drizzle-orm";
import {
  db,
  follows,
  posts,
  postComments,
  postReactions,
  profiles,
  stories,
  type Profile,
} from "@workspace/db";
import {
  CreatePostBody,
  CreatePostCommentBody,
  CreateStoryBody,
  SetPostReactionBody,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { validateAndClaimMedia } from "../lib/media";
import { enforceUploadPolicy } from "../lib/moderation";
import {
  blockedEitherWay,
  isAudienceRestricted,
  restrictedOwnersForViewer,
} from "../lib/safety";

const router: IRouter = Router();

const STORY_TTL_MS = 24 * 60 * 60 * 1000;

function authorName(p: Profile | undefined): string {
  if (!p) return "A DuoDate member";
  if (p.accountType === "business" && p.businessName) return p.businessName;
  if (p.accountName) return p.accountName;
  return [p.name1, p.name2].filter(Boolean).join(" & ") || "A DuoDate member";
}

type PostRow = typeof posts.$inferSelect;

/** Enrich a page of post rows with author info, counts and viewer flags. */
async function toApiPosts(rows: PostRow[], viewerId: string) {
  if (rows.length === 0) return [];
  const postIds = rows.map((r) => r.id);
  const authorIds = [...new Set(rows.map((r) => r.accountId))];
  const [authorRows, reactionRows, commentRows, followRows] = await Promise.all([
    db.select().from(profiles).where(inArray(profiles.accountId, authorIds)),
    db.select().from(postReactions).where(inArray(postReactions.postId, postIds)),
    db
      .select({ postId: postComments.postId, n: sql<number>`count(*)::int` })
      .from(postComments)
      .where(inArray(postComments.postId, postIds))
      .groupBy(postComments.postId),
    db.select().from(follows).where(eq(follows.followerId, viewerId)),
  ]);
  const authorsById = new Map(authorRows.map((p) => [p.accountId, p]));
  const commentCounts = new Map(commentRows.map((c) => [c.postId, c.n]));
  const followedSet = new Set(followRows.map((f) => f.followingId));

  const counts = new Map<
    string,
    { like: number; save: number; share: number; likedByMe: boolean; savedByMe: boolean }
  >();
  for (const r of reactionRows) {
    const c =
      counts.get(r.postId) ??
      { like: 0, save: 0, share: 0, likedByMe: false, savedByMe: false };
    if (r.kind === "like") c.like++;
    else if (r.kind === "save") c.save++;
    else if (r.kind === "share") c.share++;
    if (r.accountId === viewerId) {
      if (r.kind === "like") c.likedByMe = true;
      if (r.kind === "save") c.savedByMe = true;
    }
    counts.set(r.postId, c);
  }

  return rows.map((r) => {
    const p = authorsById.get(r.accountId);
    const c =
      counts.get(r.id) ??
      { like: 0, save: 0, share: 0, likedByMe: false, savedByMe: false };
    return {
      id: r.id,
      accountId: r.accountId,
      authorName: authorName(p),
      authorType: p?.accountType ?? "couple",
      authorPhoto: p?.profilePhoto ?? null,
      caption: r.caption,
      location: r.location,
      media: r.media,
      mentions: r.mentions,
      likeCount: c.like,
      saveCount: c.save,
      shareCount: c.share,
      commentCount: commentCounts.get(r.id) ?? 0,
      likedByMe: c.likedByMe,
      savedByMe: c.savedByMe,
      followedAuthor: followedSet.has(r.accountId),
      createdAt: r.createdAt.toISOString(),
    };
  });
}

router.post("/posts", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const parsed = CreatePostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid post" });
    return;
  }
  const data = parsed.data;

  const policyError = await enforceUploadPolicy(accountId, data.caption ?? "");
  if (policyError) {
    res.status(422).json({ error: policyError });
    return;
  }
  const claim = await validateAndClaimMedia(accountId, data.media.map((m) => m.url));
  if (!claim.ok) {
    res.status(claim.status).json({ error: claim.error });
    return;
  }

  const [row] = await db
    .insert(posts)
    .values({
      accountId,
      caption: data.caption ?? "",
      location: data.location ?? null,
      media: data.media,
      mentions: data.mentions ?? [],
    })
    .returning();
  const [api] = await toApiPosts([row], accountId);
  res.json(api);
});

router.get("/posts/feed", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
  const cursor = typeof req.query.cursor === "string" ? req.query.cursor : "";
  const [blocked, restrictedOwners] = await Promise.all([
    blockedEitherWay(accountId),
    restrictedOwnersForViewer(accountId, "post"),
  ]);

  const conds = [ne(posts.accountId, accountId)];
  if (blocked.size > 0) conds.push(notInArray(posts.accountId, [...blocked]));
  if (restrictedOwners.size > 0) {
    conds.push(notInArray(posts.accountId, [...restrictedOwners]));
  }
  if (cursor) {
    const [ts, cid] = cursor.split("_");
    const at = new Date(Number(ts));
    if (!Number.isNaN(at.getTime()) && cid) {
      conds.push(
        or(lt(posts.createdAt, at), and(eq(posts.createdAt, at), gt(posts.id, cid)))!,
      );
    }
  }

  const rows = await db
    .select()
    .from(posts)
    .where(and(...conds))
    .orderBy(desc(posts.createdAt), posts.id)
    .limit(limit + 1);

  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  const nextCursor =
    rows.length > limit && last ? `${last.createdAt.getTime()}_${last.id}` : null;
  res.json({ posts: await toApiPosts(page, accountId), nextCursor });
});

router.get("/accounts/:accountId/posts", requireAuth, async (req, res) => {
  const viewerId = req.accountId!;
  const targetId = String(req.params.accountId) === "me" ? viewerId : String(req.params.accountId);
  if (targetId !== viewerId) {
    const [blocked, restricted] = await Promise.all([
      blockedEitherWay(viewerId),
      isAudienceRestricted(targetId, viewerId, "post"),
    ]);
    if (blocked.has(targetId) || restricted) {
      res.json({ posts: [] });
      return;
    }
  }
  const rows = await db
    .select()
    .from(posts)
    .where(eq(posts.accountId, targetId))
    .orderBy(desc(posts.createdAt));
  res.json({ posts: await toApiPosts(rows, viewerId) });
});

router.delete("/posts/:postId", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  await db
    .delete(posts)
    .where(and(eq(posts.id, String(req.params.postId)), eq(posts.accountId, accountId)));
  res.json({ ok: true });
});

router.get("/posts/:postId/comments", requireAuth, async (req, res) => {
  const viewerId = req.accountId!;
  const postId = String(req.params.postId);
  const [post, blocked] = await Promise.all([
    db.query.posts.findFirst({ where: eq(posts.id, postId) }),
    blockedEitherWay(viewerId),
  ]);
  // A block between viewer and post author hides the whole thread.
  const restricted =
    !!post && (await isAudienceRestricted(post.accountId, viewerId, "post"));
  if (!post || blocked.has(post.accountId) || restricted) {
    res.json({ comments: [] });
    return;
  }
  const rows = await db
    .select()
    .from(postComments)
    .where(eq(postComments.postId, postId))
    .orderBy(postComments.createdAt);
  const visible = rows.filter((r) => !blocked.has(r.accountId));
  const authorIds = [...new Set(visible.map((r) => r.accountId))];
  const authorRows = authorIds.length
    ? await db.select().from(profiles).where(inArray(profiles.accountId, authorIds))
    : [];
  const authorsById = new Map(authorRows.map((p) => [p.accountId, p]));
  res.json({
    comments: visible.map((r) => ({
      id: r.id,
      postId: r.postId,
      accountId: r.accountId,
      authorName: authorName(authorsById.get(r.accountId)),
      text: r.text,
      createdAt: r.createdAt.toISOString(),
    })),
  });
});

router.post("/posts/:postId/comments", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const postId = String(req.params.postId);
  const parsed = CreatePostCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid comment" });
    return;
  }
  const post = await db.query.posts.findFirst({ where: eq(posts.id, postId) });
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }
  const [blocked, restricted] = await Promise.all([
    blockedEitherWay(accountId),
    isAudienceRestricted(post.accountId, accountId, "post"),
  ]);
  if (blocked.has(post.accountId) || restricted) {
    res.status(403).json({ error: "You can't interact with this account" });
    return;
  }
  const [row] = await db
    .insert(postComments)
    .values({ postId, accountId, text: parsed.data.text.trim() })
    .returning();
  const me = await db.query.profiles.findFirst({ where: eq(profiles.accountId, accountId) });
  res.json({
    id: row.id,
    postId: row.postId,
    accountId: row.accountId,
    authorName: authorName(me),
    text: row.text,
    createdAt: row.createdAt.toISOString(),
  });
});

router.put("/posts/:postId/reactions", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const postId = String(req.params.postId);
  const parsed = SetPostReactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid reaction" });
    return;
  }
  const { kind, active } = parsed.data;
  const post = await db.query.posts.findFirst({ where: eq(posts.id, postId) });
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }
  const [blocked, restricted] = await Promise.all([
    blockedEitherWay(accountId),
    isAudienceRestricted(post.accountId, accountId, "post"),
  ]);
  if (blocked.has(post.accountId) || restricted) {
    res.status(403).json({ error: "You can't interact with this account" });
    return;
  }
  if (active) {
    await db
      .insert(postReactions)
      .values({ postId, accountId, kind })
      .onConflictDoNothing();
  } else if (kind !== "share") {
    // Shares are additive history; likes/saves can be toggled off.
    await db
      .delete(postReactions)
      .where(
        and(
          eq(postReactions.postId, postId),
          eq(postReactions.accountId, accountId),
          eq(postReactions.kind, kind),
        ),
      );
  }
  const rows = await db
    .select()
    .from(postReactions)
    .where(eq(postReactions.postId, postId));
  const c = { likeCount: 0, saveCount: 0, shareCount: 0, likedByMe: false, savedByMe: false };
  for (const r of rows) {
    if (r.kind === "like") c.likeCount++;
    else if (r.kind === "save") c.saveCount++;
    else if (r.kind === "share") c.shareCount++;
    if (r.accountId === accountId) {
      if (r.kind === "like") c.likedByMe = true;
      if (r.kind === "save") c.savedByMe = true;
    }
  }
  res.json(c);
});

// ── Stories ──────────────────────────────────────────────────────────

function toApiStory(r: typeof stories.$inferSelect, p: Profile | undefined) {
  return {
    id: r.id,
    accountId: r.accountId,
    authorName: authorName(p),
    authorPhoto: p?.profilePhoto ?? null,
    mediaUrl: r.mediaUrl,
    mediaKind: r.mediaKind,
    mediaWidth: r.mediaWidth ?? null,
    mediaHeight: r.mediaHeight ?? null,
    card: r.card ?? null,
    caption: r.caption,
    createdAt: r.createdAt.toISOString(),
    expiresAt: r.expiresAt.toISOString(),
  };
}

router.get("/stories", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const now = new Date();
  // Opportunistic server-side expiry: purge dead segments as we read.
  await db.delete(stories).where(lt(stories.expiresAt, now));
  const [blocked, restrictedOwners] = await Promise.all([
    blockedEitherWay(accountId),
    restrictedOwnersForViewer(accountId, "story"),
  ]);
  const conds = [gt(stories.expiresAt, now), ne(stories.accountId, accountId)];
  if (blocked.size > 0) conds.push(notInArray(stories.accountId, [...blocked]));
  if (restrictedOwners.size > 0) {
    conds.push(notInArray(stories.accountId, [...restrictedOwners]));
  }
  const rows = await db
    .select()
    .from(stories)
    .where(and(...conds))
    .orderBy(stories.createdAt);
  const authorIds = [...new Set(rows.map((r) => r.accountId))];
  const authorRows = authorIds.length
    ? await db.select().from(profiles).where(inArray(profiles.accountId, authorIds))
    : [];
  const authorsById = new Map(authorRows.map((p) => [p.accountId, p]));
  res.json({ stories: rows.map((r) => toApiStory(r, authorsById.get(r.accountId))) });
});

router.post("/stories", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const parsed = CreateStoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid story" });
    return;
  }
  const data = parsed.data;
  if (!data.mediaUrl && !data.card) {
    res.status(400).json({ error: "A story needs media or a card" });
    return;
  }
  const policyError = await enforceUploadPolicy(accountId, data.caption ?? "");
  if (policyError) {
    res.status(422).json({ error: policyError });
    return;
  }
  if (data.mediaUrl) {
    const claim = await validateAndClaimMedia(accountId, [data.mediaUrl]);
    if (!claim.ok) {
      res.status(claim.status).json({ error: claim.error });
      return;
    }
  }
  const [row] = await db
    .insert(stories)
    .values({
      accountId,
      mediaUrl: data.mediaUrl ?? null,
      mediaKind: data.mediaKind ?? null,
      mediaWidth: data.mediaWidth != null ? Math.round(data.mediaWidth) : null,
      mediaHeight: data.mediaHeight != null ? Math.round(data.mediaHeight) : null,
      card: data.card ?? null,
      caption: data.caption ?? null,
      expiresAt: new Date(Date.now() + STORY_TTL_MS),
    })
    .returning();
  const me = await db.query.profiles.findFirst({ where: eq(profiles.accountId, accountId) });
  res.json(toApiStory(row, me));
});

router.delete("/stories/:storyId", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  await db
    .delete(stories)
    .where(
      and(eq(stories.id, String(req.params.storyId)), eq(stories.accountId, accountId)),
    );
  res.json({ ok: true });
});

export default router;
