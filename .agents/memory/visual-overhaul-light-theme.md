---
name: Light-theme overhaul, gamification removal, IG profile
description: App-wide dark→white reskin, full gamification removal (incl. streak), IG/TikTok profile, and local-image wiring decisions
---

# DuoDate visual overhaul (light theme)

## Deep-colour + black-border + white-surface pass (CURRENT — supersedes the purple-border, multicolour-soft, and "deeper colour pass" notes below)
**Why:** user asked for three global changes: (1) every page background white, (2) every colour the DEEP variation of what existed, (3) ALL borders black.
- **Brand hex → deep (≈×0.7 RGB), applied app-wide:** `6C3BFF→4C29B3`, `4A90E2→34659E`, `FF8C42→B3622E`, `34C759→248B3E`, `FF3B30→B32922`, `2BB673→1E7F50`, `FFD700→B39600`, `E0457B→9D3056`. Same deepening applied to the matching `rgb()` triples inside rgba (e.g. `108,59,255→76,41,179`); white `255,255,255` and black `0,0,0` left untouched.
- **All surface tints → white:** lavender/soft box fills (`DDD0F7`, `D6E4F7`, `FFE2CC`, `D2F0DB`, `FBD7E4`, onboarding `F4F1FC`) → `#FFFFFF`; `muted #D3C4F2` → light grey `#F2F2F5`. So `accents.ts` `soft` is now ALL white, `colors.ts` `card` is white, `BIZ.card/background` white. Boxes are now defined by their black border, not a tint.
- **All borders black:** `colors.ts` `border`/`input`, `BIZ.border`, every `accents.ts` `border`, AND every `border*Color` literal across app/components set to `#000000`. `"transparent"` borders were PRESERVED (kept as spacers/pre-select states). Selection states that used border colour to highlight now rely on their backgroundColor swap instead.
- **Mechanics:** done with `/tmp/recolor.pl` (perl) over `rg --files -g '*.ts*'` in `artifacts/mobile`. The border regex absorbs quoted strings + paren groups so internal rgba commas don't truncate the value. Palette KEY definitions named `border:`/`input:` are NOT matched by the `border*Color:` regex — those were hand-edited in `colors.ts`/`businessUi.ts`/`accents.ts`.
- Brand-CTA gradients, shadows, and `on`-fill foregrounds (now all WHITE since deep solids need white text) follow from the same deepened hexes. Earlier light accents (orange/green) that used DARK `on` text are now WHITE.
- **EXCEPTION — premium boxes stay BRIGHT orange `#FF8C1F`** (NOT the deep `#B3622E`): `app/(tabs)/profile.tsx` `premiumCard` bg + `app/premium.tsx` `hero` bg. User explicitly wanted these bright after the deep recolor darkened them. Do NOT re-deepen these two in a future global colour pass.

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

## Color balance on white (brand wash)
**Why:** after the white reskin the app felt too plain; user wanted the previous vibrant brand colours back but with the background staying white.
- Screen-top headers use a subtle vertical gradient wash `#F1EAFF → #F6F0FF → #FFFFFF` (light purple fading to white). Applied to: home feed header, discover header, and shared `components/PageHeader.tsx`. Keep this tasteful/subtle — do NOT go back to dark or saturated header backgrounds.

## Feed media "fit to scale" (Instagram aspect)
- Feed photos scale to their NATURAL aspect ratio (no fixed crop). Ratio clamped Instagram-style to `[0.8 (4:5), 1.91 (1.91:1)]`.
- `components/ScaledImage.tsx` (static `require()` venue/feed images): **`Image.resolveAssetSource` does NOT exist on Expo web** — calling it crashes the bundle. Resolve dims cross-platform: guarded `resolveAssetSource` (native) → object `{uri,width,height}` (web) → `Image.getSize(uri)` fallback → `onLoad` nativeEvent refinement. Default ratio 4/3 until resolved.
- `components/MediaView.tsx` gained a `scale` prop (used by feed user-post images): reads natural size via expo-image `onLoad` and sets `aspectRatio`. Style order must be `[base, callerStyle, dynamicRatio]` so the computed ratio wins.

## Profile grid = true Instagram grid
- Edge-to-edge 3-col SQUARE tiles, `MEDIA_SIZE = (SW - 2*GAP)/3` (GAP=2, no horizontal padding), no tile border-radius, flush (non-dashed) add tile.

## Purple borders & shadows (later adjustment)
**Why:** user wanted the brand purple used for borders and shadows across the app (still on white bg).
- Borders: neutral greys mapped to translucent purple — `#ECEAF2` → `rgba(108,59,255,0.20)`; `rgba(0,0,0,0.04/0.05/0.06/0.08/0.1)` → `rgba(108,59,255,0.10/0.12/0.14/0.16/0.18)`. Applied only to `border*Color` props (NOT background/text greys). `colors.ts` `border` token also purple.
- Shadows: `shadowColor: "#000"` → `#6C3BFF`, with low opacities bumped (~0.13–0.16) so the purple lift is visible on white.

