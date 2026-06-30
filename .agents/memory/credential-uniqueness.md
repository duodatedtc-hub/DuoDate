---
name: Credential uniqueness (emails & passwords)
description: How onboarding enforces unique emails and unique passwords across all accounts/members
---

DuoDate enforces that emails are never reused and that no two users share a password. This is frontend-only (AsyncStorage), validated during onboarding.

- Two persistent registries in AppContext: `STORAGE_KEYS.CREDENTIALS` (email → salted StoredCredential, used for login) and `STORAGE_KEYS.PASSWORD_FPS` (array of deterministic password fingerprints). `saveCredentials` **accumulates** both across every account ever created on the device — it must NOT overwrite, or previously-used credentials stop being reserved.
- Password reuse is detected via `passwordFingerprint()` in utils/auth.ts: a **deterministic, salt-free** SHA-256 of the password. **Why salt-free:** per-credential salts make salted hashes uncomparable across users, so reuse can't be detected from them. The fingerprint is for reuse-detection ONLY — authentication still verifies against the salted hash. Never use the fingerprint to log anyone in.
- `isEmailRegistered` / `isPasswordRegistered` are async context helpers reading those stores. Onboarding `goNext` is async and awaits them at step 3 (email) and step 4 (password), for both group and non-group flows.
- On a password clash, don't just reject — call `suggestPasswordVariations()` and offer the user a ready-to-use variation (mirrors the account-name "How about X?" pattern).
- Within-form duplicates (members of the same new account) are caught by a local Set / equality check in the same loop, before/alongside the registry check.
- **Session-email exemption:** the sign-up email is already in CREDENTIALS by the time onboarding runs, so raw `isEmailRegistered` would reject the account creator's own email. Onboarding wraps the registry checks in `emailTakenByOther(email)` / `passwordTakenByOther(email,password)` which return false for the signed-in `sessionEmail` (password exemption is gated on `verifyCredentials` proving it's that holder's existing password). **Why:** Person 1 must reuse their own login during onboarding while every OTHER user's email/password stays reserved. email1 is also pre-filled with the session email (ref-guarded `useEffect`).
