---
name: Circles visibility invariant
description: Private circles must never appear in discovery/suggestions; how DuoDate enforces public-only suggestions.
---

# Circles visibility invariant

Private circles require an admin invite and must NEVER appear in the circles discovery/"Suggested Circles" listing or be joinable from it.

**Why:** Product rule — private circles are invite-only; surfacing them in browse/suggestions would leak them and let uninvited couples join.

**How to apply:** The suggested pool is seeded public-only, but persisted AsyncStorage can be stale/corrupt, so enforce the invariant at runtime in three places (all in `AppContext.tsx`):
- On load: filter persisted suggestions to `visibility === "public"`.
- In `joinCircle`: hard-block non-public targets (drop them from suggestions, return) AND dedupe against existing `circleRooms` ids to prevent duplicate memberships from double taps.
- Suggested circles live in their own `suggestedCircles` state + `@duodate:suggestedCircles` storage key, separate from the user's `circleRooms`.

The user's OWN circles (`circleRooms`) may include private ones they were invited to — those still render (grouped by type: Social vs Business). The public-only rule applies only to the suggestion/discovery pool.
