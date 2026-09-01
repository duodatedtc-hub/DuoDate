import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Alert,
  Image,
  type ImageSourcePropType,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { BIZ, isImageUri } from "@/utils/businessUi";
import { MOCK_BUSINESSES } from "@/data/businessData";

interface NavItem {
  key: string;
  route: string;
  icon: keyof typeof Feather.glyphMap;
  title: string;
  sub: string;
  color: string;
  image: ImageSourcePropType;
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
    businessCommunityQuestions,
    canPublishBusiness,
  } = useApp();

  const isBusiness = profile?.accountType === "business";
  const businessName = profile?.business?.name || profile?.accountName || "";
  const showUpgradeCta = isBusiness && !canPublishBusiness;

  function handleUpgrade() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Premium is server-verified now — route to the real paywall instead of
    // flipping a local flag.
    router.push("/premium");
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
        image: require("@/assets/images/hub_feed.png"),
        badge: businessPosts.length,
      },
      {
        key: "marketplace",
        route: "/business/marketplace",
        icon: "git-merge",
        title: "Collaborations",
        sub: "Find partners & projects",
        color: c.blue,
        image: require("@/assets/images/hub_collab.png"),
        badge: collabOpportunities.length,
      },
      {
        key: "matching",
        route: "/business/matching",
        icon: "zap",
        title: "Business Matching",
        sub: "Swipe to connect",
        color: c.orange,
        image: require("@/assets/images/hub_matching.png"),
        badge: businessMatches.length || undefined,
      },
      {
        key: "community",
        route: "/business/community",
        icon: "message-square",
        title: "Ask the Community",
        sub: "Questions & peer advice",
        color: "#2E7D6B",
        image: require("@/assets/images/hub_matching.png"),
        badge: businessCommunityQuestions.length || undefined,
      },
      {
        key: "deals",
        route: "/business/deals",
        icon: "tag",
        title: "DuoDate Deals",
        sub: "Exclusive duo offers",
        color: c.green,
        image: require("@/assets/images/hub_deals.png"),
        badge: activeDeals.length,
      },
      {
        key: "messages",
        route: "/(tabs)/messages",
        icon: "message-circle",
        title: "Messages",
        sub: "Chat with partners",
        color: "#9B59B6",
        image: require("@/assets/images/hub_messages.png"),
      },
      {
        key: "analytics",
        route: "/business/analytics",
        icon: "bar-chart-2",
        title: "Analytics",
        sub: "Reach & performance",
        color: "#E2477A",
        image: require("@/assets/images/hub_analytics.png"),
      },
      {
        key: "ads",
        route: "/ads-dashboard",
        icon: "trending-up",
        title: "Featured Placements",
        sub: "Promote your business & track ads",
        color: "#4C29B3",
        image: require("@/assets/images/hub_analytics.png"),
      },
    ],
    [businessPosts.length, collabOpportunities.length, businessMatches.length, activeDeals.length, businessCommunityQuestions.length],
  );

  function go(route: string) {
    Haptics.selectionAsync();
    router.push(route as any);
  }

  function handleCreatePost() {
    Haptics.selectionAsync();
    if (!canPublishBusiness) {
      Alert.alert(
        "Premium businesses only",
        isBusiness
          ? "Creating posts on the Business Hub requires Premium. Upgrade to Premium below to start posting."
          : "Creating posts is for business accounts. Switch your account to a business profile to post on the hub.",
      );
      return;
    }
    router.push("/business/feed?compose=1" as any);
  }

  function openBusiness(businessId: string) {
    Haptics.selectionAsync();
    const coupleId = MOCK_BUSINESSES.find((b) => b.id === businessId)?.coupleId;
    if (coupleId) router.push(`/couple/${coupleId}` as any);
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  if (!isBusiness) {
    return (
      <View style={[s.container, { backgroundColor: c.background }]}>
        <View style={[s.header, { paddingTop: topPad + 8 }]}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
            <Feather name="arrow-left" size={20} color={activeColors().text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle} numberOfLines={1}>DuoDate Business Hub</Text>
            <Text style={s.headerSub} numberOfLines={1}>Your networking platform</Text>
          </View>
        </View>
        <View style={s.lockedWrap}>
          <View style={s.lockedIcon}>
            <Feather name="lock" size={28} color={c.primary} />
          </View>
          <Text style={s.lockedTitle}>Business accounts only</Text>
          <Text style={s.lockedBody}>
            The Business Hub is available to business account holders. You can still discover business
            updates shared through stories, posts, and profiles across DuoDate.
          </Text>
          <TouchableOpacity style={s.lockedBtn} onPress={() => router.back()} activeOpacity={0.85}>
            <Text style={s.lockedBtnText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color={activeColors().text} />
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
            <View style={s.heroLogo}>
              {isBusiness && isImageUri(profile?.business?.logo) ? (
                <Image source={{ uri: profile?.business?.logo }} style={s.heroLogoImg} resizeMode="contain" />
              ) : (
                <Text style={s.heroLogoEmoji}>{(isBusiness && profile?.business?.logo) || "💼"}</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.heroEyebrow}>DUODATE · BUSINESS</Text>
              <Text style={s.heroTitle} numberOfLines={1}>
                {isBusiness && businessName ? businessName : "Business Hub"}
              </Text>
              <Text style={s.heroSub} numberOfLines={2}>
                Network, collaborate and grow in South London
              </Text>
            </View>
          </LinearGradient>
        </View>

        {/* ── Create a post ────────────────────────────────────────── */}
        <View style={s.createWrap}>
          <TouchableOpacity
            style={[s.createCta, { backgroundColor: c.card, borderColor: activeColors().border }]}
            activeOpacity={0.85}
            onPress={handleCreatePost}
          >
            <View style={[s.createIcon, { backgroundColor: c.primary }]}>
              <Feather name={canPublishBusiness ? "edit-3" : "lock"} size={18} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.createTitle, { color: c.foreground }]}>Create a post</Text>
              <Text style={[s.createSub, { color: c.mutedForeground }]} numberOfLines={1}>
                Share an update, product, offer or collab
              </Text>
            </View>
            {canPublishBusiness ? (
              <Feather name="chevron-right" size={20} color={c.mutedForeground} />
            ) : (
              <View style={[s.premiumPill, { backgroundColor: c.primary + "15", borderColor: activeColors().border }]}>
                <Feather name="shield" size={11} color={c.primary} />
                <Text style={[s.premiumPillText, { color: c.primary }]}>Premium</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* ── Dashboard metrics ────────────────────────────────────── */}
        <View style={s.statWrap}>
          {isBusiness && pending > 0 ? (
            <View style={s.pendingRow}>
              <View style={[s.pendingPill, { backgroundColor: c.primary + "12" }]}>
                <Feather name="clock" size={11} color={c.primary} />
                <Text style={[s.pendingText, { color: c.primary }]}>
                  {pending} pending connection{pending > 1 ? "s" : ""}
                </Text>
              </View>
            </View>
          ) : null}
          <View style={[s.statStrip, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)" }]}>
            {metricTiles.map((m, i) => (
              <React.Fragment key={m.label}>
                {i > 0 ? <View style={s.statDivider} /> : null}
                <View style={s.statCol}>
                  <Feather name={m.icon} size={14} color={m.color} />
                  <Text style={[s.statValue, { color: c.foreground }]}>{m.value}</Text>
                  <Text style={[s.statLabel, { color: c.mutedForeground }]} numberOfLines={2}>{m.label}</Text>
                </View>
              </React.Fragment>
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
        <View style={s.storyGrid}>
          {navItems.map((n) => (
            <TouchableOpacity
              key={n.key}
              style={s.storyTile}
              activeOpacity={0.88}
              onPress={() => go(n.route)}
            >
              <View style={[StyleSheet.absoluteFill, { backgroundColor: n.color }]} />
              <Image source={n.image} style={StyleSheet.absoluteFill} resizeMode="cover" />
              <LinearGradient
                colors={["rgba(0,0,0,0.15)", "rgba(0,0,0,0.72)"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={s.storyTop}>
                <View style={[s.storyIcon, { backgroundColor: n.color }]}>
                  <Feather name={n.icon} size={14} color="#fff" />
                </View>
                {n.badge ? (
                  <View style={s.storyBadge}>
                    <Text style={s.storyBadgeText}>{n.badge}</Text>
                  </View>
                ) : null}
              </View>
              <View style={s.storyBottom}>
                <Text style={s.storyTitle} numberOfLines={2}>{n.title}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {!isBusiness ? (
          <View style={s.section}>
            <View style={[s.gateNote, { backgroundColor: c.primary + "0A", borderColor: "rgba(0,0,0,0.08)"}]}>
              <Feather name="info" size={16} color={c.primary} />
              <Text style={[s.gateNoteText, { color: c.mutedForeground }]}>
                Browse and chat freely. Connecting and matching need a business account; posting needs Premium.
              </Text>
            </View>
          </View>
        ) : null}

        {showUpgradeCta ? (
          <View style={s.section}>
            <View style={[s.verifyCard, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)"}]}>
              <View style={[s.verifyIcon, { backgroundColor: c.primary + "14" }]}>
                <Feather name="star" size={20} color={c.primary} />
              </View>
              <Text style={[s.verifyTitle, { color: c.foreground }]}>Unlock business tools</Text>
              <Text style={[s.verifyText, { color: c.mutedForeground }]}>
                You can already connect, match, chat and view analytics. Upgrade to Premium to post on the feed, list collaborations and create deals.
              </Text>
              <TouchableOpacity
                style={[s.verifyBtn, { backgroundColor: c.primary }]}
                activeOpacity={0.85}
                onPress={handleUpgrade}
              >
                <Feather name="star" size={15} color="#fff" />
                <Text style={s.verifyBtnText}>Upgrade to Premium</Text>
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
          <Text style={[s.sectionCount, { color: c.mutedForeground }]}>{MOCK_BUSINESSES.length + (isBusiness ? 1 : 0)}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.rail}>
          {isBusiness ? (
            <TouchableOpacity
              key="me"
              style={s.bizStory}
              activeOpacity={0.88}
              onPress={() => { Haptics.selectionAsync(); router.push("/(tabs)/profile" as any); }}
            >
              <LinearGradient
                colors={["#9B6BFF", "#4C29B3"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              {isImageUri(profile?.business?.logo) ? (
                <Image source={{ uri: profile?.business?.logo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              ) : null}
              <LinearGradient
                colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.55)"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={s.bizStoryTop}>
                <View style={s.bizYouPill}>
                  <Text style={s.bizYouPillText}>You</Text>
                </View>
              </View>
              <View style={s.bizStoryBottom}>
                {isImageUri(profile?.business?.logo) ? null : (
                  <Text style={s.bizStoryEmoji}>{profile?.business?.logo || "💼"}</Text>
                )}
                <Text style={s.bizStoryName} numberOfLines={2}>{businessName || "Your business"}</Text>
                <Text style={s.bizStoryMeta} numberOfLines={1}>{profile?.business?.industry || "Your business"}</Text>
              </View>
            </TouchableOpacity>
          ) : null}
          {MOCK_BUSINESSES.map((biz) => (
            <TouchableOpacity
              key={biz.id}
              style={s.bizStory}
              activeOpacity={0.88}
              onPress={() => openBusiness(biz.id)}
            >
              <LinearGradient
                colors={biz.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.55)"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={s.bizStoryTop}>
                <View style={s.bizRatingPill}>
                  <Feather name="star" size={10} color="#FFD66B" />
                  <Text style={s.bizRatingPillText}>{biz.rating.toFixed(1)}</Text>
                </View>
                {biz.verified ? (
                  <View style={s.bizVerifiedPill}>
                    <Feather name="check" size={11} color="#fff" />
                  </View>
                ) : null}
              </View>
              <View style={s.bizStoryBottom}>
                <Text style={s.bizStoryEmoji}>{biz.logoEmoji}</Text>
                <Text style={s.bizStoryName} numberOfLines={2}>{biz.name}</Text>
                <Text style={s.bizStoryMeta} numberOfLines={1}>{biz.industry}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F4F4F7",
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.55)", marginTop: 1 },

  lockedWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 36, gap: 14 },
  lockedIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "rgba(76,41,179,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  lockedTitle: { fontSize: 19, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3, textAlign: "center" },
  lockedBody: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(21,16,31,0.6)",
    textAlign: "center",
    lineHeight: 21,
  },
  lockedBtn: {
    marginTop: 6,
    backgroundColor: c.primary,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 14,
  },
  lockedBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },

  heroWrap: { paddingHorizontal: 20, paddingTop: 12 },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    overflow: "hidden",
    shadowColor: "#15101F",
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  heroGlow: {
    position: "absolute", top: -50, right: -40, width: 160, height: 160,
    borderRadius: 80, backgroundColor: "rgba(124,77,255,0.18)",
  },
  heroLogo: {
    width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)",
  },
  heroLogoImg: { width: 46, height: 46, borderRadius: 14 },
  heroLogoEmoji: { fontSize: 24 },
  heroEyebrow: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "rgba(201,182,255,0.9)", letterSpacing: 1.4 },
  heroTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: -0.3, marginTop: 3 },
  heroSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.62)", marginTop: 3 },

  section: { paddingHorizontal: 20, paddingTop: 16 },
  sectionHeaderRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 10,
  },
  sectionHeadLeft: { flexDirection: "row", alignItems: "center", gap: 9 },
  sectionIcon: { width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  sectionHeader: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  sectionCount: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  statWrap: { paddingHorizontal: 20, paddingTop: 14 },
  pendingRow: { flexDirection: "row", marginBottom: 10 },
  pendingPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  pendingText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold" },
  statStrip: {
    flexDirection: "row", alignItems: "center", borderRadius: 16, borderWidth: 1, paddingVertical: 14,
    shadowColor: "#15101F", shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 1,
  },
  statCol: { flex: 1, alignItems: "center", gap: 4, paddingHorizontal: 4 },
  statDivider: { width: 1, alignSelf: "stretch", marginVertical: 8, backgroundColor: "rgba(0,0,0,0.06)" },
  statValue: { fontSize: 18, fontFamily: "Inter_600SemiBold", letterSpacing: -0.4 },
  statLabel: { fontSize: 10.5, fontFamily: "Inter_500Medium", textAlign: "center", lineHeight: 13 },

  storyGrid: { paddingHorizontal: 20, flexDirection: "row", flexWrap: "wrap", gap: 8 },
  storyTile: {
    flexBasis: "31.5%", flexGrow: 0, aspectRatio: 1.25, borderRadius: 13, overflow: "hidden",
    justifyContent: "space-between", padding: 8,
    shadowColor: "#15101F", shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 3,
  },
  storyTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  storyIcon: {
    width: 24, height: 24, borderRadius: 8, alignItems: "center", justifyContent: "center",
  },
  storyBadge: {
    minWidth: 18, paddingHorizontal: 5, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  storyBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#fff" },
  storyBottom: {},
  storyTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff", letterSpacing: -0.2, lineHeight: 14 },

  createWrap: { paddingHorizontal: 20, paddingTop: 14 },
  createCta: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 13, borderRadius: 16, borderWidth: 1,
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 1,
  },
  createIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  createTitle: { fontSize: 15.5, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  createSub: { fontSize: 12.5, fontFamily: "Inter_400Regular", marginTop: 1 },
  premiumPill: {
    flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 999, borderWidth: 1,
  },
  premiumPillText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold" },

  gateNote: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1 },
  gateNoteText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 19 },

  verifyCard: {
    borderRadius: 16, borderWidth: 1, padding: 16, gap: 9,
    shadowColor: "#15101F", shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 1,
  },
  verifyIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  verifyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  verifyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", lineHeight: 20 },
  verifyBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    height: 46, borderRadius: 14, marginTop: 4,
  },
  verifyBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },

  rail: { paddingHorizontal: 20, gap: 12, paddingBottom: 4 },
  bizStory: {
    width: 132, height: 184, borderRadius: 16, overflow: "hidden", justifyContent: "space-between", padding: 11,
    shadowColor: "#15101F", shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3,
  },
  bizStoryTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  bizRatingPill: {
    flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.32)",
  },
  bizRatingPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  bizVerifiedPill: {
    width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(52,101,158,0.9)",
  },
  bizStoryBottom: {},
  bizStoryEmoji: { fontSize: 26, marginBottom: 4 },
  bizStoryLogoImg: { width: 34, height: 34, borderRadius: 10, marginBottom: 6 },
  bizYouPill: {
    backgroundColor: "rgba(255,255,255,0.22)",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  bizYouPillText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#fff", letterSpacing: 0.2 },
  bizStoryName: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: "#fff", letterSpacing: -0.2, lineHeight: 17 },
  bizStoryMeta: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.82)", marginTop: 1 },
}));
