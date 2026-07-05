---
name: Premium-gated direct messaging
description: Which messaging/matching entry points require DuoDate Premium
---

Messaging a duo you haven't matched with is a Premium feature. On the couple/duo public profile, the not-matched action button is "Open chat" (not "Connect"): free users get promptUpgrade, Premium users open /chat/[id] directly. The matched-state button stays "Message" and is free.

**Why:** Direct outreach without a mutual match is a paid perk; matched conversations remain free.
**How to apply:** Any NEW "start a chat before matching" entry point must sit behind the same isPremium check + promptUpgrade fallback, or it silently bypasses the paywall. The chat screen tolerates an empty conversation, so no conversation needs pre-creating.
