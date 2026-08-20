export const FOUNDER_CAP = 500;

export type FounderEligibilityFailure =
  | "terms"
  | "adult"
  | "profile"
  | "identity";

export function founderEligibilityFailure(input: {
  termsAcceptedAt?: Date | null;
  adultAttestedAt?: Date | null;
  name1?: string | null;
  hasReservedIdentityEmail: boolean;
}): FounderEligibilityFailure | null {
  if (!input.termsAcceptedAt) return "terms";
  if (!input.adultAttestedAt) return "adult";
  if (!input.name1?.trim()) return "profile";
  if (!input.hasReservedIdentityEmail) return "identity";
  return null;
}

export type AdultAttestationFailure = "invalid_date" | "underage";

export function adultAttestationFailure(
  dateOfBirth: string | Date,
  today = new Date(),
): AdultAttestationFailure | null {
  let year: number;
  let month: number;
  let day: number;
  if (dateOfBirth instanceof Date) {
    if (Number.isNaN(dateOfBirth.getTime())) return "invalid_date";
    year = dateOfBirth.getUTCFullYear();
    month = dateOfBirth.getUTCMonth() + 1;
    day = dateOfBirth.getUTCDate();
  } else {
    const match = dateOfBirth.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return "invalid_date";
    year = Number(match[1]);
    month = Number(match[2]);
    day = Number(match[3]);
  }
  const birth = new Date(Date.UTC(year, month - 1, day));
  if (
    birth.getUTCFullYear() !== year ||
    birth.getUTCMonth() !== month - 1 ||
    birth.getUTCDate() !== day ||
    birth.getTime() > today.getTime()
  ) {
    return "invalid_date";
  }

  const todayYear = today.getUTCFullYear();
  const todayMonth = today.getUTCMonth() + 1;
  const todayDay = today.getUTCDate();
  let age = todayYear - year;
  if (todayMonth < month || (todayMonth === month && todayDay < day)) age -= 1;
  return age >= 18 ? null : "underage";
}

export function hasFounderCapacity(maxClaimNumber: number): boolean {
  return maxClaimNumber < FOUNDER_CAP;
}

export function resolveFounderProgrammeStatus(input: {
  totalClaims: number;
  claimNumber: number | null;
}) {
  const count = Math.min(Math.max(0, input.totalClaims), FOUNDER_CAP);
  return {
    count,
    cap: FOUNDER_CAP,
    closed: count >= FOUNDER_CAP,
    claimed: input.claimNumber !== null,
    number: input.claimNumber,
  };
}