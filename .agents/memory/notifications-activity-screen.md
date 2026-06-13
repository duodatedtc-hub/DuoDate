---
name: Notifications activity screen
description: How the feed bell's notification activity list is built and how it differs from the prefs screen
---

# Notifications activity screen

The feed header bell (`app/(tabs)/index.tsx`) opens `/notifications` (`app/notifications.tsx`) — an **activity list** of matches, vibes, likes, and messages.

**Why:** There are TWO separate notification screens. `/settings/notifications` is the push-preferences toggle screen (unrelated). Do not conflate them — the bell intentionally points at the activity list, not prefs.

**How to apply:**
- The activity list is derived live in a `useMemo` from AppContext (`matches[]` → match rows, `conversations` → latest incoming message per thread) merged with `data/notificationData.ts` (`MOCK_NOTIFICATIONS`: incoming likes/vibes/system items from couples not yet matched). Sorted desc by synthetic/real `ts`.
- Rows resolve a `Couple` from `MOCK_COUPLES`; tap routes match/like/vibe → `/couple/[id]`, message → `/chat/[id]`. System rows (no couple) are `disabled`.
- New activity types: add to `NotificationType`, give it `TYPE_META` (Feather icon + color), and a title/body branch in the aggregation.
