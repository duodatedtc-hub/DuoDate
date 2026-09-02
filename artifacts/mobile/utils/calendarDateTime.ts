const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const UK_DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function isRealDate(year: number, month: number, day: number): boolean {
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function isValidIsoCalendarDate(value: string): boolean {
  const match = value.trim().match(ISO_DATE_PATTERN);
  if (!match) return false;
  return isRealDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

export function isoDateToUk(value: string): string {
  const match = value.trim().match(ISO_DATE_PATTERN);
  if (!match || !isValidIsoCalendarDate(value)) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function ukDateToIso(value: string): string | null {
  const match = value.trim().match(UK_DATE_PATTERN);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (!isRealDate(year, month, day)) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function formatUkDateInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function isValidCalendarTime(value: string): boolean {
  return TIME_PATTERN.test(value.trim());
}

export function formatCalendarTimeInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export function formatUkLongDate(value: string): string {
  const match = value.trim().match(ISO_DATE_PATTERN);
  if (!match || !isValidIsoCalendarDate(value)) return value;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}