---
name: Follow / Badge / Vibe systems
description: Design constraints for DuoDate's follow, auto-badge, and 7-vibe gesture features (frontend-only)
---

# Follow / Badge / Vibe systems

Three additive, AppContext-backed features. Data lives in `data/followData.ts`,
`data/badgeData.ts`, `data/vibeData.ts`; state + engine in `context/AppContext.tsx`.

## Auto-badge engine
- `computeEarnedBadges(activity)` is a pure function over an `ActivitySnapshot`; a
  `useEffect` diffs it against the persisted `earnedBadges` (id → ISO date) and
  awards new ones, queuing `pendingBadge` for a celebration modal.
- **Gate the engine on `!isLoading && profile`** AND gate the celebration modal on
  route (`usePathname()`, skip `/onboarding`). **Why:** the "Founding Duo" badge
  passes its check immediately (`foundingMember: true`), so without both gates the
  celebration pops over the onboarding flow.
- "Trending" is the only *expiring* badge: the engine deletes it from `earnedBadges`
  when its check goes false. All other earned badges are sticky.

## Trending depends on stable timestamps
- Trending = inbound vibes in the last 7 days. Seeded `receivedVibes` MUST be
  persisted once on first load (when no storage key exists) instead of re-seeded
  with fresh `Date.now()` timestamps each cold start. **Why:** reseeding makes
  trending re-qualify forever and breaks true time-based expiry.

## Follow ≠ Match
- `following[]` and its APIs are fully separate from `matches[]`. A Vibe is a
  stronger gesture than a Follow but still NOT a chat message — `sendVibe()` records
  a `SentVibe` and never calls `sendMessage`.

## Free-vs-premium visibility
- `isPremium` is hardcoded `false`. Inbound follower/vibe/like identities are hidden
  for free users everywhere (notifications rows, profile followers) — show counts /
  "A duo …" copy + `promptUpgrade`. When touching notifications, remember the legacy
  `MOCK_NOTIFICATIONS` like/vibe rows also need the same identity gating.

## Safety
- `blockCouple(id)` unfollows + unmatches + hides the duo from discover/feed/notifs
  (all filter `blocked`). `reportCouple(id)` calls `blockCouple`; the couple detail
  report UI must call `reportCouple` to actually enact it.
