---
name: Experience booking guest-count rules
description: Account-type-aware guest selection in the experience booking flow
---

# Experience booking guest-count rules

Guest count in the booking flow is even-only **2–10, step 2, for ALL account
types** (couple / friends / group). There is no account-type branching for guest
count anymore — the spec mandates pair-based booking everywhere.

**Why:** DuoDate experiences are duo-based, so every booking is in pairs. (An
earlier version had group accounts at 3–20 step 1; the spec update removed that —
do not reintroduce account-type-specific guest ranges.)

**How to apply:** Always intersect the account range with the venue/package
`minCapacity`/`maxCapacity` and build the *exact list of valid options*
(`guestOptions`) rather than just rounding min/max independently. Independent
parity rounding (round min up to even, max down to even) can yield a value that
exceeds venue capacity for narrow/odd capacities (e.g. cap 3/3 → min 4 > max 3).
If `guestOptions` is empty, there is no valid count — show a "venue can't fit
your group size" message and block step progression instead of coercing a value.
Keep the `useEffect` clamp, `canNext` gate, and `handlePay` validation all reading
from the same derived `guestMin`/`guestMax`/`hasValidGuests` so they never drift.

Note: `accountType` union is `"couple" | "friends" | "group"` — "friends" IS the
Duo account (no separate "duo" value).
