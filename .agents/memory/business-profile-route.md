---
name: Business profile route
description: How tapping a business in the Business Hub navigates to its profile page
---

# Business profile navigation

**Rule:** in the Business Hub, both the business logo/avatar AND the business name (rail cards + feed post headers) are tappable and open that business's profile.
- A single `openBusiness(businessId)` helper in `business-hub.tsx` centralizes routing: `businessId === "me"` → own profile tab `/(tabs)/profile`; any other id → `/business/[id]`.
- `app/business/[id].tsx` is an expo-router screen resolving mock businesses (`b1`–`b4`) via `getBusiness(id)` from `data/businessData.ts`, and lists that business's posts by filtering AppContext `businessPosts` on `businessId`.
- **Why "me" diverges:** the user's own business has no MOCK_BUSINESSES entry, so its profile is the Profile tab, not `/business/me`.
- **Layout note:** taps are wrapped in `TouchableOpacity` (`bizTap` centered for rail; `postBizTap` row/flex:1/gap:12 for post header). The post timestamp stays OUTSIDE the touch wrapper so it remains right-aligned.
