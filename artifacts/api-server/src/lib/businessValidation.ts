/**
 * Business profile validation helpers.
 *
 * Verification is field-based and independent of Premium status.
 * A business profile is considered verified when all four required fields pass:
 *   - businessName (non-empty)
 *   - registrationNumber (exactly 8 uppercase alphanumeric, UK Companies House style)
 *   - businessEmail (valid email format)
 *   - businessPhone (7–20 digits, only allowed formatting chars permitted)
 */

/**
 * UK Companies House style registration number:
 * Exactly 8 uppercase alphanumeric characters.
 * Examples: "12345678", "SC123456", "OC123456"
 */
export const BUSINESS_REG_RE = /^[A-Z0-9]{8}$/;

/**
 * Basic email format: must contain an @, a domain segment, and a TLD.
 */
export const BUSINESS_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Allowed phone character set: digits, +, (, ), spaces, hyphens, dots.
 * Any character outside this set (e.g. letters like "junk1234567") is rejected
 * before the digit-count check.
 */
export const BUSINESS_PHONE_CHARS_RE = /^[+()\d\s.\-]+$/;

/**
 * Validates a business phone number.
 *
 * Two-phase check:
 *   1. All characters must be in the allowed set (digits + common formatting).
 *      This rejects strings like "junk1234567" that contain letters.
 *   2. After stripping non-digit chars the remaining digit count must be 7–20.
 */
export function isValidBusinessPhone(phone: string): boolean {
  if (!BUSINESS_PHONE_CHARS_RE.test(phone.trim())) {
    return false;
  }
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 20;
}

export interface BusinessFieldInput {
  name?: string | null;
  registrationNumber?: string | null;
  email?: string | null;
  phone?: string | null;
}

export interface BusinessValidationResult {
  valid: true;
}

export interface BusinessValidationError {
  valid: false;
  error: string;
}

export type BusinessValidation = BusinessValidationResult | BusinessValidationError;

/**
 * Validates the four required business identity fields.
 * Returns { valid: true } on success, or { valid: false, error: string } on failure.
 */
export function validateBusinessFields(
  business: BusinessFieldInput,
): BusinessValidation {
  if (!business.name || business.name.trim() === "") {
    return { valid: false, error: "Business name is required" };
  }
  if (
    !business.registrationNumber ||
    !BUSINESS_REG_RE.test(business.registrationNumber)
  ) {
    return {
      valid: false,
      error:
        "Registration number must be exactly 8 uppercase alphanumeric characters (e.g. 12345678 or SC123456)",
    };
  }
  if (!business.email || !BUSINESS_EMAIL_RE.test(business.email)) {
    return {
      valid: false,
      error: "A valid business email address is required",
    };
  }
  if (!business.phone || !isValidBusinessPhone(business.phone)) {
    return {
      valid: false,
      error:
        "A valid business phone number is required (7–20 digits; only +, (, ), spaces, hyphens, and dots are allowed as formatting)",
    };
  }
  return { valid: true };
}

/**
 * Returns true if all four identity fields in a persisted row pass validation.
 * Used to decide whether to engage the immutability lock on an existing profile.
 *
 * A legacy row with verified=true but missing/invalid fields does NOT get locked;
 * it can still submit valid fields once and become properly verified.
 */
export function isBusinessIdentityComplete(row: {
  businessName?: string | null;
  businessRegistrationNumber?: string | null;
  businessEmail?: string | null;
  businessPhone?: string | null;
}): boolean {
  const result = validateBusinessFields({
    name: row.businessName,
    registrationNumber: row.businessRegistrationNumber,
    email: row.businessEmail,
    phone: row.businessPhone,
  });
  return result.valid;
}
