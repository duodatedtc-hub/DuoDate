---
name: Business Hub networking platform
description: The 6-feature Business Hub structure, gating model, and shared stores across hub sub-routes
---

# Business Hub = launcher + 5 dedicated routes

The Business Hub is a dashboard launcher (`app/business-hub.tsx`) that navigates to dedicated routes under `app/business/`: `feed`, `marketplace`, `matching`, `deals`, `analytics`. Plus the messaging upgrade lives in `app/chat/[id].tsx`. All registered in `app/_layout.tsx` as `business/<name>` Stack screens (presentation: "card").

- All hub sub-screens use the shared `BIZ` palette + helpers from `utils/businessUi.ts` (white/ink "Atelier" surface, NOT the global lavender `useColors()`). Convention: `const c = BIZ`.
- The full feed + compose + comments MOVED out of the hub into `app/business/feed.tsx`; the hub only shows derived KPI tiles + nav grid + businesses rail. Single shared `businessPosts` store — no divergence.

# Gating model (critical — two tiers, VIEW vs WRITE)

**Rule:** VIEW the hub + any section gates on `isPremium`. WRITE actions (post/connect/collab/interest/swipe/deal) gate on `isVerifiedBusiness` (derived: `accountType === "business" && business.verified`), in BOTH the UI AND the AppContext handler. Analytics is verified-business-only to view. Like/comment/save/vote/claim stay OPEN.
- **Why:** task-7 spec is authoritative and requires premium-to-view, verified-business-to-write — this OVERRODE an older session-plan model (gate-on-accountType, never-on-verified). Because demo had no path to flip either flag, `upgradeToPremium()` and `verifyBusiness()` setters were added so the feature is reachable: the BusinessLockedScreen CTA calls `upgradeToPremium` directly; the hub shows a "£25 verify" CTA calling `verifyBusiness` for unverified business accounts.
- **How to apply:** `!isPremium` → render `<BusinessLockedScreen>` (components/BusinessGate.tsx). Write call site not verified → `Alert.alert("Verified businesses only", ...)`. Handlers early-return `if (!isVerifiedBusiness)` as defense-in-depth. The £25 fee is display-only (no real payment).

# Shared-store invariant for AppContext interface

**Rule:** when extending an AppContext handler's accepted input shape, update the `AppContextType` interface signature in lockstep — the implementation and the interface are declared separately (~1000 lines apart). Stale interface signatures (e.g. `addBusinessPost`, `sendMessage`) compile the implementation fine but fail at every call site.
- **How to apply:** after editing a handler body, grep the interface block (~line 308+) for the same name and match the param list. `createBusinessDeal` takes `durationDays` (not `expiresInDays`); `sendMessage` takes optional 3rd arg `{kind, meta}`.

# Structured business messages

`MessageItem` carries optional `kind: "collab-request" | "product-share"` + `meta: {collabType, productName, price, url}`. Chat renders a header chip + optional link row for these. Quick-action bar (collab / product composers) shows only for `isVerifiedBusiness`. Safety banner (PERSONAL_DETAILS/INAPPROPRIATE) preserved unchanged.
