---
name: Feed share + post likes/saves + Activity
description: How community-feed sharing, persisted post likes/saves, and the Activity settings screen fit together
---

# Feed Share, persisted likes/saves, and Activity

- Community-feed post reactions (likes/saves) are OWNED BY AppContext (`postLikes`/`postSaves` string[], AsyncStorage-backed, hydrated on load), NOT local screen state.
  - **Why:** they must survive reload and stay consistent between the feed list, the full-screen PostViewer, and the Activity history screen.
  - **How to apply:** screens derive `Set`s from the arrays via `useMemo` for `.has()` checks; call `togglePostLike`/`togglePostSave` from context. PostViewer takes `Set<string>` props, so pass the derived sets, not the raw arrays.

- FeedPostCard actions: Like / Comment / Save / Share. There is intentionally NO Send/Message ("Connect") button anymore, and the Comment button is NOT gated by `isMatch`. UserPostCard (own posts) has no Share — share lives only on community `FeedPostCard`.

- Sharing a community post has two paths, both auto-crediting the source duo with `@Name1 & Name2`:
  - Repost to your 24h Story via `addStorySegment`. Feed media are `require()` asset modules (mediaVideo/mediaImage/coupleImage); the story pipeline is URI-based, so resolve with `Image.resolveAssetSource(mod).uri` before calling addStorySegment. Guard against a missing uri.
  - Send into an open (matched) chat via `sendMessage(coupleId, text)`.

- Activity settings screen (`app/activity.tsx`, route registered in `_layout`): Liked/Saved history tabs (resolve stored ids against `FEED_POSTS`) + links to Bucket List and Passport. Profile settings has a single "Activity" row that replaced the old separate Bucket List / Passport rows.
