---
name: Story cover photos
description: The two Live Story cover images users pick for their duo two-circle ring icon
---

Users pick up to 2 Live Story cover images — the two circles of the "duo" ring other duos see across the app. Stored as `MyProfile.storyCovers` ([left, right]; empty string = unset slot; collapses to `[]` when both cleared).

**Source rule:** covers come from the user's OWN profile posts (post `media`/`mediaItems` images + gallery `photos`); videos excluded — flatten `mediaItems` when present, else `media`, filter `kind === "image"`. There is ALSO an "Upload & crop a photo" action in `StoryCoverSheet` that calls `pickImage()` (native `allowsEditing`+`aspect:[1,1]` square crop) so users can frame an arbitrary library photo — the only path that isn't restricted to existing posts.

**Fit/crop:** the round slot + `StoryRing` cover Images are explicitly `resizeMode="cover"` (fill the circle, no distortion). "Allow crop" = the native square-crop editor in the upload path; existing post photos just cover-fit. Do NOT switch covers to `contain` (letterboxes a circle, looks broken).

**Canonical render + fallback chain:** BOTH cover circles fall back the same way: `storyCovers[slot]` → profile pic → gradient-with-initial. In `StoryRing` that's `cover → couple.photoUrl (coupleImage) → gradient`; in the home "Our Story" tile (index.tsx) that's `cover → profile.profilePhoto → gradient`. Keep both slots symmetric — the right/second circle previously had NO profile-pic fallback; don't reintroduce that asymmetry. `Couple.storyCovers` and `buildSelfCouple` must carry storyCovers or the account's own ring won't reflect the covers.

**Mutations:** `setStoryCover(slot, uri)` / `clearStoryCover(slot)` in AppContext use the functional `setProfile` updater (atomic — rapid two-in-a-row picks won't clobber) and persist to AsyncStorage + `putProfile`. Shared UI is `components/StoryCoverSheet.tsx` (slot previews + remove + active-slot targeting + source grid), reused by both the feed tile long-press and the profile grid. Profile grid long-press on an image also offers a direct "Use as Live Story Cover".

**Persistence gotcha (why carry-forward is required):** storyCovers is frontend-only (absent from the OpenAPI ApiProfile). `hydrateFromServer()` rebuilds the profile via `apiToMyProfile`, which drops it — you MUST carry `prev.storyCovers` forward there (same pattern as `business.links`) or a sign-in/hydrate cycle wipes the covers.

**Cross-platform:** native uses `Alert.alert` 3-button action sheet; web has no action sheet, so step through two explicit cancellable confirms (use-as-cover, then delete).
