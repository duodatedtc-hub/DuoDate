---
name: Media auto-fit system
description: Central Instagram-style aspect-ratio system — where dims come from, how surfaces fit, pitfalls when adding new upload/display paths
---

# Central media auto-fit

Rule: every upload captures intrinsic `width`/`height` (utils/media.ts `toPicked`); every surface derives its box from `utils/mediaFit.ts` (`displayRatio` clamps 4:5..1.91:1, `carouselRatio`, `clampRatio`). Never hand-roll per-surface sizing.

**Why:** media previously used fixed boxes (4/3, 4/5, height 320…) + cover, distorting/cropping arbitrary uploads.

**How to apply:**
- `MediaView` accepts `width`/`height`; with `scale` it sizes the box synchronously (works for VIDEOS too). Without dims it falls back to async `onLoad` ratio (legacy media still auto-fits, just later).
- Any NEW media type / conversion site MUST carry `width`/`height` through — enumerated `{ uri, kind }` copies silently strip them (this bit every screen: profile, business feed, circles, challenges, bucket list).
- Server round-trip: OpenAPI `PostMediaItem` has width/height; regenerate via `lib/api-spec` `pnpm run codegen` after spec edits. `addUserPost` upload map and `apiToFeedPost` (`FeedPost.mediaWidth/Height`) must keep them.
- MediaEditor visual edits export a NEW canvas image — must overwrite width/height with canvas dims or ratios go stale after crop/rotate.
- Full-screen viewers: `viewerFit` in PostViewer → contain for square/landscape media on portrait screens, cover for portrait (reels-style).
- CaptionComposer live preview mirrors feed box; when height-capped on small screens it switches to contain (no fake crop).
- Profile gallery `photos` is now `GalleryPhoto[]` ({uri,kind,width,height}) with `normalizeGalleryPhoto` upgrading legacy string entries on hydration; `addPhoto` takes a media object, captions/trims remain keyed by uri. Consumers must use `p.uri`/`p.kind`, never treat entries as strings.
- Known gap: server stories don't persist dims.

Rule: any NEW media-bearing server entity (posts, stories, future types) must carry intrinsic width/height through spec+DB+client mappers from day one, and full-screen viewers must share one fit rule (portrait covers, square/landscape contains) instead of per-screen constants.
