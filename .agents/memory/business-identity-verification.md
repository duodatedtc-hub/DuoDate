---
name: Business identity verification
description: Rules separating verified business identity, contact privacy, and paid Business Hub publishing.
---

Business verification is free and independent of Premium. It requires a business name, an exact 8-character uppercase alphanumeric company registration number, a valid business email, and a valid business phone.

Once all four persisted identity fields validate, they are immutable and the account cannot change away from the business type through self-service. Legacy rows marked verified but missing valid identity data must be treated as incomplete and allowed to complete verification once.

Registration numbers are always owner-only. Business email and phone default to hidden and each has an independent public visibility setting; owner profile responses must still include both values.

Premium controls business publishing only: Business Feed posts, collaboration listings, and deals. It does not control identity verification, Business Hub viewing/chat, business connections/matching, collaboration interest, analytics, or Creator tools.

**Why:** Combining verification with Premium or trusting an old boolean created privacy ambiguity and allowed identity-lock bypasses. Verification must be derived from complete persisted identity data, not purchase state.

**How to apply:** Enforce validation and immutability server-side, mirror privacy in owner/public serializers and self-preview, and keep paid capability naming explicitly about publishing rather than verification.