---
name: Light-theme overhaul, gamification removal, IG profile
description: App-wide dark→white reskin, full gamification removal (incl. streak), IG/TikTok profile, and local-image wiring decisions
---

# DuoDate visual overhaul (light theme)

## Dark → white reskin
The app was originally a dark theme (backgrounds in the #0D0020 / #140830 / #160A38 / #1A0840 / #0A0020 / #1C0845 family). It is now a LIGHT theme.
- Light tokens: BG `#FFFFFF`, surface `#F7F6FB`, border `#ECEAF2`, text `#15101F`, muted `rgba(0,0,0,0.5)`, faint `rgba(0,0,0,0.35)`.
- **Invariant:** text/icons stay WHITE only when sitting on a coloured gradient or a photo (couple-card hero, gradient buttons, premium banner). On white/light surfaces they must be dark. The single most common regression is a leftover `rgba(255,255,255,x)` text colour on a now-light pill/card — grep for white text colours when auditing.
- Intentional exception: dark text `#1C0845` on the bright gold/orange CTA gradients in `premium.tsx` is correct (dark-on-gold), not a leftover.

## Gamification fully removed
**Why:** user asked to remove achievements/level/awards for a more professional look; streak (🔥 "Nd" pills, "N-day streak") was removed app-wide too for consistency.
- Removed UI: achievements card, level/XP badges, awards stat, and ALL streak displays (profile, couple detail hero+social card, CoupleCard pill, StoryViewer row).
- **Data fields `coupleLevel` and `streakDays` are intentionally KEPT** in types/mock data — only their UI is gone, so restoring is trivial if the user wants streak back.

## Profile = Instagram/TikTok layout
`app/(tabs)/profile.tsx` rebuilt: circular gradient avatar, IG stats row = **Posts** (`photos.length`), **Vibes** (`matches.length`), Interests; Edit/Share/Circles actions; edge-to-edge 3-col media grid; light section cards.

## Local image wiring (gotcha)
Real generated images live in `assets/images/` (`couple_1..5.jpg`, `venue_1..5.jpg`).
- **Bundled local images cannot use `source={{ uri }}`** — that only works for remote URLs. Use `require()` via a key→source map.
- Pattern: `data/imageAssets.ts` exports `COUPLE_IMAGES`/`MEDIA_IMAGES` maps + `coupleImage(key)`/`mediaImage(key)` resolvers. Data files (`mockData.ts`, `feedData.ts`) store KEYS like `"couple_1"`/`"venue_2"` in the (legacy-named) `photoUrl`/`couplePhotoUrl`/`mediaUrl` fields, not URLs. Consumers render `source={coupleImage(couple.photoUrl)!}`.
- All `picsum.photos` placeholders were replaced; none should remain in mobile data.
