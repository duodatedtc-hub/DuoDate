---
name: Business hub capability tiers
description: The four-tier view/chat/connect/post gating for the Business Hub, and why each tier maps to a specific flag.
---

Business Hub capabilities are FOUR tiers, not one write gate:
- **VIEW** — everyone. No gate on the hub or any sub-screen (feed/marketplace/matching/deals).
- **CHAT** — everyone. Messaging a business is open to all account types.
- **CONNECT** — any business account (`isBusiness = accountType === "business"`). Covers connection requests, matching swipes, and expressing collab interest. Premium NOT required.
- **POST** — business account WITH premium (`isVerifiedBusiness = isBusiness && isPremium`). Covers feed posts, collab listings, and deal creation.
- Analytics is a business's own dashboard → gated on `isBusiness` (premium not required).

**Why:** product rule — the hub is a discovery surface everyone should browse and chat in; only business accounts transact (connect/match), and premium is the paywall for *publishing* content only. Earlier models over-gated (premium-to-view, then premium-to-do-anything), which made the hub feel paywalled and killed the networking features for free business accounts.

**How to apply:** both flags are derived in AppContext and exported. Enforce in BOTH the UI affordance AND the handler or the UI silently lies:
- CHAT handlers (message-a-business) must NOT gate and must NOT hard-require a connection. They may still call `requestBusinessConnection` (it's a no-op for non-business via its internal `isBusiness` guard) before navigating to `/chat/[id]`.
- CONNECT handlers (`requestBusinessConnection`, `swipeBusiness`, `toggleCollabInterest`) early-return unless `isBusiness`. Matching shows the deck to all and gates only swipe/connect (panResponder + control buttons) with a non-blocking upsell banner for non-business viewers.
- POST handlers (`addBusinessPost`, `addCollabOpportunity`, `createBusinessDeal`) early-return unless `isVerifiedBusiness`.
- Copy convention: connect gates say "Business accounts only"; post gates say "Premium businesses only … Upgrade to Premium in the Business Hub." The cosmetic `business.verified` check-badge is independent of these flags.
