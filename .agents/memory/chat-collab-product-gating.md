---
name: Chat collab vs product-share gating
description: Who can send collab requests vs share products inside a chat conversation
---

Inside a chat conversation, the two verified-business quick actions have DIFFERENT audience rules:

- **Collab request** — verified (premium) business ONLY when the recipient is also a business (business→business). Gate on `isVerifiedBusiness && recipientIsBusiness`.
- **Share product** — verified (premium) business to ALL recipients (couples AND businesses). Gate on `isVerifiedBusiness` only.

**Why:** Collabs are a B2B partnership feature; product sharing is a B2C promo feature. Mixing them lets businesses spam couples with collab asks or hides product promos from couples.

**How to apply:** `recipientIsBusiness = !!business` (recipient resolved via getBusiness when it's not a MOCK_COUPLES couple). `isVerifiedBusiness = accountType==="business" && isPremium` (AppContext). Gate the collab chip AND guard `handleSendCollab` (early-return on `!isVerifiedBusiness || !recipientIsBusiness`) — UI hiding alone is not enough for defense-in-depth.
