---
name: Free/Premium usage limits
description: How the free-tier access caps are modeled and enforced in the mobile app
---

# Free vs Premium usage limits

DuoDate gates free-tier actions through a single usage system in `context/AppContext.tsx`.
`isPremium` is currently always `false` (Premium is waitlist-only; no payment exists). When it flips true, every cap becomes `Infinity` and all gates pass — no other code change needed.

**Caps (FREE_LIMITS):** 25 swipes/day, 10 likes/day, 1 who-likes-you reveal/day, 3 story uploads/day, 5 feed posts/week, 10 profile photos. A like consumes BOTH a swipe and a like; a pass consumes a swipe.

**Reset model:** daily counters reset on `toDateString()` change; weekly (posts) reset on ISO-week-key change. Rolling is applied on load and again inside every commit via `rollUsage`.

**Atomicity — the important gotcha:** counter reads/writes go through `usageRef` (a synchronous mirror of the `usage` state), NOT the React state value, because state lags a tick and rapid taps (e.g. revealing two blurred avatars fast) could otherwise both read stale counts and exceed the cap. `commitUsage` updates ref + state + AsyncStorage together; `bumpUsage`/`revealLike` always read `usageRef.current`.

**Gating pattern:** screens guard BEFORE calling the action (show `promptUpgrade(...)` if `!isPremium && remaining.X <= 0`); counters bump CENTRALLY inside the context mutators (`likeCouple`, `passCouple`, `addStorySegment`, `addUserPost`). 

**Why guard at every call site:** there is no last-line enforcement inside the mutators, so ANY new screen that calls `likeCouple/passCouple/addStorySegment/addUserPost/addPhoto` must add its own guard or it silently bypasses the cap. Known guarded call sites: `app/(tabs)/discover.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/profile.tsx`, `app/couple/[id].tsx` (this one was an early miss — couple-detail like/pass bypassed Discover caps).

**Multi-select bypass vector:** when a call site adds MULTIPLE items in one action (multi-image picker → looped `addStorySegment`/`addPhoto`), a single `remaining.X <= 0` guard is NOT enough — it only blocks when already at zero, so N items still get added. CLAMP the picked list to `remaining.X` before the loop (`items.slice(0, remaining.X)`) and surface a "trimmed" alert. Applies wherever `pickMediaMulti` feeds a loop.

**Upgrade prompt:** global, non-blocking modal `components/UpgradePrompt.tsx`, driven by `upgradePrompt` state + `promptUpgrade`/`dismissUpgrade` in context, rendered once in `RootLayoutNav` (`app/_layout.tsx`) so `useRouter` works for the "See Premium" → `/premium` push. Pricing/payment untouched.
