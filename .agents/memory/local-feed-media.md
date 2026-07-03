---
name: Recommendations & Nearby feed media
description: How placeholder pictures/videos work in the local recommendations and nearby feeds
---

# Recommendations & Nearby feed media

Both the recommendations explore feed and the nearby feed render real video via
`expo-video` (a `FeedVideo` loop+muted component gated by feed viewability) and
resolve media by string key: images via `recommendImage`/`nearbyImage`, videos via
`mediaVideo` (clip keys live in `MEDIA_VIDEOS`). Seed items carry mixed
`media: [{uri, kind}]` arrays.

**Why:** the recommendations feed used to fake video as `<Image>` + play badge,
which rendered broken because the image resolver can't resolve a video clip key.

**How to apply:**
- A video media item MUST resolve through the video resolver, never the image one.
- Nearby's grid **tile** and feed **card** both render only `media[0]`. If
  `media[0].kind === "video"` you must branch to `FeedVideo` (tile: `active={false}`
  for a paused poster frame) — passing a video key to `<Image>` breaks the thumbnail.
  Recommendations' feed instead renders the FULL media array as a horizontal
  carousel, branching per-item.
- To add more placeholder assets, add keys to `RECOMMEND_IMAGES`/`NEARBY_IMAGES`
  (or `MEDIA_VIDEOS`) in `data/imageAssets.ts`, then reference them by key in the
  seed data. Only three placeholder clips exist: `clip_1`/`clip_2`/`clip_3`.
