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
