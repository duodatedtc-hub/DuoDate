---
name: Travel & Holidays tab
description: New travel discovery tab replacing Messages in bottom nav; Messages moved to Profile header
---
Rule: bottom nav = Feed, Discover, For You, Experiences, Travel, Profile. Messages is OFF the tab bar — hidden route (classic Tabs `href:null`, NativeTabs `<Trigger hidden />` — hidden triggers are REQUIRED on native or pushes to the route break) reached via the message-circle button in the Profile top bar (next to Settings). Business Hub/Matching also push /(tabs)/messages.
Travel & Holidays (app/(tabs)/travel.tsx): frontend-only discovery grid — travelPosts persisted in AppContext (@duodate:travelPosts, add/removeTravelPost) merged with static seeds from data/travelData.ts. Seeds use "seed:" media URIs resolved via resolveTravelSource against bundled asset maps, ids "seed-" = not deletable. Structured fields: destination (required), activities[], budgetTier £/££/£££, priceNote, food, description, tips; search matches all of them.
**Why:** user explicitly asked to relocate Messages and add a TikTok-style travel discovery section; native tabs throw when navigating to a route with no trigger.
**How to apply:** any new hidden (tabs) route needs BOTH the classic href:null screen and a hidden NativeTabs trigger; new travel surfaces must resolve media through resolveTravelSource, never assume {uri}.
