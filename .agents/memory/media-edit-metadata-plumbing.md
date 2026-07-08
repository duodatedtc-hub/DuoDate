---
name: Media edit metadata plumbing
description: Edited-media playback metadata must be honored by every renderer; composer draft lifecycle rules.
---

- Video edits (speed / muted / coverTime / altText, like trim before them) are **metadata-only** (no re-encoding in Expo Go) and must be enforced at playback in EVERY component that renders post media: `MediaView` (VideoTile), `MediaCarousel`, `PostViewer`'s `ViewerVideo`. Adding a new metadata field means touching all of them or edits silently vanish after publish.
- **Why:** review caught speed/mute edits working in the composer preview but dropped in the feed carousel and full-screen viewer.
- Image edits ARE baked (view-shot capture → persistMedia new URI), so they need no plumbing.
- Composer drafts (`composerDraft` in AppContext): publishing clears the persisted draft; "Discard" clears it ONLY when the session resumed from that saved draft (ref flag), never when discarding a fresh unrelated post.
- The composer sheet's swipe-down `PanResponder` is created once — its dismiss must call `cancelPostRef.current()` (ref updated each render), or the save-draft prompt sees stale empty state and silently discards.
- Story/profile destinations intentionally store minimal media (uri/kind[/trim]) — edit metadata applies to feed/profile posts only.
