---
name: Business links (multi-link)
description: How optional business/social links are modeled, captured in onboarding, and displayed
---

Business accounts can attach multiple optional links (website, Instagram, LinkedIn, Amazon, Etsy, TikTok, Facebook, X, YouTube, other).

- Source of truth for link types + UI metadata (label/icon/placeholder) is `constants/businessLinks.ts` (`BusinessLinkType`, `BusinessLink`, `LINK_PLATFORMS`, `linkMeta()`). Reuse it everywhere — do not re-hardcode platform lists.
- `BusinessProfile.links?: BusinessLink[]` (AppContext). The legacy `website?: string` field is kept and derived from the first `website`-type link on save, so older consumers (business-hub cards) keep working.
- **Why:** business-hub renders `biz.website`; dropping it would break those cards. Keep website in lockstep with the website link.
- Capture UI is in the BUSINESS onboarding step-2 ("Verification") inside `BusinessVerification` in onboarding.tsx: platform chips → URL input → add → removable list.
- Display: profile.tsx renders links as tappable pills via `openLink()` (Linking, prepends `https://` if no scheme).
- Gotcha: `PURPLE`/accents from `constants/accents` are typed `Accent`, NOT `string` — using them in StyleSheet color or Feather `color=` fails typecheck. Use the literal `"#6C3BFF"` in those spots.
- **Persistence gotcha (frontend-only links):** the backend profile API persists only `business.website`, NOT `business.links`. `apiToMyProfile`/`myProfileToInput` (AppContext) do not map `links`, so `hydrateFromServer` would wipe them on every signed-in launch. A workaround in `hydrateFromServer` carries `business.links` over from prior local state via a functional `setProfile`. **Why:** links live only on-device until the API/DB add a real field; same-device survives, but a new device/reinstall loses them. To make first-class: add `links` to openapi.yaml + db schema + both mappers, then drop the workaround.
