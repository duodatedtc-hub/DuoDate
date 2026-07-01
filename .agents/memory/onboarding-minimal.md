---
name: Onboarding is intentionally minimal
description: Which fields belong in onboarding vs. deferred to Edit Profile, and why
---

Onboarding (`app/onboarding.tsx`) is deliberately kept short. The flow (`stepKeys`)
contains only essentials: account, names, age, location, interests, photo, about,
emails, security.

Enrichment fields — vibe, matching interests, goals (matchTypes), careers,
availability, personal details (relationship/together/kids/faith) — are intentionally
NOT in onboarding. Users fill them in afterwards via `app/settings/edit-profile.tsx`
(already sectioned), and `components/ProfileReminder.tsx` nudges them.

**Why:** user asked to shorten onboarding by moving enrichment out. Profile-save
tolerates empty values for all deferred fields, so removing steps needs no save-path
change.

**How to apply:** do NOT re-add enrichment steps to onboarding without explicit ask.
The Step* components + their state/handlers for removed steps are retained in
onboarding.tsx (referenced by now-unreachable render branches) purely so steps can be
re-enabled by adding the key back to `stepKeys`.
