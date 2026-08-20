/**
 * Parses DuoDate DOB values without relying on JavaScript's ambiguous string
 * date parser. Onboarding stores DD/MM/YYYY; ISO YYYY-MM-DD is also accepted
 * for backwards compatibility with older local profiles.
 */
export function parseDob(value?: string): Date | null {
  const input = value?.trim();
  if (!input) return null;

  let day: number;
  let month: number;
  let year: number;

  const uk = input.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  const iso = input.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (uk) {
    day = Number(uk[1]);
    month = Number(uk[2]);
    year = Number(uk[3]);
  } else if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else {
    return null;
  }

  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function ageFromDob(value?: string, today = new Date()): number {
  const birth = parseDob(value);
  if (!birth || birth.getTime() > today.getTime()) return 0;

  let age = today.getFullYear() - birth.getFullYear();
  if (
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  ) {
    age -= 1;
  }
  return age > 0 ? age : 0;
}

export function isAdultDob(value?: string, minimumAge = 18): boolean {
  return ageFromDob(value) >= minimumAge;
}

export function dobToIsoDate(value?: string): string | null {
  const date = parseDob(value);
  if (!date) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}