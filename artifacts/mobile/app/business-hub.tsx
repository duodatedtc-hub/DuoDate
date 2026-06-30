import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { BusinessLockedScreen } from "@/components/BusinessGate";
import { BIZ, isImageUri, openWebsite } from "@/utils/businessUi";
import { MOCK_BUSINESSES } from "@/data/businessData";

interface NavItem {
  key: string;
  route: string;
  icon: keyof typeof Feather.glyphMap;
  title: string;
  sub: string;
  color: string;
  badge?: number;
}

export default function BusinessHubScreen() {
  const c = BIZ;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile,
    businessConnections,
    businessAnalytics,
    activeDeals,
    collabOpportunities,
    businessMatches,
    businessPosts,
    isPremium,
    upgradeToPremium,
    isVerifiedBusiness,
    verifyBusiness,
  } = useApp();

  const isBusiness = profile?.accountType === "business";
  const businessName = profile?.business?.name || profile?.accountName || "";
  const showVerifyCta = isBusiness && !isVerifiedBusiness;

  function handleVerify() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    verifyBusiness();
  }

  const pending = Object.values(businessConnections).filter((v) => v === "pending").length;

  const metricTiles: { icon: keyof typeof Feather.glyphMap; label: string; value: number; color: string }[] =
    isBusiness
      ? [
          { icon: "eye", label: "Profile views", value: businessAnalytics.profileViews, color: c.primary },
          { icon: "trending-up", label: "Engagement", value: businessAnalytics.postEngagement, color: c.blue },
          { icon: "zap", label: "Matches", value: businessAnalytics.matches, color: c.orange },
          { icon: "users", label: "Connections", value: businessAnalytics.connections, color: c.green },
        ]
      : [
          { icon: "briefcase", label: "Businesses", value: MOCK_BUSINESSES.length, color: c.primary },
          { icon: "activity", label: "Updates", value: businessPosts.length, color: c.blue },
          { icon: "tag", label: "Live deals", value: activeDeals.length, color: c.orange },
          { icon: "git-merge", label: "Collabs", value: collabOpportunities.length, color: c.green },
        ];

  const navItems: NavItem[] = useMemo(
    () => [
      {
        key: "feed",
        route: "/business/feed",
        icon: "layout",
        title: "Business Feed",
        sub: "Updates, products & polls",
        color: c.primary,
        badge: businessPosts.length,
      },
      {
        key: "marketplace",
        route: "/business/marketplace",
        icon: "git-merge",
        title: "Collaborations",
        sub: "Find partners & projects",
        color: c.blue,
        badge: collabOpportunities.length,
      },
      {
        key: "matching",
        route: "/business/matching",
        icon: "zap",
        title: "Business Matching",
        sub: "Swipe to connect",
        color: c.orange,
        badge: businessMatches.length || undefined,
      },
      {
        key: "deals",
        route: "/business/deals",
        icon: "tag",
        title: "DuoDate Deals",
        sub: "Exclusive duo offers",
        color: c.green,
        badge: activeDeals.length,
      },
      {
        key: "messages",
        route: "/(tabs)/messages",
        icon: "message-circle",
        title: "Messages",
        sub: "Chat with partners",
        color: "#9B59B6",
      },
      {
        key: "analytics",
        route: "/business/analytics",
        icon: "bar-chart-2",
        title: "Analytics",
        sub: "Reach & performance",
        color: "#E2477A",
      },
    ],
    [businessPosts.length, collabOpportunities.length, businessMatches.length, activeDeals.length],
  );

  function go(route: string) {
    Haptics.selectionAsync();
    router.push(route as any);
  }

  function openBusiness(businessId: string) {
    Haptics.selectionAsync();
    const coupleId = MOCK_BUSINESSES.find((b) => b.id === businessId)?.coupleId;
    if (coupleId) router.push(`/couple/${coupleId}` as any);
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  if (!isPremium) {
    return (
      <BusinessLockedScreen
        icon="briefcase"
        title="DuoDate Business Hub"
        subtitle="Your networking platform"
        message="The Business Hub is a Premium feature. Upgrade to discover couple-run brands, collaborate, match and share deals across the community."
        ctaLabel="Upgrade to Premium"
        onCta={upgradeToPremium}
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
          <Text style={s.headerTitle} numberOfLines={1}>DuoDate Business Hub</Text>
          <Text style={s.headerSub} numberOfLines={1}>Your networking platform</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Premium hero ─────────────────────────────────────────── */}
        <View style={s.heroWrap}>
          <LinearGradient
            colors={["#211A36", "#14101D"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.hero}
          >
            <View style={s.heroGlow} pointerEvents="none" />
            <View style={s.heroGlow2} pointerEvents="none" />
            <View style={s.heroGridV} pointerEvents="none" />
            <View style={s.heroGridV2} pointerEvents="none" />
            <View style={s.heroGridH} pointerEvents="none" />

            <View style={s.heroTopRow}>
              <View style={s.heroBadge}>
                <Feather name="award" size={12} color="#C9B6FF" />
                <Text style={s.heroBadgeText}>DUODATE · BUSINESS</Text>
              </View>
              <View style={s.heroLive}>
                <View style={s.heroLiveDot} />
                <Text style={s.heroLiveText}>Live</Text>
              </View>
            </View>

            {isBusiness ? (
              <View style={s.heroBrandRow}>
                <View style={s.heroLogo}>
                  {isImageUri(profile?.business?.logo) ? (
                    <Image source={{ uri: profile?.business?.logo }} style={s.heroLogoImg} />
                  ) : (
                    <Text style={s.heroLogoEmoji}>{profile?.business?.logo || "💼"}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.heroGreeting}>Welcome back</Text>
                  {businessName ? (
                    <Text style={s.heroBrandName} numberOfLines={1}>{businessName}</Text>
                  ) : null}
                </View>
              </View>
            ) : null}
            <Text style={s.heroTitle}>Where couple-run brands and partners grow together.</Text>
            <Text style={s.heroSub}>
              Post, collaborate, match and share offers with a curated community across South London.
            </Text>
          </LinearGradient>
        </View>

        {/* ── Dashboard metrics ────────────────────────────────────── */}
        <View style={s.metricsWrap}>
          <View style={s.metricsHeadRow}>
            <Text style={[s.metricsTitle, { color: c.foreground }]}>
              {isBusiness ? "Your dashboard" : "Community at a glance"}
            </Text>
            {isBusiness && pending > 0 ? (
              <View style={[s.metricsBadge, { backgroundColor: c.primary + "12", borderColor: c.primary + "33" }]}>
                <Feather name="clock" size={11} color={c.primary} />
                <Text style={[s.metricsBadgeText, { color: c.primary }]}>{pending} pending</Text>
              </View>
            ) : null}
          </View>
          <View style={s.metricsGrid}>
            {metricTiles.map((m) => (
              <View key={m.label} style={[s.metricTile, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={s.metricTopRow}>
                  <View style={[s.metricIcon, { backgroundColor: m.color + "14" }]}>
                    <Feather name={m.icon} size={16} color={m.color} />
                  </View>
                  <View style={[s.metricAccentBar, { backgroundColor: m.color + "22" }]} />
                </View>
                <Text style={[s.metricValue, { color: c.foreground }]}>{m.value}</Text>
                <Text style={[s.metricLabel, { color: c.mutedForeground }]}>{m.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Feature nav grid ─────────────────────────────────────── */}
        <View style={s.sectionHeaderRow}>
          <View style={s.sectionHeadLeft}>
            <View style={[s.sectionIcon, { backgroundColor: c.primary + "12" }]}>
              <Feather name="grid" size={14} color={c.primary} />
            </View>
            <Text style={[s.sectionHeader, { color: c.foreground }]}>Explore the hub</Text>
          </View>
        </View>
        <View style={s.navGrid}>
          {navItems.map((n) => (
            <TouchableOpacity
              key={n.key}
              style={[s.navCard, { backgroundColor: c.card, borderColor: c.border }]}
              activeOpacity={0.85}
              onPress={() => go(n.route)}
            >
              <View style={s.navTopRow}>
                <View style={[s.navIcon, { backgroundColor: n.color + "14" }]}>
                  <Feather name={n.icon} size={18} color={n.color} />
                </View>
                {n.badge ? (
                  <View style={[s.navBadge, { backgroundColor: n.color + "16" }]}>
                    <Text style={[s.navBadgeText, { color: n.color }]}>{n.badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[s.navTitle, { color: c.foreground }]}>{n.title}</Text>
              <Text style={[s.navSub, { color: c.mutedForeground }]} numberOfLines={1}>{n.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {!isBusiness ? (
          <View style={s.section}>
            <View style={[s.gateNote, { backgroundColor: c.primary + "0A", borderColor: c.border }]}>
              <Feather name="info" size={16} color={c.primary} />
              <Text style={[s.gateNoteText, { color: c.mutedForeground }]}>
                Browse freely. Posting, collaborating, matching and creating deals need a verified business account.
              </Text>
            </View>
          </View>
        ) : null}

        {showVerifyCta ? (
          <View style={s.section}>
            <View style={[s.verifyCard, { backgroundColor: c.card, borderColor: c.primary + "33" }]}>
              <View style={[s.verifyIcon, { backgroundColor: c.primary + "14" }]}>
                <Feather name="shield" size={20} color={c.primary} />
              </View>
              <Text style={[s.verifyTitle, { color: c.foreground }]}>Verify your business</Text>
              <Text style={[s.verifyText, { color: c.mutedForeground }]}>
                Verification unlocks posting, collaborations, matching, deals and analytics. A one-off £25 verification fee applies.
              </Text>
              <TouchableOpacity
                style={[s.verifyBtn, { backgroundColor: c.primary }]}
                activeOpacity={0.85}
                onPress={handleVerify}
              >
                <Feather name="check-circle" size={15} color="#fff" />
                <Text style={s.verifyBtnText}>Verify now · £25</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* ── Businesses rail ──────────────────────────────────────── */}
        <View style={s.sectionHeaderRow}>
          <View style={s.sectionHeadLeft}>
            <View style={[s.sectionIcon, { backgroundColor: c.blue + "14" }]}>
              <Feather name="briefcase" size={14} color={c.blue} />
            </View>
            <Text style={[s.sectionHeader, { color: c.foreground }]}>Businesses on DuoDate</Text>
          </View>
          <Text style={[s.sectionCount, { color: c.mutedForeground }]}>{MOCK_BUSINESSES.length}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.rail}>
          {MOCK_BUSINESSES.map((biz) => (
            <TouchableOpacity
              key={biz.id}
              style={[s.bizCard, { backgroundColor: c.card, borderColor: c.border }]}
              activeOpacity={0.85}
              onPress={() => openBusiness(biz.id)}
            >
              <LinearGradient
                colors={biz.gradient}
                style={s.bizLogo}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={s.bizLogoEmoji}>{biz.logoEmoji}</Text>
              </LinearGradient>
              <View style={s.bizNameRow}>
                <Text style={[s.bizName, { color: c.foreground }]} numberOfLines={1}>{biz.name}</Text>
                {biz.verified && <Feather name="check-circle" size={14} color={c.verified} />}
              </View>
              <Text style={[s.bizOwners, { color: c.mutedForeground }]} numberOfLines={1}>{biz.owners}</Text>
              <View style={s.bizMetaRow}>
                <Feather name="briefcase" size={11} color={c.mutedForeground} />
                <Text style={[s.bizMeta, { color: c.mutedForeground }]} numberOfLines={1}>{biz.industry}</Text>
              </View>
              <View style={s.bizMetaRow}>
                <Feather name="map-pin" size={11} color={c.mutedForeground} />
                <Text style={[s.bizMeta, { color: c.mutedForeground }]} numberOfLines={1}>{biz.location}</Text>
              </View>
              <View style={s.bizRatingRow}>
                <Feather name="star" size={12} color="#FF9500" />
                <Text style={[s.bizRating, { color: c.foreground }]}>{biz.rating.toFixed(1)}</Text>
                <Text style={[s.bizReviews, { color: c.mutedForeground }]}>({biz.reviews})</Text>
              </View>
              {biz.website ? (
                <TouchableOpacity
                  style={s.bizWebsiteRow}
                  activeOpacity={0.8}
                  onPress={() => { Haptics.selectionAsync(); openWebsite(biz.website); }}
                >
                  <Feather name="globe" size={11} color={c.primary} />
                  <Text style={[s.bizWebsiteText, { color: c.primary }]} numberOfLines={1}>
                    {biz.website.replace(/^https?:\/\//, "")}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </TouchableOpacity>
          ))}
        </ScrollView>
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
    position: "absolute", top: -60, right: -50, width: 200, height: 200,
    borderRadius: 100, backgroundColor: "rgba(124,77,255,0.16)",
  },
  heroGlow2: {
    position: "absolute", bottom: -70, left: -40, width: 170, height: 170,
    borderRadius: 85, backgroundColor: "rgba(74,144,226,0.10)",
  },
  heroBadge: {
    flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start",
    paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)",
  },
  heroBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.88)", letterSpacing: 1.2 },
  heroTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  heroLive: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
  },
  heroLiveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#34C759" },
  heroLiveText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.8)", letterSpacing: 0.3 },
  heroBrandRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  heroLogo: {
    width: 46, height: 46, borderRadius: 13, alignItems: "center", justifyContent: "center", overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)",
  },
  heroLogoImg: { width: 46, height: 46, borderRadius: 13 },
  heroLogoEmoji: { fontSize: 24 },
  heroGreeting: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: "rgba(201,182,255,0.92)", letterSpacing: 0.2 },
  heroBrandName: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: -0.2, marginTop: 1 },
  heroGridV: { position: "absolute", top: 0, bottom: 0, left: "33%", width: 1, backgroundColor: "rgba(255,255,255,0.045)" },
  heroGridV2: { position: "absolute", top: 0, bottom: 0, left: "66%", width: 1, backgroundColor: "rgba(255,255,255,0.045)" },
  heroGridH: { position: "absolute", left: 0, right: 0, top: "52%", height: 1, backgroundColor: "rgba(255,255,255,0.045)" },
  heroTitle: { fontSize: 23, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: -0.4, lineHeight: 30 },
  heroSub: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.66)", lineHeight: 20, marginTop: 9 },

  section: { paddingHorizontal: 20, paddingTop: 20 },
  sectionHeaderRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingTop: 24, paddingBottom: 12,
  },
  sectionHeadLeft: { flexDirection: "row", alignItems: "center", gap: 9 },
  sectionIcon: { width: 28, height: 28, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  sectionHeader: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  sectionCount: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  metricsWrap: { paddingHorizontal: 20, paddingTop: 18 },
  metricsHeadRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  metricsTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  metricsBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  metricsBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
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

  navGrid: { paddingHorizontal: 20, flexDirection: "row", flexWrap: "wrap", gap: 12 },
  navCard: {
    flexBasis: "47%", flexGrow: 1, borderRadius: 18, borderWidth: 1, padding: 16, gap: 7,
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  navTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  navIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  navBadge: { minWidth: 24, paddingHorizontal: 8, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  navBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  navTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginTop: 2 },
  navSub: { fontSize: 12.5, fontFamily: "Inter_400Regular" },

  gateNote: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 16, borderWidth: 1 },
  gateNoteText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 19 },

  verifyCard: {
    borderRadius: 20, borderWidth: 1, padding: 18, gap: 10,
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  verifyIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  verifyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  verifyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", lineHeight: 20 },
  verifyBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    height: 46, borderRadius: 14, marginTop: 4,
  },
  verifyBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },

  rail: { paddingHorizontal: 20, gap: 14, paddingBottom: 4 },
  bizCard: {
    width: 220, borderRadius: 20, borderWidth: 1, padding: 16, gap: 5,
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  bizLogo: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 6, alignSelf: "center" },
  bizLogoEmoji: { fontSize: 26 },
  bizNameRow: { flexDirection: "row", alignItems: "center", gap: 5, justifyContent: "center" },
  bizName: { flexShrink: 1, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  bizOwners: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 4, textAlign: "center" },
  bizMetaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  bizMeta: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  bizRatingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6, marginBottom: 4 },
  bizRating: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  bizReviews: { fontSize: 13, fontFamily: "Inter_400Regular" },
  bizWebsiteRow: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 2 },
  bizWebsiteText: { flex: 1, fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
