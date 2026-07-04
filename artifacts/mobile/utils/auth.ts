import * as Crypto from "expo-crypto";

export const MIN_PASSWORD_LENGTH = 8;

export interface StoredCredential {
  salt: string;
  hash: string;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashPassword(password: string): Promise<StoredCredential> {
  const saltBytes = await Crypto.getRandomBytesAsync(16);
  const salt = toHex(saltBytes);
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}`,
  );
  return { salt, hash };
}

export async function verifyPassword(
  password: string,
  credential: StoredCredential,
): Promise<boolean> {
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${credential.salt}:${password}`,
  );
  return hash === credential.hash;
}

export const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9]/;

// Human-readable summary of the password rules, reused across error messages.
export const PASSWORD_RULE_TEXT =
  `at least ${MIN_PASSWORD_LENGTH} characters with upper and lower case letters, a number and a special character`;

export function passwordIssue(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `At least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (!/[a-z]/.test(password)) {
    return "Add a lower case letter";
  }
  if (!/[A-Z]/.test(password)) {
    return "Add an upper case letter";
  }
  if (!/[0-9]/.test(password)) {
    return "Add a number";
  }
  if (!SPECIAL_CHAR_REGEX.test(password)) {
    return "Add a special character";
  }
  return null;
}

export function isValidPassword(password: string): boolean {
  return passwordIssue(password) === null;
}

// Deterministic (salt-free) digest used ONLY to detect whether a password is
// already in use by a different account/member. Never used for authentication —
// login still verifies against the per-credential salted hash.
export async function passwordFingerprint(password: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `dd-pw-fp:${password}`,
  );
}

// Suggest a few strong variations of a password the user tried to reuse, so we
// can offer alternatives instead of just rejecting them.
export function suggestPasswordVariations(password: string): string[] {
  const stripped = (password || "Duo").replace(/[^A-Za-z0-9]/g, "") || "Duo";
  const rand = () => Math.floor(Math.random() * 90 + 10);
  const symbols = ["!", "@", "#", "$", "%", "&", "*"];
  const sym = () => symbols[Math.floor(Math.random() * symbols.length)];
  // Force every required character class so the result is always valid, whatever
  // the input looked like: a capital "Duo" prefix (upper+lower), the user's base,
  // a number, and a special character.
  const candidates = [
    `Duo${stripped}${rand()}${sym()}`,
    `Duo${stripped}${sym()}${Math.floor(Math.random() * 9) + 1}`,
    `Duo${stripped}${new Date().getFullYear()}${sym()}`,
    `Duo${stripped}${rand()}x${sym()}`,
  ];
  return Array.from(new Set(candidates)).filter(isValidPassword).slice(0, 3);
}
