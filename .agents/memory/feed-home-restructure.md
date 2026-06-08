---
name: Feed-as-home restructure
description: Tab layout after Enhancement Update — Feed is home, Discover is second tab, matches tab hidden
---

## Rule
- `app/(tabs)/index.tsx` = Feed home screen (Stories, Liked You compact, FEED_POSTS FlatList)
- `app/(tabs)/discover.tsx` = Swipe/Discover screen (copied from old index.tsx, stories removed)
- `matches.tsx` still exists in (tabs)/ but is hidden from the tab bar via `<Tabs.Screen name="matches" options={{ href: null }} />`
- Tab order: Feed → Discover → Experiences → Messages → Profile
- Stories (StoryRing/StoryViewer) live ONLY in index.tsx (Feed); removed from discover.tsx

**Why:** Spec required Feed to become the primary home page. Discover (swipe) is second. The Social/Matches tab was removed from the tab bar to accommodate the new Discover tab in the 5-tab limit.

**How to apply:** If adding new tabs, remember matches.tsx needs href:null to stay hidden. If restoring matches as a tab, remove its href:null entry and decide which of the 5 tabs to drop.
