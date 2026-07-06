import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function PageHeader({
  title,
  subtitle,
  showBack = true,
}: {
  title: string;
  subtitle?: string;
  showBack?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 52 : insets.top;

  return (
    <View style={[h.header, { paddingTop: topPad + 8 }]}>
      {showBack ? (
        <TouchableOpacity style={h.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Feather name="arrow-left" size={20} color="#000000" />
        </TouchableOpacity>
      ) : null}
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
    borderBottomColor: "#000000",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.3 },
  subtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)", marginTop: 1 },
});
