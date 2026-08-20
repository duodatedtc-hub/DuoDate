import AsyncStorage from "@react-native-async-storage/async-storage";
import { clearPendingSignupCredentials } from "@/lib/signupCredentials";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  clerkAvailable,
  clerkModule,
  clerkProxyUrl,
  clerkPublishableKey,
  clerkTokenCache,
} from "@/lib/clerk";

/**
 * Unified auth for the app.
 *
 * When Clerk is available (web, iOS, dev builds) the session is a real Clerk
 * session and `getToken()` returns a bearer token for the API server.
 *
 * When Clerk is NOT available (Android in Expo Go — the SDK needs a dev
 * build), we fall back to the previous local device session so the app stays
 * fully usable offline; `getToken()` resolves null and server sync is skipped.
 */

const SESSION_KEY = "@duodate:session";

export interface AuthValue {
  /** True once the session state has been resolved. */
  isLoaded: boolean;
  isSignedIn: boolean;
  /** Stable identifier for the signed-in account, or null while unavailable. */
  userId: string | null;
  /** Email of the signed-in user, or null. */
  userEmail: string | null;
  /** Bearer-token getter for the generated API client (null in local mode). */
  getToken: () => Promise<string | null>;
  /** True when real (Clerk) server auth is active in this runtime. */
  serverAuth: boolean;
  /** Local-mode only: mark the given email as the signed-in session. */
  signInLocal: (email: string) => Promise<void>;
  /** Clear the session and return to the signed-out state. */
  signOut: () => Promise<void>;
}

const AuthBridgeContext = createContext<AuthValue | null>(null);

function LocalSessionProvider({ children }: { children: React.ReactNode }) {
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

  const signInLocal = useCallback(async (email: string) => {
    const normalized = email.trim().toLowerCase();
    await AsyncStorage.setItem(SESSION_KEY, normalized);
    setUserEmail(normalized);
  }, []);

  const signOut = useCallback(async () => {
    clearPendingSignupCredentials();
    await AsyncStorage.removeItem(SESSION_KEY);
    setUserEmail(null);
  }, []);

  const getToken = useCallback(async () => null, []);

  return (
    <AuthBridgeContext.Provider
      value={{
        isLoaded,
        isSignedIn: !!userEmail,
        userId: userEmail,
        userEmail,
        getToken,
        serverAuth: false,
        signInLocal,
        signOut,
      }}
    >
      {children}
    </AuthBridgeContext.Provider>
  );
}

function ClerkBridge({ children }: { children: React.ReactNode }) {
  // clerkModule is a module-level constant, so this branch never changes
  // between renders and the hooks below are stable.
  const clerk = clerkModule!;
  const { isLoaded, isSignedIn, getToken, signOut } = clerk.useAuth();
  const { user } = clerk.useUser();

  const userEmail =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress ??
    null;
  const userId = user?.id ?? null;

  const signInLocal = useCallback(async (_email: string) => {
    // No-op under real auth: the Clerk session is the source of truth.
  }, []);

  const doSignOut = useCallback(async () => {
    clearPendingSignupCredentials();
    await signOut();
  }, [signOut]);

  const tokenGetter = useCallback(async () => {
    try {
      return (await getToken()) ?? null;
    } catch (_) {
      return null;
    }
  }, [getToken]);

  return (
    <AuthBridgeContext.Provider
      value={{
        isLoaded: !!isLoaded,
        isSignedIn: !!isSignedIn,
        userId,
        userEmail,
        getToken: tokenGetter,
        serverAuth: true,
        signInLocal,
        signOut: doSignOut,
      }}
    >
      {children}
    </AuthBridgeContext.Provider>
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  if (clerkAvailable && clerkModule) {
    const ClerkProvider = clerkModule.ClerkProvider;
    return (
      <ClerkProvider
        publishableKey={clerkPublishableKey}
        proxyUrl={clerkProxyUrl}
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        tokenCache={clerkTokenCache as any}
      >
        <ClerkBridge>{children}</ClerkBridge>
      </ClerkProvider>
    );
  }
  return <LocalSessionProvider>{children}</LocalSessionProvider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthBridgeContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
