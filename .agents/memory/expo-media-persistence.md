---
name: Expo media persistence
description: Why picked camera/library media must be copied to durable storage before saving its URI in this AsyncStorage-backed app
---

# Expo media persistence

When using `expo-image-picker` (`launchCameraAsync` / `launchImageLibraryAsync`), the returned `asset.uri` points at the app **cache**, which the OS can evict. If you store only that URI in AsyncStorage-backed state (posts, chat messages), the metadata survives a relaunch but the media file can vanish.

**Rule:** copy picked media into the persistent document directory and store the copied URI instead. `utils/media.ts` does this via `persistMedia()` using the expo-file-system v19 (SDK 54) **new** API: `new Directory(Paths.document, "duodate-media")`, `dir.create({ idempotent: true })`, `new File(uri).copy(dest)`, return `dest.uri`.

**Why:** this app is frontend-only with AsyncStorage; there is no backend/object storage to host uploads, so durability has to come from the local document dir.

**How to apply:** any new feature that lets a user capture/pick media and persist a reference to it must go through `captureMedia`/`pickMedia` (which already persist), or call `persistMedia` itself. Guarded to no-op on web and to fall back to the original URI on any failure.

**Gotcha:** some screens call `expo-image-picker` directly instead of via the shared helper (e.g. onboarding needs `allowsEditing`/`aspect:[1,1]` square crop the helper doesn't do). Those direct call sites must wrap the picked `asset.uri` with `persistMedia(...)` themselves — `persistMedia` is exported from `utils/media.ts` for exactly this. Audit every `launchCameraAsync`/`launchImageLibraryAsync` call site, not just helper usages.
