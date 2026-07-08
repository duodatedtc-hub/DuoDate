---
name: Creator Hub
description: Creator Hub screen, profile Create button, and the feed composer compose deep-link param
---

Creator Badge holders get a "Create" button on the profile page (same slot as Business Hub button; stacked with 8px gap when the account is also business). It opens `/creator-hub`, gated in-screen to `profile.creator?.status === "approved"` (non-creators see a locked view with a CTA to the creator settings screen).

**Compose deep-link rule:** the home feed accepts `?compose=pick|capture|story` to open its composer from other screens. The handler must (1) whitelist values, (2) clear the param via `router.setParams({ compose: "" })`, and (3) use a handled-ref that resets when the param clears — otherwise repeated taps of the same tile won't retrigger, or StrictMode double-fires the picker.

**Premium gating:** creating/publishing is free for creators; the six "Premium Creator Tools" rows are display+expand for premium users and lock+`promptUpgrade` for free users (global UpgradePrompt handles the modal). Priority placement etc. are display-only claims — no ranking logic exists (frontend-only app, accepted).
