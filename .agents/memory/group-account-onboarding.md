---
name: Group account onboarding
description: 10-step onboarding with Group account type, email, password, DOB/18+ verification, profile photo
---

## Rule
- `AccountType` in AppContext = `"couple" | "friends" | "group"` (not just couple/friends)
- `MyProfile` has optional: email1, email2, dob1, dob2, accountName, profilePhoto. Passwords are NOT in MyProfile.
- `accountName` is a single OPTIONAL field reused across all account types (was `groupName`, group-only & required). Onboarding StepNames labels it Couple/Duo/Group Name by type; no validation. Legacy persisted `groupName` is migrated → `accountName` on load in AppContext.loadData (then deleted). Profile header shows accountName as the prominent title (overrides default group label) with "{name1} & {name2}" as a member-names subtitle when set.
- Onboarding DOB inputs use `formatDob()` to auto-insert dashes as the user types → DD-MM-YYYY (number-pad keyboard); parseDate already accepts dashes.
- Onboarding has TOTAL_STEPS = 10: AccountType → Names → Emails → Passwords → AgeVerification → ProfilePhoto → Interests → Vibe → Goals → Availability
- Passwords (one per member) validated >=8 chars + letters + numbers; the two must differ; emails must be unique (case-insensitive) — all blocked in onboarding step validation
- Credentials stored OUTSIDE profile/state: `saveCredentials` writes `Record<emailLowercased, {salt,hash}>` to AsyncStorage key `@duodate:credentials`. Hashing = per-password random salt + SHA-256 via expo-crypto (utils/auth.ts: hashPassword/verifyPassword). No login screen yet (write-only). NOTE: salted SHA-256 is fast/crackable — fine for frontend-only mock, NOT real auth (use server-side bcrypt/argon2 when a backend exists).
- Group account shows £25 per month fee badge (display only — no Stripe integrated yet)
- DOB format accepted: DD-MM-YYYY (also handles DD/MM/YYYY and DD.MM.YYYY); onboarding auto-formats input to dashed form
- **Migration invariant:** when renaming/removing a `MyProfile` field, add a load-time migration in AppContext.loadData — persisted AsyncStorage profiles outlive code changes and UI reading only the new field silently drops old data otherwise.
- Profile photo uses expo-image-picker (already installed); step warns but allows skip with Alert confirm
- setupProfile still uses `Omit<MyProfile, "coupleLevel">` pattern

**Why:** Enhancement spec required Group account type (up to 5 members), mandatory email per member, 18+ age verification, and mandatory profile photo for safety/trust.

**How to apply:** When adding Stripe for Group £25 fee, hook into the StepAccountType "group" path. The payment step should come after AccountType confirmation and before Names.
