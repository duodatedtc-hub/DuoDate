---
name: Creator Badge verification
description: Free application-based Creator Badge system (frontend-only) and its state/display invariants
---

# Creator Badge

Free, application-based creator verification. Users apply from Settings (row sits directly ABOVE Business Verification), see pending/approved status, edit their creator profile, and remove status with a destructive confirm. Creator features are free; advanced tools are Premium-gated (display-only lock).

## Invariants / decisions

- **Review simulation is derived, not timer-owned.** A pending application auto-approves after a fixed review window computed from the persisted `appliedAt`, so it survives reloads. Never store an "approved at" wall-clock; recompute elapsed on mount.
- **Status flips must NOT clobber concurrent edits.** The pending→approved promotion goes through a dedicated functional setter (`setCreatorStatus`) that reads the latest `creator` inside `setProfile((prev)=>…)`. Do NOT flip status via a captured-closure `updateProfile({creator:{...profile.creator, status}})` — the user can edit while pending, and the timeout would write stale data. This is a specific instance of the setState read-back rule.
- **Badge must not leak onto mock couples.** The `creator` badge is intentionally excluded from the random `CARD_STATUS_BADGES` pool; it only appears where `couple.creator` (public/self-preview) or `profile.creator.status === "approved"` (own profile) is truthy. Keep it out of any index-based random badge assignment.
- **Links reuse the business link platform list** (`constants/businessLinks.ts` `LINK_PLATFORMS` / `linkMeta`), NOT a creator-specific list. There is no `BUSINESS_LINK_TYPES` export — it's `LINK_PLATFORMS`.

**Why:** frontend-only app; approval had to feel like real review yet be reload-safe, and an early version overwrote edits made during the pending window.
