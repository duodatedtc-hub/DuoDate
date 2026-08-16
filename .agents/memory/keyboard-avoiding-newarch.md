---
name: KeyboardAvoidingView under new architecture
description: Why chat input screens must use behavior="padding" on Android, not undefined
---

Chat/input screens must set `behavior="padding"` on KeyboardAvoidingView for BOTH iOS and Android, not `Platform.OS === "ios" ? "padding" : undefined`.

**Why:** app.json has `newArchEnabled: true`, which enables edge-to-edge on Android. With edge-to-edge the Activity window no longer resizes for the soft keyboard (Android `adjustResize` is effectively disabled), so a KeyboardAvoidingView with `behavior={undefined}` does nothing and the keyboard covers the text input. `behavior="padding"` makes KAV listen to keyboard events and add bottom padding itself, which works regardless of edge-to-edge.

The whole app has since been normalized: every KeyboardAvoidingView uses behavior="padding" on both platforms, and all input screens/modals are wrapped (KAV + ScrollView with keyboardShouldPersistTaps="handled"). Keep new input screens on this pattern.

**How to apply:** Any screen with a bottom-anchored text input (e.g. app/chat/[id].tsx, app/house-chat.tsx) should use `behavior="padding"` + `keyboardVerticalOffset={0}` (KAV is the root, so offset 0 is correct). Do not rely on Android window resizing.
