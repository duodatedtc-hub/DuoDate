---
name: Business Hub networking platform
description: The 6-feature Business Hub structure, gating model, and shared stores across hub sub-routes
---

# Business Hub = launcher + 5 dedicated routes

The Business Hub is a dashboard launcher (`app/business-hub.tsx`) that navigates to dedicated routes under `app/business/`: `feed`, `marketplace`, `matching`, `deals`, `analytics`. Plus the messaging upgrade lives in `app/chat/[id].tsx`. All registered in `app/_layout.tsx` as `business/<name>` Stack screens (presentation: "card").

- All hub sub-screens use the shared `BIZ` palette + helpers from `utils/businessUi.ts` (white/ink "Atelier" surface, NOT the global lavender `useColors()`). Convention: `const c = BIZ`.
- The full feed + compose + comments MOVED out of the hub into `app/business/feed.tsx`; the hub only shows derived KPI tiles + nav grid + businesses rail. Single shared `businessPosts` store — no divergence.

# Gating model (critical — four tiers: view/chat/connect/post)

**Rule:** capabilities are FOUR tiers (see `business-hub-gating.md` for the full table):
- VIEW + CHAT → everyone, NO gate.
- CONNECT (requestBusinessConnection / swipeBusiness / toggleCollabInterest) → any business account (`isBusiness = accountType === "business"`).
- POST (addBusinessPost / addCollabOpportunity / createBusinessDeal) → business + premium (`isVerifiedBusiness = isBusiness && isPremium`).
- Analytics → `isBusiness`. Like/comment/save/vote/claim stay OPEN.
Both flags are derived in AppContext and exported; enforce in BOTH the UI affordance AND the handler.
- **Why:** the hub is a discovery+chat surface everyone should use; business accounts transact (connect/match), and premium is the paywall for *publishing* content only. Replaced earlier over-gated models (premium-to-view, then premium-for-all-writes) that killed networking for free business accounts. `upgradeToPremium()` is the reachable path; hub shows an "Upgrade to Premium" CTA for non-premium business accounts.
- **How to apply:** do NOT render `<BusinessLockedScreen>` as a view gate (removed from hub/feed/marketplace/matching/deals; analytics keeps it but on `isBusiness`). CHAT handlers must not gate and must not hard-require a connection (`requestBusinessConnection` is a no-op for non-business). CONNECT call sites blocked → `Alert.alert("Business accounts only", ...)`; POST call sites blocked → `Alert.alert("Premium businesses only", "... Upgrade to Premium in the Business Hub.")`. Handlers early-return on the matching flag as defense-in-depth. Matching shows the deck to everyone, gates swipe/connect on `isBusiness`, non-blocking upsell banner for non-business.

# Shared-store invariant for AppContext interface

**Rule:** when extending an AppContext handler's accepted input shape, update the `AppContextType` interface signature in lockstep — the implementation and the interface are declared separately (~1000 lines apart). Stale interface signatures (e.g. `addBusinessPost`, `sendMessage`) compile the implementation fine but fail at every call site.
- **How to apply:** after editing a handler body, grep the interface block (~line 308+) for the same name and match the param list. `createBusinessDeal` takes `durationDays` (not `expiresInDays`); `sendMessage` takes optional 3rd arg `{kind, meta}`.

# Structured business messages

`MessageItem` carries optional `kind: "collab-request" | "product-share"` + `meta: {collabType, productName, price, url}`. Chat renders a header chip + optional link row for these. Quick-action bar (collab / product composers) shows only for `isVerifiedBusiness`. Safety banner (PERSONAL_DETAILS/INAPPROPRIATE) preserved unchanged.

# Cross-screen compose entry

Hub home ("/business-hub") has a "Create a post" CTA below the hero that routes to `/business/feed?compose=1`. Feed reads `compose` via `useLocalSearchParams` and auto-opens the composer ONCE through a `useRef` guard, gated on `isVerifiedBusiness`. Hub card backgrounds use static `require("@/assets/images/hub_*.png")` per NavItem (never `{uri}` for bundled assets).

# Editing/deleting own business posts

**Rule:** owners edit/delete only their own posts (`businessId === "me"`) via `updateBusinessPost`/`deleteBusinessPost` in AppContext. Edit reuses the compose modal (`editingId` state) and must SKIP the create-only cross-post side effects (`addUserPost`/`addStorySegment`). Delete must also purge every postId-keyed collection or orphans accumulate.
- **Why:** likes/saves/comments/pollVotes are stored in separate AsyncStorage maps keyed by postId; filtering only `businessPosts` on delete leaves stale keys forever.
- **How to apply:** on `deleteBusinessPost`, clean `likedBusinessPosts`, `savedBusinessPosts`, `businessComments[postId]`, `businessPollVotes[postId]` (each with its own AsyncStorage persist). Update is gated on `isVerifiedBusiness`; delete is intentionally NOT gated (owners can remove old posts after losing verification).

# Business post variants (add a new type = 4 files)

**Rule:** a Business Hub post "type" is a discriminated variant on `BusinessPost` (product/poll/offer/collab/swap/story). Adding one touches FOUR wiring points in lockstep or it silently no-ops.
- **Why:** the composer, the two AppContext handlers, and the type unions are declared far apart; TS won't force the picker/render/persist wiring, so a half-added type compiles but never renders or saves.
- **How to apply:** (1) `data/businessData.ts` — extend `BusinessPostType` union + the variant's optional field on `BusinessPost` + `POST_TYPE_LABEL` + `POST_TYPE_META` (Feather icon). (2) `context/AppContext.tsx` — add the field to BOTH `addBusinessPost` and `updateBusinessPost` input types AND their object mappers. (3) `app/business/feed.tsx` — add to `POST_TYPES`, add compose state + reset/selectPostType-clear/handleEditPost-hydrate, extend `canSubmit`, build the variant object in `handleSubmitPost` and pass to both create+update, add composer field group + feed render card. (4) seed one entry in `MOCK_BUSINESS_POSTS` so the variant always renders for QA.
