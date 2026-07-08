---
name: Founder Badge Programme
description: Frontend-only founder-badge simulation — qualification gate, one-time celebration durability, and 12-month premium window rules.
---

# Founder Badge Programme

Frontend-only simulation awarding the existing "Founding Duo" badge (id `founding`, ✦)
to the first `FOUNDER_CAP` (1,000) verified accounts, seeded at `FOUNDER_SEED` (247). Cap is 1,000 per the original spec (was briefly 500; corrected in review).
Founders also get a complimentary `FOUNDER_PREMIUM_MONTHS` (12) premium window. All
state lives in AppContext + AsyncStorage; there is NO backend and NO admin panel.

## Qualification (AppContext effect)
Gated by: not loading, profile set, `!isFounder` (early return prevents double-claim),
`founderCount < cap`, verified proxy `email1 && dob1` (works for ALL account types,
including business where `verified:false` is display-only), onboarding complete
(= `!!name1` only — interests are deferred to edit-profile and photo is skippable,
so requiring them would lock everyone out), and
`termsAccepted`. On qualify: increment count, set `isFounder`, stamp `qualifiedAt`, set
`premiumUntil = now + 12mo`, set `pendingFounder`, persist FOUNDER + PREMIUM_UNTIL keys.

## Celebration must be exactly-once and durable
`pendingFounder` alone is in-memory and is lost if the app is killed before the modal is
dismissed. FounderState carries a persisted `celebrated` boolean:
- qualification writes `celebrated:false`
- `dismissFounderCelebration()` writes `celebrated:true`
- hydration re-arms `pendingFounder` when `claimed && !celebrated`
**Why:** guarantees the celebration screen shows exactly once across restarts/crashes.
**How to apply:** never gate the one-time modal on in-memory state only; persist the
acknowledgment and re-arm on hydrate.

## Premium expiry is render-driven (accepted, not a bug)
`isPremium = premiumManual || (premiumUntil && now < premiumUntil)` is evaluated at
render time only — there is no expiry timer.
**Why:** a 12-month `setTimeout` is unreliable; the derived value self-corrects on any
re-render / app foreground / restart, which is fine for a frontend simulation.
**How to apply:** don't add a long-lived timer for this; accept the render-time recompute.

## Notes
- Badge engine EXCLUDES `founding` from the generic pending-badge modal (it has its own
  celebration); `activity.foundingMember = isFounder` and `isFounder` is in the activity
  useMemo deps so the badge is granted once qualified.
- Onboarding has a final `terms` step (shared by all account types) that shows the live
  founder counter and gates finish on the T&C checkbox; `handleFinish` calls
  `acceptTerms()` before `setupProfile`.
- Account delete/reset both call `AsyncStorage.clear()`, so all founder keys reset with it.
