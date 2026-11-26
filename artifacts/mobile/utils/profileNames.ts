export function formatProfileNames(
  firstName?: string | null,
  secondName?: string | null,
  fallback = "You",
): string {
  const names = [firstName, secondName]
    .map((name) => name?.trim())
    .filter((name): name is string => !!name);
  return names.join(" & ") || fallback;
}
