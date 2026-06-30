---
name: Business Hub networking platform
description: The 6-feature Business Hub structure, gating model, and shared stores across hub sub-routes
---

# Business Hub = launcher + 5 dedicated routes

The Business Hub is a dashboard launcher (`app/business-hub.tsx`) that navigates to dedicated routes under `app/business/`: `feed`, `marketplace`, `matching`, `deals`, `analytics`. Plus the messaging upgrade lives in `app/chat/[id].tsx`. All registered in `app/_layout.tsx` as `business/<name>` Stack screens (presentation: "card").

- All hub sub-screens use the shared `BIZ` palette + helpers from `utils/businessUi.ts` (white/ink "Atelier" surface, NOT the global lavender `useColors()`). Convention: `const c = BIZ`.
- The full feed + compose + comments MOVED out of the hub into `app/business/feed.tsx`; the hub only shows derived KPI tiles + nav grid + businesses rail. Single shared `businessPosts` store — no divergence.

# Gating model (critical — VIEW free, WRITE = business+premium)

**Rule:** VIEW the hub + every section (feed/marketplace/matching/deals) is FREE for ALL account types — NO view gate. WRITE actions (post/connect/chat/collab/interest/swipe/deal) gate on `isVerifiedBusiness` (now derived: `accountType === "business" && isPremium`), in BOTH the UI AND the AppContext handler. Analytics is owner-only → business+premium to view. Like/comment/save/vote/claim stay OPEN.
- **Why:** the hub is a discovery surface everyone should browse; only paying business accounts may transact. This replaced the old premium-to-view / verified-to-write model (verification badge never flipped, so writes were permanently dead). `upgradeToPremium()` is the reachable path; the hub shows an "Upgrade to Premium" CTA for non-premium business accounts. The £25 verify concept is no longer a gate (verifyBusiness still exists but is unused by the hub).
- **How to apply:** do NOT render `<BusinessLockedScreen>` as a view gate (it's removed from hub/feed/marketplace/matching/deals; analytics keeps it for the owner-only block). Gate only the write affordance/CTA on `isVerifiedBusiness`; write call site blocked → `Alert.alert("Premium businesses only", "... a Premium business account. Upgrade to Premium in the Business Hub.")`. Handlers early-return `if (!isVerifiedBusiness)` as defense-in-depth. Matching shows the deck to everyone and gates only swipe/connect (panResponder + control buttons gateAlert) with a non-blocking upsell banner.

# Shared-store invariant for AppContext interface

**Rule:** when extending an AppContext handler's accepted input shape, update the `AppContextType` interface signature in lockstep — the implementation and the interface are declared separately (~1000 lines apart). Stale interface signatures (e.g. `addBusinessPost`, `sendMessage`) compile the implementation fine but fail at every call site.
- **How to apply:** after editing a handler body, grep the interface block (~line 308+) for the same name and match the param list. `createBusinessDeal` takes `durationDays` (not `expiresInDays`); `sendMessage` takes optional 3rd arg `{kind, meta}`.

# Structured business messages

`MessageItem` carries optional `kind: "collab-request" | "product-share"` + `meta: {collabType, productName, price, url}`. Chat renders a header chip + optional link row for these. Quick-action bar (collab / product composers) shows only for `isVerifiedBusiness`. Safety banner (PERSONAL_DETAILS/INAPPROPRIATE) preserved unchanged.
