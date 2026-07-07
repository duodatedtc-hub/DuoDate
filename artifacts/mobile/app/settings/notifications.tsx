import { themed } from "@/constants/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import PageHeader from "@/components/PageHeader";

const STORAGE_KEY = "@duodate:notifPrefs";

interface Pref {
  key: string;
  label: string;
  sub: string;
  icon: string;
  color: string;
}

const PREFS: Pref[] = [
  { key: "matches", label: "New Matches", sub: "When a couple likes you back", icon: "heart", color: "#4C29B3" },
  { key: "messages", label: "Messages", sub: "New messages from your matches", icon: "message-circle", color: "#34659E" },
  { key: "bookings", label: "Experience Reminders", sub: "Upcoming bookings & confirmations", icon: "calendar", color: "#B3622E" },
  { key: "circles", label: "Circle Activity", sub: "Updates from couples in your circles", icon: "users", color: "#248B3E" },
  { key: "challenges", label: "Weekly Challenges", sub: "New challenges & completions", icon: "flag", color: "#4C29B3" },
  { key: "duoconnect", label: "Duo Connect", sub: "New private questions for your account", icon: "heart", color: "#4C29B3" },
  { key: "nearby", label: "Nearby Activity", sub: "What duos around you are up to", icon: "map-pin", color: "#E85D9E" },
  { key: "weekend", label: "Weekend Availability", sub: "Duos free the same weekend as you", icon: "calendar", color: "#248B3E" },
  { key: "recommendations", label: "Local Recommendations", sub: "New spots shared near you", icon: "star", color: "#B3622E" },
  { key: "digest", label: "Weekly Digest", sub: "New couples & experiences near you", icon: "mail", color: "#B39600" },
  { key: "promos", label: "Promotions & Tips", sub: "Offers, news and product updates", icon: "tag", color: "#B32922" },
];

const DEFAULTS: Record<string, boolean> = {
  matches: true, messages: true, bookings: true, circles: true,
  challenges: true, nearby: true, weekend: true, recommendations: true,
  duoconnect: true, digest: true, promos: false,
};

export default function NotificationsScreen() {
  const [prefs, setPrefs] = useState<Record<string, boolean>>(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((str) => {
      if (!str) return;
      try {
        setPrefs({ ...DEFAULTS, ...JSON.parse(str) });
      } catch {
        // corrupted prefs — keep defaults
      }
    });
  }, []);

  function toggle(key: string) {
    Haptics.selectionAsync();
    setPrefs((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }

  return (
    <View style={s.container}>
      <PageHeader title="Notifications" subtitle="Choose what you hear about" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.card}>
          {PREFS.map((p, i) => (
            <View key={p.key}>
              {i > 0 && <View style={s.divider} />}
              <View style={s.row}>
                <View style={[s.icon, { backgroundColor: p.color + "20" }]}>
                  <Feather name={p.icon as any} size={16} color={p.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>{p.label}</Text>
                  <Text style={s.sub}>{p.sub}</Text>
                </View>
                <Switch
                  value={prefs[p.key]}
                  onValueChange={() => toggle(p.key)}
                  trackColor={{ false: "rgba(76,41,179,0.22)", true: "#4C29B3" }}
                  thumbColor="#fff"
                  ios_backgroundColor="rgba(76,41,179,0.22)"
                />
              </View>
            </View>
          ))}
        </View>
        <Text style={s.note}>
          You can also manage system-level notification permissions in your device settings.
        </Text>
      </ScrollView>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  content: { padding: 16, paddingBottom: 60, gap: 14 },
  card: { backgroundColor: c.card, borderRadius: 20, paddingHorizontal: 16, borderWidth: 1, borderColor: c.border},
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(76,41,179,0.34)" },
  note: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 18, paddingHorizontal: 4 },
}));
