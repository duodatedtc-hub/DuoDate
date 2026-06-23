---
name: Business hub capability gating
description: What gates business-hub upload/connect, and why it must be checked in both UI and AppContext.
---

- Business hub upload (post composer) and Connect-to-chat are gated on `profile?.accountType === "business"`, NOT on `profile?.business?.verified`.

**Why:** business accounts are created with `verified: false` and there is no verification flow that ever flips it true. Gating on `verified` made the composer permanently hidden and every Connect button permanently disabled — the features looked "missing/broken." The `verified` check-badge is cosmetic only.

**How to apply:** when allowing/blocking a business-hub capability, gate on `accountType === "business"` and enforce it in BOTH places or the UI silently lies:
- UI: `business-hub.tsx` (`isBusiness`).
- Data layer: `AppContext.tsx` `addBusinessPost` and `requestBusinessConnection` early-return unless `accountType === "business"`. If only the UI gate is relaxed, the handlers still no-op and Post/Connect appear to do nothing.
