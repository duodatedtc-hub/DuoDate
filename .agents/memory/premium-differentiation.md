---
name: Premium differentiation
description: Which DuoDate premium features are REAL (enforced) vs vaporware, and how Rewind must behave
---

# Real vs advertised premium features

The paywall (`app/premium.tsx`) must only advertise features that are actually
enforced in code. Do NOT re-add these vaporware features — they were removed
because nothing gates them: Priority matching, Early experience access, Premium
safety tools. (Unlimited Circles is now REAL — see below.)

**Profile follow counts are the list entry points:** the Followers count opens
who-follows-you (premium-gated reveal via handleViewFollowers) and the Following
count opens who-you-follow (NOT gated — owner's own follows). There is NO
separate "See who follows you" link. Only "Who viewed your profile" remains as a
small meta-link. Don't reintroduce a follower CTA link.

**Previewing premium:** Settings has a "Preview Premium" Switch bound to
`previewPremium` (the manual override = `premiumManual`), NOT `isPremium`
(effective). Effective premium = `premiumManual || unexpired premiumUntil`, so
binding the toggle to `isPremium` breaks for founder accounts (toggle can't turn
off while `premiumUntil` is active). Always drive the toggle from the override
flag and surface founder premium via a separate note.

**Real, enforced premium gates:**
- Unlimited volume (swipes/likes/reveals/stories/posts/photos) — free caps in `FREE_LIMITS`.
- See who likes you (identity reveal; free = 1 reveal/day via `revealLike`).
- See who VIEWED you (`app/profile-views.tsx`; free sees blurred rows + count + CTA,
  premium reveals identities & opens couple; data = `profileViews[]` seeded in AppContext).
- Unlimited vibes (free = `FREE_LIMITS.vibesPerDay` 1/day; gated in `sendVibe`,
  re-vibes to already-vibed duos are EXEMPT).
- Profile boost/spotlight (`activateBoost` 30min; free is prompted to upgrade;
  `boostActive` is render-derived so it won't auto-flip at 30min without a re-render — accepted).
- Unlimited circles (free = `FREE_LIMITS.circles` 3; enforced in BOTH
  `createCircleRoom` and `joinCircle`, so UI callsites cannot bypass).
- Message a duo without matching (couple/[id].tsx `if (!isPremium)`).
- Pause matching (settings/visibility).
- Rewind last swipe (Discover).
- Advanced Discover filters (whole filter sheet is premium-gated).
- Premium badge (own profile + self-preview only; public couples have no premium flag).

**Usage migration invariant:** when adding a new counter to `Usage` (e.g. `vibes`),
the AsyncStorage hydration MUST backfill missing fields (`{ ...freshUsage(), ...JSON.parse }`)
before `rollUsage`, or legacy persisted blobs surface `undefined`/`NaN` in caps.

**Why:** paying then finding an advertised feature does nothing destroys trust.
Keep FEATURES/COMPARE in premium.tsx in lockstep with what is truly gated.

**Matching-aware paywall:** premium.tsx tags swipe-only perks with `swipe: true`
(see-who-likes-you, boost, rewind, filters, unlimited swipes/likes). When
`matchingEnabled` is false it reorders FEATURES/COMPARE to lead with the
matching-INDEPENDENT perks (message any duo, who-viewed-you, who's-interested,
vibes, circles, posts/photos), swaps the hero sub, and shows a "matching is off"
banner. **Why:** a user who paused matching must still see relevant value or the
paywall reads as irrelevant. When adding a premium feature, always tag it
`swipe: true` if it only pays off inside the Discover deck.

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
