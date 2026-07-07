---
name: Story cover photos
description: The two Live Story cover images users pick for their duo two-circle ring icon
---

Users pick up to 2 Live Story cover images — the two circles of the "duo" ring other duos see across the app. Stored as `MyProfile.storyCovers` ([left, right]; empty string = unset slot; collapses to `[]` when both cleared).

**Source rule (important):** covers must come from the user's OWN profile posts (post `media`/`mediaItems` images + gallery `photos`), NOT the OS image library. Videos are excluded. Build the source list by flattening `mediaItems` when present, else `media`, and filtering `kind === "image"`.

**Canonical render:** `StoryRing` (the ring shown in Feed/Discover/self-preview) must prefer `couple.storyCovers[0]/[1]` (plain `{uri}` Images) before the `photoUrl`/gradient fallbacks. `Couple.storyCovers` and `buildSelfCouple` must carry it, or the account's own ring won't reflect the covers. The home "Our Story" tile also renders these two circles.

**Mutations:** `setStoryCover(slot, uri)` / `clearStoryCover(slot)` in AppContext use the functional `setProfile` updater (atomic — rapid two-in-a-row picks won't clobber) and persist to AsyncStorage + `putProfile`. Shared UI is `components/StoryCoverSheet.tsx` (slot previews + remove + active-slot targeting + source grid), reused by both the feed tile long-press and the profile grid. Profile grid long-press on an image also offers a direct "Use as Live Story Cover".

**Persistence gotcha (why carry-forward is required):** storyCovers is frontend-only (absent from the OpenAPI ApiProfile). `hydrateFromServer()` rebuilds the profile via `apiToMyProfile`, which drops it — you MUST carry `prev.storyCovers` forward there (same pattern as `business.links`) or a sign-in/hydrate cycle wipes the covers.

**Cross-platform:** native uses `Alert.alert` 3-button action sheet; web has no action sheet, so step through two explicit cancellable confirms (use-as-cover, then delete).
