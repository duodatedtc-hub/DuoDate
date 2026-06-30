export type AccountKind = "couple" | "friends" | "group" | "business";

/** Brand colour for an account type. Matches the profile account badge. */
export function accountColor(type?: AccountKind | null): string {
  switch (type) {
    case "business":
      return "#34659E"; // blue
    case "group":
      return "#4C29B3"; // deep purple
    case "friends":
      return "#A78BFA"; // light purple (duo)
    default:
      return "#E8631E"; // couple — orange
  }
}
