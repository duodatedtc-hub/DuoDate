---
name: Creator Hub
description: Creator Hub screen, profile Create button, and the feed composer compose deep-link param
---

Creator Badge holders get a "Create" button on the profile page (same slot as Business Hub button; stacked with 8px gap when the account is also business). It opens `/creator-hub`, gated in-screen to `profile.creator?.status === "approved"` (non-creators see a locked view with a CTA to the creator settings screen).

**Compose deep-link rule:** the home feed accepts `?compose=pick|capture|story` to open its composer from other screens. The handler must (1) whitelist values, (2) clear the param via `router.setParams({ compose: "" })`, and (3) use a handled-ref that resets when the param clears — otherwise repeated taps of the same tile won't retrigger, or StrictMode double-fires the picker.

**No premium gating (July 2026):** all creator premiums removed at user request. Creator Hub is now just a "Create a post" button (compose deep-link) + free Analytics (stat strip Posts/Followers/Comments/Shares from userPosts/postComments/postShares/followerIds, live-story note, per-post rows). MediaEditor Studio filters/presets are ungated for everyone; settings/creator no longer has a premium tools section. Do NOT re-introduce creator paywalls.
