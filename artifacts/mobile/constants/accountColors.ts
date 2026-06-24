export type AccountKind = "couple" | "friends" | "group" | "business";

/** Brand colour for an account type. Matches the profile account badge. */
export function accountColor(type?: AccountKind | null): string {
  switch (type) {
    case "business":
      return "#4A90E2"; // blue
    case "group":
      return "#6C3BFF"; // deep purple
    case "friends":
      return "#A78BFA"; // light purple (duo)
    default:
      return "#E8631E"; // couple — orange
  }
}
