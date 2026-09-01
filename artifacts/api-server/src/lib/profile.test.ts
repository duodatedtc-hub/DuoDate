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

const businessRow = {
  accountId: "biz-account",
  accountType: "business",
  name1: "Acme",
  name2: "",
  verified: true,
  coupleLevel: 1,
  businessName: "Acme Ltd",
  businessDescription: "Test biz",
  businessIndustry: "Tech",
  businessRegistrationNumber: "SC123456",
  businessEmail: "hello@acme.com",
  businessPhone: "+44 7700 900123",
  showBusinessEmail: false,
  showBusinessPhone: false,
  businessLinks: [],
} as DbProfile;

// ── Founding member ───────────────────────────────────────────────────────────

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

// ── Business registration number: always owner-only ───────────────────────────

test("registration number is included for owner (includePrivate=true)", () => {
  const api = toApiProfile(businessRow, true);
  assert.equal(api.business?.registrationNumber, "SC123456");
});

test("registration number is null in public response (includePrivate=false)", () => {
  const api = toApiProfile(businessRow, false);
  assert.equal(api.business?.registrationNumber, null);
});

// ── Business email privacy ────────────────────────────────────────────────────

test("email hidden from public when showBusinessEmail=false", () => {
  const row = { ...businessRow, showBusinessEmail: false } as DbProfile;
  const publicApi = toApiProfile(row, false);
  assert.equal(publicApi.business?.email, null);
});

test("email visible publicly when showBusinessEmail=true", () => {
  const row = { ...businessRow, showBusinessEmail: true } as DbProfile;
  const publicApi = toApiProfile(row, false);
  assert.equal(publicApi.business?.email, "hello@acme.com");
});

test("email always returned to owner regardless of showBusinessEmail flag", () => {
  const hidden = { ...businessRow, showBusinessEmail: false } as DbProfile;
  assert.equal(toApiProfile(hidden, true).business?.email, "hello@acme.com");

  const shown = { ...businessRow, showBusinessEmail: true } as DbProfile;
  assert.equal(toApiProfile(shown, true).business?.email, "hello@acme.com");
});

// ── Business phone privacy ────────────────────────────────────────────────────

test("phone hidden from public when showBusinessPhone=false", () => {
  const row = { ...businessRow, showBusinessPhone: false } as DbProfile;
  const publicApi = toApiProfile(row, false);
  assert.equal(publicApi.business?.phone, null);
});

test("phone visible publicly when showBusinessPhone=true", () => {
  const row = { ...businessRow, showBusinessPhone: true } as DbProfile;
  const publicApi = toApiProfile(row, false);
  assert.equal(publicApi.business?.phone, "+44 7700 900123");
});

test("phone always returned to owner regardless of showBusinessPhone flag", () => {
  const hidden = { ...businessRow, showBusinessPhone: false } as DbProfile;
  assert.equal(toApiProfile(hidden, true).business?.phone, "+44 7700 900123");

  const shown = { ...businessRow, showBusinessPhone: true } as DbProfile;
  assert.equal(toApiProfile(shown, true).business?.phone, "+44 7700 900123");
});

// ── Visibility flags always included in response ──────────────────────────────

test("showEmail and showPhone flags included in owner response", () => {
  const row = { ...businessRow, showBusinessEmail: true, showBusinessPhone: false } as DbProfile;
  const api = toApiProfile(row, true);
  assert.equal(api.business?.showEmail, true);
  assert.equal(api.business?.showPhone, false);
});

test("showEmail and showPhone flags included in public response", () => {
  const row = { ...businessRow, showBusinessEmail: false, showBusinessPhone: true } as DbProfile;
  const api = toApiProfile(row, false);
  assert.equal(api.business?.showEmail, false);
  assert.equal(api.business?.showPhone, true);
});

// ── Default hidden (showEmail/showPhone default false) ────────────────────────

test("email and phone hidden by default (flags default false)", () => {
  const row = {
    ...businessRow,
    showBusinessEmail: false,
    showBusinessPhone: false,
  } as DbProfile;
  const publicApi = toApiProfile(row, false);
  assert.equal(publicApi.business?.email, null);
  assert.equal(publicApi.business?.phone, null);
  assert.equal(publicApi.business?.showEmail, false);
  assert.equal(publicApi.business?.showPhone, false);
});

// ── Non-business profiles return null business block ─────────────────────────

test("couple profile returns null business block", () => {
  assert.equal(toApiProfile(profileRow, true).business, null);
  assert.equal(toApiProfile(profileRow, false).business, null);
});
