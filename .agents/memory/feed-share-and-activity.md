---
name: Feed share + post likes/saves + Activity
description: How community-feed sharing, persisted post likes/saves, and the Activity settings screen fit together
---

# Feed Share, persisted likes/saves, and Activity

- Community-feed post reactions (likes/saves) are OWNED BY AppContext (`postLikes`/`postSaves` string[], AsyncStorage-backed, hydrated on load), NOT local screen state.
  - **Why:** they must survive reload and stay consistent between the feed list, the full-screen PostViewer, and the Activity history screen.
  - **How to apply:** screens derive `Set`s from the arrays via `useMemo` for `.has()` checks; call `togglePostLike`/`togglePostSave` from context. PostViewer takes `Set<string>` props, so pass the derived sets, not the raw arrays.

- FeedPostCard actions: Like / Comment / Save / Share. There is intentionally NO Send/Message ("Connect") button anymore, and the Comment button is NOT gated by `isMatch`. UserPostCard (own posts) has no Share — share lives only on community `FeedPostCard`. Share button shows the share count (from `postShares`) when > 0, else the label "Share".

- Share UI + logic is centralized in `components/ShareSheet.tsx` (reads AppContext directly). Both the feed and the Activity screen mount `<ShareSheet post={sharePost} onClose=.../>` — do NOT re-inline repost/shareToChat handlers per screen or they will drift.
  - **Why:** the same share sheet is needed from the feed action bar AND from the Activity-screen PostViewer; duplicating the handlers previously caused the media-less-repost bug to exist in only one place.

- Sharing a community post has two paths, both auto-crediting the source duo with `@Name1 & Name2`, and both call `recordPostShare(id)` (increments persisted `postShares: Record<string,number>` in AppContext):
  - Repost to your 24h Story. If feed media resolves (`Image.resolveAssetSource(mediaVideo/mediaImage/coupleImage).uri`) → `addStorySegment({uri,kind})`. If NOT (text/venue-only post) → `addStoryCard(card)` renders a branded LinearGradient quote card instead of failing.
  - Send into an open (matched) chat via `sendMessage(coupleId, text)`.

- StorySegment supports two visual variants: `media?` (uri-based, via MediaView) OR `card?: StoryCard` ({quote, author, venue?, colors}). `media` is OPTIONAL now — any consumer must branch on `card` vs `media` and use optional chaining (`current?.media?.kind`). Only `MyStoryViewer` renders own-story segments; `StoryViewer` (other duos) uses its own mock Slide type, unaffected.

- Activity screen (`app/activity.tsx`) is interactive: Liked/Saved history tabs (resolve stored ids against `FEED_POSTS`). Tapping a row opens the tapped post in the shared `PostViewer` (comments + share wired). Each row has an X (`handleRemove`) that unlikes/unsaves depending on the active tab. Also links to Bucket List + Passport. Profile settings has a single "Activity" row.
