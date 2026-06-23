---
name: Group account onboarding
description: 10-step onboarding with Group account type, email, password, DOB/18+ verification, profile photo; plus Business-vs-Social category gate
---

## Business vs Social category gate
- Onboarding first shows a CategoryGate (Social vs Business). Social = standard multi-step flow. Business = a 2-step **verification gate** (`BusinessVerification`: Details + required registration number) that THEN merges into the SAME standard flow at step 2 with `accountType="business"`. Business is NOT a separate self-contained flow that terminates on its own (the old `BusinessOnboarding` did that — replaced).
- `BusinessVerification` collects only business metadata (name/industry/description/regNumber/website/logo) lifted to the parent via props; it calls `onVerified()` (which sets accountType="business", accountName, profilePhoto from logo, step=2) — it does NOT call setupProfile/saveCredentials/router. The standard flow then collects names/emails/passwords/etc and `handleFinish` writes the `business` object + credentials.
- **Gate↔standard handoff invariant:** selecting a category from the gate MUST reset control state (`setStep(1)`, `setBusinessVerified(false)`, social→`setAccountType("couple")`). **Why:** backing out of business (step2→gate→category) then picking Social otherwise leaks business mode (step stuck at 2, accountType still "business", social step-1 skipped). **How to apply:** any new entry/back path into onboarding mode must reset step+accountType+businessVerified together.
- Business at standard step 2: header back → `setBusinessVerified(false)` returns to the verification gate (not the prior step).
- `AccountType` includes `"business"`. Business stores a `BusinessProfile` (name/description/industry/location/website/registrationNumber/logo/verified:false). name2 is "" (single account; guard `profile.name2?.[0]?.toUpperCase() ?? ""` everywhere assuming two names).
- When adding new BusinessProfile fields collected in onboarding, add the field to the `BusinessProfile` interface AND persist it in `handleFinish`'s setupProfile payload — easy to collect-but-drop (regNumber was initially dropped).


## Group members (up to 5, min 3)
- Group accounts collect up to 5 members (name/email/password each) in onboarding; non-group types stay at exactly 2. Member slots 3-5 use state name3-5/email3-5/password3-5; a `memberInputs` array in the onboarding component aggregates all 5 slots for validation.
- Validation is **name-driven**: `namedMembers = memberInputs.filter(name.trim())`; step 2 needs ≥3 named, steps 3/4 validate email/password for each NAMED member + uniqueness across named.
- **Orphan-slot guard (required):** step 2 also rejects any slot with email/password filled but a blank name. **Why:** name-driven validation + `filter(name.trim())` at save silently drops email/password of an unnamed slot (e.g. user fills slot 4 then clears its name on a back-nav). Without the guard, entered credentials vanish with no error.
- Persistence: extra member names (slots 3-5) saved to `MyProfile.groupMembers?: string[]`; `saveCredentials` saves one entry per named group member. DOB/age step still only collects 2 (members 1-2) — not extended to 5.

## Rule
- `AccountType` in AppContext = `"couple" | "friends" | "group" | "business"`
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
