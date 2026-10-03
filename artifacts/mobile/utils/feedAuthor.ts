/** Server authors can be businesses or groups, not necessarily two people. */
export function feedAuthorName(names?: readonly string[] | null): string {
  return names?.filter((name) => typeof name === "string" && name.trim())
    .map((name) => name.trim()).join(" & ") || "DuoDate member";
}

export function feedAuthorInitials(names?: readonly string[] | null): string {
  return names?.filter((name) => typeof name === "string" && name.trim())
    .slice(0, 2).map((name) => name.trim().charAt(0).toUpperCase()).join("") || "D";
}