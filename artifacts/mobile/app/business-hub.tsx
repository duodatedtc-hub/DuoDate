import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import {
  MOCK_BUSINESSES,
  POST_TYPE_LABEL,
  getBusiness,
  type BusinessPost,
  type BusinessPostType,
} from "@/data/businessData";

const POST_TYPES: BusinessPostType[] = [
  "update",
  "product",
  "service",
  "offer",
  "collab",
  "story",
];

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

interface PostBusinessInfo {
  name: string;
  owners?: string;
  industry?: string;
  location?: string;
  logoEmoji: string;
  gradient: [string, string];
  verified: boolean;
}

export default function BusinessHubScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile,
    businessPosts,
    addBusinessPost,
    likedBusinessPosts,
    toggleBusinessLike,
    savedBusinessPosts,
    toggleBusinessSave,
    businessConnections,
    requestBusinessConnection,
  } = useApp();

  const isVerifiedBusiness = !!profile?.business?.verified;

  const [composeOpen, setComposeOpen] = useState(false);
  const [postType, setPostType] = useState<BusinessPostType>("update");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const sortedPosts = useMemo(
    () =>
      [...businessPosts].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      ),
    [businessPosts],
  );

  function resolvePostBusiness(post: BusinessPost): PostBusinessInfo {
    if (post.businessId === "me") {
      const biz = profile?.business;
      return {
        name: biz?.name ?? profile?.accountName ?? "Your Business",
        owners: [profile?.name1, profile?.name2].filter(Boolean).join(" & ") || undefined,
        industry: biz?.industry,
        location: biz?.location,
        logoEmoji: biz?.logo ?? "💼",
        gradient: post.gradient,
        verified: !!biz?.verified,
      };
    }
    const biz = getBusiness(post.businessId);
    return {
      name: biz?.name ?? "Business",
      owners: biz?.owners,
      industry: biz?.industry,
      location: biz?.location,
      logoEmoji: biz?.logoEmoji ?? "💼",
      gradient: biz?.gradient ?? post.gradient,
      verified: !!biz?.verified,
    };
  }

  function handleSubmitPost() {
    if (!title.trim() || !body.trim()) return;
    addBusinessPost({ type: postType, title: title.trim(), body: body.trim() });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTitle("");
    setBody("");
    setPostType("update");
    setComposeOpen(false);
  }

  async function handleShare(post: BusinessPost) {
    try {
      await Share.share({ message: `${post.title}\n\n${post.body}\n\nvia DuoDate Business Hub` });
    } catch (_) {}
  }

  function handleConnect(id: string) {
    if (!isVerifiedBusiness) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    requestBusinessConnection(id);
  }

  const topPad = (Platform.OS === "web" ? 52 : insets.top) + 8;

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={["#F1EAFF", "#F6F0FF", "#FFFFFF"]}
        style={[s.header, { paddingTop: topPad }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      >
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#15101F" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>DuoDate Business Hub</Text>
          <Text style={s.headerSub} numberOfLines={1}>Connect with couple-run businesses</Text>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Compose (verified businesses only) ───────────────────── */}
        {isVerifiedBusiness ? (
          <View style={s.section}>
            {!composeOpen ? (
              <TouchableOpacity
                style={[s.composeCta, { borderColor: colors.border }]}
                activeOpacity={0.85}
                onPress={() => { Haptics.selectionAsync(); setComposeOpen(true); }}
              >
                <LinearGradient
                  colors={["#6C3BFF", "#4A90E2"]}
                  style={s.composeIcon}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Feather name="plus" size={18} color="#fff" />
                </LinearGradient>
                <Text style={[s.composeCtaText, { color: colors.mutedForeground }]}>
                  Share an update, offer or collaboration…
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={[s.composeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[s.composeTitle, { color: colors.foreground }]}>Create a post</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.typeRow}>
                  {POST_TYPES.map((t) => {
                    const sel = postType === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[s.typeChip, {
                          backgroundColor: sel ? colors.primary + "15" : colors.muted,
                          borderColor: sel ? colors.primary : colors.border,
                        }]}
                        onPress={() => { Haptics.selectionAsync(); setPostType(t); }}
                      >
                        <Text style={[s.typeChipText, { color: sel ? colors.primary : colors.mutedForeground }]}>
                          {POST_TYPE_LABEL[t]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <TextInput
                  style={[s.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                  placeholder="Title"
                  placeholderTextColor={colors.mutedForeground}
                  value={title}
                  onChangeText={setTitle}
                  maxLength={80}
                />
                <TextInput
                  style={[s.input, s.inputMulti, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                  placeholder="What would you like to share?"
                  placeholderTextColor={colors.mutedForeground}
                  value={body}
                  onChangeText={setBody}
                  multiline
                  maxLength={400}
                />
                <View style={s.composeActions}>
                  <TouchableOpacity
                    style={[s.cancelBtn, { borderColor: colors.border }]}
                    onPress={() => { setComposeOpen(false); setTitle(""); setBody(""); }}
                  >
                    <Text style={[s.cancelBtnText, { color: colors.mutedForeground }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.postBtn, { backgroundColor: title.trim() && body.trim() ? colors.primary : colors.muted }]}
                    onPress={handleSubmitPost}
                    disabled={!title.trim() || !body.trim()}
                  >
                    <Text style={[s.postBtnText, { color: title.trim() && body.trim() ? "#fff" : colors.mutedForeground }]}>
                      Post
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        ) : (
          <View style={s.section}>
            <View style={[s.gateNote, { backgroundColor: colors.primary + "0D", borderColor: colors.border }]}>
              <Feather name="info" size={16} color={colors.primary} />
              <Text style={[s.gateNoteText, { color: colors.mutedForeground }]}>
                Only verified business accounts can post & connect. Add a verified business to your profile to join in.
              </Text>
            </View>
          </View>
        )}

        {/* ── Businesses rail ──────────────────────────────────────── */}
        <View style={s.sectionHeaderRow}>
          <Text style={[s.sectionHeader, { color: colors.foreground }]}>Businesses on DuoDate</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.rail}
        >
          {MOCK_BUSINESSES.map((biz) => {
            const state = businessConnections[biz.id];
            return (
              <View key={biz.id} style={[s.bizCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <LinearGradient
                  colors={biz.gradient}
                  style={s.bizLogo}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={s.bizLogoEmoji}>{biz.logoEmoji}</Text>
                </LinearGradient>
                <View style={s.bizNameRow}>
                  <Text style={[s.bizName, { color: colors.foreground }]} numberOfLines={1}>{biz.name}</Text>
                  {biz.verified && <Feather name="check-circle" size={14} color={colors.verified} />}
                </View>
                <Text style={[s.bizOwners, { color: colors.mutedForeground }]} numberOfLines={1}>{biz.owners}</Text>
                <View style={s.bizMetaRow}>
                  <Feather name="briefcase" size={11} color={colors.mutedForeground} />
                  <Text style={[s.bizMeta, { color: colors.mutedForeground }]} numberOfLines={1}>{biz.industry}</Text>
                </View>
                <View style={s.bizMetaRow}>
                  <Feather name="map-pin" size={11} color={colors.mutedForeground} />
                  <Text style={[s.bizMeta, { color: colors.mutedForeground }]} numberOfLines={1}>{biz.location}</Text>
                </View>
                <View style={s.bizRatingRow}>
                  <Feather name="star" size={12} color="#FF9500" />
                  <Text style={[s.bizRating, { color: colors.foreground }]}>{biz.rating.toFixed(1)}</Text>
                  <Text style={[s.bizReviews, { color: colors.mutedForeground }]}>({biz.reviews})</Text>
                </View>
                <TouchableOpacity
                  style={[s.connectBtn, {
                    backgroundColor: state === "connected"
                      ? colors.success + "18"
                      : state === "pending"
                        ? colors.muted
                        : isVerifiedBusiness ? colors.primary : colors.muted,
                    borderColor: state === "connected" ? colors.success + "40" : colors.border,
                  }]}
                  activeOpacity={isVerifiedBusiness && !state ? 0.85 : 1}
                  disabled={!isVerifiedBusiness || !!state}
                  onPress={() => handleConnect(biz.id)}
                >
                  <Feather
                    name={state === "connected" ? "check" : state === "pending" ? "clock" : "user-plus"}
                    size={13}
                    color={
                      state === "connected" ? colors.success
                      : state === "pending" ? colors.mutedForeground
                      : isVerifiedBusiness ? "#fff" : colors.mutedForeground
                    }
                  />
                  <Text style={[s.connectBtnText, {
                    color:
                      state === "connected" ? colors.success
                      : state === "pending" ? colors.mutedForeground
                      : isVerifiedBusiness ? "#fff" : colors.mutedForeground,
                  }]}>
                    {state === "connected" ? "Connected" : state === "pending" ? "Pending" : "Connect"}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </ScrollView>

        {/* ── Feed ─────────────────────────────────────────────────── */}
        <View style={s.sectionHeaderRow}>
          <Text style={[s.sectionHeader, { color: colors.foreground }]}>Latest from the community</Text>
        </View>
        <View style={s.feed}>
          {sortedPosts.map((post) => {
            const biz = resolvePostBusiness(post);
            const liked = likedBusinessPosts.includes(post.id);
            const saved = savedBusinessPosts.includes(post.id);
            const likeCount = post.likes + (liked ? 1 : 0);
            return (
              <View key={post.id} style={[s.postCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <LinearGradient
                  colors={post.gradient}
                  style={s.postBanner}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <View style={s.postTypeTag}>
                    <Text style={s.postTypeTagText}>{POST_TYPE_LABEL[post.type]}</Text>
                  </View>
                </LinearGradient>

                <View style={s.postBody}>
                  <View style={s.postBizRow}>
                    <View style={[s.postBizLogo, { backgroundColor: colors.muted }]}>
                      <Text style={s.postBizLogoEmoji}>{biz.logoEmoji}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={s.postBizNameRow}>
                        <Text style={[s.postBizName, { color: colors.foreground }]} numberOfLines={1}>{biz.name}</Text>
                        {biz.verified && <Feather name="check-circle" size={13} color={colors.verified} />}
                      </View>
                      <Text style={[s.postBizMeta, { color: colors.mutedForeground }]} numberOfLines={1}>
                        {[biz.industry, biz.location].filter(Boolean).join(" · ")}
                      </Text>
                    </View>
                    <Text style={[s.postTime, { color: colors.mutedForeground }]}>{timeAgo(post.timestamp)}</Text>
                  </View>

                  <Text style={[s.postTitle, { color: colors.foreground }]}>{post.title}</Text>
                  <Text style={[s.postText, { color: colors.mutedForeground }]}>{post.body}</Text>

                  <View style={[s.actionRow, { borderTopColor: colors.border }]}>
                    <TouchableOpacity
                      style={s.actionBtn}
                      onPress={() => { Haptics.selectionAsync(); toggleBusinessLike(post.id); }}
                    >
                      <Feather name="heart" size={17} color={liked ? colors.primary : colors.mutedForeground} />
                      <Text style={[s.actionText, { color: liked ? colors.primary : colors.mutedForeground }]}>{likeCount}</Text>
                    </TouchableOpacity>
                    <View style={s.actionBtn}>
                      <Feather name="message-circle" size={17} color={colors.mutedForeground} />
                      <Text style={[s.actionText, { color: colors.mutedForeground }]}>{post.comments}</Text>
                    </View>
                    <TouchableOpacity style={s.actionBtn} onPress={() => handleShare(post)}>
                      <Feather name="share-2" size={17} color={colors.mutedForeground} />
                      <Text style={[s.actionText, { color: colors.mutedForeground }]}>Share</Text>
                    </TouchableOpacity>
                    <View style={{ flex: 1 }} />
                    <TouchableOpacity
                      style={s.actionBtn}
                      onPress={() => { Haptics.selectionAsync(); toggleBusinessSave(post.id); }}
                    >
                      <Feather name="bookmark" size={17} color={saved ? colors.accent : colors.mutedForeground} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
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
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(0,0,0,0.04)",
    borderWidth: 1.5,
    borderColor: "rgba(108,59,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#15101F" },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", marginTop: 1 },

  section: { paddingHorizontal: 16, paddingTop: 16 },
  sectionHeaderRow: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 10 },
  sectionHeader: { fontSize: 17, fontFamily: "Inter_700Bold" },

  composeCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  composeIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  composeCtaText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },

  composeCard: { borderRadius: 18, borderWidth: 1.5, padding: 16, gap: 12 },
  composeTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  typeRow: { gap: 8, paddingVertical: 2 },
  typeChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  typeChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, fontFamily: "Inter_400Regular" },
  inputMulti: { minHeight: 90, textAlignVertical: "top" },
  composeActions: { flexDirection: "row", gap: 12, marginTop: 2 },
  cancelBtn: { flex: 1, paddingVertical: 13, borderRadius: 14, borderWidth: 1.5, alignItems: "center" },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  postBtn: { flex: 2, paddingVertical: 13, borderRadius: 14, alignItems: "center" },
  postBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },

  gateNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  gateNoteText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 19 },

  rail: { paddingHorizontal: 16, gap: 12, paddingBottom: 4 },
  bizCard: { width: 200, borderRadius: 18, borderWidth: 1.5, padding: 14, gap: 4 },
  bizLogo: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  bizLogoEmoji: { fontSize: 26 },
  bizNameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  bizName: { flexShrink: 1, fontSize: 15, fontFamily: "Inter_700Bold" },
  bizOwners: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 4 },
  bizMetaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  bizMeta: { flex: 1, fontSize: 12, fontFamily: "Inter_500Medium" },
  bizRatingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6, marginBottom: 4 },
  bizRating: { fontSize: 13, fontFamily: "Inter_700Bold" },
  bizReviews: { fontSize: 12, fontFamily: "Inter_400Regular" },
  connectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  connectBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  feed: { paddingHorizontal: 16, gap: 16 },
  postCard: { borderRadius: 18, borderWidth: 1.5, overflow: "hidden" },
  postBanner: { height: 84, justifyContent: "flex-start", alignItems: "flex-start", padding: 12 },
  postTypeTag: { backgroundColor: "rgba(255,255,255,0.92)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  postTypeTagText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#15101F" },
  postBody: { padding: 16, gap: 8 },
  postBizRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  postBizLogo: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  postBizLogoEmoji: { fontSize: 20 },
  postBizNameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  postBizName: { flexShrink: 1, fontSize: 14, fontFamily: "Inter_700Bold" },
  postBizMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  postTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  postTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginTop: 2 },
  postText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 18, borderTopWidth: 1, paddingTop: 12, marginTop: 4 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
