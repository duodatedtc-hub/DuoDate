---
name: Group account onboarding
description: 10-step onboarding with Group account type, email, password, DOB/18+ verification, profile photo; plus Business-vs-Social category gate
---

## Business vs Social category gate
- Onboarding first shows a CategoryGate (Social vs Business). Social = existing multi-step flow; Business = self-contained `BusinessOnboarding` component (separate step set, not the social TOTAL_STEPS).
- `AccountType` now includes `"business"`. Business `setupProfile` sets **`name2: ""`** (single contact person in `name1`) and stores a `BusinessProfile` (name/description/industry/location/website/registrationNumber/logo/verified:false).
- **Gotcha — empty name2 crashes initials:** any code doing `profile.name2[0].toUpperCase()` (e.g. profile avatar initials) throws for business accounts. Always guard: `profile.name2?.[0]?.toUpperCase() ?? ""`. **Why:** business accounts have no second person. **How to apply:** when adding UI that assumes two names, handle the single-name business case.
- When adding new BusinessProfile fields collected in onboarding, add the field to the `BusinessProfile` interface AND persist it in `finishBusiness()`'s setupProfile payload — easy to collect-but-drop (regNumber was initially dropped).


## Rule
- `AccountType` in AppContext = `"couple" | "friends" | "group"` (not just couple/friends)
- `MyProfile` has optional: email1, email2, dob1, dob2, accountName, profilePhoto. Passwords are NOT in MyProfile.
- `accountName` is a single OPTIONAL field reused across all account types (was `groupName`, group-only & required). Onboarding StepNames labels it Couple/Duo/Group Name by type; no validation. Legacy persisted `groupName` is migrated → `accountName` on load in AppContext.loadData (then deleted). Profile header shows accountName as the prominent title (overrides default group label) with "{name1} & {name2}" as a member-names subtitle when set.
- Onboarding DOB inputs use `formatDob()` to auto-insert SLASHES as the user types → DD/MM/YYYY (number-pad keyboard); parseDate normalizes "/" and "." to "-" so validation is unchanged.
- Onboarding has TOTAL_STEPS = 12: AccountType → Names → Emails → Passwords → AgeVerification → Location → ProfilePhoto → Interests → MatchingInterests → Vibe → Goals → Availability. Location (free-text postcode/area) and MatchingInterests (reuses ALL_INTERESTS chips) are both OPTIONAL → saved to MyProfile.location / MyProfile.matchingInterests.
- Passwords (one per member) validated >=8 chars + letters + numbers; the two must differ; emails must be unique (case-insensitive) — all blocked in onboarding step validation
- Credentials stored OUTSIDE profile/state: `saveCredentials` writes `Record<emailLowercased, {salt,hash}>` to AsyncStorage key `@duodate:credentials`. Hashing = per-password random salt + SHA-256 via expo-crypto (utils/auth.ts: hashPassword/verifyPassword). No login screen yet (write-only). NOTE: salted SHA-256 is fast/crackable — fine for frontend-only mock, NOT real auth (use server-side bcrypt/argon2 when a backend exists).
- Group account shows £25 per month fee badge (display only — no Stripe integrated yet)
- DOB format displayed/typed: DD/MM/YYYY (parseDate also accepts dashes/dots internally)
- **Migration invariant:** when renaming/removing a `MyProfile` field, add a load-time migration in AppContext.loadData — persisted AsyncStorage profiles outlive code changes and UI reading only the new field silently drops old data otherwise.
- Profile photo uses expo-image-picker (already installed); step warns but allows skip with Alert confirm
- setupProfile still uses `Omit<MyProfile, "coupleLevel">` pattern

**Why:** Enhancement spec required Group account type (up to 5 members), mandatory email per member, 18+ age verification, and mandatory profile photo for safety/trust.

**How to apply:** When adding Stripe for Group £25 fee, hook into the StepAccountType "group" path. The payment step should come after AccountType confirmation and before Names.
