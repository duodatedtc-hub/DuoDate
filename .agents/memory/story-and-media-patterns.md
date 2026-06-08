---
name: Story & media playback patterns (DuoDate mobile)
description: Conventions for the user's own 24h "story", ephemeral filtering, and reusing MediaView for video story segments.
---

# "Your Story" vs community feed

- The home header camera (top of `app/(tabs)/index.tsx`) posts DIRECTLY to the user's own ephemeral story, NOT the community feed. The composer row (lower on the screen) is what posts to the feed.
- **Why:** product decision — header camera = personal story; feed has its own composer. Keep these two capture paths distinct.

# Ephemeral 24h story state

- Stories live 24h. `STORY_TTL_MS` is exported from `AppContext`. Filter expired segments BOTH on AsyncStorage load AND inside the add function (and re-persist the pruned list on load if it shrank).
- Store newest-first (like `userPosts`); a media viewer plays oldest→newest by reversing.
- Use a functional state updater (`setMyStory(prev => ...)`) and persist from `prev` inside it, so rapid successive captures don't drop segments via stale closure.

# Reusing MediaView for full-screen video stories

- `MediaView` defaults to `loop=true`, `controls=true` (feed tiles). For a story viewer pass `loop={false}`, `controls={false}`, `paused={pausedState}`, and `onEnd={advanceFn}`.
- **Why:** without `loop={false}`+`onEnd`, video story segments loop forever and never auto-advance; without a `paused` prop wired to the player, long-press-to-pause silently does nothing for video.
- `StoryViewer.tsx` is couple-profile slide-based (intro/interests/about) — it is NOT media-based and is not reusable for media stories. `MyStoryViewer.tsx` is the media one.
