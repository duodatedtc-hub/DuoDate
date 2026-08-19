import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canSendChat,
  resolvePremiumStatus,
  resolveVerifiedPremiumStatus,
} from "./premiumPolicy";

const NOW = Date.UTC(2026, 7, 19);

test("a free account cannot start an unmatched chat", () => {
  assert.equal(canSendChat(false, false), false);
});

test("a matched free account can still chat", () => {
  assert.equal(canSendChat(true, false), true);
});

test("a RevenueCat Premium account can start an unmatched chat", () => {
  assert.equal(canSendChat(false, true), true);
});

test("an active RevenueCat entitlement reports the revenuecat source", () => {
  assert.deepEqual(
    resolvePremiumStatus({
      revenueCatActive: true,
      founderPremiumUntil: new Date(NOW + 86_400_000).toISOString(),
      now: NOW,
    }),
    {
      premium: true,
      source: "revenuecat",
      founderPremiumUntil: new Date(NOW + 86_400_000).toISOString(),
    },
  );
});

test("an active founder claim grants Premium when RevenueCat is inactive", () => {
  assert.deepEqual(
    resolvePremiumStatus({
      revenueCatActive: false,
      founderPremiumUntil: new Date(NOW + 86_400_000).toISOString(),
      now: NOW,
    }),
    {
      premium: true,
      source: "founder",
      founderPremiumUntil: new Date(NOW + 86_400_000).toISOString(),
    },
  );
});

test("expired or invalid founder claims fail closed", () => {
  assert.equal(
    resolvePremiumStatus({
      revenueCatActive: false,
      founderPremiumUntil: new Date(NOW - 1).toISOString(),
      now: NOW,
    }).premium,
    false,
  );
  assert.equal(
    resolvePremiumStatus({
      revenueCatActive: false,
      founderPremiumUntil: "not-a-date",
      now: NOW,
    }).premium,
    false,
  );
});

test("a verified RevenueCat expiry produces an authoritative free status", () => {
  assert.deepEqual(
    resolveVerifiedPremiumStatus({
      revenueCatState: "inactive",
      founderPremiumUntil: null,
      now: NOW,
    }),
    { premium: false, source: null, founderPremiumUntil: null },
  );
});

test("an unverified RevenueCat response does not impersonate a subscription expiry", () => {
  assert.equal(
    resolveVerifiedPremiumStatus({
      revenueCatState: "unverified",
      founderPremiumUntil: null,
      now: NOW,
    }),
    null,
  );
});