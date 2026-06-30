---
name: Public profile privacy & self-preview
description: What may/may not be shown on the public couple profile, and how the owner previews it
---

# Public profile privacy invariant

The public profile screen (`app/couple/[id].tsx`) must surface **all** onboarding
info a duo/group/business provided **except** these three, which are private and
must never be rendered to visitors: email addresses, passwords, and business
**registration number**.

**Why:** product requirement — visitors should see a rich profile, but contact
emails, credentials, and the legal/registration number are private. Passwords
live in the `@duodate:credentials` store (never on `MyProfile`); emails are
`MyProfile.email1/email2`; registration number is `MyProfile.business.registrationNumber`.

**How to apply:**
- The owner previews their own profile via route `/couple/me` (`isSelf = id === "me"`).
  `buildSelfCouple(MyProfile)` converts the profile to a `Couple` and is the single
  guard point — it must keep excluding email1/email2 and business.registrationNumber.
  If you add a new private onboarding field, exclude it here too.
- `isSelf` also hides visitor-only controls (report/block/follow/connect/vibe/match%/
  compatibility insights) and shows a preview banner. New visitor-only UI must be
  gated with `!isSelf`.
- `Couple` (data/mockData.ts) carries the public-facing fields: `groupMembers`,
  `matchingInterests`, `availability`, and `business{name,industry,description,links}`.
- Guard header rendering: business accounts have `name2 === ""` → derive `initials`
  and `displayName` with optional chaining; only render the ages row when `ages[0] > 0`
  (missing DOB yields age 0 via `ageFromDob`).
