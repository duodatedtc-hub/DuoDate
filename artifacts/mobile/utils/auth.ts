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

export function passwordIssue(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `At least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Use letters and numbers";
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
  const base = (password || "Duo").trim();
  const stripped = base.replace(/[^A-Za-z0-9]/g, "") || "Duo";
  const rand = () => Math.floor(Math.random() * 90 + 10);
  const candidates = [
    `${base}${rand()}`,
    `${stripped}!${Math.floor(Math.random() * 9) + 1}`,
    `${stripped}${new Date().getFullYear()}`,
    `${stripped}${rand()}x`,
  ];
  return Array.from(new Set(candidates)).filter(isValidPassword).slice(0, 3);
}
