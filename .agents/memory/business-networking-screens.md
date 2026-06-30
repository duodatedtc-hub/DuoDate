---
name: Business networking screens
description: Conventions for the Business Hub networking screens (feed/collabs/matching/deals/analytics) and their shared invariants
---

# Business Hub networking screens

Screens live under `app/business/` (feed, collaborations, matching, deals, analytics),
registered as routes in `app/_layout.tsx`, reachable from the "Networking" nav grid in
`business-hub.tsx`. They consume only the frozen AppContext + `data/businessData.ts` API.

## `businessId === "me"` is the signed-in business — never message yourself
- `"me"` does NOT resolve in `chat/[id].tsx` (it only knows MOCK_COUPLES ids and
  `getBusiness(id)`), so `router.push("/chat/me")` lands on a blank screen.
- **Rule:** hide/disable the "Message" action whenever the item's `businessId === "me"`.
  For other businesses route to `getBusiness(id)?.coupleId ?? id`.
- `chat/[id].tsx` also resolves business targets to their `coupleId` for the profile button
  (briefcase icon) — businesses have an optional `coupleId` field.

## Gate OWNER actions only, not consumer reactions
- **Why:** the product rule is "gate owner actions on `accountType==="business"`".
- Owner actions (gate + Alert "Business accounts only" when not business): posting a collab,
  creating a deal, swiping/Interested in matching, composing a business post.
- Consumer reactions stay OPEN to everyone: feed like / comment / save / share / poll vote.
  Do not gate these — gating them breaks the social feed UX and is not an "owner" action.

## Single source of truth for share counts
- `shareBusinessPost(id)` already increments `post.shares` in AppContext.
- **Rule:** display `post.shares ?? 0` only. Do NOT also add `sharedBusinessPosts.includes(id)`
  on top — that double-counts. Use `sharedBusinessPosts` purely for the active/colored icon state.

## Local color override `c` has a fixed key set
- The light-theme `c = {...colors, background,card,foreground,mutedForeground,muted,border,primary}`
  override (mirrored from business-hub.tsx) defines ONLY those keys.
- Do not reference `c.verified` / `c.accent` etc. — they are undefined. Use literals
  (verified blue `#4A90E2`) or `c.primary`.
