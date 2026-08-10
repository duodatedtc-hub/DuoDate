---
name: Privacy, GDPR & per-member controls
description: Privacy & Data hub, consent log, profile view history toggle, per-member privacy attribution, change-password
---

- `app/settings/privacy.tsx` = GDPR hub: consent toggles (analytics/personalisation) + timestamped consent log (`@duodate:consentLog`, capped 30), privacy control toggles, Download My Data (exports all `@duodate:*` keys as JSON via expo-file-system/legacy + expo-sharing; web falls back to Share.share; NEVER include credential/password keys), policy links.
- Profile View History: `profileViewHistoryEnabled` in AppContext (persisted, default ON, hydrated like matchingEnabled). When OFF: hide who-viewed row on own profile AND profile-views screen shows an off-state (symmetric "both ways" messaging). Gate any NEW view-history surface on this flag.
- Per-member privacy (shared accounts): `utils/memberPrivacy.ts` — acting member picked in Settings→Visibility; block/restrict/report in couple/[id] call `attributePrivacyAction()` which records coupleId→member. Enforcement stays account-wide; attribution is display-only ("Blocked by X" in visibility lists). New privacy actions should record attribution too.
- Change password: `app/settings/change-password.tsx` — per-member (member chips; group extra members type their email since profile only stores email1/2), verifies via verifyCredentials, rejects reused passwords via isPasswordRegistered, saves via saveCredentials (accumulating registry updates same email in place).
- Report reasons now include Copyright Infringement / Stolen Content / Impersonation.

**Why:** frontend-only app; per-member enforcement is impossible without per-member sessions, so attribution model was chosen deliberately.
