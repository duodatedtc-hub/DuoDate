import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adultAttestationFailure,
  FOUNDER_CAP,
  founderEligibilityFailure,
  hasFounderCapacity,
  resolveFounderProgrammeStatus,
} from "./founderPolicy";

test("direct callers cannot bypass founder eligibility", () => {
  const eligible = {
    termsAcceptedAt: new Date("2026-01-01T00:00:00Z"),
    adultAttestedAt: new Date("2026-01-01T00:00:00Z"),
    name1: "Alex",
    hasReservedIdentityEmail: true,
  };

  assert.equal(founderEligibilityFailure(eligible), null);
  assert.equal(
    founderEligibilityFailure({ ...eligible, termsAcceptedAt: null }),
    "terms",
  );
  assert.equal(
    founderEligibilityFailure({ ...eligible, adultAttestedAt: null }),
    "adult",
  );
  assert.equal(founderEligibilityFailure({ ...eligible, name1: "" }), "profile");
  assert.equal(
    founderEligibilityFailure({ ...eligible, hasReservedIdentityEmail: false }),
    "identity",
  );
});

test("adult attestation validates a strict server-calculated birth date", () => {
  const today = new Date("2026-08-20T12:00:00Z");
  assert.equal(adultAttestationFailure("2008-08-20", today), null);
  assert.equal(adultAttestationFailure("2008-08-21", today), "underage");
  assert.equal(adultAttestationFailure("2026-02-29", today), "invalid_date");
  assert.equal(adultAttestationFailure("20/08/2000", today), "invalid_date");
});

test("all 500 database-backed founder slots can be claimed", () => {
  assert.equal(hasFounderCapacity(FOUNDER_CAP - 1), true);
  assert.equal(hasFounderCapacity(FOUNDER_CAP), false);
});

test("founder status uses real claim counts and numbers without a display seed", () => {
  assert.deepEqual(
    resolveFounderProgrammeStatus({ totalClaims: 247, claimNumber: 247 }),
    {
      count: 247,
      cap: 500,
      closed: false,
      claimed: true,
      number: 247,
    },
  );
  assert.equal(
    resolveFounderProgrammeStatus({ totalClaims: 500, claimNumber: null }).closed,
    true,
  );
});