---
name: Sign-up credential carry-forward
description: How the sign-up email+password are suggested in onboarding for Person 1
---
Rule: onboarding pre-fills Person/Member 1's email (from session) AND password via lib/signupCredentials.ts — an in-memory-only holder, never persisted raw.
**Why:** users shouldn't re-type the credentials that created the account; raw passwords must never touch AsyncStorage/Clerk-inaccessible storage, and abandoned sign-ups must not leak into other sessions.
**How to apply:** set the pending value only AFTER account creation truly succeeds (Clerk: post email-code verification; local: after saveCredentials, cleared on failure). Consume in onboarding only when pending.email === sessionEmail; clear on sign-out (both AuthContext bridges) and on onboarding completion. Keep emailTakenByOther/passwordTakenByOther exemptions intact.
