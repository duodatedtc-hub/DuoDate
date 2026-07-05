---
name: Weekend "who's free" signals lifecycle
description: Per-weekend user signals (availability, we're-free sent/received) must be weekend-scoped and pruned, and sent-days re-validated against the target's current availability.
---

Every per-weekend user signal on the Who's Free page must carry a `weekendOf` and be pruned on hydrate via `isWeekendActive` — this covers `weekendAvailability`, `myWeekendAvailability`, `weekendFreeReceived`, and `weekendFreeSent`. `weekendFreeSent` is a `Record<actorId, { weekendOf, days }>`, not a bare day array, specifically so it can expire.

**Why:** a bare `Record<actorId, WeekendDay[]>` has no expiry and no weekend context, so a "We're free · Saturday" badge would persist into future weekends and could show days the target couple is no longer free for.

**How to apply:** when reading sent-days for a couple, gate on `isWeekendActive(entry.weekendOf)` AND intersect `entry.days` with the target's current `days` (helper `sentDaysFor` in weekend.tsx) before rendering the confirmed state or prefilling the picker. Received signals are seeded mock data (ids c4/c6/c7) persisted on first load like `receivedVibes`; "Respond" opens `/chat/[id]`, dismiss removes from the list.
