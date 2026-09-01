import assert from "node:assert/strict";
import { test } from "node:test";
import {
  validateBusinessFields,
  isValidBusinessPhone,
  isBusinessIdentityComplete,
  BUSINESS_REG_RE,
  BUSINESS_EMAIL_RE,
  BUSINESS_PHONE_CHARS_RE,
} from "./businessValidation";

// ── Registration number ───────────────────────────────────────────────────────

test("valid UK-style registration numbers pass regex", () => {
  assert.ok(BUSINESS_REG_RE.test("12345678"), "8 digits");
  assert.ok(BUSINESS_REG_RE.test("SC123456"), "prefix + 6 digits");
  assert.ok(BUSINESS_REG_RE.test("OC123456"), "LLP prefix");
  assert.ok(BUSINESS_REG_RE.test("AB123456"), "2-letter prefix + 6 digits");
});

test("invalid registration numbers fail regex", () => {
  assert.ok(!BUSINESS_REG_RE.test("1234567"), "7 chars — too short");
  assert.ok(!BUSINESS_REG_RE.test("123456789"), "9 chars — too long");
  assert.ok(!BUSINESS_REG_RE.test("sc123456"), "lowercase — rejected");
  assert.ok(!BUSINESS_REG_RE.test("SC-12345"), "hyphens not allowed");
  assert.ok(!BUSINESS_REG_RE.test(""), "empty string");
});

// ── Email ─────────────────────────────────────────────────────────────────────

test("valid email addresses pass regex", () => {
  assert.ok(BUSINESS_EMAIL_RE.test("hello@acme.com"));
  assert.ok(BUSINESS_EMAIL_RE.test("contact+info@example.co.uk"));
  assert.ok(BUSINESS_EMAIL_RE.test("biz@sub.domain.org"));
});

test("invalid email addresses fail regex", () => {
  assert.ok(!BUSINESS_EMAIL_RE.test("notanemail"));
  assert.ok(!BUSINESS_EMAIL_RE.test("@nodomain.com"));
  assert.ok(!BUSINESS_EMAIL_RE.test("no-at-sign.com"));
  assert.ok(!BUSINESS_EMAIL_RE.test(""));
});

// ── Phone character allowlist ─────────────────────────────────────────────────

test("allowed phone chars regex accepts digits, +, (, ), spaces, hyphens, dots", () => {
  assert.ok(BUSINESS_PHONE_CHARS_RE.test("+44 7700 900123"), "E.164 with spaces");
  assert.ok(BUSINESS_PHONE_CHARS_RE.test("(020) 7946-0123"), "parens and hyphen");
  assert.ok(BUSINESS_PHONE_CHARS_RE.test("07700.900123"), "dots as separators");
  assert.ok(BUSINESS_PHONE_CHARS_RE.test("1234567"), "bare digits");
});

test("allowed phone chars regex rejects letters and other chars", () => {
  assert.ok(!BUSINESS_PHONE_CHARS_RE.test("junk1234567"), "contains letters");
  assert.ok(!BUSINESS_PHONE_CHARS_RE.test("07700#900123"), "hash not allowed");
  assert.ok(!BUSINESS_PHONE_CHARS_RE.test("07700*900123"), "asterisk not allowed");
  assert.ok(!BUSINESS_PHONE_CHARS_RE.test("phone: 07700900123"), "colon not allowed");
});

// ── Phone validation ──────────────────────────────────────────────────────────

test("valid phone numbers (7–20 digits with formatting) pass", () => {
  assert.ok(isValidBusinessPhone("07700900123"), "11 digits bare");
  assert.ok(isValidBusinessPhone("+44 7700 900123"), "E.164 with spaces");
  assert.ok(isValidBusinessPhone("(020) 7946-0123"), "UK local with parens/dash");
  assert.ok(isValidBusinessPhone("1234567"), "exactly 7 digits");
  assert.ok(isValidBusinessPhone("12345678901234567890"), "exactly 20 digits");
});

test("phone too short fails", () => {
  assert.ok(!isValidBusinessPhone("123456"), "6 digits — too short");
  assert.ok(!isValidBusinessPhone(""), "empty string");
});

test("phone too long fails", () => {
  assert.ok(!isValidBusinessPhone("123456789012345678901"), "21 digits — too long");
});

