---
name: Featured Placements & Sponsored Content
description: Paid promotion system — campaigns, simulated Stripe checkout, sponsored cards in every feed surface
---

Frontend-only monetisation sim (Stripe-ready design; real Stripe needs backend + dev build).

- Domain lives in `data/promotionData.ts`: objectives/durations/budgets/audiences, `moderateCampaignContent` (blocked-terms scan run BOTH pre-checkout in the wizard and in `createCampaign`), `campaignPhase` + `simulateMetrics` are render-derived from the clock (no persistence churn), `MOCK_SPONSORED` platform inventory.
- **Delivery clock rule:** metrics freeze while paused (`pausedAt`) and stop at cancellation (`endedAt`, accrued spend retained); resume folds pause into `pausedMs`, which also EXTENDS the campaign end. Cancel-while-paused must freeze at `pausedAt` and NOT fold the live pause into `pausedMs`, or elapsed goes negative/undercounts.
- Eligibility: `canPromote = isBusiness || creator approved` (Business Badge in badgeData does not require premium — do not "fix" to isVerifiedBusiness).
- Campaigns persist under `@duodate:promoCampaigns`; hydration MERGES by id with existing state (a fast first purchase must never be clobbered by the async load).
- Every ad needs a working CTA: `createCampaign` derives a fallback route (`/business/me` vs `/couple/me`) when no route/website given; wizard blocks Continue on website_clicks without a valid URL.
- `components/SponsoredCard.tsx` exports `AdUnit` + `buildAdPool(campaigns, MOCK_SPONSORED)` (own active campaigns first, labelled "Your ad"). Variants: full, `compact` (search rows), `dark` (reels/paged feeds).
- Placement pattern: paged full-screen feeds (Discover, Business Feed) take a union item type `{ sponsoredAd, id }` rendered as a full-height page (same getItemLayout height, so no index drift); main feed interleaves via the FeedListItem union — PostViewer must keep mapping only real posts (postIndexByKey).
- Entry points: Promote button on own feed posts (canPromote), creator-hub post rows + Featured Placements row, business feed own-post menu, business-hub launcher row, `/ads-dashboard` for management.
