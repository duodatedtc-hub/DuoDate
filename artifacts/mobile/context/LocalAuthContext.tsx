import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

// Frontend-only auth session. Replaces Clerk so the app runs in the standard
// Expo Go client (no native modules). The "session" is just the email of the
// currently signed-in account, persisted to AsyncStorage so it survives reloads.
// Credential validation lives in AppContext (verifyCredentials / saveCredentials).

const SESSION_KEY = "@duodate:session";

interface LocalAuthValue {
  /** True once the persisted session has been read from storage. */
  isLoaded: boolean;
  /** True when an account is signed in. */
  isSignedIn: boolean;
  /** Email of the signed-in account, or null. */
  userEmail: string | null;
  /**
   * Bearer-token getter for the generated API client. The app is frontend-only
   * with no backend session, so this always resolves to null.
   */
  getToken: () => Promise<string | null>;
  /** Mark the given email as the signed-in session. */
  signIn: (email: string) => Promise<void>;
  /** Clear the session and return to the signed-out state. */
  signOut: () => Promise<void>;
}

const LocalAuthContext = createContext<LocalAuthValue | null>(null);

export function LocalAuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(SESSION_KEY);
        if (!cancelled && stored) setUserEmail(stored);
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string) => {
    const normalized = email.trim().toLowerCase();
    await AsyncStorage.setItem(SESSION_KEY, normalized);
    setUserEmail(normalized);
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUserEmail(null);
  }, []);

  const getToken = useCallback(async () => null, []);

  return (
    <LocalAuthContext.Provider
      value={{
        isLoaded,
        isSignedIn: !!userEmail,
        userEmail,
        getToken,
        signIn,
        signOut,
      }}
    >
      {children}
    </LocalAuthContext.Provider>
  );
}

export function useAuth(): LocalAuthValue {
  const ctx = useContext(LocalAuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within a LocalAuthProvider");
  }
  return ctx;
}
