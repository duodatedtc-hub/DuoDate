const assert = require("node:assert/strict");
const { test } = require("node:test");
const { shouldRestoreMatchingForFreeAccount } = require("./matchingAccess.ts");

test("a paid account that loses Premium has matching restored", () => {
  assert.equal(
    shouldRestoreMatchingForFreeAccount({
      hasPremium: false,
      statusVerified: true,
      matchingEnabled: false,
    }),
    true,
  );
});

test("an active Premium account can keep matching paused", () => {
  assert.equal(
    shouldRestoreMatchingForFreeAccount({
      hasPremium: true,
      statusVerified: true,
      matchingEnabled: false,
    }),
    false,
  );
});

test("an already active free account does not need a matching update", () => {
  assert.equal(
    shouldRestoreMatchingForFreeAccount({
      hasPremium: false,
      statusVerified: true,
      matchingEnabled: true,
    }),
    false,
  );
});

test("an unverified billing status preserves a paused matching preference", () => {
  assert.equal(
    shouldRestoreMatchingForFreeAccount({
      hasPremium: false,
      statusVerified: false,
      matchingEnabled: false,
    }),
    false,
  );
});