## Feed media size REVERTED to fixed (supersedes "fit to scale")
**Why:** the natural-aspect scaling made feed cards too big; user asked to put it back to the previous size.
- Feed media is back to FIXED aspect ratios: venue posts `aspectRatio: 700/420`, user posts `4/3` (plain RN `<Image resizeMode="cover">` + `MediaView` without scale). `ScaledImage.tsx` was deleted. `MediaView`'s `scale` prop remains but is currently unused.

## Balanced/hybrid depth pass (user-chosen direction)
**Why:** user found the all-white theme "too plain" and asked to bring back the old darker feel, but when offered full-dark vs hybrid vs dark-cards, they chose HYBRID: keep light/white page backgrounds, add darker surfaces + deeper shadows + thicker borders. Do NOT do a full dark reskin.
- Shadows deepened app-wide: `shadowColor "#6C3BFF" -> "#2A0E63"` (deep indigo) with opacities bumped (~0.18–0.24) so cards lift off white. Discover's intentional colored glows (#FF8C42/#FF3B30 @ 0.2/0.4/0.5) left untouched.
- Surfaces darkened: card surface `#F7F6FB -> #ECE7F6` (subtle lavender, darker-than-white). MUST update BOTH the inline `#F7F6FB` uses (sed app/+components/) AND the `card` token in `constants/colors.ts` — token-driven screens (bookings, experiences, matches, sheets) use `useColors().card`, so missing the token leaves them inconsistent.
- Borders thickened: `borderWidth: 1 -> 1.5`; purple border alphas nudged up (0.10/0.12/0.14 -> 0.18/0.20/0.22) scoped to `border*Color` props only; `colors.border` token -> 0.22.
- **Gotcha:** scoped sed runs were applied to `app/` and `components/` only — `constants/` is NOT included, so color-token changes there must be done by hand.

## Feed media ratio = 1 / square (Instagram normal size; supersedes 1.1, 700/420 & 4/3)
- Feed `postMedia` (venue) and `userPostMedia` both use `aspectRatio: 1` (square). User asked for smaller, Instagram-normal posts after the earlier 1.1 felt too tall.

## Depth shadow coverage extended to circles/messages/profile
**Why:** the initial app-wide depth pass missed these screens (they had 0 shadows); user asked to add shadowing.
- Standard depth shadow = `shadowColor:"#2A0E63", shadowOffset:{0,2}, shadowOpacity:0.2, shadowRadius:8, elevation:2`. Reuse this everywhere for consistency.
- Applied to: profile section `card` (profile.tsx), circles `suggestRow` (circles.tsx), and `MessageRow` `row` (components/MessageRow.tsx).
- MessageRow was a FLAT full-width list row (borderBottomWidth hairline). Converted to a discrete rounded card: removed bottom border + its inline `borderBottomColor`, added marginHorizontal/marginBottom, white bg, borderRadius 18, 1.5 purple border, shadow; added paddingTop to the messages FlatList contentContainer to avoid top crowding.

## Visitor profile media grid (app/couple/[id].tsx)
**Why:** user wanted visitors to see a couple's uploads. Mock couples only have a single `photoUrl`, no uploads array.
- A "PHOTOS" card renders a 3-col grid. Gallery keys are derived deterministically per couple: `[photoUrl, ...venue_1..5 rotated by couple index]`. Resolve each key with `coupleImage` if it starts with `couple_`, else `mediaImage`. Guard against unresolved sources (skip null) instead of non-null assertion.

