---
name: New Expo module needs workflow restart
description: Adding a new context/module and importing it triggers a stale-cache ReferenceError on native until the expo workflow restarts
---

When you add a brand-new module (e.g. a new `context/*.tsx` provider) and import it
into an already-running app, Expo Go on the device can throw a runtime
`ReferenceError: Property 'X' doesn't exist` pointing at the JSX where the new
export is used — even though the file exports it correctly and typecheck is clean.

**Why:** Metro's bundle served to the connected Expo Go client is stale; it was
built before the module existed, so the imported binding resolves to `undefined`.
It is NOT a circular import or a bad export.

**How to apply:** Restart the expo workflow to rebuild the bundle. Confirm via the
web preview (browser logs) rather than trusting the native log file — the workflow
log file is not always rotated on restart, so its top-of-file error line can be a
stale pre-restart entry. If the web bundle loads without the error, the module
resolves fine and the native error was cache-only.
