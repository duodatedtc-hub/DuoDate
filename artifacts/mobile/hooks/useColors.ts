import colors from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";

/**
 * Returns the design tokens for the active color scheme.
 *
 * The active scheme is driven by the user's Theme preference
 * (Light / Dark / System) from ThemeContext. Components that call this hook
 * re-render whenever the preference or the system appearance changes.
 */
export function useColors() {
  const { scheme } = useTheme();
  const palette = scheme === "dark" ? colors.dark : colors.light;
  return { ...palette, radius: colors.radius };
}
