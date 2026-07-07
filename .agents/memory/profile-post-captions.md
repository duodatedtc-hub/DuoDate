---
name: Profile post captions
description: How profile photo/post captions are added, edited, deleted, and displayed across shared surfaces
---

Profile photos and profile posts have two separate caption stores that must both be maintained:
- gallery photos → `photoCaptions: Record<uri, string>` (AsyncStorage `PHOTO_CAPTIONS`); mutate via `updatePhotoCaption(uri, caption)`
- profile posts → `UserPost.caption` (AsyncStorage `USER_POSTS`); mutate via `updateUserPostCaption(id, caption)`

Both updaters are functional-setState and treat an empty/whitespace caption as delete (photo: remove the uri key; post: clear the field). Deleting a caption = saving empty text, not a separate API.

**Why:** photos and posts are intentionally kept as two separate collections (don't unify). A caption edit must route to the correct store based on item type or it silently no-ops.

**How to apply:**
- Upload flow opens the shared `components/CaptionComposer.tsx` (bottom-sheet, multiline, batch "applies to all N" hint) BEFORE committing media — don't call addPhoto immediately. Batch library uploads apply ONE caption to all picked items; users edit individually later.
- profile.tsx routes via a `captionTarget` discriminated union (`add` | `edit-post` | `edit-photo`); add→publishPickedMedia, edit→saveCaptionEdit(→updatePhotoCaption/updateUserPostCaption).
- Long-press grid menu offers Add/Edit Caption (label depends on whether caption exists) on BOTH native Alert and web confirm chain; video items skip the Live-Story-cover option but still get caption editing.
- Display surfaces that must stay in sync: profile grid → MediaLightbox (plain text), public couple/[id] profile → MediaLightbox, home feed userPosts (mention/hashtag highlighted via renderCaptionWithMentions). Feed reads live from userPosts so edits propagate automatically.