## Profile cover/background images (both own + visitor profiles)
**Why:** user asked for a background image at the top of users' profiles.
- Own profile (app/(tabs)/profile.tsx): cover banner (bundled `venue_1` via mediaImage) at top of ScrollView, height `topPad+150`, with a dark->transparent->white LinearGradient scrim. Top bar overlays it (white title + text shadow, settings icon on translucent dark circle). Identity row pulled up (`marginTop:-38`) so the avatar overlaps the cover bottom.
- Visitor profile (app/couple/[id].tsx): background `Image` (couple's own photo via `resolveMedia(couple.photoUrl)`, fallback `mediaImage("venue_1")`) sits absolute-fill inside `heroWrap` (now position:relative, overflow:hidden) BEHIND the existing gradient hero. Lowered hero gradient top opacity (CC/AA -> B3/8C) so the photo shows through while keeping white nav controls readable; gradient still fades to opaque white at bottom so dark hero names stay clean.
- **Gotcha:** `couple.photoUrl` is optional (`string | undefined`) — guard before passing to resolveMedia (which requires string).

## Multicolour accent palette (supersedes all-purple look)
**Why:** after a "premium" pass the app had drifted to mostly purple/lavender; user asked to bring back colour VARIETY across icons/buttons/boxes while keeping the light theme and purple as the primary-CTA anchor.
- Shared palette lives in `constants/accents.ts`: `ACCENTS` array of `{solid, soft, border, on}` for purple/blue/orange/green/pink, named exports `PURPLE/BLUE/ORANGE/GREEN/PINK`, and `accentAt(index)` (wraps via modulo) for cycling colours across repeated UI (stat tiles, chips, menu rows, icon chips).
- **`on` field = contrast-safe foreground on top of `solid`:** white for purple/blue/pink, dark `#15101F` for the LIGHT accents orange `#FF8C42` and green `#34C759`. Always use `accent.on` (never hardcoded `#fff`) for text/icons sitting on a `solid` fill, or light accents become illegible (this was a real regression in the experiences active category chips).
- Convention: primary CTA per screen stays purple; secondary/contextual buttons + repeated icon chips cycle the palette (`bg = accent.soft`, `border = accent.border`, `icon/text = accent.solid` on light, or `accent.on` when on `accent.solid`).

## Deeper colour pass (token + literals)
**Why:** user asked to make the site colours deeper overall.
- Deepened in `constants/colors.ts`: card `#E8DFFA→#DDD0F7`, muted `#E2D7F6→#D3C4F2` (mutedForeground 0.56→0.6), border alpha 0.26→0.34, input 0.2→0.28. Same literal swaps were sed'd across `app/` + `components/` to match.
- **`components/BackgroundDecor.tsx` is deliberately faint — do NOT deepen it** (the decorative brand blobs must stay subtle/low-contrast).

## Circles page separators
- `app/(tabs)/circles.tsx` has `ss.divider` separators between the social/business sections and before the suggested list (only when prior sections rendered). Suggested-icon chip is orange; Join button is blue; suggested-row tags are type-coloured. Create/submit CTAs stay purple.

## All text → pure black (supersedes the #15101F dark-text token)
**Why:** user asked that ALL readable text be black. This overrides earlier "dark text #15101F" guidance — text tokens are now `#000000`.
- Tokens: `constants/colors.ts` text/foreground/cardForeground → `#000000`, mutedForeground → `rgba(0,0,0,0.6)`; `constants/accents.ts` DARK → `#000000`; `profile.tsx const TEXT` → `#000000`.
- **Scope = readable TEXT only.** Coloured ICONS stay multicolour, coloured box/chip/pill BACKGROUNDS stay coloured, and white text on gradients/photos/saturated CTAs stays white for legibility. Decorative emoji-glyph styles (e.g. `sentEmoji`, `avatarConnectorHeart`, `bothVerifiedEmoji`) keep their colour — they are iconography, not text.
- **Gotcha — sed missed text whose style key doesn't end in `Text`/`TextActive`.** Active/selected text variants like `vibeLabelActive`, `tileTitleActive`, `tileMeaningActive`, `reasonTextSelected`, `subStrong`, `vibeCount`, `modalShare`, `mentionTag` only override `color` and were missed by name-pattern sed. When blackening text, grep `color:\s*"(#6C3BFF|#4A90E2|#FF8C42|#34C759|#E0457B)"` and classify each: text-style → black; icon-data config (arrays feeding `Feather color=`, e.g. MATCH_META, SETTINGS_ROWS, notification/interest maps) → leave; emoji glyph → leave.
- 2 remaining `#15101F` literals are BACKGROUNDS (BadgeDetailModal bg, feed destDotActive) — intentionally not text, do not touch. (premiumCard is no longer `#15101F` — see "Profile boxes white + premium orange" below.)

## Profile "Business Hub" button = deep blue, pill-height (supersedes "larger")
**Why:** first made deep-blue + bigger; user then wanted it to read "Business Hub" and match the HEIGHT of the adjacent account-type pill next to it.
- `profile.tsx` `bizHubMini`: bg `#1D4ED8` (deep blue), border `#1A45BD`, radius 10; `bizHubMiniGrad` compact padding (H10/V3, gap5) tuned to match `accountPill` (padV3/padH9/radius10); `bizHubMiniText` "Business Hub" white 11px; briefcase icon 12, check-circle 11. White-on-deep-blue is the intended high-contrast look (a sanctioned exception to all-text-black).

## Profile boxes white + premium orange
**Why:** user asked that on the profile page all icon containers and boxes have WHITE backgrounds, and that the premium boxes go orange "like before".
- All `<accent>.soft` fills and lavender `#D3C4F2`/`#DDD0F7` box backgrounds in `app/(tabs)/profile.tsx` → `#fff` (sed). Colored borders + colored icons are KEPT for definition; borderless white pills/icon-wraps (countPill, settingsIconWrap) got a faint border added so they don't vanish on the white cards. `SURFACE` is still used by `mediaSlot` only (image placeholder — leave it).
- Premium boxes are ORANGE `#FF8C42`: profile `premiumCard` (`#15101F`→orange; inner text stays white, subtext bumped to 0.85 for contrast, premiumIcon→translucent white, feature dots→white) AND `premium.tsx` `hero` (`#DDD0F7`→orange; hero text is black = legible on orange, heroBadge→translucent white).
