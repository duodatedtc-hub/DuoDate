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
The user asked for a "more premium look" on onboarding. The lavender wash read cheap there, so onboarding (`artifacts/mobile/app/onboarding.tsx`) was reverted to clean neutral Atelier surfaces: white cards (`#FFFFFF`) with soft BLACK shadows + subtle fills (`#F4F3F7`, `#F6F5F9`), hairline neutral borders `rgba(0,0,0,0.08)`, ink text `#15101F`. Active/selected states keep purple; the colorful `BackgroundDecor` blobs + gradient hero supply the brand identity instead of tinted surfaces.
- **Why:** premium = restrained neutral surfaces + colour from decor/photography, not flooded lavender.
- **How to apply:** do NOT re-add `#D3C4F2`/`#DDD0F7` fills or `rgba(108,59,255,0.34)` borders to onboarding. The lavender wash still applies elsewhere; onboarding is the carve-out.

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
