---
name: Creator Badge
description: Free instant-switch Creator Badge system (frontend-only) and its state/display invariants
---

# Creator Badge

Free creator status with NO verification/review step. Users switch it on instantly from Settings (row sits directly ABOVE Business Verification), fill a light profile (categories + description + optional links), agree to guidelines, and it's active immediately. Breaching guidelines "may result in removal" (messaging only). All creator features and tools are free — no Premium gating anywhere in the creator system (removed July 2026). CreatorStatus is just `"none" | "approved"` — there is no "pending".

## Invariants / decisions

- **No verification/review.** Becoming a creator is instant (`applyCreator` sets `status:"approved"` directly). Do NOT re-introduce a pending state or a review-simulation timer — this was explicitly removed at the user's request in favour of a simple switch.
- **Owner can preview the public profile.** The status view has a "Preview my profile" button → `router.push("/couple/me")`, which renders the public couple profile via `buildSelfCouple` (badge included). `/couple/me` is the canonical self-preview route.
- **Badge must not leak onto mock couples.** The `creator` badge is intentionally excluded from the random `CARD_STATUS_BADGES` pool; it only appears where `couple.creator` (public/self-preview) or `profile.creator?.status === "approved"` (own profile) is truthy. Keep it out of any index-based random badge assignment.
- **Links reuse the business link platform list** (`constants/businessLinks.ts` `LINK_PLATFORMS` / `linkMeta`), NOT a creator-specific list. There is no `BUSINESS_LINK_TYPES` export — it's `LINK_PLATFORMS`.
- **Creator "About" card** appears on own profile (bodyTop, gated on `status==="approved"`) and public/self-preview profile (gated on `couple.creator`), showing category chips + description. Keep both cards' markup in sync (shared style names).
- **When a creator, the account-name field is relabelled "Creator Name"** in edit-profile (overrides Couple/Duo/Group). Business accounts don't show that field at all (`showAccountName` is false for business), so the creator override only affects couple/friends/group.

**Why:** frontend-only app; the user decided creator access should be self-serve (switch on/off) with guideline-breach removal as the only gate, rather than an application/verification flow.
