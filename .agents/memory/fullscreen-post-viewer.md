---
name: Full-screen post viewer
description: Instagram/Reels-style full-screen paging viewer opened from the home feed
---

Home feed posts open a full-screen vertical-paging modal viewer (tap media → viewer at that post, swipe up/down for prev/next). It reuses the parent feed's per-post state/handlers (like/save/comment/message/follow) passed as props; it does not own that state.

**Rule:** A modal that stays mounted across open/close (visibility toggled, not remounted) cannot rely on `FlatList initialScrollIndex` to land on the tapped index — that prop only applies on first mount. On each open you MUST imperatively `scrollToIndex({ animated: false })` (via a ref, inside a `requestAnimationFrame`), keep `getItemLayout` so it's reliable, and add `onScrollToIndexFailed` as a fallback.
**Why:** First open worked but reopening at a different post kept the previous scroll offset — caught in review.
**How to apply:** Any persistent-modal + paging-list "open at index X" feature in this app.
