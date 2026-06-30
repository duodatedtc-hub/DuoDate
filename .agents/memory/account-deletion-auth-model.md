---
name: Account deletion & auth-transition reset
description: How local account deletion/sign-out should be wired given the frontend-only LocalAuthContext + root guard
---

# Account deletion & sign-out (frontend-only)

Auth is frontend-only (`context/LocalAuthContext.tsx`): the "session" is just the
signed-in email persisted under `@duodate:session`. `signOut()` removes that key and
sets `userEmail=null` → `isSignedIn=false`.

**The `isSignedIn` transition is the reset hook.** An effect in `AppContext` keyed on
`isSignedIn` clears the core in-memory slices (profile/liked/passed/matches/following,
couples→MOCK_COUPLES) when signed out. The root guard in `app/_layout.tsx` then routes:
`!isSignedIn` → `/(auth)/sign-in`; signed-in but no profile → `/onboarding`.

**Rule:** for a true account deletion, do `AsyncStorage.clear()` then `signOut()` and
let the guard navigate. Do NOT manually `router.replace("/onboarding")` after signing
out — the guard forces `/(auth)/sign-in` and your push just fights it / flickers.

**Why:** "Reset & Restart Onboarding" (`handleReset`) intentionally keeps the session
(no signOut) and pushes `/onboarding` to restart setup; deletion is semantically
different — it ends the session, so its destination is sign-in, owned by the guard.

**How to apply:** wrap the wipe in try/finally so `signOut()` still runs if
`AsyncStorage.clear()` throws (never leave a user signed in with half-deleted data).
Secondary slices (photos/conversations/stories/bookings/businessSwipes) aren't reset
in the signOut effect but are wiped from storage by `clear()`; acceptable for a
frontend-only build since the device lands on a signed-out sign-in screen.
