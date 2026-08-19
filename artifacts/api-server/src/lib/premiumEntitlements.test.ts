import { test } from "node:test";
import assert from "node:assert/strict";
import {
  evaluateActiveEntitlements,
  evaluateRevenueCatEntitlements,
  resolveEntitlementId,
} from "./premiumEntitlements";

const ENTL_ID = "entle6d31e0a51";
const LOOKUP = "premium";
const NOW = 1_800_000_000_000;

test("resolveEntitlementId finds the ID for a lookup key", () => {
  const items = [
    { id: "entlother", lookup_key: "gold" },
    { id: ENTL_ID, lookup_key: LOOKUP },
  ];
  assert.equal(resolveEntitlementId(items, LOOKUP), ENTL_ID);
  assert.equal(resolveEntitlementId(items, "missing"), null);
  assert.equal(resolveEntitlementId(undefined, LOOKUP), null);
});

test("active entitlement matched by entitlement_id (real v2 shape)", () => {
  const body = { items: [{ entitlement_id: ENTL_ID, expires_at: NOW + 86_400_000 }] };
  assert.equal(evaluateActiveEntitlements(200, body, ENTL_ID, LOOKUP, NOW), true);
});

test("lifetime entitlement (expires_at null) counts as active", () => {
  const body = { items: [{ entitlement_id: ENTL_ID, expires_at: null }] };
  assert.equal(evaluateActiveEntitlements(200, body, ENTL_ID, LOOKUP, NOW), true);
});

test("expired entitlement is not premium", () => {
  const body = { items: [{ entitlement_id: ENTL_ID, expires_at: NOW - 1 }] };
  assert.equal(evaluateActiveEntitlements(200, body, ENTL_ID, LOOKUP, NOW), false);
  assert.equal(
    evaluateRevenueCatEntitlements(200, body, ENTL_ID, LOOKUP, NOW),
    "inactive",
  );
});

test("other entitlements don't grant premium", () => {
  const body = { items: [{ entitlement_id: "entlother", expires_at: NOW + 1000 }] };
  assert.equal(evaluateActiveEntitlements(200, body, ENTL_ID, LOOKUP, NOW), false);
});

test("falls back to lookup_key match when the resource ID couldn't be resolved", () => {
  const body = { items: [{ lookup_key: LOOKUP, expires_at: NOW + 1000 }] };
  assert.equal(evaluateActiveEntitlements(200, body, null, LOOKUP, NOW), true);
});

test("unknown customer (404) is not premium", () => {
  assert.equal(evaluateActiveEntitlements(404, null, ENTL_ID, LOOKUP, NOW), false);
});

test("server errors fail closed", () => {
  assert.equal(evaluateActiveEntitlements(500, { items: [] }, ENTL_ID, LOOKUP, NOW), false);
  assert.equal(evaluateActiveEntitlements(200, undefined, ENTL_ID, LOOKUP, NOW), false);
  assert.equal(
    evaluateRevenueCatEntitlements(500, { items: [] }, ENTL_ID, LOOKUP, NOW),
    "unverified",
  );
  assert.equal(
    evaluateRevenueCatEntitlements(200, undefined, ENTL_ID, LOOKUP, NOW),
    "unverified",
  );
});

test("empty/malformed bodies are not premium", () => {
  assert.equal(evaluateActiveEntitlements(200, {}, ENTL_ID, LOOKUP, NOW), false);
  assert.equal(evaluateActiveEntitlements(200, { items: [] }, ENTL_ID, LOOKUP, NOW), false);
});
