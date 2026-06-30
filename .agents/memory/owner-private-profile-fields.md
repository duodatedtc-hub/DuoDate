---
name: Owner-private profile fields
description: How to serialize profile fields that are hidden from others but still owned by the user (DuoDate date budget pattern)
---

# Owner-private profile fields

Some profile fields have a per-field visibility toggle: the user can choose to
hide them from other people, but the owner must still see and edit their own
value. The DuoDate "date budget" (`dateBudget` + `showDateBudget`) is the first
of these.

The single profile serializer (`artifacts/api-server/src/lib/profile.ts`
`toApiProfile`) is shared by BOTH owner surfaces (`/me`, `PUT /profile`) and
public surfaces (discovery feed, matches). So it takes an `includePrivate`
flag: owner endpoints pass `true` (full value), public surfaces leave it
`false` (redact hidden fields to `null`). The mobile client mirrors this:
`apiToMyProfile` keeps the raw value + toggle; `apiToCouple` only sets the value
when `showDateBudget` is true.

**Why:** An earlier version redacted hidden budgets in the shared mapper with no
owner override, so owners with the toggle off lost their own saved value on
rehydrate — and a later edit-profile save could then blank it out. Redaction
must depend on *who is asking*, not just the toggle.

**How to apply:**
- Add new owner-private fields to `toApiProfile` gated on
  `includePrivate || p.<showFlag>`.
- Owner endpoints call `toApiProfile(row, true)`; public endpoints call
  `toApiProfile(row)`.
- GOTCHA: never write `rows.map(toApiProfile)` — `Array.map` passes the index as
  the 2nd arg, which lands in `includePrivate` (a truthy number) and leaks every
  hidden field on the feed. Always wrap: `rows.map((r) => toApiProfile(r))`.
