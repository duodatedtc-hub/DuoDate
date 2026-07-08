import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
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
import { creatorCategoryLabel } from "@/data/creatorData";

const PURPLE = "#4C29B3";

type ComposeMode = "pick" | "capture" | "story";

interface CreateItem {
  key: string;
  icon: keyof typeof Feather.glyphMap;
  title: string;
  sub: string;
  color: string;
  mode: ComposeMode;
}

const CREATE_ITEMS: CreateItem[] = [
  { key: "photo", icon: "image", title: "Photo Post", sub: "Share to Feed, Profile or For You", color: PURPLE, mode: "pick" },
  { key: "video", icon: "video", title: "Video Post", sub: "Upload & trim before publishing", color: "#34659E", mode: "pick" },
  { key: "reel", icon: "film", title: "Reel / Short-form", sub: "Short vertical video for For You", color: "#B3622E", mode: "pick" },
  { key: "story", icon: "radio", title: "Live Story", sub: "Disappears in 24 hours", color: "#248B3E", mode: "story" },
  { key: "camera", icon: "camera", title: "Capture Now", sub: "Shoot a photo or clip in-app", color: "#B32922", mode: "capture" },
  { key: "post", icon: "edit-3", title: "Creator Post", sub: "Caption, mentions & hashtags", color: "#9B59B6", mode: "pick" },
];

interface ToolItem {
  key: string;
  icon: keyof typeof Feather.glyphMap;
  title: string;
  sub: string;
  detail: string;
}

const PREMIUM_TOOLS: ToolItem[] = [
  {
    key: "analytics",
    icon: "bar-chart-2",
    title: "Advanced analytics & audience insights",
    sub: "Who's watching, following and engaging",
    detail: "See follower growth, audience interests and where your viewers are in South London.",
  },
  {
    key: "performance",
    icon: "trending-up",
    title: "Content performance metrics",
    sub: "Views, likes, saves & shares per post",
    detail: "Track how each photo, video, reel and story performs so you know what to make next.",
  },
  {
    key: "priority",
    icon: "zap",
    title: "Priority placement",
    sub: "Boosted in Discover & the For You page",
    detail: "Your content is prioritised in Discover and For You recommendations while Premium is active.",
  },
  {
    key: "growth",
    icon: "award",
    title: "Creator growth tools",
    sub: "Best time to post, hashtag & trend tips",
    detail: "Personalised suggestions on posting times, trending hashtags and collab opportunities.",
  },
  {
    key: "editing",
    icon: "scissors",
    title: "Built-in editing tools",
    sub: "Trim video, crop photos, add captions",
    detail: "Trim videos, crop photos and polish captions right inside the composer before you publish.",
  },
  {
    key: "customise",
    icon: "sliders",
    title: "Creator profile customisation",
    sub: "Stand out with extra profile options",
    detail: "Showcase your creator categories, story covers and a richer profile layout.",
  },
];

