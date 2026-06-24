import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useMemo } from "react";
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import {
  getBusiness,
  POST_TYPE_LABEL,
  type BusinessPost,
} from "@/data/businessData";

function isImageUri(value?: string): boolean {
  return !!value && /^(file|https?|data|content|assets-library|ph):/.test(value);
}

async function openWebsite(raw?: string) {
  if (!raw) return;
  const url = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
  try {
    await Linking.openURL(url);
  } catch (_) {}
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const C = {
  background: "#FFFFFF",
  card: "#FFFFFF",
  foreground: "#15101F",
  mutedForeground: "rgba(21,16,31,0.55)",
  muted: "#F4F4F7",
  border: "rgba(0,0,0,0.07)",
  primary: "#6C3BFF",
  verified: "#4A90E2",
  success: "#34C759",
  star: "#FF9500",
};

export default function BusinessProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    profile,
    businessPosts,
    businessConnections,
    requestBusinessConnection,
  } = useApp();

  const biz = id ? getBusiness(id) : undefined;
  const isBusiness = profile?.accountType === "business";

  const posts = useMemo(
    () =>
      businessPosts
        .filter((p) => p.businessId === id)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [businessPosts, id],
  );

  if (!biz) {
    return (
      <View style={[s.screen, { paddingTop: insets.top + 12 }]}>
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
            <Feather name="chevron-left" size={22} color={C.foreground} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>Business</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={s.emptyWrap}>
          <Feather name="briefcase" size={28} color={C.mutedForeground} />
          <Text style={s.emptyText}>This business is no longer available.</Text>
        </View>
      </View>
    );
  }

  const state = businessConnections[biz.id];

  function handleConnect() {
    if (!isBusiness || !biz) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    requestBusinessConnection(biz.id);
  }

  function renderPost(post: BusinessPost) {
    return (
      <View key={post.id} style={s.postCard}>
        {isImageUri(post.image) ? (
          <View style={s.postBanner}>
            <Image source={{ uri: post.image }} style={s.postBannerImg} />
            <View style={s.postTag}>
              <Text style={s.postTagText}>{POST_TYPE_LABEL[post.type]}</Text>
            </View>
          </View>
        ) : (
          <LinearGradient
            colors={post.gradient}
            style={s.postBannerGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={s.postTag}>
              <Text style={s.postTagText}>{POST_TYPE_LABEL[post.type]}</Text>
            </View>
          </LinearGradient>
        )}
        <View style={s.postBody}>
          <View style={s.postTopRow}>
            <Text style={s.postTitle} numberOfLines={2}>{post.title}</Text>
            <Text style={s.postTime}>{timeAgo(post.timestamp)}</Text>
          </View>
          <Text style={s.postText}>{post.body}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="chevron-left" size={22} color={C.foreground} />
        </TouchableOpacity>
        <Text style={s.headerTitle} numberOfLines={1}>{biz.name}</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Profile card ── */}
        <View style={s.profileCard}>
          <LinearGradient
            colors={biz.gradient}
            style={s.logo}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={s.logoEmoji}>{biz.logoEmoji}</Text>
          </LinearGradient>
          <View style={s.nameRow}>
            <Text style={s.name} numberOfLines={2}>{biz.name}</Text>
            {biz.verified && <Feather name="check-circle" size={17} color={C.verified} />}
          </View>
          {biz.owners ? <Text style={s.owners}>{biz.owners}</Text> : null}

          <View style={s.metaRow}>
            <Feather name="briefcase" size={13} color={C.mutedForeground} />
            <Text style={s.metaText}>{biz.industry}</Text>
            <Text style={s.metaDot}>·</Text>
            <Feather name="map-pin" size={13} color={C.mutedForeground} />
            <Text style={s.metaText}>{biz.location}</Text>
          </View>

          <View style={s.ratingRow}>
            <Feather name="star" size={14} color={C.star} />
            <Text style={s.rating}>{biz.rating.toFixed(1)}</Text>
            <Text style={s.reviews}>({biz.reviews} reviews)</Text>
          </View>

          <Text style={s.description}>{biz.description}</Text>

          {biz.website ? (
            <TouchableOpacity
              style={s.websiteRow}
              activeOpacity={0.8}
              onPress={() => { Haptics.selectionAsync(); openWebsite(biz.website); }}
            >
              <Feather name="globe" size={14} color={C.primary} />
              <Text style={s.websiteText} numberOfLines={1}>
                {biz.website.replace(/^https?:\/\//, "")}
              </Text>
              <Feather name="external-link" size={13} color={C.primary} />
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[s.connectBtn, {
              backgroundColor: state === "connected"
                ? C.success + "18"
                : state === "pending"
                  ? C.muted
                  : isBusiness ? C.primary : C.muted,
              borderColor: state === "connected" ? C.success + "40" : C.border,
            }]}
            activeOpacity={isBusiness ? 0.85 : 1}
            disabled={!isBusiness || !!state}
            onPress={handleConnect}
          >
            <Feather
              name={state === "connected" ? "check" : state === "pending" ? "clock" : "user-plus"}
              size={15}
              color={
                state === "connected" ? C.success
                : state === "pending" ? C.mutedForeground
                : isBusiness ? "#fff" : C.mutedForeground
              }
            />
            <Text style={[s.connectBtnText, {
              color: state === "connected" ? C.success
                : state === "pending" ? C.mutedForeground
                : isBusiness ? "#fff" : C.mutedForeground,
            }]}>
              {state === "connected" ? "Connected" : state === "pending" ? "Request pending" : isBusiness ? "Connect" : "Businesses only"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Posts ── */}
        <View style={s.sectionHeaderRow}>
          <Text style={s.sectionHeader}>Posts</Text>
          {posts.length > 0 ? <Text style={s.sectionCount}>{posts.length}</Text> : null}
        </View>
        {posts.length > 0 ? (
          <View style={s.feed}>{posts.map(renderPost)}</View>
        ) : (
          <View style={s.emptyFeed}>
            <Feather name="file-text" size={22} color={C.mutedForeground} />
            <Text style={s.emptyText}>No posts yet.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: C.border, backgroundColor: "#fff",
  },
  headerTitle: { flex: 1, textAlign: "center", fontSize: 16, fontFamily: "Inter_600SemiBold", color: C.foreground, marginHorizontal: 8 },

  profileCard: {
    margin: 20,
    padding: 22,
    borderRadius: 24,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    shadowColor: "#15101F",
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  logo: { width: 76, height: 76, borderRadius: 22, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  logoEmoji: { fontSize: 36 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 7, justifyContent: "center" },
  name: { fontSize: 21, fontFamily: "Inter_600SemiBold", color: C.foreground, letterSpacing: -0.3, textAlign: "center" },
  owners: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.mutedForeground, marginTop: 3 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 10, flexWrap: "wrap", justifyContent: "center" },
  metaText: { fontSize: 13, fontFamily: "Inter_400Regular", color: C.mutedForeground },
  metaDot: { fontSize: 13, color: C.mutedForeground, marginHorizontal: 2 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 10 },
  rating: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: C.foreground },
  reviews: { fontSize: 13, fontFamily: "Inter_400Regular", color: C.mutedForeground },
  description: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.foreground, lineHeight: 21, textAlign: "center", marginTop: 14 },
  websiteRow: {
    flexDirection: "row", alignItems: "center", gap: 7,
    marginTop: 14, paddingVertical: 10, paddingHorizontal: 14,
    borderRadius: 12, borderWidth: 1, borderColor: C.border,
  },
  websiteText: { fontSize: 13, fontFamily: "Inter_500Medium", color: C.primary, maxWidth: 200 },
  connectBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
    alignSelf: "stretch", marginTop: 16, paddingVertical: 13, borderRadius: 14, borderWidth: 1,
  },
  connectBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  sectionHeaderRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 22, marginTop: 6, marginBottom: 12 },
  sectionHeader: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: C.foreground, letterSpacing: -0.2 },
  sectionCount: { fontSize: 13, fontFamily: "Inter_500Medium", color: C.mutedForeground },

  feed: { paddingHorizontal: 20, gap: 16 },
  postCard: {
    borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, overflow: "hidden",
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 2,
  },
  postBanner: { width: "100%", height: 180, position: "relative" },
  postBannerImg: { width: "100%", height: "100%" },
  postBannerGrad: { width: "100%", height: 120, justifyContent: "flex-start", padding: 12 },
  postTag: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.22)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, position: "absolute", top: 12, left: 12 },
  postTagText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff", letterSpacing: 0.3 },
  postBody: { padding: 16, gap: 6 },
  postTopRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  postTitle: { flex: 1, fontSize: 16, fontFamily: "Inter_600SemiBold", color: C.foreground },
  postTime: { fontSize: 12, fontFamily: "Inter_400Regular", color: C.mutedForeground, marginTop: 2 },
  postText: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.mutedForeground, lineHeight: 21 },

  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 40 },
  emptyFeed: { alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 40 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.mutedForeground, textAlign: "center" },
});
