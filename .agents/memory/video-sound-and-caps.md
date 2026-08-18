---
name: Video sound & upload cap
description: Rules for video upload duration cap and where video sound/mute toggles live
---
Rule: all video uploads are capped at 4 minutes — utils/media.ts MAX_VIDEO_SECONDS/videoTooLong/alertVideoTooLong; every video-capable picker must set videoMaxDuration AND validate asset.duration (ms, strict cap) post-pick.
Rule: uploaded video sound must always be reachable. Full-screen viewers (PostViewer, MyStoryViewer via MediaView autoPlaySound) play WITH sound by default; inline/reel autoplay videos default muted but MUST render a speaker toggle (reactive player.muted effect). Editor "Mute" metadata always wins and hides the toggle where honored.
**Why:** silent videos with no unmute path were a recurring complaint; expo-video players set muted only in the setup callback unless a reactive effect mirrors state.
**How to apply:** any NEW video-rendering surface either passes autoPlaySound through MediaView or adds the small overlay speaker button; any NEW picker imports the shared cap helpers instead of hardcoding durations.
