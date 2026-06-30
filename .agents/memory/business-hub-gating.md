---
name: Business hub capability gating
description: What gates business-hub viewing vs write actions, and why it must be checked in both UI and AppContext.
---

- VIEWING the Business Hub + every sub-screen (feed/marketplace/matching/deals) is FREE for ALL account types. No premium/account view gate.
- WRITE actions (post composer, Connect-to-chat, collab post, express interest, swipe-to-match, create deal) gate on a business account WITH premium.

**Why:** product rule — the hub is a discovery surface everyone should browse, but only paying business accounts may transact. Earlier models gated VIEW on premium and WRITE on a never-flipped `business.verified` badge, which made the hub feel paywalled and the write features permanently dead.

**How to apply:** the single source of truth is AppContext's derived `isVerifiedBusiness`, now `accountType === "business" && isPremium` (NOT `business.verified`). Enforce in BOTH places or the UI silently lies:
- UI: render content for everyone; gate only the write affordance/CTA on `isVerifiedBusiness`. Matching shows the deck to all and only blocks the swipe/connect action (panResponder + control buttons gateAlert), with a non-blocking upsell banner for guests.
- Data layer: write handlers (`addBusinessPost`, `requestBusinessConnection`, `addCollabOpportunity`, `toggleCollabInterest`, `swipeBusiness`, `createBusinessDeal`) early-return unless `isVerifiedBusiness`.
- The cosmetic `business.verified` check-badge reads the raw field directly and is unaffected by the capability flag.
