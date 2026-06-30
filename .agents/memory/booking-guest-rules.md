---
name: Experience booking guest-count rules
description: Account-type-aware guest selection in the experience booking flow
---

# Experience booking guest-count rules

Guest count in the booking flow is account-type aware:

- **Non-group** (couple / friends / business): even-only, **start/min 4, step 2** → 4, 6, 8, 10. Duo bookings come in pairs.
- **Group** accounts: **start/min 5, step 1** → 5, 6, 7, 8, 9, 10. A group can be any size, so odd counts are allowed.

Both ranges are then intersected with the venue/package capacity.

**Why:** Couples/duos book in pairs (even), but a group is not a pair, so the
even-only rule and the "starts at 4" base do not apply to groups — they start at
5 and increment by 1. (Earlier the spec mandated even-only 2–10 for everyone;
this user request reintroduced an account-type split. The default starting value
was also raised from 2 to 4/5.)

**How to apply:** Branch on `isGroup = accountType === "group"` for `guestStep`
(1 vs 2) and `guestBase` (5 vs 4). Build the *exact list of valid options*
(`guestOptions`) — start at `max(guestBase, pkg.minCapacity)`, round up to even
ONLY when `!isGroup`, then step by `guestStep` up to `min(10, pkg.maxCapacity)` —
rather than rounding min/max independently (independent parity rounding can yield
a value above venue capacity for narrow/odd capacities, e.g. cap 3/3 → 4 > 3).
The even-parity checks in the `useEffect` clamp, `canNext` gate, and `handlePay`
validation must ALL be guarded by `!isGroup` (use `isGroup || attendees % 2 === 0`)
so groups can submit odd counts. If `guestOptions` is empty, show the "venue can't
fit your group size" message and block step progression instead of coercing a value.
Initial `attendees` state must lazily seed from accountType (5 group / 4 else).

Note: `accountType` union is `"couple" | "friends" | "group" | "business"` —
"friends" IS the Duo account (no separate "duo" value).
