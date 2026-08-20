---
name: Founder Badge Programme
description: Server-authoritative founder claims, public founder identity, durable celebration acknowledgement, and the separate Premium window
---

# Founder Badge Programme

The first 500 Founding Duo slots are real, server-backed claims numbered 1–500. Do not use a display seed or client-generated founder status; every slot must correspond to a claim.

**Why:** A seeded counter reduces the number of claimable accounts and leaves the supposed seeded founders with no authoritative identity that other users can see.

**How to apply:** Derive all public founder flags from claims on the server, include them as read-only response data, and never accept founder status in profile writes. Mock profiles must not impersonate founders.

New claims must be authorized at the server boundary: immutable server timestamps for programme-terms acceptance and adult DOB attestation, a completed profile name, and a reserved authenticated email. The raw DOB is used to calculate adulthood but is not retained by this programme.

**Why:** Client-only gates and editable profile age can be spoofed by calling the claim endpoint directly, which would consume a finite slot and unlock the associated Premium benefit.

**How to apply:** Use the dedicated server DOB-attestation flow, never `Profile.age1`, then re-check only server-owned timestamps immediately before allocation. Serialize allocation transactionally across API instances so concurrent requests resolve to a unique slot or a definitive full-cap result.

## Celebration must be exactly-once and durable
The one-time celebration acknowledgement remains local and durable. A claimed founder whose celebration was not acknowledged must see it again after a restart; an acknowledged celebration must not repeat.

**Why:** In-memory modal state is lost if the app closes before dismissal.

**How to apply:** Keep the acknowledgement separate from the server claim and re-arm the celebration only for an authoritative claim with no local acknowledgement.

## Founder badge and Premium are separate
The Founding Duo badge is permanent. The complimentary Premium window is time-limited and server-verified; Premium expiry must never remove founder identity.

**Why:** Founder status recognizes when the account joined, while Premium is a temporary entitlement.

**How to apply:** Use the permanent claim for the profile symbol and the separately verified entitlement window for paid-feature gating.
