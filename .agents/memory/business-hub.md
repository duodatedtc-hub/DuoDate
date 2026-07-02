---
name: Business Hub interactions & business images
description: How Business Hub buttons/links work and the two-image model for business accounts
---

# Business Hub interactions

- Comments live in AppContext as `businessComments: Record<postId, BusinessComment[]>` persisted to AsyncStorage. `addBusinessComment` is NOT gated on `business.verified` — it matches likes/saves. Only posting a hub post and "Connect" require verification.
- Displayed comment count = `post.comments` (seeded mock number on MOCK posts) + user-added `businessComments[id].length`. Because the seed is just a number with no objects, the comment modal can show a count while listing zero items — the empty state copy switches to "Join the conversation…" when `post.comments > 0` to avoid the "No comments yet" contradiction. If you ever want real seeded threads, add `BusinessComment[]` seed data instead of a bare number.
- Website links: both the rail business cards and feed posts open `biz.website` via `openWebsite` (normalizes to https:// then `Linking.openURL`). MOCK_BUSINESSES carry `website`; "me" posts read it from `profile.business.website`.

# Dashboard layout

**Rule:** Business Hub presents as a premium "work dashboard". Order: dark gradient hero banner (badge + "Live" pill + business-only "Welcome back, {name}" greeting + faint grid decor) → KPI metrics module (2-col tile grid) → compose/gate → businesses rail → community feed. Section headers are a row: icon chip + title (left) + count (right).
- **KPI tiles are display-only summaries DERIVED from existing AppContext state** — never a new store. Business variant: Engagement (sum of likes+comments on own posts incl. user-added), Connections, Active ads, Saved; visitor variant: Businesses, Updates, Verified, Saved. Title "Your dashboard" (business) / "Community at a glance" (visitor); business shows an "N pending" badge from `businessConnections` pending count.
- **Why:** user asked the hub to feel like a dashboard for advertising/connecting; metrics must reflect real state so they stay honest, and keeping them derived avoids drift.
- All metric reads must stay null-safe (`businessComments[id]?.length ?? 0`) — hub renders for empty/new accounts.

# Two images for business accounts

**Rule:** a business account has TWO independent images — the duo `profilePhoto` (people) and `business.logo` (brand). They must never be the same value.
- **Why:** onboarding used to copy the logo into `profilePhoto` on verification, collapsing them into one. Removed so each is uploaded/edited separately.
- **How to apply:** onboarding step 7 collects `profilePhoto`; `handleFinish` stores `business.logo` separately. profile.tsx has a business-only logo upload card (`accountType === "business"`) that does `updateProfile({ business: { ...profile.business, logo: uri } })`. Never re-add a logo→profilePhoto copy.
- `business.logo` may be an emoji (legacy/mock) OR an image URI. Use the `isImageUri` helper (`/^(file|https?|data|content|assets-library|ph):/`) to decide between `<Image>` and `<Text>` — present in business-hub.tsx, profile.tsx, and the visitor profile couple/[id].tsx.
- **Visitor profile mirrors the owner view for business accounts:** couple/[id].tsx renders BOTH avatars (duo `coverSrc`/`photoUrl` + `business.logo`) side-by-side and centers the identity block (same `identityRowCenter`/`avatarGroupCenter`/`identityMetaCenter`/`rowCenter`/`textCenter` styles as own profile), gated on `isBusiness`. The `Couple.business` type carries an optional `logo`, and `buildSelfCouple` must map `p.business.logo` or the `/couple/me` self-preview loses the logo. Non-business profiles stay single-avatar, left-aligned.

# Ad multi-destination fan-out (compose)

**Rule:** an ad composed in the Business Hub ALWAYS lands in the Business Hub feed; the compose box additionally offers optional toggles to fan it out to Profile / Community Feed / Live Story (any combo = "all 3").
- **Single source of truth for the profile ad:** there is NO separate store — `BusinessPost.onProfile` (boolean) drives the profile's "Featured" section (`businessPosts.filter(businessId==="me" && onProfile)`). Set it via `addBusinessPost({ onProfile })`. Don't add a parallel list.
- **Feed/Story reuse existing actions:** feed → `addUserPost({caption, media})`, story → `addStorySegment({uri,kind})`. Both REQUIRE an image (caption-only/text-only is impossible — UserPost & StorySegment need media), so submit is blocked with an Alert when feed/story is toggled without an image.
- **Why:** keeps usage-limit + feed/story logic in one place and avoids a duplicate ad store that could drift.
