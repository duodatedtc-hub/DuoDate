---
name: Discover full-screen feed gestures & video
description: Non-obvious rules for the TikTok/IG-style vertical Discover feed (FeedCard + paging FlatList)
---

The Discover tab is a full-screen vertical paging FlatList of FeedCard cards (media-first,
autoplay video). Two patterns here are easy to break:

## Horizontal swipe (like/pass) must NOT fight the vertical feed
FeedCard owns a horizontal PanResponder for right=Vibe(like) / left=Pass.

- `onStartShouldSetPanResponder: () => false` — never claim on taps, or media tap-zones
  (prev/next) and the right action-rail buttons stop working.
- `onMoveShouldSetPanResponder` only claims when the drag is clearly horizontal:
  `|dx| > 14 && |dx| > |dy| * 1.4`. Loosen this and vertical paging stutters; tighten it
  and horizontal swipes feel dead.
- `onPanResponderTerminationRequest` must MIRROR the claim: refuse termination while the
  drag stays horizontal, but return true once it turns clearly vertical
  (`|dy| > |dx| * 1.4`). Hard-coding `() => false` makes curved drags feel "stuck" (FlatList
  can never reclaim); always-true reintroduces sticky swipes.
- Release should honor VELOCITY, not just distance: a quick flick (`|vx| > 0.35`,
  horizontal-dominant) registers a like/pass even under `SWIPE_THRESHOLD`, else short
  decisive swipes feel dead.
- The card's PanResponder is created ONCE via `useRef`, so it FREEZES the first render's
  `onLike/onPass` (stale daily-limit gating). Un-memoizing `renderItem` only refreshes the
  rail buttons; the swipe gesture needs a `handlersRef` updated every render to call fresh
  handlers.
**Why:** the parent FlatList needs vertical drags; the card needs horizontal ones. The
responder must arbitrate by direction, not steal everything.

## Video autoplay is gated by the active viewable item
Only the on-screen card plays. The feed tracks `activeId` via
`onViewableItemsChanged` (itemVisiblePercentThreshold 80) and passes `isActive` →
`FeedVideo paused={!isActive}`. FeedVideo (`expo-video useVideoPlayer`, loop+muted)
pauses/plays in an effect on `paused`. Don't autoplay every card — off-screen players keep
running and burn resources.

## renderItem must stay un-memoized (or carry all handler deps)
`renderItem` is a plain function, NOT `useCallback`-wrapped, so each render captures the
latest `handleLike/handlePass/...` closures. Memoizing it with a narrow dep list silently
serves stale handlers → daily swipe/like limit gating reads stale `remaining`/`isPremium`.

## Ranking
`feedScore(profile, couple, {distanceMi, isFollowing})` in useCompatibility.ts blends
compatibility (dominant) + proximity + follow + verified + activity. Feed sorts desc by it.
