---
name: Copyright & moderation system
description: Frontend-only copyright confirmation, strike ladder, moderation centre and appeals
---

All copyright/moderation logic is frontend-simulated in `utils/contentPolicy.ts`:
- Every upload composer must render `components/OwnershipCheckRow` and keep publish disabled until checked (index composer, business feed compose, CaptionComposer via `requireOwnership` prop — new uploads only, NOT caption edits). Business logo pick in edit-profile uses an Alert confirm with `BUSINESS_OWNERSHIP_CONFIRM_TEXT`.
- `scanForCopyright(text)` = naive keyword scan at submit; flagged → block upload + `addStrike()`.
- Strike ladder is render-derived from the persisted strikes array (`deriveStanding`): 1 warning, 2 = 72h upload restriction, 3 review, 4+ suspended. Appeals stored separately; a strike whose appeal is `appeal_upheld` must be filtered OUT before `deriveStanding` (done in app/moderation.tsx).
- Moderation case status (`deriveCaseStatus`) is render-derived from timestamps + id hash — reports auto-"resolve" ~90s after filing; never persist statuses.
- Moderation Centre = `app/moderation.tsx` (settings row); Content Policy doc slug `content`, Cookie Policy `cookies` in data/legalContent.ts (LEGAL_ORDER updated).

**Why:** no backend; statuses must stay consistent across sessions, so they're derived, not stored.
- Enforcement is centralized: every publish route (feed composer, direct story camera, profile uploads, business posts, bucket-list share) must `await checkUploadAllowed()` before publishing — it uses `getEffectiveStrikes()` (appeal-upheld strikes excluded), the SAME calc the Moderation Centre uses. Ownership consent is never persisted with drafts; reset the checkbox on every composer open/resume.
- Use `confirmDialog`/`notify` from utils/dialog for these prompts — raw `Alert.alert` no-ops on web.

**How to apply:** any NEW upload/create surface must add the ownership row + scan + `checkUploadAllowed()` guard; don't invent stored moderation state.
