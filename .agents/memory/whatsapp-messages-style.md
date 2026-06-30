---
name: WhatsApp-style messages
description: The messages list + chat screens intentionally diverge from the app's deep/black-border light theme to mimic WhatsApp.
---

The Messages list and 1:1 chat were deliberately reskinned to look like WhatsApp (user request). This is an EXCEPTION to the app's global "white surfaces / deep brand colours / black borders" language — do NOT re-flatten these in a future global colour pass.

**Chat screen (`app/chat/[id].tsx`):**
- Background is a beige **wallpaper** `#ECE5DD` (NOT white). Header/input/quickBar stay white to sit above it.
- Bubbles are **borderless** with a subtle soft shadow + asymmetric corner (tail-side top corner squared to 2px): outgoing = light green `#D9FDD3` on the right, incoming = white `#FFFFFF` on the left. Bubble text is dark `#0B141A` on BOTH (no white text).
- Timestamp is **inline inside** the bubble bottom-right (tiny grey `rgba(0,0,0,0.45)`); outgoing also shows a double-check read tick (two overlapped Feather "check" icons, blue `#53BDEB`).
- **No per-message avatar or sender name** (1:1 style). Avatar/name live only in the header.
- Send button turns green `#1E7F50` when the input is non-empty.

**Whys:**
- The green/white tail bubbles + beige wallpaper are the recognisable WhatsApp signal the user asked for; keeping bubble borders/black-on-white would lose the effect.

**List (`components/MessageRow.tsx` + `app/(tabs)/messages.tsx`):**
- Rows are **full-width** (no floating card / no per-row shadow), avatar left, name+time top, preview+unread badge bottom, separated by an indented hairline divider `rgba(0,0,0,0.08)` on the content view (starts after the avatar).
- Unread accent is green `#1E7F50` (badge + bold green time), not purple.
- A rounded **search bar** (filters by couple name) sits under the header; empty state is query-aware ("No matches found" vs "No messages yet"). BackgroundDecor was removed from this screen.
