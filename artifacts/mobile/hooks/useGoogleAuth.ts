import { useSSO } from "@clerk/expo";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

WebBrowser.maybeCompleteAuthSession();

/**
 * Shared Google OAuth handler for the sign-in and sign-up screens.
 * `startSSOFlow` both signs up new users and signs in returning ones, so a
 * single implementation works on both screens.
 */
export function useGoogleAuth() {
  const { startSSOFlow } = useSSO();
  const [loading, setLoading] = useState(false);

  // Preload the browser on Android to reduce OAuth load time.
  useEffect(() => {
    if (Platform.OS !== "android") return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      setLoading(true);
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: "oauth_google",
        redirectUrl: AuthSession.makeRedirectUri(),
      });
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      }
    } catch (err) {
      console.error("Google sign-in failed", JSON.stringify(err, null, 2));
    } finally {
      setLoading(false);
    }
  }, [startSSOFlow]);

  return { signInWithGoogle, loading };
}
