import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function BusinessAnalyticsScreen() {
  const colors = useColors();
  const c = {
    ...colors,
    background: "#FFFFFF",
    card: "#FFFFFF",
    foreground: "#15101F",
    mutedForeground: "rgba(21,16,31,0.55)",
    muted: "#F4F4F7",
    border: "rgba(0,0,0,0.07)",
    primary: "#6C3BFF",
  };
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, businessPosts, likedBusinessPosts, businessComments, getBusinessAnalytics } = useApp();

  const analytics = useMemo(() => getBusinessAnalytics(), [getBusinessAnalytics]);

  const myPosts = useMemo(
    () =>
      businessPosts
        .filter((p) => p.businessId === "me")
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [businessPosts],
  );

  const ACCENT = { purple: "#6C3BFF", blue: "#4A90E2", orange: "#FF8C42", green: "#2BB673" };

  const metricTiles: { icon: keyof typeof Feather.glyphMap; label: string; value: number; color: string }[] = [
    { icon: "users", label: "Connection requests", value: analytics.connectionRequests, color: ACCENT.blue },
    { icon: "user-check", label: "Connected", value: analytics.connected, color: ACCENT.green },
    { icon: "target", label: "Leads", value: analytics.leads, color: ACCENT.orange },
    { icon: "edit-3", label: "Posts", value: analytics.posts, color: ACCENT.purple },
    { icon: "tag", label: "Active deals", value: analytics.deals, color: ACCENT.orange },
    { icon: "heart", label: "Post engagement", value: analytics.postEngagement, color: ACCENT.purple },
  ];

  const businessName = profile?.business?.name || profile?.accountName || "Your Business";

  function openMessage(coupleId: string) {
    Haptics.selectionAsync();
    router.push(`/chat/${coupleId}` as any);
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#000000" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Analytics</Text>
          <Text style={s.headerSub} numberOfLines={1}>How {businessName} is performing</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Headline card ────────────────────────────────────────── */}
        <View style={s.heroWrap}>
          <LinearGradient
            colors={["#211A36", "#14101D"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.hero}
          >
            <View style={s.heroGlow} pointerEvents="none" />
            <View style={s.heroGlow2} pointerEvents="none" />
            <View style={s.heroTopRow}>
              <View style={s.heroBadge}>
                <Feather name="bar-chart-2" size={12} color="#C9B6FF" />
                <Text style={s.heroBadgeText}>PROFILE VIEWS</Text>
              </View>
            </View>
            <Text style={s.heroValue}>{analytics.profileViews.toLocaleString()}</Text>
            <Text style={s.heroSub}>People who viewed your business profile across DuoDate.</Text>
          </LinearGradient>
        </View>

        {/* ── Metric grid ──────────────────────────────────────────── */}
        <View style={s.metricsWrap}>
          <Text style={[s.metricsTitle, { color: c.foreground }]}>Overview</Text>
          <View style={s.metricsGrid}>
            {metricTiles.map((m) => (
              <View key={m.label} style={[s.metricTile, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={s.metricTopRow}>
                  <View style={[s.metricIcon, { backgroundColor: m.color + "14" }]}>
                    <Feather name={m.icon} size={16} color={m.color} />
                  </View>
                  <View style={[s.metricAccentBar, { backgroundColor: m.color + "22" }]} />
                </View>
                <Text style={[s.metricValue, { color: c.foreground }]}>{m.value.toLocaleString()}</Text>
                <Text style={[s.metricLabel, { color: c.mutedForeground }]}>{m.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Per-post performance ─────────────────────────────────── */}
        <View style={s.sectionHeaderRow}>
          <View style={s.sectionHeadLeft}>
            <View style={[s.sectionIcon, { backgroundColor: c.primary + "12" }]}>
              <Feather name="trending-up" size={15} color={c.primary} />
            </View>
            <Text style={[s.sectionHeader, { color: c.foreground }]}>Your posts performance</Text>
          </View>
          {myPosts.length > 0 ? (
            <Text style={[s.sectionCount, { color: c.mutedForeground }]}>{myPosts.length}</Text>
          ) : null}
        </View>

        {myPosts.length > 0 ? (
          <View style={s.postsList}>
            {myPosts.map((p) => {
              const likes = p.likes + (likedBusinessPosts.includes(p.id) ? 1 : 0);
              const comments = p.comments + (businessComments[p.id]?.length ?? 0);
              const shares = p.shares ?? 0;
              return (
                <View key={p.id} style={[s.postCard, { backgroundColor: c.card, borderColor: c.border }]}>
                  <Text style={[s.postTitle, { color: c.foreground }]} numberOfLines={1}>{p.title}</Text>
                  <Text style={[s.postBody, { color: c.mutedForeground }]} numberOfLines={2}>{p.body}</Text>
                  <View style={[s.statRow, { borderTopColor: c.border }]}>
                    <View style={s.statItem}>
                      <Feather name="heart" size={14} color={c.mutedForeground} />
                      <Text style={[s.statText, { color: c.foreground }]}>{likes}</Text>
                    </View>
                    <View style={s.statItem}>
                      <Feather name="message-circle" size={14} color={c.mutedForeground} />
                      <Text style={[s.statText, { color: c.foreground }]}>{comments}</Text>
                    </View>
                    <View style={s.statItem}>
                      <Feather name="share-2" size={14} color={c.mutedForeground} />
                      <Text style={[s.statText, { color: c.foreground }]}>{shares}</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={s.emptyWrap}>
            <View style={[s.emptyIcon, { backgroundColor: c.primary + "12" }]}>
              <Feather name="edit-3" size={22} color={c.primary} />
            </View>
            <Text style={[s.emptyTitle, { color: c.foreground }]}>No posts yet</Text>
            <Text style={[s.emptyText, { color: c.mutedForeground }]}>
              Share an update, offer or collaboration in the Business Feed to start tracking how your posts perform.
            </Text>
            <TouchableOpacity
              style={[s.emptyBtn, { backgroundColor: c.primary }]}
              activeOpacity={0.9}
              onPress={() => { Haptics.selectionAsync(); router.push("/business/feed" as any); }}
            >
              <Feather name="arrow-right" size={16} color="#fff" />
              <Text style={s.emptyBtnText}>Go to Business Feed</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.07)",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F4F4F7",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.07)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.55)", marginTop: 1 },

  heroWrap: { paddingHorizontal: 20, paddingTop: 16 },
  hero: {
    borderRadius: 24,
    padding: 22,
    overflow: "hidden",
    shadowColor: "#15101F",
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  heroGlow: {
    position: "absolute",
    top: -60,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(124,77,255,0.16)",
  },
  heroGlow2: {
    position: "absolute",
    bottom: -70,
    left: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(74,144,226,0.10)",
  },
  heroTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  heroBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.88)", letterSpacing: 1.2 },
  heroValue: { fontSize: 44, fontFamily: "Inter_700Bold", color: "#FFFFFF", letterSpacing: -1 },
  heroSub: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.66)", lineHeight: 20, marginTop: 9 },

  metricsWrap: { paddingHorizontal: 20, paddingTop: 22 },
  metricsTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2, marginBottom: 12 },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metricTile: {
    flexBasis: "47%", flexGrow: 1, borderRadius: 16, borderWidth: 1, padding: 14, gap: 8,
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 2,
  },
  metricTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  metricIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  metricAccentBar: { width: 26, height: 4, borderRadius: 2 },
  metricValue: { fontSize: 22, fontFamily: "Inter_600SemiBold", letterSpacing: -0.5 },
  metricLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },

  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 12,
  },
  sectionHeadLeft: { flexDirection: "row", alignItems: "center", gap: 9 },
  sectionIcon: { width: 28, height: 28, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  sectionHeader: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  sectionCount: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  postsList: { paddingHorizontal: 20, gap: 12 },
  postCard: {
    borderRadius: 20, borderWidth: 1, padding: 18, gap: 8,
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  postTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  postBody: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  statRow: { flexDirection: "row", alignItems: "center", gap: 24, borderTopWidth: 1, paddingTop: 14, marginTop: 4 },
  statItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  statText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  emptyWrap: { alignItems: "center", paddingHorizontal: 40, paddingTop: 24, gap: 10 },
  emptyIcon: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, textAlign: "center" },
  emptyBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 18, paddingVertical: 13, borderRadius: 14, marginTop: 8,
  },
  emptyBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
