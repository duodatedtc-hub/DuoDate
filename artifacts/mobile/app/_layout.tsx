import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, usePathname, useRouter } from "expo-router";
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

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { profile, isLoading, upgradePrompt, dismissUpgrade, pendingBadge, dismissBadgePrompt, earnedBadges } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  // Never surface a badge celebration mid-onboarding — only once inside the app.
  const showBadge = !!pendingBadge && !pathname.startsWith("/onboarding");

  useEffect(() => {
    if (!isLoading && !profile) {
      router.replace("/onboarding");
    }
  }, [isLoading, profile]);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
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
        <Stack.Screen name="help" options={{ headerShown: false }} />
        <Stack.Screen name="premium" options={{ headerShown: false }} />
        <Stack.Screen name="legal/[slug]" options={{ headerShown: false }} />
        <Stack.Screen name="settings/edit-profile" options={{ headerShown: false }} />
        <Stack.Screen name="settings/notifications" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ headerShown: false, presentation: "card" }} />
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
        <QueryClientProvider client={queryClient}>
          <AppProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
              <KeyboardProvider>
                <RootLayoutNav />
              </KeyboardProvider>
            </GestureHandlerRootView>
          </AppProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
