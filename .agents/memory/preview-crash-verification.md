---
name: Preview crash verification
description: Preview loading reports must be verified past sign-in, including single-name authors.
---

For app-wide preview crashes, a working sign-in screen is not sufficient evidence of recovery. Check the signed-in feed and full-screen post viewer with business/single-name authors as well as couples.

**Why:** A prior preview fix passed unsigned startup checks but missed an authenticated feed crash caused by assuming every author had two names.

**How to apply:** Reproduce the reported error state before declaring success. If a dedicated test account cannot complete onboarding, isolated browser fixtures can verify the rendering regression; disclose that limitation rather than claiming a full real-account test.

## Browser validation feedback

React Native Web's `Alert.alert` is a no-op. Do not rely on it alone to explain why a form cannot advance in browser preview.

**Why:** Onboarding email checks silently blocked Continue because their only feedback was a native alert.

**How to apply:** Use visible inline validation or a cross-platform dialog for blocking form errors. Verify both valid progression and invalid-field feedback in the browser.

## Cold-start capture timing

A white first capture of Expo web preview is not enough to distinguish a crash from slow startup.

**Why:** Fresh captures showed white while the same browser later reached a fully rendered sign-in screen without runtime errors; changing viewport size initially made this look like a responsive-layout issue.

**How to apply:** Observe one persistent browser through startup and inspect its settled URL, DOM dimensions, and network errors before changing layout or auth configuration. Prefer this over repeated fresh screenshots that each restart hydration.