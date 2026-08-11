---
name: Global search & profile section tabs
description: /search page corpus + dynamic own-profile tabs (Business Posts, Creator Posts, Memory Lane)
---

- `app/search.tsx`: global search entered via header search icon on the home feed. Corpus is all frontend data (couples, businesses incl. MOCK_BUSINESSES b1–b4 deduped, creators, hashtags from FEED_POSTS + userPosts captions, ALL_INTERESTS, locations, community questions, recommendations), grouped sections via a typed FlatList row model. Interests/locations drill down inline; community/recs navigate to their list routes (no per-item deep links exist).
- Own profile tabs are now a dynamic key array (not a fixed 2-tab union): Profile, Posts, [Business Posts if business], [Creator Posts if approved creator], Memory Lane. PanResponder swipe moves index ±1 over the key array; tab bar becomes a horizontal ScrollView when >3 tabs. Posts grid must stay a direct full-width child (see profile-layout-order.md).
- Memory Lane also accepts DIRECT uploads: persisted `memories` store in AppContext (`addMemory`/`removeMemory`), "Add a memory" button via MemoryLane `onUpload` prop, CaptionComposer mode `add-memory` (ownership + policy guard like all uploads). Direct memories are scrapbook-only — never on the Posts grid.
- `components/MemoryLane.tsx`: masonry scrapbook (deterministic ±2° rotation by index, polaroid tiles) + full-screen paging gallery modal honoring video trim windows.

**How to apply:** adding a new own-profile tab = add key to the sectionKeys builder + a content branch; never hardcode tab count in the swipe math.
