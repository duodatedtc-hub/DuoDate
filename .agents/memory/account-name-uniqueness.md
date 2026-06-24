---
name: Account name uniqueness
description: Couple/duo/group account-name dedupe rules and where they are enforced
---

Couple/duo/group `accountName` must be unique. Business accounts are EXEMPT (their name lives in `business.name` / bizName, not the social accountName field).

**Why:** Product requirement — two social accounts should not share the same display name; on collision we recommend a variation the user can one-tap apply.

**How to apply:**
- Helper: `utils/accountNames.ts` — `isAccountNameTaken(name, exclude?)` and `suggestAccountName(name, exclude?)`. Matching is case-insensitive + whitespace-normalized.
- Taken pool is frontend-only: a curated list + names derived from `MOCK_COUPLES` (joined `"A & B"` / `"A and B"`). There is no real backend of account names.
- Enforced at TWO call sites; keep both in sync:
  1. `onboarding.tsx` `goNext()` step 2 — gated to `accountType !== "business"`; only checks when accountName non-empty (it's optional).
  2. `settings/edit-profile.tsx` `handleSave()` — pass `exclude = profile.accountName` so an unchanged save isn't blocked.
- On collision: Alert with the suggestion and a "Use \"X\"" button that sets the name; user re-taps Continue/Save.
