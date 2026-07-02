import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";

const STORAGE_KEY = "@duodate:discoveryDisplay";

interface Option {
  key: string;
  label: string;
  sub: string;
  icon: string;
  color: string;
  businessOnly?: boolean;
}

const OPTIONS: Option[] = [
  { key: "photo", label: "Display Picture", sub: "Your main couple, duo or group photo", icon: "user", color: "#4C29B3" },
  { key: "business", label: "Business Picture", sub: "Your business logo", icon: "briefcase", color: "#34659E", businessOnly: true },
  { key: "post", label: "Most Recent Post", sub: "Your latest post from the feed", icon: "grid", color: "#B3622E" },
  { key: "story", label: "Live Story", sub: "Your active 24-hour story", icon: "radio", color: "#248B3E" },
];

const DEFAULTS: Record<string, boolean> = {
  photo: true, business: false, post: false, story: false,
};

export default function DiscoveryDisplayScreen() {
  const { profile } = useApp();
  const isBusiness = profile?.accountType === "business";

  const options = useMemo(
    () => OPTIONS.filter((o) => !o.businessOnly || isBusiness),
    [isBusiness],
  );

  const [prefs, setPrefs] = useState<Record<string, boolean>>(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((str) => {
      let loaded = DEFAULTS;
      if (str) {
        try {
          loaded = { ...DEFAULTS, ...JSON.parse(str) };
        } catch {
          // corrupted prefs — fall back to defaults
        }
      }
      // Normalize: guarantee at least one currently-visible option is on so a
      // discovery card is never empty (covers storage drift or account-type
      // changes that hide a previously-selected option).
      const anyVisibleOn = options.some((o) => loaded[o.key]);
      if (!anyVisibleOn) {
        loaded = { ...loaded, photo: true };
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
      }
      setPrefs(loaded);
    });
  }, [options]);

  function toggle(key: string) {
    Haptics.selectionAsync();
    setPrefs((prev) => {
      // Always keep at least one source on so there's something to discover.
      const enabledCount = options.reduce((n, o) => (prev[o.key] ? n + 1 : n), 0);
      if (prev[key] && enabledCount <= 1) return prev;
      const updated = { ...prev, [key]: !prev[key] };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }

  return (
    <View style={s.container}>
      <PageHeader title="Discovery Display" subtitle="Choose what couples see when they find you" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={s.intro}>
          Pick one or more sources to show on your discovery card. Choosing a few
          gives people a richer range of content when they come across you.
        </Text>
        <View style={s.card}>
          {options.map((o, i) => (
            <View key={o.key}>
              {i > 0 && <View style={s.divider} />}
              <View style={s.row}>
                <View style={[s.icon, { backgroundColor: o.color + "20" }]}>
                  <Feather name={o.icon as any} size={16} color={o.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>{o.label}</Text>
                  <Text style={s.sub}>{o.sub}</Text>
                </View>
                <Switch
                  value={!!prefs[o.key]}
                  onValueChange={() => toggle(o.key)}
                  trackColor={{ false: "rgba(76,41,179,0.22)", true: "#4C29B3" }}
                  thumbColor="#fff"
                  ios_backgroundColor="rgba(76,41,179,0.22)"
                />
              </View>
            </View>
          ))}
        </View>
        <Text style={s.note}>
          At least one source stays on so your discovery card is never empty. When
          you pick several, they rotate to show a variety of your content.
        </Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  content: { padding: 16, paddingBottom: 60, gap: 14 },
  intro: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", lineHeight: 19, paddingHorizontal: 4 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 20, paddingHorizontal: 16, borderWidth: 1, borderColor: "#000000"},
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#000000" },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", marginTop: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(76,41,179,0.34)" },
  note: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.35)", lineHeight: 18, paddingHorizontal: 4 },
});
