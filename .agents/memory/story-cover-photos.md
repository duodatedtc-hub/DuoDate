---
name: Story cover photos
description: The two cover photos users pick for their live story icon (duo two-circle ring)
---

Users can pick up to 2 cover photos for their live story icon — the two-circle "duo" ring other users see. Stored as `MyProfile.storyCovers?: string[]` ([left, right]).

**Rendering:** own "Our Story" tile in `app/(tabs)/index.tsx` renders two overlapping circles from `storyCovers[0]/[1]`, falling back to `profilePhoto` (left only) then a brand-gradient initial. Solid black border = live story, dashed = none.

**Entry point:** long-press the "Our Story" tile opens a bottom-sheet editor with 2 slots (pick via `pickImage()` images-only picker in utils/media.ts; remove sets slot to ""). Cleared-both collapses to `[]`.

**Why the persistence gotcha:** storyCovers is frontend-only (not in the OpenAPI ApiProfile). `updateProfile` persists it to AsyncStorage fine, and hydration reads via direct `JSON.parse` so it survives relaunch. BUT `hydrateFromServer()` rebuilds profile via `apiToMyProfile` (which omits storyCovers) — so you MUST carry `prev.storyCovers` forward there, exactly like `business.links`, or a sign-in/hydrate cycle wipes the covers.
