---
name: Matching on/off toggle
description: User-facing setting to disable matching features
---

Users can turn matching features off from a Matching settings screen. When off, the Discover tab renders a dedicated "matching off" state instead of the swipe feed, and the intent is the user is not discoverable / gets no match suggestions.

**Rule:** The toggle is a persisted AppContext flag (default ON). Any NEW matching entry point (swiping, match suggestions, being shown in discovery) must check this flag — gating only the Discover tab will leave leaks as features are added.
**Why:** "Turn off matching" is a product-level intent, not a single-screen concern.
**How to apply:** Existing matches and conversations are intentionally KEPT when matching is off (only future/active matching is paused) — don't delete them on toggle.
