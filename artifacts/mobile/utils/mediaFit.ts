/**
 * Central media aspect-ratio / auto-fit system (Instagram-style).
 *
 * Every upload flow captures the media's intrinsic width/height (see
 * utils/media.ts) and every display surface derives its box + fit mode from
 * these helpers, so photos and videos are never stretched or squashed and
 * portrait / landscape / square media all render cleanly everywhere.
 *
 * Rules (mirroring Instagram):
 * - Display ratio is the media's own ratio, clamped to 4:5 (0.8) portrait ..
 *   1.91:1 landscape so feeds stay tidy.
 * - When the media ratio is INSIDE the clamp range the box matches the media
 *   exactly → nothing is cropped ("cover" and "contain" are identical).
 * - When the media is more extreme than the clamp (very tall / very wide) the
 *   box is clamped and the media covers it → only the minimal necessary crop.
 * - Full-screen viewers use "contain" so the whole frame is always visible.
 */

export const MIN_FEED_RATIO = 0.8; // 4:5 portrait
export const MAX_FEED_RATIO = 1.91; // 1.91:1 landscape

export interface MediaDims {
  width?: number;
  height?: number;
}

export const clampRatio = (r: number, min = MIN_FEED_RATIO, max = MAX_FEED_RATIO) =>
  Math.min(Math.max(r, min), max);

/** Intrinsic ratio (w/h) if dimensions are known, else null. */
export function mediaRatio(m?: MediaDims | null): number | null {
  if (!m || !m.width || !m.height || m.width <= 0 || m.height <= 0) return null;
  return m.width / m.height;
}

/**
 * The ratio a feed/post box should use for this media.
 * Falls back to `fallback` (default 4:5) when dimensions are unknown.
 */
export function displayRatio(m?: MediaDims | null, fallback = 4 / 5): number {
  const r = mediaRatio(m);
  return r == null ? fallback : clampRatio(r);
}

/**
 * How the media should fill a box of `boxRatio`.
 * If the box already matches the (clamped) media ratio, "cover" fills it edge
 * to edge with no cropping. If the ratio is unknown, "contain" is the safe
 * choice so nothing important is ever cut off.
 */
export function fitModeFor(m?: MediaDims | null): "cover" | "contain" {
  return mediaRatio(m) == null ? "contain" : "cover";
}

/**
 * Full-screen viewer fit (post viewers, story viewers): portrait media fills
 * the page (cover, like reels); square or landscape media would lose most of
 * its frame if cropped to a portrait screen, so show the whole frame instead
 * (contain on black). `screenRatio` = screen width / height.
 */
export function fullscreenFit(m: MediaDims | undefined, screenRatio: number): "cover" | "contain" {
  const r = mediaRatio(m);
  if (r == null) return "cover";
  return r > screenRatio * 1.25 ? "contain" : "cover";
}

/**
 * Shared ratio for a multi-item carousel: like Instagram, all pages share one
 * box, derived from the first item (clamped). Unknown dims → 4:5.
 */
export function carouselRatio(items: Array<MediaDims | undefined>): number {
  for (const it of items) {
    const r = mediaRatio(it);
    if (r != null) return clampRatio(r);
  }
  return 4 / 5;
}
