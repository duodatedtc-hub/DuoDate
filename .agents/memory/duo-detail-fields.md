---
name: Duo personal detail fields
description: relationshipStatus/togetherSince/kids/faith for couple+friends accounts — storage format, gating, and clear-affordance rule
---

Duo-only ("couple" + "friends") personal detail fields: `relationshipStatus`, `togetherSince`, `kids`, `faith`. Group/business excluded everywhere (onboarding step, edit-profile section, both profile display cards).

**Decisions:**
- All four are PUBLIC (no `includePrivate` gating) — they render on `couple/[id]` for everyone, unlike date budget.
- `togetherSince` is stored as `"YYYY-MM"` (1-based month). All parse/format/option helpers live in `constants/profileDetails.ts` (parseTogether/makeTogether/togetherMonthYearLabel/togetherDurationLabel). KIDS_OPTIONS store display-ready labels ("2 kids") so no formatting needed at display sites.
- `relationshipStatus` is couple-only. "Together for" picker shows when couple is Partners/Married, OR always for friends. Friends label reads "How long have you been Duos for?".

**Why:** togetherSince is optional, but couples clear it implicitly when they leave Partners/Married. Friends have no relationship toggle, so the `MonthYearPicker` itself must carry a "Clear" affordance (onChange("")) — otherwise a friends duo can never unset a once-picked date.

**How to apply:** when adding any optional picker-based field, ensure there is an explicit clear path for every account type that can set it, not just the ones with an upstream gate that happens to reset it.
