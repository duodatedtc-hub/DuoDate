---
name: Hidden accounts (hide other accounts from me)
description: Inbound per-scope hiding of other accounts, distinct from audience restrictions and blocks
---
`hiddenFrom` controls what the current account sees. It is an inbound, device-local preference with story, post, feed, discover, and profile scopes. It never controls what another account can fetch from the current owner.

**Why:** Inbound hiding and outbound audience privacy were intentionally kept separate so a user can clean up their own view without implying another account lost access.

**How to apply:**
- Enforce filtering at every surface that renders another account's content. Any new feed, story, discovery, or profile surface must respect the applicable inbound scope.
- Entry point: eye-off Hide sheet on visitor profile (never on self-preview).
- Management UI labels this behavior “Content hidden from you.”
- Keep blocking, reporting, and owner-to-viewer audience restrictions independent from `hiddenFrom`.
