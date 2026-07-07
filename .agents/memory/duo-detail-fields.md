---
name: Duo personal detail fields
description: relationshipStatus/togetherSince/kids/faith gating by account type — storage format, faith multi-select caps, clear-affordance rule
---

Personal detail fields: `relationshipStatus`, `togetherSince`, `kids`, `faith`. Gating is PER-FIELD by account type, NOT a single "duo-only" block — do not assume group is excluded from all four.

**Decisions:**
- `relationshipStatus`: shown for ALL account types now (couple/friends/business/group), with account-type-specific option lists via `relationshipStatusesFor(accountType)` in `constants/profileDetails.ts`. Couple=Married/Partners; friends=Friends/Siblings/Family/Business partners; business=friends list + Married/Partners; group=Friends/Family/Business partners/Married/Partners/Siblings. GROUP is MULTI-SELECT (`relationshipIsMulti`), stored comma-joined like faith (`parseRelationships`/`toggleRelationship`); others single-select. Display renders the joined string directly. `RELATIONSHIP_STATUSES` remains a back-compat alias to the couple list.
- `togetherSince`: couple(Partners/Married) + friends; NOT group. Gate save payloads on the same `showTogether` used for display so a stale value can't persist when the picker is hidden.
- `kids` + `faith`: couple + friends + GROUP (business excluded). Group reaches these via `showDetails = isDuoType || isGroupType` (onboarding step-15 gate + totalSteps) and `showRelationship` incl. group (edit-profile). Group sees ONLY children + faith (no relationship/together).
- `faith` is MULTI-SELECT stored as a comma-joined STRING (kept a string to avoid OpenAPI/codegen/AsyncStorage migration; legacy single values still valid). Caps: couple/friends up to 2, group up to 5. Helpers in `constants/profileDetails.ts`: `faithMax(accountType)`, `parseFaiths(str)→string[]`, `joinFaiths(list)→str`, `toggleFaith(cur,opt,max)` (no-op at cap, allows deselect). Public display renders the joined string directly.
- All four are PUBLIC (no `includePrivate` gating) — they render on `couple/[id]` for everyone, unlike date budget.
- `togetherSince` is stored as `"YYYY-MM"` (1-based month). Parse/format/option helpers in `constants/profileDetails.ts` (parseTogether/makeTogether/togetherMonthYearLabel/togetherDurationLabel). KIDS_OPTIONS store display-ready labels ("2 kids").
- "Together for" picker shows when couple is Partners/Married, OR always for friends. Friends label reads "How long have you been Duos for?".

**Why:** togetherSince is optional, but couples clear it implicitly when they leave Partners/Married. Friends have no relationship toggle, so the `MonthYearPicker` itself must carry a "Clear" affordance (onChange("")) — otherwise a friends duo can never unset a once-picked date.

**How to apply:** when adding any optional picker-based field, ensure there is an explicit clear path for every account type that can set it, not just the ones with an upstream gate that happens to reset it.
