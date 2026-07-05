import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import PageHeader from "@/components/PageHeader";

const FAINT = "rgba(0,0,0,0.35)";

interface SettingRow {
  icon: string;
  label: string;
  sub: string;
  color: string;
  route: string;
}

const SETTINGS_ROWS: SettingRow[] = [
  { icon: "edit-2", label: "Edit Profile", sub: "Update names, interests & vibe", color: "#4C29B3", route: "/settings/edit-profile" },
  { icon: "eye", label: "Preview Profile", sub: "See how visitors view your profile", color: "#4C29B3", route: "/couple/me" },
  { icon: "activity", label: "Activity", sub: "Liked & saved posts, bucket list & passport", color: "#4C29B3", route: "/activity" },
  { icon: "eye", label: "Visibility", sub: "Travel mode, discovery display & matching", color: "#248B3E", route: "/settings/visibility" },
  { icon: "bell", label: "Notifications", sub: "Alerts, reminders & updates", color: "#B3622E", route: "/settings/notifications" },
  { icon: "calendar", label: "My Bookings", sub: "View your experience bookings", color: "#34659E", route: "/bookings" },
  { icon: "help-circle", label: "Help & Support", sub: "FAQ, contact us & feedback", color: "#B32922", route: "/help" },
  { icon: "shield", label: "Privacy & Safety", sub: "Block list, data & visibility", color: "#248B3E", route: "/legal/safety" },
];

export default function SettingsScreen() {
  const router = useRouter();

  function go(route: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(route as any);
  }

  return (
    <View style={s.container}>
      <PageHeader title="Settings" subtitle="Manage your account & preferences" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.card}>
          {SETTINGS_ROWS.map((row, i) => (
            <React.Fragment key={row.label}>
              {i > 0 && <View style={s.divider} />}
              <TouchableOpacity style={s.row} onPress={() => go(row.route)} activeOpacity={0.7}>
                <View style={s.icon}>
                  <Feather name={row.icon as any} size={15} color={row.color} />
                </View>
                <View style={s.text}>
                  <Text style={s.label}>{row.label}</Text>
                  <Text style={s.sub}>{row.sub}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={FAINT} />
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  content: { padding: 16, paddingBottom: 60 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#000000",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#000000",
  },
  text: { flex: 1, gap: 2 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#000000" },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)" },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(76,41,179,0.34)" },
});
