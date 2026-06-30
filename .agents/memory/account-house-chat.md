---
name: Account / house chat
description: Private in-app group chat for holders of one shared DuoDate account
---

"Account Chat" (a.k.a. house chat) is a private chat shared only between the people who share ONE DuoDate account (the two partners of a couple, or members of a group/business account). It is NOT a match conversation with another couple.

- Frontend-only, AsyncStorage-backed (`STORAGE_KEYS.HOUSE_CHAT`). State lives in AppContext: `houseMessages: HouseMessage[]`, `sendHouseMessage(text, senderName)`.
- A `HouseMessage` carries which member sent it; the screen has a **"speaking as"** member selector so a shared device can attribute messages to the right person, with a stable per-member color.
- Reset alongside other per-account state in `setupProfile` (cleared to `[]`), so a fresh account starts empty.
- Entry point: Profile tab → Settings rows → "Account Chat" → `router.push("/house-chat")`. Screen registered as `<Stack.Screen name="house-chat">` in `app/_layout.tsx`.
- UI uses an inverted FlatList with an empty state, consistent with the existing chat screens.

**Why frontend-only:** matches the app's existing chat model (mock/AsyncStorage); no backend contract needed for shared-account messaging in the current build.
