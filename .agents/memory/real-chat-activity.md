---
name: Real chat & activity feed
description: Durable rules for server-backed DMs and the notification event feed
---

- Optimistic chat sends carry a client-generated idempotency key (`clientId`, unique per sender server-side); retries after a lost response must return the existing row, never insert a duplicate.
- Optimistic messages have an explicit delivery state (pending/failed + tap-to-retry); never render delivered/read ticks before server confirmation. Definitive 4xx rejections fail immediately; transient failures get bounded retries scheduled by the poll loop over ALL local threads (not just threads the server reports changed).
- When reconciling a poll with local state, drop the temp copy if the server copy (by id or clientId) already arrived.
- Activity/notification events are recorded only when the underlying DB row actually changed (gate on insert `.returning()` / value comparison) so retried likes/follows/vibes don't flood the feed.
- Every chat-adjacent endpoint (including mark-read) enforces `blockedEitherWay`.
- Server-verifiable Premium is founder-claim-derived only; real purchases are still client-simulated.
- Real-peer message notifications come from server activity only; local conversation-derived rows are gated to mock couples, or each message shows twice.

**Why:** duplicate rows, event floods, false read ticks and block gaps are the failure modes of local-first polling chat.
**How to apply:** any new send path → idempotency key + pending/failed model; any new notifying endpoint → gate `recordActivity` on actual change.
