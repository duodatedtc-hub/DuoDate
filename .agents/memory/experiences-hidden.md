---
name: Experiences section lifecycle
description: Keep Experiences out of current user navigation without deleting its integration code.
---

The Experiences destination is intentionally hidden from user-facing tab navigation for now. Preserve its screen, detail/booking routes, data, and components for a future integration. Do not expose it through secondary navigation; direct users to Calendar where a relevant fallback is needed. Existing booking history remains available.

**Why:** the user asked to remove the Experience page while retaining its architecture for future integration.

**How to apply:** when editing navigation or booking empty states, keep both native and classic tabs consistent and do not delete the experience implementation.
