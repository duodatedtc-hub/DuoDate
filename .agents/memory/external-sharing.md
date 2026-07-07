---
name: Branded external sharing
description: How DuoDate shares public content to the native share sheet with a DuoDate watermark + analytics
---

App-wide branded sharing lives in `context/ShareContext.tsx` (ShareProvider /
useShare) + `utils/externalShare.ts`. Mounted inside AppProvider in
`app/_layout.tsx`.

`shareContent({ type, title, body, creator, imageSource, isPublic })`:
- If `imageSource` present, renders an off-screen 1080px canvas with a subtle
  watermark (logo `assets/images/icon.png` + "DuoDate" + creator), captures via
  `react-native-view-shot` captureRef, shares the file via `expo-sharing`.
- Falls back to a text share (SHARE_TAGLINE) when no image / capture fails.
- Refuses `isPublic: false` — never share private content.
- Records every share via AppContext `recordExternalShare(type)` (SHARE_STATS).

**Constraints (accepted, not bugs):** video watermark burn-in is not feasible
client-side, so videos share as text/link only; the OS share sheet does not
reliably report the chosen app, so per-platform analytics is best-effort while
total + per-type are tracked.

**How to apply:** to add a share entry point, call `useShare().shareContent(...)`.
Pass `imageSource` as a resolved local `require(...)` (via the screen's image
key-map, e.g. `recommendImage`) OR `{ uri }` — do not pass a raw string. Only wire
share onto public/shareable content. Existing entry points: ShareSheet (feed +
activity), profile, challenges, passport, bucket-list (completed public items),
recommendations (feed rail), couple/[id] public profile (top bar).
