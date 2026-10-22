import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { activeColors } from "@/constants/theme";

/** Visible while fonts or the account session are resolving. */
export default function AppLoadingScreen() {
  const colors = activeColors();
  return (
    <View
      testID="app-startup-loading"
      style={[styles.container, { backgroundColor: colors.card }]}
      accessibilityRole="progressbar"
      accessibilityLabel="Opening DuoDate"
    >
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[styles.label, { color: colors.text }]}>Opening DuoDate…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  label: { fontSize: 16 },
});
