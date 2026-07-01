---
name: Chat collab vs product-share gating
description: Who can send collab requests vs share products inside a chat conversation
---

Inside a chat conversation, the quick actions have DIFFERENT audience rules:

- **Collab request** — verified (premium) business ONLY when the recipient is also a business (business→business). Gate on `isVerifiedBusiness && recipientIsBusiness`.
- **Request product** — any NON-business account (couple/duo/group) when the recipient IS a business. Gate on `!isBusinessAccount && recipientIsBusiness` where `isBusinessAccount = profile?.accountType === "business"`. Do NOT gate this on `!isVerifiedBusiness` — a non-premium business is still a business and must not see it. Sends a `product-request` message.
- **Share product** — verified (premium) business. To a business recipient it's always available; to a NON-business recipient it only ACTIVATES once that user has sent a `product-request` in the conversation. Gate on `isVerifiedBusiness && (recipientIsBusiness || hasProductRequest)` where `hasProductRequest = messages.some(m => m.kind === "product-request")`.

**Why:** Collabs are a B2B partnership feature; product sharing is a B2C promo feature. Mixing them lets businesses spam couples with collab asks or hides product promos from couples.

**How to apply:** `recipientIsBusiness = !!business` (recipient resolved via getBusiness when it's not a MOCK_COUPLES couple). `isVerifiedBusiness = accountType==="business" && isPremium` (AppContext). Gate each chip AND guard its handler with the SAME derived flag (`handleSendCollab`→`showCollab`-equivalent, `handleSendProduct`→`showShareProduct`, `handleSendRequest`→`showRequestProduct`) — UI hiding alone is not enough for defense-in-depth. New message kind `product-request` lives on `MessageItem.kind` (data/mockData.ts).
