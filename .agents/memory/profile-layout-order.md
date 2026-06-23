---
name: Profile screen layout order
description: Order of profile sections and the full-width media-grid constraint
---

Profile screen (`artifacts/mobile/app/(tabs)/profile.tsx`) section order:
header → identityRow → Business Hub mini → stats → follow → actions →
content cards (in `bodyTop` wrapper) → Posts media grid → footer (`body`: Settings, Premium, Reset, version).

The content cards (Interests, Looking For, Travel Mode, Connection Preferences, Badges, Availability) render ABOVE the Posts grid, inside `s.bodyTop`.

**Constraint:** the Posts `mediaGrid` must stay a direct child of the ScrollView (full-width, edge-to-edge), NOT nested inside a padded wrapper like `s.body`/`s.bodyTop` (which add `paddingHorizontal: 20`).
**Why:** `MEDIA_SIZE` is computed from full screen width; wrapping it in a padded view breaks the edge-to-edge tile math and misaligns the grid.
**How to apply:** when reordering profile sections, keep the grid block between the closing `</View>` of the cards wrapper and the opening `<View style={s.body}>` footer — never move it inside either padded wrapper.
