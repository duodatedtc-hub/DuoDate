import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { ClerkLoaded, ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setBaseUrl } from "@workspace/api-client-react";
import { Stack, usePathname, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import UpgradePrompt from "@/components/UpgradePrompt";
import BadgeDetailModal from "@/components/BadgeDetailModal";
import { AppProvider, useApp } from "@/context/AppContext";

SplashScreen.preventAutoHideAsync();

// Point the generated API client at the remote API server.
const apiDomain = process.env.EXPO_PUBLIC_DOMAIN;
if (apiDomain) {
  setBaseUrl(`https://${apiDomain}`);
}

const clerkPublishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
const clerkProxyUrl = process.env.EXPO_PUBLIC_CLERK_PROXY_URL || undefined;

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { profile, isLoading, upgradePrompt, dismissUpgrade, pendingBadge, dismissBadgePrompt, earnedBadges } = useApp();
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const segments = useSegments();
  // Never surface a badge celebration mid-onboarding — only once inside the app.
  const showBadge = !!pendingBadge && !pathname.startsWith("/onboarding");

  useEffect(() => {
    // Wait for both Clerk and the local/server hydration to settle.
    if (!authLoaded || isLoading) return;
    const inAuthGroup = segments[0] === "(auth)";

    if (!isSignedIn) {
      if (!inAuthGroup) router.replace("/(auth)/sign-in");
      return;
    }
    // Signed in but no couple profile yet → onboarding.
    if (!profile) {
      if (pathname !== "/onboarding") router.replace("/onboarding");
      return;
    }
    // Signed in with a profile but still on an auth screen → into the app.
    if (inAuthGroup) router.replace("/");
  }, [authLoaded, isLoading, isSignedIn, profile, segments, pathname]);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen
          name="chat/[id]"
          options={{ headerShown: false, presentation: "card" }}
        />
        <Stack.Screen
          name="couple/[id]"
          options={{ headerShown: false, presentation: "card" }}
        />
        <Stack.Screen name="circle/[id]" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="bookings" options={{ headerShown: false }} />
        <Stack.Screen name="business-hub" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/feed" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/collaborations" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/matching" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/deals" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/analytics" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="help" options={{ headerShown: false }} />
        <Stack.Screen name="premium" options={{ headerShown: false }} />
        <Stack.Screen name="legal/[slug]" options={{ headerShown: false }} />
        <Stack.Screen name="settings/edit-profile" options={{ headerShown: false }} />
        <Stack.Screen name="settings/notifications" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="house-chat" options={{ headerShown: false, presentation: "card" }} />
      </Stack>

      <UpgradePrompt
        visible={!!upgradePrompt}
        title={upgradePrompt?.title ?? ""}
        message={upgradePrompt?.message ?? ""}
        onUpgrade={() => {
          dismissUpgrade();
          router.push("/premium");
        }}
        onClose={dismissUpgrade}
      />

      <BadgeDetailModal
        badgeId={showBadge ? pendingBadge!.id : null}
        earnedDate={showBadge ? earnedBadges[pendingBadge!.id] ?? null : null}
        onClose={dismissBadgePrompt}
      />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <ClerkProvider
          publishableKey={clerkPublishableKey}
          tokenCache={tokenCache}
          {...(clerkProxyUrl ? { proxyUrl: clerkProxyUrl } : {})}
        >
          <ClerkLoaded>
            <QueryClientProvider client={queryClient}>
              <AppProvider>
                <GestureHandlerRootView style={{ flex: 1 }}>
                  <KeyboardProvider>
                    <RootLayoutNav />
                  </KeyboardProvider>
                </GestureHandlerRootView>
              </AppProvider>
            </QueryClientProvider>
          </ClerkLoaded>
        </ClerkProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
