---
name: Expo Go icon fonts
description: Why icons render blank in Expo Go and how to prevent it
---

Every `@expo/vector-icons` family used anywhere in the mobile app must be
preloaded in the root `useFonts({ ...Family.font })` call in app/_layout.tsx,
and the app must wait for fonts before rendering.

**Why:** In Expo Go the icon glyph fonts are not guaranteed to be ready on
first render; any family that isn't awaited shows its icons as blank spaces.
This bit us when Feather was preloaded but Ionicons (used only on the passport
screen) was not — those icons rendered blank on device.

**How to apply:** When you introduce a NEW icon family (Ionicons,
MaterialCommunityIcons, etc.) anywhere, add `...Family.font` to the useFonts
map in app/_layout.tsx. To audit: `rg -o "\b(Feather|Ionicons|MaterialIcons|
MaterialCommunityIcons|FontAwesome5?|AntDesign|Entypo|Octicons)\b"` over icon
imports and cross-check against the preload list.
