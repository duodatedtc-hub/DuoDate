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

## Self-preview media must be REAL, not the mock venue gallery

The public profile's post grid uses a mock venue gallery (`venue_1..venue_5`) for
other duos, but for `isSelf` it must render the owner's **actual** uploaded media
from `AppContext.photos`/`photoCaptions` (with video detection + captions), plus a
"No posts yet" empty state and a real post count — otherwise the preview lies.

**Why:** the preview exists to show the owner exactly what visitors see; injecting
stock venue photos for self makes it inaccurate.

**How to apply:** `resolveMedia` must be URI-aware — uploaded media are `file:`/`http`
URIs, not static asset keys, so route them to `{ uri }` (see `isMediaUri`) or they
resolve to `undefined` and silently fall back to a venue image. The self avatar
fallback (`coverSrc`) should be a person placeholder (`couple_1`), never `venue_1`.