test("adversarial junk1234567 is rejected due to letter chars", () => {
  // Has 7 digits but contains forbidden letters — must fail
  assert.ok(!isValidBusinessPhone("junk1234567"), "letters in phone string rejected");
  assert.ok(!isValidBusinessPhone("call1234567"), "another letter-prefixed variant");
  assert.ok(!isValidBusinessPhone("tel:07700900123"), "URI scheme rejected");
});

// ── validateBusinessFields composite ─────────────────────────────────────────

const validBusiness = {
  name: "Acme Ltd",
  registrationNumber: "SC123456",
  email: "hello@acme.com",
  phone: "+44 7700 900123",
};

test("valid business fields return valid=true", () => {
  const result = validateBusinessFields(validBusiness);
  assert.equal(result.valid, true);
});

test("missing name fails with clear error", () => {
  const result = validateBusinessFields({ ...validBusiness, name: "" });
  assert.equal(result.valid, false);
  assert.ok("error" in result && result.error.toLowerCase().includes("name"));
});

test("null name fails with clear error", () => {
  const result = validateBusinessFields({ ...validBusiness, name: null });
  assert.equal(result.valid, false);
  assert.ok("error" in result && result.error.toLowerCase().includes("name"));
});

test("invalid registration number fails with clear error", () => {
  const result = validateBusinessFields({
    ...validBusiness,
    registrationNumber: "abc123",
  });
  assert.equal(result.valid, false);
  assert.ok(
    "error" in result && result.error.toLowerCase().includes("registration"),
  );
});

test("lowercase registration number fails", () => {
  const result = validateBusinessFields({
    ...validBusiness,
    registrationNumber: "sc123456",
  });
  assert.equal(result.valid, false);
});

test("invalid email fails with clear error", () => {
  const result = validateBusinessFields({
    ...validBusiness,
    email: "not-an-email",
  });
  assert.equal(result.valid, false);
  assert.ok("error" in result && result.error.toLowerCase().includes("email"));
});

test("missing email fails", () => {
  const result = validateBusinessFields({ ...validBusiness, email: null });
  assert.equal(result.valid, false);
});

test("phone too short fails with clear error", () => {
  const result = validateBusinessFields({ ...validBusiness, phone: "12345" });
  assert.equal(result.valid, false);
  assert.ok("error" in result && result.error.toLowerCase().includes("phone"));
});

test("phone with letter chars (junk1234567) fails with clear error", () => {
  const result = validateBusinessFields({
    ...validBusiness,
    phone: "junk1234567",
  });
  assert.equal(result.valid, false);
  assert.ok("error" in result && result.error.toLowerCase().includes("phone"));
});

test("missing phone fails", () => {
  const result = validateBusinessFields({ ...validBusiness, phone: null });
  assert.equal(result.valid, false);
});

test("validation checks fields in order: name first", () => {
  const result = validateBusinessFields({
    name: "",
    registrationNumber: "BADFORMAT",
    email: "bad",
    phone: "123",
  });
  assert.equal(result.valid, false);
  assert.ok("error" in result && result.error.toLowerCase().includes("name"));
});

// ── isBusinessIdentityComplete ────────────────────────────────────────────────

test("complete valid row returns true", () => {
  assert.equal(
    isBusinessIdentityComplete({
      businessName: "Acme Ltd",
      businessRegistrationNumber: "SC123456",
      businessEmail: "hello@acme.com",
      businessPhone: "+44 7700 900123",
    }),
    true,
  );
});

test("row missing email returns false", () => {
  assert.equal(
    isBusinessIdentityComplete({
      businessName: "Acme Ltd",
      businessRegistrationNumber: "SC123456",
      businessEmail: null,
      businessPhone: "+44 7700 900123",
    }),
    false,
  );
});

test("row missing phone returns false", () => {
  assert.equal(
    isBusinessIdentityComplete({
      businessName: "Acme Ltd",
      businessRegistrationNumber: "SC123456",
      businessEmail: "hello@acme.com",
      businessPhone: null,
    }),
    false,
  );
});

test("row with invalid reg number returns false", () => {
  assert.equal(
    isBusinessIdentityComplete({
      businessName: "Acme Ltd",
      businessRegistrationNumber: "tooshort",
      businessEmail: "hello@acme.com",
      businessPhone: "+44 7700 900123",
    }),
    false,
  );
});

test("row with all nulls returns false", () => {
  assert.equal(
    isBusinessIdentityComplete({
      businessName: null,
      businessRegistrationNumber: null,
      businessEmail: null,
      businessPhone: null,
    }),
    false,
  );
});
