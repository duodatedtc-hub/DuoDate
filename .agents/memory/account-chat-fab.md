---
name: Account chat floating button
description: Global bottom-right FAB that opens the shared-account (house) chat on every in-app page
---

- A single global `components/AccountChatButton.tsx` FAB is mounted once at the nav root in `app/_layout.tsx` (sibling to the other global overlays), gated with `isSignedIn && profile`. It opens `/house-chat`.

**Why:** The house chat previously had only one entry point (Profile → Account Chat). The button was requested as an always-available floating launcher.

**How to apply:**
- Deep purple `#4C29B3`, white Feather `message-circle`, black hairline border (matches app theme tokens).
- It is intentionally hidden on `(auth)`, `/onboarding`, `/house-chat` itself, and `/chat/*` — the 1:1 chat composer occupies the same corner, so showing it there would cover the send bar. This is a deliberate exception to "all pages".
- **Corner-FAB collision:** several full-screen list/feed screens render their OWN bottom-right compose FAB at `bottom: insets.bottom + 24`. AccountChatButton keeps a `CORNER_FAB_ROUTES` list (`/business/feed`, `/recommendations`, `/bucket-list`, `/community`) and stacks itself +70 above the local FAB there. If you add a new screen with a corner FAB, add its route to that list or the two buttons overlap.
- On `(tabs)` screens it offsets to `insets.bottom + 66` to clear the absolute-positioned tab bar.
