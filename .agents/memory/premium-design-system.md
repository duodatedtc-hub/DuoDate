---
name: Premium design system (Hinge-level refinement)
description: Durable visual rules for DuoDate's editorial/minimal redesign; source of truth lives in .local/duodate-design-system.md
---

# Premium design system

The app was refined from bright/oversized/bubble/gamified to premium/minimal/editorial. Purple (#6C3BFF) is an ACCENT, not a flood color.

**Source of truth:** `.local/duodate-design-system.md` — always read it before any styling work so screens stay cohesive.

## Durable rules (the non-obvious ones)
- **Purple is accent-only.** Default borders/surfaces are neutral; purple appears only on primary CTAs, selected states, and small icon accents. Do NOT use purple for default card borders/backgrounds/shadows.
- **Selected states keep purple** intentionally: border `rgba(108,59,255,0.45)`, bg `rgba(108,59,255,0.08)`. This is the one place purple borders are correct.
- **Borders are hairline** `rgba(0,0,0,0.08)` at width `1` (never 1.5).
- **Shadows are soft black**, never purple: `#000`, opacity `0.06`, radius `16`, offset `{0,6}`. Heavy purple shadows (`#2A0E63`, opacity 0.2+) are banned.
- **Radii:** cards/sheets 20, buttons 14, chips/pills 10, avatars circular. Circular icon buttons and decorative blobs are exempt.
- **Type:** prefer `Inter_600SemiBold` over `Inter_700Bold` for headings/labels.
- **No decorative emoji in UI chrome** — use Feather icons instead (e.g. ♥/✦/💜/🛡️ → Feather plus/heart/check/shield).
- **Gradients only over photos** (scrims) — solid `#6C3BFF` View for buttons, not LinearGradient.

**Why:** brand tone is premium/safe/mature (NOT a hookup app); restraint and editorial calm beat saturation.

**How to apply:** This was a STYLING-ONLY pass — all features/flows/data/navigation/logic/props preserved. When restyling, change presentational markup (incl. emoji→Feather and gradient→solid swaps) but never behavior. Architect "no JSX structure changes" is too strict; the brief explicitly permits presentational markup swaps.
