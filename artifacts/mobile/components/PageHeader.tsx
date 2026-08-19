import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function PageHeader({
  title,
  subtitle,
  showBack = true,
  fallbackRoute = "/(tabs)/profile",
}: {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  fallbackRoute?: string;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 52 : insets.top;
  function leavePage() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(fallbackRoute as any);
    }
  }

  return (
    <View style={[h.header, { paddingTop: topPad + 8 }]}>
      {showBack ? (
        <TouchableOpacity style={h.backBtn} onPress={leavePage} activeOpacity={0.7}>
          <Feather name="arrow-left" size={20} color={activeColors().text} />
        </TouchableOpacity>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={h.title} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={h.subtitle} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const h = themed((c) => StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.3 },
  subtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
}));
