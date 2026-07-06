---
name: Nearby map view
description: Nearby page has a stylized illustrated-map view (no real geo) alongside the reels feed
---

- Nearby (`app/nearby.tsx`) defaults to a **Map** view with a Map/Feed toggle; the reels feed is the secondary view.
- There is **no real geolocation** — activities only carry `distanceKm`. The map is illustrative: SVG street/park/river background + concentric distance rings, a centered "You" marker, and pins placed by `distanceKm` (radius, sqrt-scaled) + a deterministic per-id hash angle. Pins are absolute Views on top of the SVG (SVG can't render Feather icons).
- **Why:** a real map SDK isn't viable frontend-only without keys/geo; the goal was the *look* of a map, not accuracy. Keep the "Approximate locations" note so it never reads as precise.
- **How to apply:** if adding map markers, keep icons as RN Views over the SVG, guard geometry with `w > 0`, and guard `maxKm` with `Math.max(1, …)` to avoid divide-by-zero. Selecting a pin opens a bottom preview card reusing the existing like/save/comment/profile handlers.
