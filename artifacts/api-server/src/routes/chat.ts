import { Router, type IRouter } from "express";
import { and, desc, eq, gt, isNull, or } from "drizzle-orm";
import { db, accounts, chatMessages, matches, profiles } from "@workspace/db";
import { SendChatMessageBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { blockedEitherWay } from "../lib/safety";
import { hasServerPremium } from "../lib/premium";
import { canSendChat } from "../lib/premiumPolicy";
import { listActivity, markAllActivityRead, recordActivity } from "../lib/activity";
import { publish } from "../lib/realtime";

const router: IRouter = Router();

function displayName(p: typeof profiles.$inferSelect | undefined): string {
  if (!p) return "A DuoDate member";
  if (p.accountType === "business" && p.businessName) return p.businessName;
  if (p.accountName) return p.accountName;
  return [p.name1, p.name2].filter(Boolean).join(" & ") || "A DuoDate member";
}

function toApiMessage(m: typeof chatMessages.$inferSelect) {
  return {
    id: m.id,
    fromAccountId: m.fromAccountId,
    toAccountId: m.toAccountId,
    text: m.text,
    kind: m.kind ?? undefined,
    meta: (m.meta as Record<string, unknown> | null) ?? undefined,
    clientId: m.clientId ?? undefined,
    createdAt: m.createdAt.toISOString(),
    readAt: m.readAt ? m.readAt.toISOString() : undefined,
  };
}

async function isMatched(a: string, b: string): Promise<boolean> {
  const row = await db.query.matches.findFirst({
    where: or(
      and(eq(matches.accountAId, a), eq(matches.accountBId, b)),
      and(eq(matches.accountAId, b), eq(matches.accountBId, a)),
    ),
  });
  return !!row;
}

// ── Conversation list with peer name, last message and unread count ──
router.get("/conversations", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const [rows, blocked] = await Promise.all([
    db
      .select()
      .from(chatMessages)
      .where(
        or(eq(chatMessages.fromAccountId, accountId), eq(chatMessages.toAccountId, accountId)),
      )
      .orderBy(desc(chatMessages.createdAt)),
    blockedEitherWay(accountId),
  ]);
  const byPeer = new Map<string, { last: typeof rows[number]; unread: number }>();
  for (const m of rows) {
    const peer = m.fromAccountId === accountId ? m.toAccountId : m.fromAccountId;
    if (blocked.has(peer)) continue;
    const entry = byPeer.get(peer) ?? { last: m, unread: 0 };
    if (m.toAccountId === accountId && !m.readAt) entry.unread += 1;
    byPeer.set(peer, entry);
  }
  const peerIds = [...byPeer.keys()];
  const peerProfiles = peerIds.length
    ? await db.select().from(profiles).where(or(...peerIds.map((p) => eq(profiles.accountId, p))))
    : [];
  const byId = new Map(peerProfiles.map((p) => [p.accountId, p]));
  res.json({
    conversations: peerIds.map((peerId) => {
      const e = byPeer.get(peerId)!;
      return {
        peerId,
        peerName: displayName(byId.get(peerId)),
        unread: e.unread,
        lastMessage: toApiMessage(e.last),
      };
    }),
  });
});

// ── Message history with a peer (optionally only after `since`) ──────
router.get("/conversations/:peerId/messages", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const peerId = String(req.params.peerId);
  const blocked = await blockedEitherWay(accountId);
  if (blocked.has(peerId)) {
    res.json({ messages: [] });
    return;
  }
  const conds = [
    or(
      and(eq(chatMessages.fromAccountId, accountId), eq(chatMessages.toAccountId, peerId)),
      and(eq(chatMessages.fromAccountId, peerId), eq(chatMessages.toAccountId, accountId)),
    )!,
  ];
  const since = typeof req.query.since === "string" ? new Date(req.query.since) : null;
  if (since && !Number.isNaN(since.getTime())) conds.push(gt(chatMessages.createdAt, since));
  const rows = await db
    .select()
    .from(chatMessages)
    .where(and(...conds))
    .orderBy(chatMessages.createdAt);
  res.json({ messages: rows.map(toApiMessage) });
});

