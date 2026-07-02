---
name: setState updater read-back is unreliable
description: Don't read a variable assigned inside a React setState updater right after the setState call
---

Assigning to an outer variable inside a `setState((prev) => ...)` updater and then
reading that variable on the next line is unreliable — the updater is queued, not
guaranteed to run synchronously, so the read often sees the pre-update value
(commonly `undefined`).

**Why:** In DuoDate, `completeBucketItem` derived the completed item inside the
`setBucketList` updater and then called `addPassportEntry` with it immediately after;
the passport stamp was frequently never created because the captured value was still
undefined when the follow-up ran.

**How to apply:** Compute the value from the current closure state (e.g.
`bucketList.find(...)`) BEFORE calling `setState`, then use that computed value both
inside the updater and for any follow-up side effects (persistence, cross-feature
writes). Do not rely on the updater's side effects to feed later synchronous code.
