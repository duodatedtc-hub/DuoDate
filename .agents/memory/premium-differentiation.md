---
name: Premium differentiation
description: Which DuoDate premium features are REAL (enforced) vs vaporware, and how Rewind must behave
---

# Real vs advertised premium features

The paywall (`app/premium.tsx`) must only advertise features that are actually
enforced in code. Do NOT re-add these vaporware features — they were removed
because nothing gates them: Priority matching, Unlimited Circles, Early
experience access, Premium safety tools.

**Real, enforced premium gates:**
- Unlimited volume (swipes/likes/reveals/stories/posts/photos) — free caps in `FREE_LIMITS`.
- See who likes you (identity reveal; free = 1 reveal/day via `revealLike`).
- Message a duo without matching (couple/[id].tsx `if (!isPremium)`).
- Pause matching (settings/visibility).
- Rewind last swipe (Discover).
- Advanced Discover filters (whole filter sheet is premium-gated).
- Premium badge (own profile + self-preview only; public couples have no premium flag).

**Why:** paying then finding an advertised feature does nothing destroys trust.
Keep FEATURES/COMPARE in premium.tsx in lockstep with what is truly gated.

# Rewind (undo last swipe) invariants

`AppContext.undoSwipe()` reverts the most recent swipe tracked in `lastSwipe`.
It must: pull the id out of liked/passed, refund usage counters (floor at 0),
and for a matched like remove the match.

**Critical:** only delete `conversations[id]` when `lastSwipe.createdConversation`
is true (i.e. THIS like seeded the icebreaker). A pre-match DM thread (premium
"Message any duo") must survive a rewind — otherwise rewind wipes real chat history.

The Discover Rewind button renders whenever `lastSwipe` exists — NOT gated on
`feed.length > 0`, or it vanishes right after swiping the last card (when undo is
most wanted). Premium gating lives at the call site (`handleRewind`), not in undoSwipe.
