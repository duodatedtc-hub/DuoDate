import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Safe loader for @clerk/expo.
 *
 * On Android inside Expo Go the Clerk SDK's native-module lookup throws at
 * import time and blank-screens the app (it needs a development build), so we
 * never even require the module there. Everywhere else (web, iOS Expo Go,
 * dev/production builds) Clerk loads normally. When unavailable, the app
 * degrades to a local (device-only) session so it stays usable.
 */

type ClerkModule = typeof import("@clerk/expo");

const isExpoGo = Constants.executionEnvironment === "storeClient";

let mod: ClerkModule | null = null;
let cache: unknown = null;

if (!(Platform.OS === "android" && isExpoGo)) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require("@clerk/expo") as ClerkModule;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cache = (require("@clerk/expo/token-cache") as { tokenCache: unknown }).tokenCache;
  } catch (_) {
    mod = null;
    cache = null;
  }
}

export const clerkModule = mod;
export const clerkTokenCache = cache;
/** True when Clerk (real server auth) is usable in this runtime. */
export const clerkAvailable =
  !!mod && !!process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
export const clerkPublishableKey =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
export const clerkProxyUrl = process.env.EXPO_PUBLIC_CLERK_PROXY_URL || undefined;
