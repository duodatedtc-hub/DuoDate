---
name: Business profile route
description: How tapping a business in the Business Hub navigates to its profile page
---

# Business profile navigation

**Rule:** in the Business Hub, both the business logo/avatar AND the business name (rail cards + feed post headers) are tappable and open that business's MAIN DuoDate profile — NOT a separate business-only page.
- A single `openBusiness(businessId)` helper in `business-hub.tsx` centralizes routing: `businessId === "me"` → own profile tab `/(tabs)/profile`; any other id → `/couple/[coupleId]` (the duo's main couple profile).
- The link is `BusinessCard.coupleId` (in `data/businessData.ts`) which maps each mock business to a `MOCK_COUPLES` id; `openBusiness` resolves it via `getBusiness(businessId)?.coupleId`. Mock business `owners` were aligned to match the linked couple's names so the card and the landed profile show the same people.
- **Why no dedicated business page:** an earlier attempt created `app/business/[id].tsx`; the user explicitly wanted the main DuoDate (couple) profile instead, so that screen was deleted. Do not re-introduce a separate business profile route.
- **Layout note:** taps are wrapped in `TouchableOpacity` (`bizTap` centered for rail; `postBizTap` row/flex:1/gap:12 for post header). The post timestamp stays OUTSIDE the touch wrapper so it remains right-aligned.
