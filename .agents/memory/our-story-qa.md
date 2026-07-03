---
name: Our Story Q&A profile section
description: duoAnswers field — fixed-question Q&A on profiles, group word-swap, server length validation, new-account reminder
---

"Our Story" is a fixed 5-question Q&A shown below About on profiles (own + public). Answers stored in `duoAnswers: string[]`, index-aligned to the fixed question list (empty string = unanswered). Couple/friends/group only; business excluded.

**Decisions / invariants:**
- Question text is a single source of truth in `constants/profileDetails.ts`; group accounts get the word "duo" → "group" via `duoQuestions(accountType)`. Never hardcode the questions in screens.
- Collapsed card shows the first *answered* pair (not fixed question #1) — answers are optional and sparse, so showing an empty #1 would look broken.
- 50-char limit is enforced in BOTH places: mobile `maxLength`/slice AND the OpenAPI contract (`maxItems:5`, item `maxLength:50`) so the generated Zod rejects oversize from any client. **Why:** client-only limits are bypassable; the route validates with the generated `PutProfileBody`.

**Duo Connect (separate feature — data/duoConnectData.ts):** distinct from Our Story. Its question bank is account-type specific via `audienceFor` + `duoConnectQuestions`. Couple/friends/group get the universal `"all"` pool + their own audience tag; **business is a SEPARATE track — it gets ONLY `audience:"business"` questions and never the couple-flavoured `"all"` pool**. Any new business-mismatched wording belongs behind the business branch, not in `"all"`. Keep the business pool non-empty (daily rotation does `% pool.length`) and spread across categories (send screen filters by category; empty ones show a graceful fallback).

**New-account reminder popup (profile tab):**
- The effect must depend on `profile` (it can be null on first render then hydrate); guard with a `useRef` so it fires once. A `[]`-dep effect that reads `profile` silently never runs.
- "Seen" flag is a single AsyncStorage key; this is safe because sign-out wipes AsyncStorage, so a freshly created account sees the reminder again.
