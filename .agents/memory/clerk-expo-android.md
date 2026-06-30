---
name: Clerk Expo v3 — Android Expo Go crash
description: Why @clerk/expo Core v3 blank-screens on Android Expo Go (but works on web/iOS) and what to do
---

`@clerk/expo` Core v3 crashes the whole JS bundle to a blank screen when the app is opened in **Expo Go on Android**, with `Cannot find native module 'ClerkExpo'`.

- Root cause: `@clerk/expo` `utils/native-module.js` does a **top-level** `require("../specs/NativeClerkModule")` OUTSIDE any try/catch. The Android spec resolves the module via `requireNativeModule("ClerkExpo")`, which **throws** in Expo Go (native module only exists in a custom dev build). The throw happens at import time, so it takes down the entire bundle, not just auth.
- Web and iOS specs use `requireOptionalNativeModule` / a web stub (no throw), so they degrade gracefully — web preview renders sign-in fine.
- This is inherent to Clerk v3 + Expo Go on Android, **not** a regression from app code. Verified `3.6.2` (latest installable under minimumReleaseAge) has the identical bug; `3.6.3` was blocked by release-age.

**How to apply / fixes:**
- Do NOT patch `node_modules` — the throw is enforced by the package and won't survive reinstall.
- Real fix is a follow-up: generate an Expo **development build** (EAS / dev client) for Android testing instead of Expo Go, or pin a clerk+SDK combo whose Android path doesn't hard-require the native module in Expo Go.
- When debugging "blank Android screen after adding auth", suspect this first — check web preview; if web renders, it's this Expo-Go-Android limitation, not your wiring.
