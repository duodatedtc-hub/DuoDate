---
name: Theme system (light/dark/system)
description: How the user-switchable theme works in the mobile app and the traps when re-theming color literals across the codebase
---

# Theme system (light/dark/system)

User-switchable theme in Settings with three prefs: light / dark / system.

## Architecture (decision)
- `constants/colors.ts` — full `light` + `dark` palettes (same token keys).
- `constants/theme.ts` — module-level `activeScheme` with `setActiveScheme/getActiveScheme`; `activeColors()` returns the current palette; `themed(factory)` is a Proxy that builds & memoizes ONE StyleSheet per scheme, resolving the scheme at property-access time.
- `context/ThemeContext.tsx` — persists pref, computes scheme (system→`useColorScheme()`), and calls `setActiveScheme(scheme)` during render before children paint.
- `app/_layout.tsx` — `KeyedNav` renders `<RootLayoutNav key={scheme}/>` so the WHOLE nav tree REMOUNTS on scheme change.

**Why the remount:** most screens use module-level `themed()` StyleSheets, not hook-subscribed colors, so they won't repaint on a scheme flip without a remount.
**Accepted trade-off:** a theme switch resets nav state (route, scroll, drafts, open modals, media position). Fine for a manual toggle; noticeable on auto system-flip. To remove it later, migrate high-traffic screens to `useColors()` hook colors.
**How to apply:** new screens either use `themed((c)=>…)` for styles or `useColors()` in render; either works because of the remount.

## Re-theming traps (color literals live in FOUR places)
Any "make it theme-aware" pass must cover all of these — a codemod that only does one leaves invisible UI in dark mode:
1. `StyleSheet.create` bodies — `key: "#000"` (colon form). Wrap in `themed((c)=>…)`, map literals→tokens.
2. Inline JSX object styles — `style={{…}}` / `style={[ref,{…}]}` — ALSO colon form, but in render scope (no `c`). Use `activeColors().token`.
3. JSX attributes — `color=`, `placeholderTextColor=`, `tintColor=`, `borderColor=` (equals form, JSX-only). Use `activeColors().token`.
4. **Module-level light-only consts** used inside themed styles — `const TEXT="#000000"`, `const BG`, `const MUTED`, `const FAINT`, `const SURFACE`, `const BORDER`. These silently defeat theming (`color: TEXT` stays black in dark). Remove the const and rewrite usages to `activeColors().token`.

Codemod split by delimiter is reliable: StyleSheet/object styles use `:`, JSX attrs use `=`.

## Sharp edges
- **Named-import collision:** `PURPLE`/`BLUE`/… imported from `constants/accents` are Accent OBJECTS (`.solid`/`.soft`/`.on`/`.border`), NOT color strings. Never blind-replace bare identifiers — a codemod that rewrote `PURPLE`→`activeColors().primary` broke `PURPLE.solid` and mangled the import line. Some files DEFINE `const PURPLE="#4C29B3"` locally (a string) while others IMPORT the object — handle differently.
- **Keep white text white:** `color: "#fff"` / `color="#fff"` on colored/brand buttons must stay literal (don't tokenize) or it inverts wrong on the button.
- **Leave `shadowColor: "#000"`** — black shadows are correct in both themes.
- `activeColors()` is safe inside a `themed()` factory (memoized per scheme) AND in render (resolves current scheme; tree remounts so it's fresh).

## Intentionally un-themed (dark/media/WhatsApp look in both modes)
discover, recommendations, messages, chat/[id], house-chat, nearby, business/feed; components FeedCard, MediaView, MediaCarousel, MediaLightbox, PostViewer, StoryViewer, MyStoryViewer, DuoStoryCard, StoryRing, MessageRow. Don't re-theme these without asking.
