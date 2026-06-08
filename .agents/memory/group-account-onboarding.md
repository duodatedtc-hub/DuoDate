---
name: Group account onboarding
description: 9-step onboarding with Group account type, email, DOB/18+ verification, profile photo
---

## Rule
- `AccountType` in AppContext = `"couple" | "friends" | "group"` (not just couple/friends)
- `MyProfile` has optional: email1, email2, dob1, dob2, groupName, profilePhoto
- Onboarding has TOTAL_STEPS = 9: AccountType → Names → Emails → AgeVerification → ProfilePhoto → Interests → Vibe → Goals → Availability
- Group account shows £25 one-time fee badge (display only — no Stripe integrated yet)
- DOB format accepted: DD-MM-YYYY (also handles DD/MM/YYYY and DD.MM.YYYY)
- Profile photo uses expo-image-picker (already installed); step warns but allows skip with Alert confirm
- setupProfile still uses `Omit<MyProfile, "coupleLevel">` pattern

**Why:** Enhancement spec required Group account type (up to 5 members), mandatory email per member, 18+ age verification, and mandatory profile photo for safety/trust.

**How to apply:** When adding Stripe for Group £25 fee, hook into the StepAccountType "group" path. The payment step should come after AccountType confirmation and before Names.
