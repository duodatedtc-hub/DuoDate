import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import MediaView from "@/components/MediaView";
import { useApp } from "@/context/AppContext";
import { creatorCategoryLabel } from "@/data/creatorData";

const PURPLE = "#4C29B3";

export default function CreatorHubScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, userPosts, followerIds, postComments, postShares, myStory, campaigns } = useApp();

  const isCreator = profile?.creator?.status === "approved";
  const topPad = Platform.OS === "web" ? 52 : insets.top;
  const c = activeColors();

  function startCreate() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: "/(tabs)", params: { compose: "pick" } } as any);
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
            <Text style={s.headerSub} numberOfLines={1}>Create & grow</Text>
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
  const totalComments = userPosts.reduce((sum, p) => sum + (postComments[p.id]?.length ?? 0), 0);
  const totalShares = userPosts.reduce((sum, p) => sum + (postShares[p.id] ?? 0), 0);
  const recent = [...userPosts].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color={c.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Creator Hub</Text>
          <Text style={s.headerSub} numberOfLines={1}>Create & grow</Text>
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

        {/* ── Create a post ── */}
        <View style={s.section}>
          <TouchableOpacity
            style={s.createBtn}
            activeOpacity={0.88}
            onPress={startCreate}
          >
            <View style={s.createBtnIcon}>
              <Feather name="plus" size={20} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.createBtnTitle}>Create a post</Text>
              <Text style={s.createBtnSub}>
                Photos, video, captions, mentions & hashtags — choose where it goes when you publish.
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>

          {/* Featured Placements — promote content & track campaigns */}
          <TouchableOpacity
            style={[s.adsBtn, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)" }]}
            activeOpacity={0.85}
            onPress={() => router.push("/ads-dashboard" as any)}
          >
            <View style={s.adsBtnIcon}>
              <Feather name="trending-up" size={16} color={PURPLE} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.adsBtnTitle, { color: c.text }]}>Featured Placements</Text>
              <Text style={s.adsBtnSub}>
                {campaigns.length > 0
                  ? `${campaigns.length} ${campaigns.length === 1 ? "campaign" : "campaigns"} · open your Ads Dashboard`
                  : "Promote your content and reach more duos"}
              </Text>
            </View>
            <Feather name="chevron-right" size={16} color={c.mutedForeground} />
          </TouchableOpacity>
        </View>

        {/* ── Analytics ── */}
        <View style={s.sectionHeaderRow}>
          <View style={s.sectionHeadLeft}>
            <View style={[s.sectionIcon, { backgroundColor: "rgba(76,41,179,0.1)" }]}>
              <Feather name="bar-chart-2" size={14} color={PURPLE} />
            </View>
            <Text style={[s.sectionHeader, { color: c.text }]}>Analytics</Text>
          </View>
        </View>

        <View style={s.statWrap}>
          <View style={[s.statStrip, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)" }]}>
            {[
              { icon: "grid" as const, label: "Posts", value: userPosts.length },
              { icon: "users" as const, label: "Followers", value: followerIds.length },
              { icon: "message-circle" as const, label: "Comments", value: totalComments },
              { icon: "send" as const, label: "Shares", value: totalShares },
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

        {myStory.length > 0 ? (
          <Text style={s.analyticsNote}>
            {myStory.length} live {myStory.length === 1 ? "story" : "stories"} on your profile right now.
          </Text>
        ) : null}

        {/* ── Per-post performance ── */}
        <View style={s.postList}>
          {recent.length === 0 ? (
            <View style={[s.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <Feather name="inbox" size={18} color={c.mutedForeground} />
              <Text style={s.emptyText}>
                No posts yet — your post performance will show up here once you publish.
              </Text>
            </View>
          ) : (
            recent.map((p) => {
              const first = p.mediaItems?.[0] ?? p.media;
              const comments = postComments[p.id]?.length ?? 0;
              const shares = postShares[p.id] ?? 0;
              return (
                <View key={p.id} style={[s.postRow, { backgroundColor: c.card, borderColor: c.border }]}>
                  <View style={s.postThumb}>
                    <MediaView uri={first.uri} kind={first.kind} style={s.postThumbMedia} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Text style={[s.postCaption, { color: c.text, flex: 1 }]} numberOfLines={1}>
                        {p.caption.trim() || "Untitled post"}
                      </Text>
                      <TouchableOpacity
                        style={s.promoteChip}
                        activeOpacity={0.8}
                        onPress={() =>
                          router.push(
                            `/promote?type=creator&id=${p.id}&title=${encodeURIComponent(
                              p.caption.trim().slice(0, 60) || "Creator post",
                            )}&image=${encodeURIComponent(first.kind === "image" ? first.uri : "")}` as any,
                          )
                        }
                      >
                        <Feather name="trending-up" size={11} color={PURPLE} />
                        <Text style={s.promoteChipText}>Promote</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={s.postTime}>{timeAgo(p.timestamp)}</Text>
                    <View style={s.postMetrics}>
                      <View style={s.postMetric}>
                        <Feather name="message-circle" size={12} color={c.mutedForeground} />
                        <Text style={s.postMetricText}>{comments}</Text>
                      </View>
                      <View style={s.postMetric}>
                        <Feather name="send" size={12} color={c.mutedForeground} />
                        <Text style={s.postMetricText}>{shares}</Text>
                      </View>
                      <View style={s.postMetric}>
                        <Feather name="image" size={12} color={c.mutedForeground} />
                        <Text style={s.postMetricText}>
                          {(p.mediaItems?.length ?? 1)} media
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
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

  section: { paddingHorizontal: 20, paddingTop: 16 },
  sectionHeaderRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10,
  },
  sectionHeadLeft: { flexDirection: "row", alignItems: "center", gap: 9 },
  sectionIcon: { width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  sectionHeader: { fontSize: 16, fontFamily: "Inter_600SemiBold" },

  createBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#4C29B3",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    shadowColor: "#4C29B3",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  createBtnIcon: {
    width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  createBtnTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: -0.2 },
  createBtnSub: { fontSize: 11.5, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.72)", marginTop: 2, lineHeight: 16 },

  statWrap: { paddingHorizontal: 20 },
  statStrip: {
    flexDirection: "row", alignItems: "center", borderRadius: 16, borderWidth: 1, paddingVertical: 14,
    shadowColor: "#15101F", shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 1,
  },
  statCol: { flex: 1, alignItems: "center", gap: 4, paddingHorizontal: 4 },
  statDivider: { width: 1, alignSelf: "stretch", marginVertical: 8, backgroundColor: "rgba(0,0,0,0.06)" },
  statValue: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  statLabel: { fontSize: 10.5, fontFamily: "Inter_500Medium", color: c.mutedForeground, textAlign: "center" },

  analyticsNote: {
    fontSize: 11.5, fontFamily: "Inter_400Regular", color: c.mutedForeground,
    paddingHorizontal: 20, paddingTop: 10, lineHeight: 16,
  },

  postList: { paddingHorizontal: 20, paddingTop: 12, gap: 8 },
  postRow: {
    flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, borderWidth: 1, padding: 10,
  },
  postThumb: { width: 52, height: 52, borderRadius: 10, overflow: "hidden", backgroundColor: "rgba(0,0,0,0.05)" },
  postThumbMedia: { width: 52, height: 52 },
  adsBtn: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderRadius: 14, padding: 13, marginTop: 10,
  },
  adsBtnIcon: {
    width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(76,41,179,0.1)",
  },
  adsBtnTitle: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  adsBtnSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  promoteChip: {
    flexDirection: "row", alignItems: "center", gap: 4,
    borderWidth: 1, borderColor: "rgba(76,41,179,0.35)", borderRadius: 8,
    paddingHorizontal: 7, paddingVertical: 3,
  },
  promoteChipText: { fontSize: 10.5, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },
  postCaption: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  postTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  postMetrics: { flexDirection: "row", gap: 12, marginTop: 5 },
  postMetric: { flexDirection: "row", alignItems: "center", gap: 4 },
  postMetricText: { fontSize: 11.5, fontFamily: "Inter_500Medium", color: c.mutedForeground },

  emptyCard: {
    borderRadius: 14, borderWidth: 1, padding: 18, alignItems: "center", gap: 8,
  },
  emptyText: {
    fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground,
    textAlign: "center", lineHeight: 18,
  },
}))
