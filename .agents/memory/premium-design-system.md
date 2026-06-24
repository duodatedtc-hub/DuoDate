---
name: Premium design system (Hinge-level refinement)
description: Durable visual rules for DuoDate's editorial/minimal redesign; source of truth lives in .local/duodate-design-system.md
---

# Premium design system

The app was refined from bright/oversized/bubble/gamified to premium/minimal/editorial. Purple (#6C3BFF) is an ACCENT, not a flood color.

**Source of truth:** `.local/duodate-design-system.md` — always read it before any styling work so screens stay cohesive.

## Color-forward adjustment (supersedes the original accent-only neutral pass)
The user later asked for "~35% more colour on every page." The app was tinted purple-led app-wide (token + global pass):
- **Borders** are now purple-tinted, not neutral black: `rgba(0,0,0,0.04–0.12)` → `rgba(108,59,255,0.12–0.22)` (the standard hairline is `rgba(108,59,255,0.18)`).
- **Surfaces** are soft lavender, not neutral grey: card `#F6F6F8`→`#EFE9FB`, muted `#F3F3F5`→`#ECE5F9`.
- **Shadows** are purple, not black: `shadowColor "#000"`→`"#6C3BFF"`, opacity bumped ~+0.04.
- These live in `constants/colors.ts` tokens (card/muted/border/input) AND inline across ~32 files.
- **Why:** explicit user request for more color; brand is purple-led so the wash stays cohesive.
- **Keep visible / no clash:** dark text `#15101F` on lavender = high contrast; white text/icons only over solid purple, gradients, or photos. Photo scrims keep a DEEP dark bottom stop (e.g. `rgba(10,0,32,0.92)`) so white text over images stays legible — do not tint that bottom stop.

## Onboarding exception — neutral premium surfaces (supersedes the lavender wash on onboarding ONLY)
The user asked for a "more premium look" on onboarding, then "a little bit of colour for character." Final onboarding (`artifacts/mobile/app/onboarding.tsx`) = clean Atelier base with a restrained brand whisper: white cards (`#FFFFFF`) with soft BLACK shadows; FAINT lavender fills `#F4F1FC` (inputs/chips/badges/info cards/photo placeholder); soft purple hairline borders `rgba(108,59,255,0.12)` (cards/inputs) and `rgba(108,59,255,0.10)` (info cards); ink body text `#15101F`; PURPLE eyebrow/section labels (`inputLabel` `rgba(108,59,255,0.75)`, `stepLabel` `#6C3BFF`). Active/selected states keep stronger purple. `BackgroundDecor` blobs + gradient hero still carry most of the colour.
- **Why:** premium = restrained neutral-ish surfaces + a whisper of brand + colour from decor; NOT flooded lavender, NOT pure cold grey.
- **How to apply:** do NOT re-add the heavy `#D3C4F2`/`#DDD0F7` fills or `rgba(108,59,255,0.34)` borders. Keep fills at the faint `#F4F1FC` and borders at the `0.10–0.12` purple alpha. The heavier lavender wash still applies elsewhere; onboarding is the lighter carve-out.

## Business Hub exception — neutral premium carve-out + dark editorial hero (like onboarding)
The user asked to give the Business Hub a "highly premium look." `business-hub.tsx` now uses a LOCAL premium palette object `c` (spreads `useColors()` but overrides `card`/`background`→`#FFFFFF`, `foreground`→`#15101F`, `muted`→`#F4F4F7`, `border`→`rgba(0,0,0,0.07)`) instead of the global lavender tokens, plus a dark editorial gradient hero (ink `#1E1830→#14101D`, faint purple/blue glow circles, badge + stats). White card surfaces + soft black shadows; purple stays accent-only.
- **Why:** "premium/professional/trustworthy" reads as restrained neutral + a sophisticated dark hero, NOT the lavender flood used elsewhere. Mirrors the onboarding carve-out.
- **GOTCHA — global tokens are still HEAVY lavender:** `useColors()` returns `colors.light` raw, where `card #DDD0F7`, `muted #D3C4F2`, `border rgba(108,59,255,0.34)`. So a screen that wants the premium light look MUST override locally (or hardcode), never rely on `colors.card`/`colors.muted`/`colors.border`. Do not "fix" the Business Hub back to lavender.
- **sed pitfall:** bulk-replacing `colors.` → `c.` collides with single-letter loop vars (the comment `.map((c) => …)`); that loop var was renamed to `cm`. Watch for loop-var collisions when doing this swap.

## Durable rules (the non-obvious ones)
- **Purple leads but text contrast is sacred.** Surfaces/borders/shadows are purple-tinted; never tint a value that white text or icons sit directly on (photo scrim bottom stops, modal backdrops `rgba(0,0,0,0.6)`).
- **Selected states keep stronger purple**: border `rgba(108,59,255,0.45)`, bg `rgba(108,59,255,0.08)`.
- Borders stay width `1` (never 1.5).
- Heavy legacy purple shadows (`#2A0E63`, opacity 0.2+) remain banned — the new purple shadow is low-opacity (`#6C3BFF`, ~0.08–0.14).
- **Radii:** cards/sheets 20, buttons 14, chips/pills 10, avatars circular. Circular icon buttons and decorative blobs are exempt.
- **Type:** prefer `Inter_600SemiBold` over `Inter_700Bold` for headings/labels.
- **No decorative emoji in UI chrome** — use Feather icons instead (e.g. ♥/✦/💜/🛡️ → Feather plus/heart/check/shield).
- **Gradients only over photos** (scrims) — solid `#6C3BFF` View for buttons, not LinearGradient.

**Why:** brand tone is premium/safe/mature (NOT a hookup app); restraint and editorial calm beat saturation.

**How to apply:** This was a STYLING-ONLY pass — all features/flows/data/navigation/logic/props preserved. When restyling, change presentational markup (incl. emoji→Feather and gradient→solid swaps) but never behavior. Architect "no JSX structure changes" is too strict; the brief explicitly permits presentational markup swaps.
