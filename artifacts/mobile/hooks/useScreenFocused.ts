import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

/**
 * Whether this screen is the focused route. Use it to gate inline video
 * playback so sound/autoplay stops when the user navigates away (tab switch
 * or push) — screens stay mounted, so `isActive` flags alone are not enough.
 */
export function useScreenFocused(): boolean {
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  return focused;
}
