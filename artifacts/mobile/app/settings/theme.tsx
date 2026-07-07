import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import PageHeader from "@/components/PageHeader";
import { useColors } from "@/hooks/useColors";
import { ThemePref, useTheme } from "@/context/ThemeContext";

interface Option {
  key: ThemePref;
  label: string;
  sub: string;
  icon: string;
}

const OPTIONS: Option[] = [
  { key: "light", label: "Light", sub: "Bright and clean, all day", icon: "sun" },
  { key: "dark", label: "Dark", sub: "Easy on the eyes at night", icon: "moon" },
  { key: "system", label: "System", sub: "Match your phone automatically", icon: "smartphone" },
];

export default function ThemeScreen() {
  const c = useColors();
  const { pref, setPref } = useTheme();

  function choose(next: ThemePref) {
    if (next === pref) return;
    Haptics.selectionAsync();
    setPref(next);
  }

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <PageHeader title="Theme" subtitle="Choose how DuoDate looks" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          {OPTIONS.map((o, i) => {
            const selected = pref === o.key;
            return (
              <View key={o.key}>
                {i > 0 && <View style={[styles.divider, { backgroundColor: c.border }]} />}
                <TouchableOpacity
                  style={styles.row}
                  activeOpacity={0.7}
                  onPress={() => choose(o.key)}
                >
                  <View style={[styles.icon, { backgroundColor: c.primary + "20" }]}>
                    <Feather name={o.icon as any} size={16} color={c.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: c.text }]}>{o.label}</Text>
                    <Text style={[styles.sub, { color: c.mutedForeground }]}>{o.sub}</Text>
                  </View>
                  <View
                    style={[
                      styles.radio,
                      { borderColor: selected ? c.primary : c.border },
                      selected && { borderColor: c.primary },
                    ]}
                  >
                    {selected && <View style={[styles.radioDot, { backgroundColor: c.primary }]} />}
                  </View>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
        <Text style={[styles.note, { color: c.mutedForeground }]}>
          System follows your phone's appearance setting and switches automatically between light and
          dark.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 60, gap: 14 },
  card: { borderRadius: 20, paddingHorizontal: 16, borderWidth: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 16 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  divider: { height: StyleSheet.hairlineWidth },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  note: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18, paddingHorizontal: 4 },
});
