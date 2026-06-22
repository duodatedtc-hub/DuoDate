---
name: Travel mode, Business Hub & flag/report systems
description: Frontend-only state model for travel mode, the Business Hub, and moderation reports in DuoDate
---

# Travel mode, Business Hub & flag/report systems

All frontend-only (AppContext + AsyncStorage); no backend exists.

## On MyProfile (persisted with the profile, NOT separate keys)
- `travel?: TravelMode { active; country?; city?; startDate?; endDate? }` — set via `setTravelMode`; profile/header shows "✈️ Travelling in {city/country}" when `active`.
- `matchingInterests?: string[]` — who you want to connect with; reuses the same interest chips as the interests step. Set via `setMatchingInterests`.
- `location?: string` — free-text postcode/area. Set via `updateProfile({location})`.
- `business?: BusinessProfile { name; description; industry; location?; website?; logo?; verified }`.

## Business Hub (separate AsyncStorage keys: BUSINESS_POSTS/LIKES/SAVES/CONNECTIONS)
- Hub at `app/business-hub.tsx`, route registered in `app/_layout.tsx`, reachable `/business-hub`, viewable by ALL users.
- Posts seeded from `MOCK_BUSINESS_POSTS` (`@/data/businessData`); own posts use `businessId === "me"` → resolve via `profile.business` (others via `getBusiness(id)`).
- **Verified-business gating** is enforced BOTH at UI and inside AppContext: `addBusinessPost` and `requestBusinessConnection` early-return unless `profile.business?.verified`. Keep both layers — UI gating alone was flagged as insufficient.
- `businessConnections: Record<id, "pending" | "connected">`.

## Flag / report
- `reportCouple(id, reason?, description?)` logs a `FlagReport` to `flaggedProfiles` (persisted key FLAGGED) THEN blocks the couple. Reason list is the fixed spec taxonomy (Inappropriate (Sexual)/Harassment/Violent/Fake/Spam/Scam/Hate Speech/Underage/Dangerous/Other) + optional free-text description box in couple/[id] report modal.

## Vibe = one active per duo
- `sendVibe` REPLACES any existing vibe for that coupleId (filter then prepend). `hasVibed(id)`/`removeVibe(id)` back the un-vibe affordance on couple/[id] (button toggles ✦ "Send a Vibe" ↔ ✓ "Vibed" with confirm-to-remove).

**Why:** spec update modeled backend/security features as frontend state. **How to apply:** when adding a real backend, these mock stores/keys are the migration surface; keep verified gating server-side too.
