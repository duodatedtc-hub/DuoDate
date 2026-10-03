---
name: Preview crash verification
description: Preview loading reports must be verified past sign-in, including single-name authors.
---

For app-wide preview crashes, a working sign-in screen is not sufficient evidence of recovery. Check the signed-in feed and full-screen post viewer with business/single-name authors as well as couples.

**Why:** A prior preview fix passed unsigned startup checks but missed an authenticated feed crash caused by assuming every author had two names.

**How to apply:** Reproduce the reported error state before declaring success. If a dedicated test account cannot complete onboarding, isolated browser fixtures can verify the rendering regression; disclose that limitation rather than claiming a full real-account test.