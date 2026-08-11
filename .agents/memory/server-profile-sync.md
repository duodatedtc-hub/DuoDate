---
name: Server profile sync & media invariants
description: Durable rules for mobile↔api-server profile sync, media serving, and per-device account isolation
---

- **Ordered profile writes**: all mobile profile pushes must go through the single promise-chain queue in AppContext (never call the raw put directly). **Why:** background media-upload re-pushes race fresh edits; unordered requests let a stale body win server-side.
- **Storage serving is ACL-gated**: private objects are only served when marked public; saving a profile marks its referenced media public. Unreferenced uploads must stay unservable (anti-scraping). Keep this when adding new media-bearing endpoints.
- **Device holds ONE account's local data**: an owner marker keyed by signed-in email triggers a full local wipe (plus in-memory founder/premium reset) before restore when a different real user signs in. **Why:** local storage is account-scoped but unkeyed; without the wipe a second user inherits the first user's data.
- **Server is authoritative under real auth**: uniqueness (emails + account name) and the founder counter/claimed-state come from the API, including negative answers overriding local sim state; local checks are offline fallbacks only. Member-email reservation happens transactionally inside profile save (409 on conflict) — the check endpoint is advisory.
- **Deletion is not best-effort**: local wipe/sign-out must only happen after server deletion succeeds; on failure surface the error and abort. Server-side order matters: delete app data first, revoke the auth identity (Clerk user) last — a failed identity revoke leaves a valid session so the user can just retry; the reverse order strands undeletable data.
- **Member emails are one atomic reservation**: DB unique index is on lower(email) (an EXPRESSION index — a plain column ON CONFLICT target won't match it; use targetless DO NOTHING + post-insert ownership verification). The Clerk login email is added server-side to the reservation set regardless of client input.
- **Clerk fallback**: `serverAuth=false` (Android Expo Go) means local session + no server sync; every server-backed feature needs a graceful local path.
