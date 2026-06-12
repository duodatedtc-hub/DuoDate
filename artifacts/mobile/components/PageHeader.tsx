import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 52 : insets.top;

  return (
    <LinearGradient
      colors={["#F1EAFF", "#F6F0FF", "#FFFFFF"]}
      style={[h.header, { paddingTop: topPad + 8 }]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
    >
      <TouchableOpacity style={h.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
        <Feather name="arrow-left" size={20} color="#15101F" />
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Text style={h.title} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={h.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
    </LinearGradient>
  );
}

const h = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(0,0,0,0.04)",
    borderWidth: 1.5,
    borderColor: "rgba(108,59,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#15101F" },
  subtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", marginTop: 1 },
});
