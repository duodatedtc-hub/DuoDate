import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Feather, Ionicons } from "@expo/vector-icons";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setBaseUrl } from "@workspace/api-client-react";
import { Stack, usePathname, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import AppLoadingScreen from "@/components/AppLoadingScreen";
import UpgradePrompt from "@/components/UpgradePrompt";
import InvitePrompt from "@/components/InvitePrompt";
import ProfileReminder from "@/components/ProfileReminder";
import AccountChatButton from "@/components/AccountChatButton";
import BadgeDetailModal from "@/components/BadgeDetailModal";
import FounderCelebration from "@/components/FounderCelebration";
import { AppProvider, useApp } from "@/context/AppContext";
import { ShareProvider } from "@/context/ShareContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { initializeRevenueCat, SubscriptionProvider } from "@/lib/revenuecat";

SplashScreen.preventAutoHideAsync();

// Point the generated API client at the remote API server.
const apiDomain = process.env.EXPO_PUBLIC_DOMAIN;
if (apiDomain) {
  setBaseUrl(`https://${apiDomain}`);
}

const queryClient = new QueryClient();

function RootLayoutNav() {
  const {
    profile,
    isLoading,
    upgradePrompt,
    dismissUpgrade,
    pendingBadge,
    dismissBadgePrompt,
    earnedBadges,
    pendingFounder,
    founderCount,
    dismissFounderCelebration,
  } = useApp();
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const segments = useSegments();
  // Never surface a badge celebration mid-onboarding — only once inside the app.
  const showBadge = !!pendingBadge && !pathname.startsWith("/onboarding");
  // Same rule for the Founder celebration: only after landing in the app.
  const showFounder = pendingFounder && !pathname.startsWith("/onboarding");

  useEffect(() => {
    if (!authLoaded) return;
    const inAuthGroup = segments[0] === "(auth)";
    const isPublicLegalPage = segments[0] === "legal";

    if (!isSignedIn) {
      if (!inAuthGroup && !isPublicLegalPage) router.replace("/(auth)/sign-in");
      return;
    }
    // Profile hydration matters only to a signed-in account. A signed-out
    // visitor should not wait for device data before seeing the sign-in form.
    if (isLoading) return;
    // Signed in but no couple profile yet → onboarding.
    if (!profile) {
      if (pathname !== "/onboarding" && !isPublicLegalPage) router.replace("/onboarding");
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
        <Stack.Screen name="creator-hub" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/feed" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/marketplace" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/matching" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/deals" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/analytics" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="business/community" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="help" options={{ headerShown: false }} />
        <Stack.Screen name="moderation" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="premium" options={{ headerShown: false }} />
        <Stack.Screen name="profile-views" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="legal/[slug]" options={{ headerShown: false }} />
        <Stack.Screen name="settings/index" options={{ headerShown: false }} />
        <Stack.Screen name="settings/edit-profile" options={{ headerShown: false }} />
        <Stack.Screen name="settings/visibility" options={{ headerShown: false }} />
        <Stack.Screen name="settings/upgrade-to-group" options={{ headerShown: false }} />
        <Stack.Screen name="settings/notifications" options={{ headerShown: false }} />
        <Stack.Screen name="settings/theme" options={{ headerShown: false }} />
        <Stack.Screen name="settings/plans" options={{ headerShown: false }} />
        <Stack.Screen name="settings/badges" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="house-chat" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="duo-connect/index" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="duo-connect/send" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="duo-connect/history" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="activity" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="bucket-list" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="passport" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="challenges" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="calendar" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="nearby" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="weekend" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="circles" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="community/index" options={{ headerShown: false, presentation: "card" }} />
        <Stack.Screen name="community/[id]" options={{ headerShown: false, presentation: "card" }} />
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

      <FounderCelebration
        visible={showFounder}
        founderNumber={founderCount}
        onContinue={dismissFounderCelebration}
      />

      <ProfileReminder />

      <InvitePrompt />

      {isSignedIn && profile ? <AccountChatButton /> : null}
    </>
  );
}

// Remount the whole navigation tree when the color scheme changes. Most screens
// build their StyleSheets at module level via themed() and don't subscribe to
// the theme context, so a keyed remount is what repaints them against the new
// palette. Theme changes are rare, so the reset-to-root cost is acceptable.
function KeyedNav() {
  const { scheme } = useTheme();
  return <RootLayoutNav key={scheme} />;
}

// Configure the RevenueCat SDK once at module load, before anything renders.
// Failures (e.g. missing keys in an unconfigured environment) are non-fatal:
// the app still runs, purchases just won't be available.
try {
  initializeRevenueCat();
} catch (err) {
  console.warn("[RevenueCat] initialization failed", err);
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    // Load the icon glyph fonts up front. In Expo Go these fonts are not
    // guaranteed to be ready on first render, which shows icons as blank
    // spaces; waiting on them here fixes that on both iOS and Android. Every
    // icon family used anywhere in the app must be listed or its glyphs render
    // blank.
    ...Feather.font,
    ...Ionicons.font,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return <AppLoadingScreen />;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <ThemeProvider>
          <AuthProvider>
            <QueryClientProvider client={queryClient}>
              <SubscriptionProvider>
                <AppProvider>
                <ShareProvider>
                  <GestureHandlerRootView style={{ flex: 1 }}>
                    <KeyedNav />
                  </GestureHandlerRootView>
                </ShareProvider>
                </AppProvider>
              </SubscriptionProvider>
            </QueryClientProvider>
          </AuthProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
