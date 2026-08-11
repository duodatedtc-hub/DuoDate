---
name: Social content backend sync
description: How posts/stories/reactions/vibes/blocks sync between mobile and API server
---

- Server posts/stories surface in mobile with ids prefixed `srv:` (SERVER_POST_PREFIX in AppContext); reaction/comment sync strips the prefix before calling the API. Mock ids stay unprefixed asset-key posts.
- Local→server id maps (`@duodate:serverPostIds` / `serverStoryIds`) let deletes target server rows; local state remains the offline cache — every server call is best-effort catch(() => {}).
- **Why:** Android Expo Go runs with serverAuth=false, so local-first + silent server sync keeps one code path for both modes.
- Mock directory ids match `/^[cb]\d+$/` or "me" — `isMockId()` gates vibe/block/report API calls so mock targets never hit FK errors.
- Server enforces: block filtering BOTH directions in every content/discovery query (lib/safety blockedEitherWay), copyright keyword scan on captions → strike + 422 (≥3 strikes blocks uploads), media ACL validate+claim BEFORE insert (shared lib/media helper: foreign 403 / missing 400 / unreadable 502).
- FeedPost.mediaUrl is EITHER an asset key (mock) or a real URL (server) — renderers must branch via `isRemoteMedia()` (http/ or /-prefixed) before calling mediaImage/mediaVideo.
- Others' real stories play through MyStoryViewer (segments-based); profile-slides StoryViewer is only the fallback for accounts without a server story.
- drizzle-kit generate breaks with absolute `out`/`schema` paths in drizzle.config.ts (ENOENT on snapshot); use relative paths and run from lib/db.