export default function CreatorHubScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, isPremium, promptUpgrade, userPosts, followerIds } = useApp();
  const [expanded, setExpanded] = useState<string | null>(null);

  const isCreator = profile?.creator?.status === "approved";
  const topPad = Platform.OS === "web" ? 52 : insets.top;
  const c = activeColors();

  function startCreate(mode: ComposeMode) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: "/(tabs)", params: { compose: mode } } as any);
  }

  function handleTool(tool: ToolItem) {
    Haptics.selectionAsync();
    if (!isPremium) {
      promptUpgrade({
        title: "Premium Creator Tools",
        message: "Unlock advanced analytics, performance metrics, priority placement and more with DuoDate Premium.",
      });
      return;
    }
    setExpanded((prev) => (prev === tool.key ? null : tool.key));
  }

  if (!isCreator) {
    return (
      <View style={[s.container, { backgroundColor: c.background }]}>
        <View style={[s.header, { paddingTop: topPad + 8 }]}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
            <Feather name="arrow-left" size={20} color={c.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle} numberOfLines={1}>Creator Hub</Text>
            <Text style={s.headerSub} numberOfLines={1}>Create, publish & grow</Text>
          </View>
        </View>
        <View style={s.lockedWrap}>
          <View style={s.lockedIcon}>
            <Feather name="lock" size={28} color={PURPLE} />
          </View>
          <Text style={s.lockedTitle}>Creators only</Text>
          <Text style={s.lockedBody}>
            The Creator Hub is available to members with the Creator Badge. Switch it on in Settings to
            start creating and publishing content across DuoDate.
          </Text>
          <TouchableOpacity
            style={s.lockedBtn}
            onPress={() => { Haptics.selectionAsync(); router.push("/settings/creator" as any); }}
            activeOpacity={0.85}
          >
            <Text style={s.lockedBtnText}>Get the Creator Badge</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const categories = profile?.creator?.categories ?? [];

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color={c.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Creator Hub</Text>
          <Text style={s.headerSub} numberOfLines={1}>Create, publish & grow</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero ── */}
        <View style={s.heroWrap}>
          <LinearGradient
            colors={["#2B1A54", "#14101D"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.hero}
          >
            <View style={s.heroGlow} pointerEvents="none" />
            <View style={s.heroLogo}>
              <Feather name="video" size={20} color="#C9B6FF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.heroEyebrow}>DUODATE · CREATOR</Text>
              <Text style={s.heroTitle} numberOfLines={1}>
                {profile?.accountName || "Creator Hub"}
              </Text>
              <Text style={s.heroSub} numberOfLines={2}>
                {categories.length > 0
                  ? categories.map((id) => creatorCategoryLabel(id)).join(" · ")
                  : "Share your world with the DuoDate community"}
              </Text>
            </View>
          </LinearGradient>
        </View>

        {/* ── Quick stats ── */}
        <View style={s.statWrap}>
          <View style={[s.statStrip, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)" }]}>
            {[
              { icon: "grid" as const, label: "Posts", value: userPosts.length },
              { icon: "users" as const, label: "Followers", value: followerIds.length },
              { icon: "star" as const, label: "Plan", value: isPremium ? "Premium" : "Free" },
            ].map((m, i) => (
              <React.Fragment key={m.label}>
                {i > 0 ? <View style={s.statDivider} /> : null}
                <View style={s.statCol}>
                  <Feather name={m.icon} size={14} color={PURPLE} />
                  <Text style={[s.statValue, { color: c.text }]}>{m.value}</Text>
                  <Text style={s.statLabel} numberOfLines={1}>{m.label}</Text>
                </View>
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* ── Create & publish ── */}
        <View style={s.sectionHeaderRow}>
          <View style={s.sectionHeadLeft}>
            <View style={[s.sectionIcon, { backgroundColor: "rgba(76,41,179,0.1)" }]}>
              <Feather name="plus-circle" size={14} color={PURPLE} />
            </View>
            <Text style={[s.sectionHeader, { color: c.text }]}>Create & publish</Text>
          </View>
        </View>
        <View style={s.createGrid}>
          {CREATE_ITEMS.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[s.createTile, { backgroundColor: c.card, borderColor: c.border }]}
              activeOpacity={0.85}
              onPress={() => startCreate(item.mode)}
            >
              <View style={[s.createTileIcon, { backgroundColor: item.color }]}>
                <Feather name={item.icon} size={15} color="#fff" />
              </View>
              <Text style={[s.createTileTitle, { color: c.text }]} numberOfLines={1}>{item.title}</Text>
              <Text style={s.createTileSub} numberOfLines={2}>{item.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={s.createNote}>
          Choose where your content goes — Feed, Live Story, your Profile or For You — when you publish.
        </Text>

        {/* ── Premium Creator Tools ── */}
        <View style={s.sectionHeaderRow}>
          <View style={s.sectionHeadLeft}>
            <View style={[s.sectionIcon, { backgroundColor: "rgba(76,41,179,0.1)" }]}>
              <Feather name="star" size={14} color={PURPLE} />
            </View>
            <Text style={[s.sectionHeader, { color: c.text }]}>Premium Creator Tools</Text>
          </View>
          {!isPremium ? (
            <View style={s.premiumPill}>
              <Feather name="lock" size={10} color={PURPLE} />
              <Text style={s.premiumPillText}>Premium</Text>
            </View>
          ) : null}
        </View>
        <View style={s.toolList}>
          {PREMIUM_TOOLS.map((tool) => {
            const open = isPremium && expanded === tool.key;
            return (
              <TouchableOpacity
                key={tool.key}
                style={[s.toolRow, { backgroundColor: c.card, borderColor: c.border }]}
                activeOpacity={0.85}
                onPress={() => handleTool(tool)}
              >
                <View style={s.toolRowTop}>
                  <View style={[s.toolIcon, { backgroundColor: "rgba(76,41,179,0.08)" }]}>
                    <Feather name={tool.icon} size={15} color={PURPLE} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.toolTitle, { color: c.text }]} numberOfLines={2}>{tool.title}</Text>
                    <Text style={s.toolSub} numberOfLines={2}>{tool.sub}</Text>
                  </View>
                  <Feather
                    name={isPremium ? (open ? "chevron-up" : "chevron-down") : "lock"}
                    size={16}
                    color={isPremium ? "rgba(21,16,31,0.4)" : PURPLE}
                  />
                </View>
                {open ? (
                  <View style={s.toolDetail}>
                    <Text style={s.toolDetailText}>{tool.detail}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>

        {!isPremium ? (
          <View style={s.section}>
            <View style={[s.upgradeCard, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)" }]}>
              <View style={s.upgradeIcon}>
                <Feather name="star" size={20} color={PURPLE} />
              </View>
              <Text style={[s.upgradeTitle, { color: c.text }]}>Unlock Premium Creator Tools</Text>
              <Text style={s.upgradeText}>
                You can create and publish for free. Upgrade to DuoDate Premium to unlock analytics,
                performance metrics, priority placement and every creator tool above.
              </Text>
              <TouchableOpacity
                style={s.upgradeBtn}
                activeOpacity={0.85}
                onPress={() => {
                  Haptics.selectionAsync();
                  promptUpgrade({
                    title: "Premium Creator Tools",
                    message: "Unlock advanced analytics, performance metrics, priority placement and more with DuoDate Premium.",
                  });
                }}
              >
                <Feather name="star" size={15} color="#fff" />
                <Text style={s.upgradeBtnText}>Upgrade to Premium</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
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
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },

  lockedWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 36, gap: 14 },
  lockedIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "rgba(76,41,179,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  lockedTitle: { fontSize: 19, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.3, textAlign: "center" },
  lockedBody: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
    textAlign: "center",
    lineHeight: 21,
  },
  lockedBtn: {
    marginTop: 6,
    backgroundColor: "#4C29B3",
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
    width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)",
  },
  heroEyebrow: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "rgba(201,182,255,0.9)", letterSpacing: 1.4 },
  heroTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: -0.3, marginTop: 3 },
  heroSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.62)", marginTop: 3 },

  statWrap: { paddingHorizontal: 20, paddingTop: 14 },
  statStrip: {
    flexDirection: "row", alignItems: "center", borderRadius: 16, borderWidth: 1, paddingVertical: 14,
    shadowColor: "#15101F", shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 1,
  },
  statCol: { flex: 1, alignItems: "center", gap: 4, paddingHorizontal: 4 },
  statDivider: { width: 1, alignSelf: "stretch", marginVertical: 8, backgroundColor: "rgba(0,0,0,0.06)" },
  statValue: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  statLabel: { fontSize: 10.5, fontFamily: "Inter_500Medium", color: c.mutedForeground, textAlign: "center" },

  section: { paddingHorizontal: 20, paddingTop: 16 },
  sectionHeaderRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10,
  },
  sectionHeadLeft: { flexDirection: "row", alignItems: "center", gap: 9 },
  sectionIcon: { width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  sectionHeader: { fontSize: 16, fontFamily: "Inter_600SemiBold" },

  createGrid: { paddingHorizontal: 20, flexDirection: "row", flexWrap: "wrap", gap: 8 },
  createTile: {
    flexBasis: "48%", flexGrow: 1, borderRadius: 14, borderWidth: 1, padding: 12, gap: 6,
    shadowColor: "#15101F", shadowOpacity: 0.03, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1,
  },
  createTileIcon: { width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  createTileTitle: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  createTileSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 15 },
  createNote: {
    fontSize: 11.5, fontFamily: "Inter_400Regular", color: c.mutedForeground,
    paddingHorizontal: 20, paddingTop: 10, lineHeight: 16,
  },

  premiumPill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999,
    backgroundColor: "rgba(76,41,179,0.08)", borderWidth: 1, borderColor: "rgba(76,41,179,0.18)",
  },
  premiumPillText: { fontSize: 10.5, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },

  toolList: { paddingHorizontal: 20, gap: 8 },
  toolRow: { borderRadius: 14, borderWidth: 1, padding: 12 },
  toolRowTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  toolIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  toolTitle: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  toolSub: { fontSize: 11.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  toolDetail: {
    marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: "rgba(0,0,0,0.06)",
  },
  toolDetailText: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 18 },

  upgradeCard: { borderRadius: 16, borderWidth: 1, padding: 18, alignItems: "center", gap: 8 },
  upgradeIcon: {
    width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(76,41,179,0.08)",
  },
  upgradeTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3, textAlign: "center" },
  upgradeText: {
    fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", lineHeight: 19,
  },
  upgradeBtn: {
    marginTop: 6, flexDirection: "row", alignItems: "center", gap: 7,
    backgroundColor: "#4C29B3", paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14,
  },
  upgradeBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
}))
