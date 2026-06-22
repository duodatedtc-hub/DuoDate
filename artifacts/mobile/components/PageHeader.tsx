import { Feather } from "@expo/vector-icons";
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
    <View style={[h.header, { paddingTop: topPad + 8 }]}>
      <TouchableOpacity style={h.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
        <Feather name="arrow-left" size={20} color="#15101F" />
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Text style={h.title} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={h.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const h = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(108,59,255,0.26)",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#E8DFFA",
    borderWidth: 1,
    borderColor: "rgba(108,59,255,0.26)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  subtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", marginTop: 1 },
});
