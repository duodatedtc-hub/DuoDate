import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useRouter, useSegments, usePathname } from "expo-router";
import React from "react";
import { Platform, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";


// Routes that already render their own bottom-right corner FAB (compose button
// at bottom: insets.bottom + 24). On these we lift the account-chat button so
// the two never overlap; everywhere else it hugs the corner.
const CORNER_FAB_ROUTES = [
  "/business/feed",
  "/recommendations",
  "/bucket-list",
  "/community",
];

/**
 * Floating account-chat launcher. Hovers on the bottom-right of every in-app
 * page and opens the shared-account ("house") chat. Hidden on auth/onboarding,
 * on the house-chat screen itself, and over the 1:1 chat composer (its send bar
 * occupies the same corner).
 */
export default function AccountChatButton() {
  const router = useRouter();
  const segments = useSegments();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const onTabs = segments[0] === "(tabs)";
  const hidden =
    segments[0] === "(auth)" ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/house-chat") ||
    pathname.startsWith("/chat/");

  if (hidden) return null;

  // Clear the bottom tab bar on tab screens; hug the corner elsewhere. When a
  // screen has its own corner FAB, stack above it so both stay tappable.
  const hasLocalFab = CORNER_FAB_ROUTES.some((r) => pathname.startsWith(r));
  const base = onTabs ? insets.bottom + 66 : insets.bottom + 24;
  const bottom = hasLocalFab ? base + 70 : base;

  return (
    <TouchableOpacity
      style={[styles.fab, { bottom }]}
      onPress={() => router.push("/house-chat" as any)}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Open account chat"
    >
      <Feather name="message-circle" size={26} color="#FFFFFF" />
    </TouchableOpacity>
  );
}

const styles = themed((c) => StyleSheet.create({
  fab: {
    position: "absolute",
    right: 18,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: activeColors().primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.border,
    zIndex: 50,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
}));
