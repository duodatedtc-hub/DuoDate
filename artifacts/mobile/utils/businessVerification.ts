export function normalizeBusinessRegistration(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

export function isValidBusinessRegistration(value: string): boolean {
  return /^[A-Z0-9]{8}$/.test(value.trim().toUpperCase());
}

export function isValidBusinessEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidBusinessPhone(value: string): boolean {
  const trimmed = value.trim();
  const digitCount = trimmed.replace(/\D/g, "").length;
  return /^[+()\d\s.-]+$/.test(trimmed) && digitCount >= 7 && digitCount <= 20;
}