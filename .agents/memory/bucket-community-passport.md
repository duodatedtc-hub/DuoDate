---
name: Bucket List, Ask the Community, DuoDate Passport
description: Three linked frontend-only features and how they integrate
---

Three AsyncStorage + mock-data features (no backend):

- **Duo Bucket Lists** (`app/bucket-list.tsx`) — shared goals with category, location,
  target date, public/private visibility, manual reorder, and a "mark done" flow that
  optionally attaches media/notes and can cross-post to feed and/or 24h story.
- **DuoDate Passport** (`app/passport.tsx`) — stamp grid of completed experiences;
  each stamp has an emoji (via `stampFor`), notes, and a per-stamp private toggle.
- **Ask the Community** (`app/community/index.tsx` + `[id].tsx`) — Q&A with categories,
  trending/recent/following/saved sorts, search, like/reply/follow/save/report.

**Integration invariant:** completing a bucket item auto-creates a passport entry
(`source: "bucket"`, dedup by `sourceId`). See `setstate-updater-readback.md` for the
bug class that broke this once.

**Persistence pattern:** community questions are seeded but persisted-on-first-load
(same approach as `receivedVibes`) so likes/replies survive restarts.

**Entry points:** profile Settings rows ("Bucket List", "Passport") + feed composer
help-circle shortcut (→ `/community`). Routes registered in `app/_layout.tsx`.
Data/meta live in `data/bucketData.ts` and `data/communityData.ts`.