// ── Send a message — requires a match, or Premium for unmatched chats ─
router.post("/conversations/:peerId/messages", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const peerId = String(req.params.peerId);
  const parsed = SendChatMessageBody.safeParse(req.body);
  if (!parsed.success || !parsed.data.text.trim()) {
    res.status(400).json({ error: "Invalid message" });
    return;
  }
  if (peerId === accountId) {
    res.status(400).json({ error: "Cannot message yourself" });
    return;
  }
  const peer = await db.query.accounts.findFirst({ where: eq(accounts.id, peerId) });
  if (!peer) {
    res.status(404).json({ error: "Account not found" });
    return;
  }
  const blocked = await blockedEitherWay(accountId);
  if (blocked.has(peerId)) {
    res.status(403).json({ error: "You can't interact with this account" });
    return;
  }
  // Premium rule enforced server-side: unmatched messaging needs Premium.
  const matched = await isMatched(accountId, peerId);
  const hasPremium = matched ? false : await hasServerPremium(accountId);
  if (!canSendChat(matched, hasPremium)) {
    res.status(403).json({ error: "Premium required to message unmatched duos" });
    return;
  }
  // Idempotent sends: retries carrying the same clientId return the already
  // created row instead of inserting a duplicate.
  const clientId = parsed.data.clientId?.trim() || null;
  if (clientId) {
    const existing = await db.query.chatMessages.findFirst({
      where: and(eq(chatMessages.fromAccountId, accountId), eq(chatMessages.clientId, clientId)),
    });
    if (existing) {
      res.json(toApiMessage(existing));
      return;
    }
  }
  const inserted = await db
    .insert(chatMessages)
    .values({
      fromAccountId: accountId,
      toAccountId: peerId,
      clientId,
      text: parsed.data.text.trim(),
      kind: parsed.data.kind ?? null,
      meta: parsed.data.meta ?? null,
    })
    .onConflictDoNothing()
    .returning();
  let row = inserted[0];
  if (!row) {
    // Lost the idempotency race — another retry inserted it first.
    const winner = clientId
      ? await db.query.chatMessages.findFirst({
          where: and(eq(chatMessages.fromAccountId, accountId), eq(chatMessages.clientId, clientId)),
        })
      : undefined;
    if (!winner) {
      res.status(500).json({ error: "Failed to send message" });
      return;
    }
    row = winner;
    res.json(toApiMessage(row));
    return;
  }
  recordActivity(peerId, accountId, "message", { preview: row.text.slice(0, 120) });
  // Realtime push: peer sees the message instantly; sender's other devices
  // (and the sending device, which dedupes by clientId) get the server copy.
  const apiMsg = toApiMessage(row);
  publish(peerId, { type: "message", message: apiMsg });
  publish(accountId, { type: "message", message: apiMsg });
  res.json(apiMsg);
});

// ── Mark all messages from this peer as read ─────────────────────────
router.post("/conversations/:peerId/read", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const peerId = String(req.params.peerId);
  // No read receipts across a blocked relationship (either direction).
  const blocked = await blockedEitherWay(accountId);
  if (blocked.has(peerId)) {
    res.json({ ok: true });
    return;
  }
  const readAt = new Date();
  const updated = await db
    .update(chatMessages)
    .set({ readAt })
    .where(
      and(
        eq(chatMessages.fromAccountId, peerId),
        eq(chatMessages.toAccountId, accountId),
        isNull(chatMessages.readAt),
      ),
    )
    .returning({ id: chatMessages.id });
  // Realtime push: sender's ticks turn blue instantly.
  if (updated.length > 0) {
    publish(peerId, { type: "read", peerId: accountId, readAt: readAt.toISOString() });
  }
  res.json({ ok: true });
});

// ── Activity feed (bell) ─────────────────────────────────────────────
router.get("/activity", requireAuth, async (req, res) => {
  const accountId = req.accountId!;
  const [events, blocked] = await Promise.all([
    listActivity(accountId),
    blockedEitherWay(accountId),
  ]);
  res.json({ events: events.filter((e) => !blocked.has(e.actorId)) });
});

router.post("/activity/read", requireAuth, async (req, res) => {
  await markAllActivityRead(req.accountId!);
  res.json({ ok: true });
});

export default router;
