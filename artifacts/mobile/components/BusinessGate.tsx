import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BIZ } from "@/utils/businessUi";

const c = BIZ;

export function BusinessLockedScreen({
  icon = "lock",
  title,
  subtitle,
  message,
  ctaLabel,
  onCta,
  onBack,
}: {
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  subtitle: string;
  message: string;
  ctaLabel: string;
  onCta: () => void;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 52 : insets.top;
  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={onBack} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color={activeColors().text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>{title}</Text>
          <Text style={s.headerSub} numberOfLines={1}>{subtitle}</Text>
        </View>
      </View>

      <View style={s.body}>
        <View style={[s.badge, { backgroundColor: c.primary }]}>
          <Feather name={icon} size={28} color="#fff" />
        </View>
        <Text style={[s.lockTitle, { color: c.foreground }]}>{title}</Text>
        <Text style={[s.lockMsg, { color: c.mutedForeground }]}>{message}</Text>
        <TouchableOpacity
          style={[s.cta, { backgroundColor: c.primary }]}
          activeOpacity={0.9}
          onPress={() => {
            Haptics.selectionAsync();
            onCta();
          }}
        >
          <Text style={s.ctaText}>{ctaLabel}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 14,
    backgroundColor: c.card, borderBottomWidth: 1, borderBottomColor: c.border,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: "#F4F4F7",
    borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.55)", marginTop: 1 },

  body: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 36, gap: 14 },
  badge: {
    width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  lockTitle: { fontSize: 21, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3, textAlign: "center" },
  lockMsg: { fontSize: 14.5, fontFamily: "Inter_400Regular", lineHeight: 21, textAlign: "center" },
  cta: { marginTop: 10, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 14, minWidth: 220, alignItems: "center" },
  ctaText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));
