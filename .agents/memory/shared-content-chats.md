---
name: Shared content in chats & community→feed publishing
description: SharedContentPreview cards in duo chats + Account Chat, message reactions, and Ask-the-Community questions published to the main Feed
---

## Shared content in chats
- `SharedContentPreview` (data/mockData.ts) is the universal snapshot for sharing ANY content (post/photo/video/recommendation/creator/business/memory) into chats. Resolve bundled asset modules to real URIs at share time (`Image.resolveAssetSource` from **react-native**, NOT expo-image); videos get an icon placeholder, no thumbnail.
- Duo chat: `MessageItem` kind `"shared-content"` with `meta.shared`; Account Chat: `HouseMessage.shared`. Both carry `reactions?: string[]` toggled via `reactToMessage` / `reactToHouseMessage`.
- `components/SharedContentCard` renders the interactive bubble card (open route or fallback full-screen modal, quick emoji reactions). Reused by chat/[id] and house-chat.
- `components/ShareSheet` is generalized: `post` (full options) OR generic `content` + optional `onShareExternal`. Account Chat destination sends `sendHouseMessage("", senderName, shared)` — empty text is allowed only when `shared` present.
- **Why:** one preview shape keeps every future share surface consistent; per-surface ad-hoc payloads drifted before.
- **How to apply:** any new "share X to chat" entry point should build a `SharedContentPreview` and open ShareSheet — never hand-roll a message format.
- send mutators (`sendMessage`, `sendHouseMessage`) MUST use functional setState updaters and persist the updater's result (rapid sends clobbered each other with snapshot-based writes).

## Ask the Community → main Feed
- Main feed interleaves community cards after every 3rd post: ALL app-wide `communityQuestions` (minus `reported`) auto-publish; Business Hub questions only when `sharedToFeed` (opt-in checkbox in business/community composer, `askBusinessCommunityQuestion({shareToFeed})`).
- Feed list is `FeedListItem` (posts + community/bizq cards) but PostViewer only pages real posts — map post keys→index via `postIndexByKey`; never pass raw FlatList index to `openViewer` once non-post items are interleaved.
- Reported community questions must be filtered from EVERY surface, including the feed cards.
