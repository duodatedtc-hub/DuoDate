// In-memory ONLY — never persisted. Carries the email + password the user just
// typed at sign-up into onboarding so they can be suggested (pre-filled) for
// Person/Member 1 instead of asking the user to re-enter them. Cleared when
// consumed at onboarding completion; naturally gone on app restart.

interface PendingSignupCredentials {
  email: string;
  password: string;
  firstName: string;
}

let pending: PendingSignupCredentials | null = null;

export function setPendingSignupCredentials(
  email: string,
  password: string,
  firstName = "",
) {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !password) return;
  pending = { email: trimmed, password, firstName: firstName.trim() };
}

/** Peek without clearing — onboarding can remount (back nav, hot reload). */
export function peekPendingSignupCredentials(): PendingSignupCredentials | null {
  return pending;
}

export function clearPendingSignupCredentials() {
  pending = null;
}
