import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { BusinessLockedScreen } from "@/components/BusinessGate";
import { BIZ } from "@/utils/businessUi";

export default function AnalyticsScreen() {
  const c = BIZ;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { businessAnalytics: a, isPremium, upgradeToPremium, isVerifiedBusiness } = useApp();

  const headline: { key: string; label: string; value: number; icon: any; tint: string }[] = [
    { key: "views", label: "Profile views", value: a.profileViews, icon: "eye", tint: c.primary },
    { key: "engagement", label: "Post engagement", value: a.postEngagement, icon: "heart", tint: c.accent },
    { key: "matches", label: "Business matches", value: a.matches, icon: "zap", tint: c.blue },
    { key: "connections", label: "Connections", value: a.connections, icon: "users", tint: c.green },
  ];

  const breakdown: { key: string; label: string; value: number; icon: any }[] = [
    { key: "posts", label: "Posts published", value: a.posts, icon: "edit-3" },
    { key: "requests", label: "Connection requests", value: a.connectionRequests, icon: "user-plus" },
    { key: "leads", label: "Leads generated", value: a.leads, icon: "trending-up" },
    { key: "dealClaims", label: "Deal claims", value: a.dealClaims, icon: "tag" },
    { key: "collabInterest", label: "Collab interest", value: a.collabInterest, icon: "git-merge" },
  ];

  const maxEngagement = Math.max(a.postEngagement, 1);
  const funnel: { label: string; value: number }[] = [
    { label: "Profile views", value: a.profileViews },
    { label: "Engagement", value: a.postEngagement },
    { label: "Leads", value: a.leads },
    { label: "Connections", value: a.connections },
  ];
  const maxFunnel = Math.max(...funnel.map((f) => f.value), 1);

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  if (!isPremium) {
    return (
      <BusinessLockedScreen
        icon="bar-chart-2"
        title="Business Analytics"
        subtitle="Your performance at a glance"
        message="Business Analytics is a Premium feature. Upgrade to unlock performance insights for your business."
        ctaLabel="Upgrade to Premium"
        onCta={upgradeToPremium}
        onBack={() => router.back()}
      />
    );
  }

  if (!isVerifiedBusiness) {
    return (
      <BusinessLockedScreen
        icon="shield"
        title="Business Analytics"
        subtitle="Your performance at a glance"
        message="Analytics are available for verified business accounts. Verify your business in the Business Hub to track profile views, engagement and leads."
        ctaLabel="Go to Business Hub"
        onCta={() => router.push("/business-hub" as any)}
        onBack={() => router.back()}
      />
    );
  }

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#000000" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Business Analytics</Text>
          <Text style={s.headerSub} numberOfLines={1}>Your performance at a glance</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: insets.bottom + 40, gap: 18 }} showsVerticalScrollIndicator={false}>
        {/* Headline metrics */}
        <View style={s.metricGrid}>
          {headline.map((m) => (
            <View key={m.key} style={[s.metricCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={[s.metricIcon, { backgroundColor: m.tint + "16" }]}>
                <Feather name={m.icon} size={18} color={m.tint} />
              </View>
              <Text style={[s.metricValue, { color: c.foreground }]}>{m.value.toLocaleString()}</Text>
              <Text style={[s.metricLabel, { color: c.mutedForeground }]}>{m.label}</Text>
            </View>
          ))}
        </View>

        {/* Funnel */}
        <View style={[s.panel, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[s.panelTitle, { color: c.foreground }]}>Engagement funnel</Text>
          <View style={{ gap: 14, marginTop: 4 }}>
            {funnel.map((f, i) => {
              const pct = Math.round((f.value / maxFunnel) * 100);
              const tint = [c.primary, c.accent, c.blue, c.green][i % 4];
              return (
                <View key={f.label} style={{ gap: 6 }}>
                  <View style={s.barLabelRow}>
                    <Text style={[s.barLabel, { color: c.foreground }]}>{f.label}</Text>
                    <Text style={[s.barValue, { color: c.mutedForeground }]}>{f.value.toLocaleString()}</Text>
                  </View>
                  <View style={[s.barTrack, { backgroundColor: c.muted }]}>
                    <View style={[s.barFill, { width: `${Math.max(pct, 4)}%`, backgroundColor: tint }]} />
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Breakdown */}
        <View style={[s.panel, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[s.panelTitle, { color: c.foreground }]}>Activity breakdown</Text>
          <View style={{ marginTop: 4 }}>
            {breakdown.map((b, i) => (
              <View key={b.key} style={[s.rowItem, i < breakdown.length - 1 && { borderBottomColor: c.border, borderBottomWidth: 1 }]}>
                <View style={[s.rowIcon, { backgroundColor: c.muted }]}>
                  <Feather name={b.icon} size={15} color={c.primary} />
                </View>
                <Text style={[s.rowLabel, { color: c.foreground }]}>{b.label}</Text>
                <Text style={[s.rowValue, { color: c.foreground }]}>{b.value.toLocaleString()}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={[s.footNote, { color: c.mutedForeground }]}>
          Figures update as you post, match and run deals across the Business Hub.
        </Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 14,
    backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.07)",
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: "#F4F4F7",
    borderWidth: 1, borderColor: "rgba(0,0,0,0.07)", alignItems: "center", justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.55)", marginTop: 1 },

  metricGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metricCard: {
    width: "47.5%", flexGrow: 1, borderRadius: 18, borderWidth: 1, padding: 16, gap: 8,
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  metricIcon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  metricValue: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.6, marginTop: 2 },
  metricLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },

  panel: {
    borderRadius: 20, borderWidth: 1, padding: 18,
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  panelTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  barLabelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  barLabel: { fontSize: 13.5, fontFamily: "Inter_500Medium" },
  barValue: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  barTrack: { height: 10, borderRadius: 6, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 6 },

  rowItem: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13 },
  rowIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  rowValue: { fontSize: 15, fontFamily: "Inter_700Bold" },

  footNote: { fontSize: 12.5, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 18, paddingHorizontal: 16 },
});
