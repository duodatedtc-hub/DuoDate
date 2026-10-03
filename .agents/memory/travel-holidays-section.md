---
name: Travel & Holidays tab
description: Travel discovery tab navigation, media handling, and full-screen reel interaction rules
---
Rule: bottom nav = Feed, Discover, For You, Experiences, Travel, Profile. Messages is OFF the tab bar — hidden route (classic Tabs `href:null`, NativeTabs `<Trigger hidden />` — hidden triggers are REQUIRED on native or pushes to the route break) reached via the message-circle button in the Profile top bar (next to Settings). Business Hub/Matching also push /(tabs)/messages.
Travel & Holidays (app/(tabs)/travel.tsx): frontend-only discovery grid — travelPosts persisted in AppContext (@duodate:travelPosts, add/removeTravelPost) merged with static seeds from data/travelData.ts. Seeds use "seed:" media URIs resolved via resolveTravelSource against bundled asset maps, ids "seed-" = not deletable. Structured fields: destination (required), hotel, activities[], priceNote, food, description, tips; budgetTier is LEGACY-optional (no filter chips, no composer selector — render badge only if present). Search matches all fields incl. hotel; grid is one mixed photo/video feed (no type filters). Composer thumbnails offer MediaEditor + VideoTrimSheet; grid thumbs for uploaded videos use MediaView paused (honors coverTime), seed number sources use a raw player.
Expanded travel posts must behave as uninterrupted full-screen reels: keep the primary vertical gesture free, put overflow details in a separate sheet, and let media switching claim only clearly horizontal gestures. Preserve each post's selected media when it leaves the rendered window. Video controls must remain active-page-only and respect creator mute.
**Why:** the user wanted Travel to feel identical to the Business Feed/TikTok paging model; competing detail scrolling made transitions rough, and recycled pages could otherwise forget the selected media.
**How to apply:** any new hidden (tabs) route needs BOTH the classic href:null screen and a hidden NativeTabs trigger. New travel surfaces must resolve media through resolveTravelSource, preserve all structured fields, and keep vertical gesture ownership free unless a separate details sheet is open.

Home/Feed, Travel, and For You footer presses should reload their own page, including when already selected. Travel must never divert to Profile, Duos, or Experiences.

**Why:** the user explicitly requested deterministic page-specific footer reloads without unrelated changes.

**How to apply:** keep route selection name-based and reset only the selected page, preserving other tabs and shared account data.
