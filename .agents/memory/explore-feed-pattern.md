---
name: Explore feed (grid → vertical feed) pattern
description: How the Instagram-style explore feed is built on recommendations & nearby screens
---

Recommendations and Nearby both use an Instagram-explore UX: a uniform 3-column
grid (all tiles TILE-sized, rows of 3) where tapping a tile opens a full-screen
vertical-scroll feed of full post cards starting at the tapped one. (Previously a
mosaic of one big + two stacked tiles; simplified to a uniform 3×3 grid.)

**Positioning without getItemLayout:** on tap, snapshot the current filtered list's
ids rotated so the tapped id is first (`[...ids.slice(pos), ...ids.slice(0, pos)]`)
into a `feedOrder: string[] | null` state. Then resolve that snapshot back to LIVE
objects each render via an `id -> object` Map + `filter(Boolean)`.

**Why:** the snapshot keeps feed order stable even when likes/saves re-sort the source
`list`, while the id→Map resolution keeps each card's like/save/follow/comment counts
live and safely drops any id that was deleted. Avoids fragile scroll-offset math.

**How to apply:** grid constants shared across both files: `GAP=2`,
`TILE=(width-GAP*2)/3` (all tiles use TILE now; `BIG` lingers only in a tile
icon-size ternary and is effectively dead). Nearby's feed video autoplay must attach
`onViewableItemsChanged`/`visibleIds` to the FEED FlatList (not any main list).

**Nearby media enlarge = Discover-style viewer:** tapping a card's media opens a
full-screen VERTICAL (up/down) paging FlatList over a flattened `mediaFeed` (one
entry per media across all filtered items, key `${act.id}:${mediaIndex}`), NOT a
per-post horizontal viewer. Gate LightboxVideo active via `onViewableItemsChanged`
→ `lbIndex` + `extraData={lbIndex}` (else video autoplay won't follow the scroll);
`getItemLayout`+`initialScrollIndex` open at the tapped item. (Recommendations still
uses its own per-post lightbox — only Nearby was upgraded.)
