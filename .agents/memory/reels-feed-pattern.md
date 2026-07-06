---
name: Full-screen reels feeds
description: The three main browse feeds (Nearby, Recommendations, Business Feed) are full-screen paging reels feeds; rules for multi-media handling and theme.
---

# Full-screen reels feeds

Nearby, Recommendations, and Business Feed are all full-screen swipe-up/down
(TikTok/Reels-style) paging feeds now — the primary browse surface, not cards
or grids. Modeled on Discover's FeedCard.

**Why:** user wanted "all information visible" at a glance; the old card/grid
+ explore-modal flow buried content. This supersedes the older grid→explore
approach described in explore-feed-pattern.md for these three screens.

**How to apply:**
- Paging FlatList: `pagingEnabled`, item height = list height from `onLayout`,
  `getItemLayout`, `onViewableItemsChanged` sets activeId at 60% threshold,
  `extraData` string keyed on activeId + listH + relevant selection lengths.
- The reels card is a DARK card (dark bg, white text, purple accents) — an
  accepted exception to the app's global light/white theme. Don't re-flatten it.
- Multi-media posts: give each card its OWN media index state (a sub-component
  with `useState`/`useEffect` reset on !isActive), left/right tap zones, and
  top progress segments. Rendering only `media[0]` is a regression — architect
  will flag it. Video autoplay must be gated to the currently-active card AND
  the currently-selected media item (`paused={kind==="video" ? !isActive : ...}`).
- Business Feed specifics: compose form lives in a Modal launched by a FAB
  (business accounts only); gating unchanged (message hidden on own posts,
  edit only on own posts, like/comment/save open to all, poll voting intact).
- Full-screen chrome pattern: page title + filter chips are an ABSOLUTE
  overlay on top of the feed (`pointerEvents="box-none"` so gestures pass
  through to the feed), NOT stacked above it in flow — mirror Discover. To keep
  the card's top overlays (progress bar/sponsored/tap zones) from colliding
  with that header, measure the header via `onLayout` and feed the height into
  the card's `topInset` (`insets.top + gap + headerH`); never hard-code a magic
  clearance number — architect flags fixed offsets as non-adaptive to font
  scale / safe-area differences.
- Nearby has TWO base layers under one floating header (Map + Feed toggle):
  pass the SAME measured `topInset` to both the feed card AND NearbyMap (map
  clamps pin Y below the chrome). The floating title color must adapt to what's
  behind it — dark over the light illustrated map, white+shadow over dark feed
  media (`onMedia = view==="feed" && list.length>0`). A single fixed title color
  is invisible on one of the two backgrounds.
