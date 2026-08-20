---
name: Expo Metro stale bundles
description: Recognizing and recovering when Expo Go or web previews keep running an older JavaScript bundle
---

When a preview or tester describes behavior from code that no longer exists in
the current source, treat the running bundle as stale before editing again. A
common form is a `ReferenceError: Property 'X' doesn't exist` after importing a
brand-new module, but web previews can also keep executing removed branches after
Metro disconnects.

**Why:** Metro's bundle served to Expo Go or the web client can be stale. It may
have been built before a module existed, or hot reload may have stopped after a
disconnect. Re-editing correct source in response wastes attempts and can add
unnecessary workarounds.

**How to apply:** First confirm the claimed function, import, or branch is absent
or correct with a narrow source search. Restart the configured Expo workflow and
reload the route before re-running the same test. Prefer the refreshed web preview
and current browser logs over old native or workflow log lines, which may predate
the restart.
