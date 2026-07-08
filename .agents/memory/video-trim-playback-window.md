---
name: Video trim = playback window
description: How "trim video" works in this frontend-only Expo app (no re-encoding)
---

Real video cutting/re-encoding is not possible in Expo Go (no ffmpeg/native trim). "Trim" is therefore metadata: optional `trimStart`/`trimEnd` seconds stored on media items and enforced at playback time everywhere the video plays (seek to start, timeUpdate listener loops/stops at end).

**Why:** frontend-only app, Expo Go only — native trimming modules would require a dev build.

**How to apply:** any new surface that plays user-uploaded video must pass the trim fields through to the video player and enforce the window (see MediaView's VideoTile for the reference pattern: `timeUpdateEventInterval` + `timeUpdate` listener with refs to avoid stale closures). A no-op trim (end == duration) is saved as `undefined` so untrimmed videos keep the cheap default path. Start-only trims (no end) reach natural end — also listen for `playToEnd` to loop back to start. Profile gallery photos store trims in AppContext `photoTrims` (keyed by uri); feed posts carry trims on the media items themselves. Multi-item publishes must use functional setState updaters or later addPhoto calls clobber earlier ones.
