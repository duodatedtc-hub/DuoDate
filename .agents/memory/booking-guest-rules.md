---
name: Experience booking guest-count rules
description: Account-type-aware guest selection in the experience booking flow
---

# Experience booking guest-count rules

Guest count in the booking flow adapts to `profile.accountType`:
- **Group** (`"group"`): 3–20 guests, step 1 (any whole number).
- **Couple / Duo** (`"couple"` or `"friends"`): 2–10 guests, step 2 (even only).

**Why:** DuoDate experiences are duo-based, so standard accounts book in pairs;
group accounts need larger social bookings.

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
