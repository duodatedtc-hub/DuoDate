import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";

import { ColorScheme, setActiveScheme } from "@/constants/theme";

export type ThemePref = "light" | "dark" | "system";

const STORAGE_KEY = "duodate.themePref.v1";

interface ThemeContextValue {
  pref: ThemePref;
  scheme: ColorScheme;
  setPref: (pref: ThemePref) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  pref: "system",
  scheme: "light",
  setPref: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = (useColorScheme() ?? "light") as ColorScheme;
  const [pref, setPrefState] = useState<ThemePref>("system");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((v) => {
      if (v === "light" || v === "dark" || v === "system") setPrefState(v);
    });
  }, []);

  const scheme: ColorScheme = pref === "system" ? systemScheme : pref;

  // Keep the module-level active scheme in sync BEFORE children render so that
  // themed() StyleSheets and activeColors() resolve to the current palette.
  setActiveScheme(scheme);

  const setPref = useCallback((next: ThemePref) => {
    setPrefState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  return (
    <ThemeContext.Provider value={{ pref, scheme, setPref }}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
