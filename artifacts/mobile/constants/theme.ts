import { StyleSheet } from "react-native";

import colors from "@/constants/colors";

export type ColorScheme = "light" | "dark";
export type ThemeColors = (typeof colors)["light"] & { radius: number };

// Module-level "active scheme". The ThemeProvider keeps this in sync (see
// context/ThemeContext.tsx) BEFORE its subtree re-renders, so any component
// reading it during render always sees the current value. This lets StyleSheets
// stay module-level (via `themed()`) yet react to theme changes without a hook.
let activeScheme: ColorScheme = "light";

export function setActiveScheme(scheme: ColorScheme) {
  activeScheme = scheme;
}

export function getActiveScheme(): ColorScheme {
  return activeScheme;
}

export function activeColors(): ThemeColors {
  return { ...colors[activeScheme], radius: colors.radius };
}

type StyleFactory<T> = (c: ThemeColors) => T;

// Wrap a StyleSheet factory so styles resolve against the *current* scheme at
// access time. Results are memoized per scheme per factory, so each palette's
// StyleSheet is built at most once. Because the whole subtree re-renders when
// the theme changes, `styles.foo` returns the fresh palette on the next render.
export function themed<T extends StyleSheet.NamedStyles<T>>(factory: StyleFactory<T>): T {
  const cache: Partial<Record<ColorScheme, T>> = {};
  const build = (): T => {
    const scheme = activeScheme;
    let sheet = cache[scheme];
    if (!sheet) {
      sheet = factory(activeColors());
      cache[scheme] = sheet;
    }
    return sheet;
  };
  return new Proxy({} as T, {
    get: (_t, prop) => build()[prop as keyof T],
    has: (_t, prop) => prop in build(),
    ownKeys: () => Reflect.ownKeys(build() as object),
    getOwnPropertyDescriptor: (_t, prop) =>
      Object.getOwnPropertyDescriptor(build(), prop) ?? {
        enumerable: true,
        configurable: true,
      },
  });
}
