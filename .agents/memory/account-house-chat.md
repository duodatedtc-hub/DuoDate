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

**Per-sender bubble colors:** each member's bubble/avatar color rotates by member index from `MEMBER_COLORS = [orange #FF8C42, purple #6C3BFF, blue #4A90E2, white #FFFFFF]` (brand palette). The bubble background is the sender's color for ALL messages (not isMe-based). White is a valid member color, and the theme background/card are both pure `#FFFFFF`, so any surface tinted with a member color (bubble, avatar, sender-chip dot) MUST carry a black border to stay visible, and foreground text/initials MUST be picked via a luminance helper (`textOn`) — never hardcode `#fff`, or the white-assigned member becomes invisible.
