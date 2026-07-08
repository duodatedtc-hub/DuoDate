---
name: Hidden accounts (hide from story/post/feed)
description: Per-scope hiding of other accounts, distinct from block; where it's enforced and managed
---
Hiding is a softer alternative to blocking with three scopes: `story`, `post`, `feed` (plus an "all" convenience). State lives in AppContext as `hiddenFrom {story,post,feed}` (AsyncStorage-persisted, shape-validated on hydrate).

**Why:** user wanted visibility management (see who's blocked/hidden/flagged) without forcing a full block.

**How to apply:**
- Enforce filtering at every surface that renders another account's content: home feed posts check `feed` AND `post`; story rings check `story`. Any NEW feed/story surface must add these filters or hiding silently leaks.
- Entry point: eye-off Hide sheet on visitor profile (never on self-preview).
- Management UI: Settings → Visibility shows Hidden (3 sub-lists, unhide + hide-from-all), Blocked (unblock), and Reported-by-you (read-only flag log).
- Blocking remains a superset — blocked filtering stays independent of hiddenFrom.
