import assert from "node:assert/strict";
import { test } from "node:test";
import type { Profile as DbProfile } from "@workspace/db";
import { toApiProfile } from "./profile";

const profileRow = {
  accountId: "account-founder",
  accountType: "couple",
  name1: "Alex",
  name2: "Sam",
  age1: 30,
  age2: 29,
  about: "",
  verified: true,
  coupleLevel: 1,
} as DbProfile;

test("public profile exposes the server-derived founder claim", () => {
  assert.equal(toApiProfile(profileRow, false, true).foundingMember, true);
  assert.equal(toApiProfile(profileRow, false, false).foundingMember, false);
});

test("profile row data cannot self-assign founding-member status", () => {
  const clientSpoofedRow = {
    ...profileRow,
    foundingMember: true,
  } as DbProfile & { foundingMember: boolean };

  assert.equal(toApiProfile(clientSpoofedRow).foundingMember, false);
});