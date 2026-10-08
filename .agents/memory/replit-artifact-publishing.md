---
name: Replit artifact publishing
description: Publishing boundaries for multiple artifacts in one Replit project.
---

Artifacts in one Replit project share a single deployment lifecycle; separate artifacts cannot be independently published to different public URLs. A public site that must not replace or alter the existing app deployment needs its own Replit project.

**Why:** The DuoDate landing artifact was served in preview at a subpath but returned 404 from the published deployment, whose root served the Expo app. Replit documentation confirms separate projects are required for independent publication.

**How to apply:** Before promising a second public URL for an artifact in an existing Repl, inspect the live deployment and confirm its root artifact. If the app must remain live independently, move the website into a separate Replit project rather than relying on preview path routing.
