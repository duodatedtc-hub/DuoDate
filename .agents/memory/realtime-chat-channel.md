---
name: Realtime chat channel
description: WebSocket push channel for chat/read/activity with polling fallback
---

Chat, read receipts and bell activity are pushed over a WebSocket at `/api/realtime` (server: `lib/realtime.ts`, attached via http `upgrade` in index.ts; auth = Clerk token in `?token=` query param verified with verifyToken — RN WebSocket can't set headers portably).

**Rules:**
- Any new server event that should reach the app instantly must call `publish(accountId, event)`; `recordActivity` already publishes `{type:"activity"}`, so most bell events come free.
- Client (AppContext): socket events merge directly into state; own sends are deduped by `clientId` (temp message id). Polling is the FALLBACK: 12s app-wide interval stands down to ~60s while `realtimeConnectedRef` is true; chat screen's 4s poll is disabled entirely while connected.
- `lastSeenMsgRef` must be updated when applying a pushed message or the next conversation poll re-fetches the thread.
- Reconnect uses exponential backoff (2s→30s); on `onopen` do one full `syncConversations()` to catch up missed events.

**Why:** instant delivery without battery-draining fast polls; polling kept because the proxy/socket can drop silently (heartbeat ping every 30s server-side terminates dead sockets).
