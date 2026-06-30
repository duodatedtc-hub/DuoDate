import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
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
  POST_TYPE_LABEL,
  getBusiness,
  type BusinessPost,
} from "@/data/businessData";

function isImageUri(value?: string): boolean {
  return !!value && /^(file|https?|data|content|assets-library|ph):/.test(value);
}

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
  industry?: string;
  location?: string;
  logoEmoji: string;
  logoImage?: string;
  gradient: [string, string];
  verified: boolean;
}

export default function BusinessFeedScreen() {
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
  const {
    profile,
    businessPosts,
    likedBusinessPosts,
    toggleBusinessLike,
    savedBusinessPosts,
    toggleBusinessSave,
    businessComments,
    addBusinessComment,
    sharedBusinessPosts,
    shareBusinessPost,
    businessPollVotes,
    voteBusinessPoll,
  } = useApp();

  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");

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
      const logoIsImage = isImageUri(biz?.logo);
      return {
        name: biz?.name ?? profile?.accountName ?? "Your Business",
        industry: biz?.industry,
        location: biz?.location,
        logoEmoji: logoIsImage ? "💼" : (biz?.logo ?? "💼"),
        logoImage: logoIsImage ? biz?.logo : undefined,
        gradient: post.gradient,
        verified: !!biz?.verified,
      };
    }
    const biz = getBusiness(post.businessId);
    return {
      name: biz?.name ?? "Business",
      industry: biz?.industry,
      location: biz?.location,
      logoEmoji: biz?.logoEmoji ?? "💼",
      gradient: biz?.gradient ?? post.gradient,
      verified: !!biz?.verified,
    };
  }

  function goToChat(businessId: string) {
    Haptics.selectionAsync();
    router.push(`/chat/${getBusiness(businessId)?.coupleId ?? businessId}` as any);
  }

  async function handleShare(post: BusinessPost) {
    Haptics.selectionAsync();
    shareBusinessPost(post.id);
    try {
      await Share.share({ message: `${post.title}\n\n${post.body}\n\nvia DuoDate Business Hub` });
    } catch (_) {}
  }

  function openComments(postId: string) {
    Haptics.selectionAsync();
    setCommentDraft("");
    setCommentPostId(postId);
  }

  function handleSendComment() {
    if (!commentPostId || !commentDraft.trim()) return;
    addBusinessComment(commentPostId, commentDraft.trim());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCommentDraft("");
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#000000" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Business Feed</Text>
          <Text style={s.headerSub} numberOfLines={1}>Updates from couple-run businesses</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40, paddingTop: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {sortedPosts.length === 0 ? (
          <View style={s.emptyState}>
            <View style={[s.emptyIcon, { backgroundColor: c.primary + "12" }]}>
              <Feather name="activity" size={26} color={c.primary} />
            </View>
            <Text style={[s.emptyTitle, { color: c.foreground }]}>No posts yet</Text>
            <Text style={[s.emptyText, { color: c.mutedForeground }]}>
              When businesses share updates, offers and stories, they'll show up here.
            </Text>
          </View>
        ) : (
          <View style={s.feed}>
            {sortedPosts.map((post) => {
              const biz = resolvePostBusiness(post);
              const liked = likedBusinessPosts.includes(post.id);
              const saved = savedBusinessPosts.includes(post.id);
              const likeCount = post.likes + (liked ? 1 : 0);
              const commentCount = post.comments + (businessComments[post.id]?.length ?? 0);
              const shared = sharedBusinessPosts.includes(post.id);
              const shareCount = post.shares ?? 0;
              const isVideo = post.mediaKind === "video";
              const votedOption = businessPollVotes[post.id];
              const totalVotes = post.poll?.reduce((sum, o) => sum + o.votes, 0) ?? 0;

              return (
                <View key={post.id} style={[s.postCard, { backgroundColor: c.card, borderColor: c.border }]}>
                  {/* ── Media / banner ── */}
                  {isVideo ? (
                    <LinearGradient
                      colors={post.gradient}
                      style={s.postBanner}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      {isImageUri(post.image) ? (
                        <Image source={{ uri: post.image }} style={s.postBannerImg} />
                      ) : null}
                      <View style={s.videoOverlay}>
                        <Feather name="play-circle" size={44} color="#FFFFFF" />
                      </View>
                      <View style={[s.postTypeTagFloat, s.videoTag]}>
                        <Feather name="video" size={11} color="#FFFFFF" />
                        <Text style={s.postTypeTagText}>Video</Text>
                      </View>
                    </LinearGradient>
                  ) : isImageUri(post.image) ? (
                    <View style={s.postImageBanner}>
                      <Image source={{ uri: post.image }} style={s.postImageBannerImg} />
                      <View style={s.postTypeTagFloat}>
                        <Text style={s.postTypeTagText}>{POST_TYPE_LABEL[post.type]}</Text>
                      </View>
                    </View>
                  ) : (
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
                  )}

                  <View style={s.postBody}>
                    <View style={s.postBizRow}>
                      <View style={[s.postBizLogo, { backgroundColor: c.muted }]}>
                        {biz.logoImage ? (
                          <Image source={{ uri: biz.logoImage }} style={s.postBizLogoImg} />
                        ) : (
                          <Text style={s.postBizLogoEmoji}>{biz.logoEmoji}</Text>
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={s.postBizNameRow}>
                          <Text style={[s.postBizName, { color: c.foreground }]} numberOfLines={1}>{biz.name}</Text>
                          {biz.verified && <Feather name="check-circle" size={13} color="#4A90E2" />}
                        </View>
                        <Text style={[s.postBizMeta, { color: c.mutedForeground }]} numberOfLines={1}>
                          {[biz.industry, biz.location].filter(Boolean).join(" · ")}
                        </Text>
                      </View>
                      <Text style={[s.postTime, { color: c.mutedForeground }]}>{timeAgo(post.timestamp)}</Text>
                    </View>

                    <View style={s.postTitleRow}>
                      <Text style={[s.postTitle, { color: c.foreground }]}>{post.title}</Text>
                      <View style={[s.typeChipInline, { backgroundColor: c.primary + "12", borderColor: c.primary + "26" }]}>
                        <Text style={[s.typeChipInlineText, { color: c.primary }]}>{POST_TYPE_LABEL[post.type]}</Text>
                      </View>
                    </View>
                    <Text style={[s.postText, { color: c.mutedForeground }]}>{post.body}</Text>

                    {/* ── Product price tag ── */}
                    {post.type === "product" && post.price ? (
                      <View style={[s.priceTag, { backgroundColor: c.primary + "12", borderColor: c.primary + "26" }]}>
                        <Feather name="tag" size={14} color={c.primary} />
                        <Text style={[s.priceTagText, { color: c.primary }]}>{post.price}</Text>
                      </View>
                    ) : null}

                    {/* ── Poll ── */}
                    {post.type === "poll" && post.poll ? (
                      <View style={s.pollWrap}>
                        {post.poll.map((option) => {
                          const voted = !!votedOption;
                          const isChosen = votedOption === option.id;
                          const pct = totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0;
                          return (
                            <TouchableOpacity
                              key={option.id}
                              activeOpacity={voted ? 1 : 0.85}
                              disabled={voted}
                              onPress={() => { Haptics.selectionAsync(); voteBusinessPoll(post.id, option.id); }}
                              style={[s.pollOption, {
                                borderColor: isChosen ? c.primary : c.border,
                                backgroundColor: c.muted,
                              }]}
                            >
                              {voted ? (
                                <View
                                  style={[s.pollFill, {
                                    width: `${pct}%`,
                                    backgroundColor: isChosen ? c.primary + "22" : "rgba(21,16,31,0.06)",
                                  }]}
                                  pointerEvents="none"
                                />
                              ) : null}
                              <View style={s.pollOptionRow}>
                                <Text style={[s.pollLabel, { color: isChosen ? c.primary : c.foreground }]} numberOfLines={1}>
                                  {option.label}
                                </Text>
                                {voted ? (
                                  <View style={s.pollResultRight}>
                                    {isChosen ? <Feather name="check" size={13} color={c.primary} /> : null}
                                    <Text style={[s.pollPct, { color: isChosen ? c.primary : c.mutedForeground }]}>{pct}%</Text>
                                  </View>
                                ) : null}
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                        <Text style={[s.pollMeta, { color: c.mutedForeground }]}>
                          {votedOption
                            ? `${totalVotes} ${totalVotes === 1 ? "vote" : "votes"}`
                            : "Tap an option to vote"}
                        </Text>
                      </View>
                    ) : null}

                    <View style={[s.actionRow, { borderTopColor: c.border }]}>
                      <TouchableOpacity
                        style={s.actionBtn}
                        onPress={() => { Haptics.selectionAsync(); toggleBusinessLike(post.id); }}
                      >
                        <Feather name="heart" size={17} color={liked ? c.primary : c.mutedForeground} />
                        <Text style={[s.actionText, { color: liked ? c.primary : c.mutedForeground }]}>{likeCount}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={s.actionBtn} onPress={() => openComments(post.id)}>
                        <Feather name="message-circle" size={17} color={c.mutedForeground} />
                        <Text style={[s.actionText, { color: c.mutedForeground }]}>{commentCount}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={s.actionBtn} onPress={() => handleShare(post)}>
                        <Feather name="share-2" size={17} color={shared ? c.primary : c.mutedForeground} />
                        <Text style={[s.actionText, { color: shared ? c.primary : c.mutedForeground }]}>{shareCount}</Text>
                      </TouchableOpacity>
                      <View style={{ flex: 1 }} />
                      <TouchableOpacity
                        style={s.actionBtn}
                        onPress={() => { Haptics.selectionAsync(); toggleBusinessSave(post.id); }}
                      >
                        <Feather name="bookmark" size={17} color={saved ? c.primary : c.mutedForeground} />
                      </TouchableOpacity>
                    </View>

                    {post.businessId !== "me" && (
                      <TouchableOpacity
                        style={[s.messageBtn, { borderColor: c.border }]}
                        activeOpacity={0.85}
                        onPress={() => goToChat(post.businessId)}
                      >
                        <Feather name="message-square" size={15} color={c.primary} />
                        <Text style={[s.messageBtnText, { color: c.primary }]}>Message</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={commentPostId !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setCommentPostId(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={s.commentOverlay}
        >
          <TouchableOpacity
            style={s.commentBackdrop}
            activeOpacity={1}
            onPress={() => setCommentPostId(null)}
          />
          <View style={[s.commentSheet, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={s.commentHandle} />
            <View style={s.commentHeaderRow}>
              <Text style={[s.commentTitle, { color: c.foreground }]}>Comments</Text>
              <TouchableOpacity onPress={() => setCommentPostId(null)}>
                <Feather name="x" size={22} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>
            <ScrollView style={s.commentList} keyboardShouldPersistTaps="handled">
              {(commentPostId ? businessComments[commentPostId] ?? [] : []).length === 0 ? (
                <View style={s.commentEmpty}>
                  <Feather name="message-circle" size={32} color={c.mutedForeground} />
                  <Text style={[s.commentEmptyText, { color: c.mutedForeground }]}>
                    No comments yet. Be the first to reply.
                  </Text>
                </View>
              ) : (
                (commentPostId ? businessComments[commentPostId] ?? [] : []).map((cm) => (
                  <View key={cm.id} style={[s.commentItem, { borderBottomColor: c.border }]}>
                    <View style={[s.commentAvatar, { backgroundColor: c.primary + "1A" }]}>
                      <Feather name="user" size={15} color={c.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.commentAuthor, { color: c.foreground }]}>You</Text>
                      <Text style={[s.commentText, { color: c.foreground }]}>{cm.text}</Text>
                      <Text style={[s.commentTime, { color: c.mutedForeground }]}>{timeAgo(cm.timestamp)}</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
            <View style={[s.commentInputRow, { borderTopColor: c.border }]}>
              <TextInput
                style={[s.commentInput, { backgroundColor: c.muted, color: c.foreground }]}
                placeholder="Add a comment…"
                placeholderTextColor={c.mutedForeground}
                value={commentDraft}
                onChangeText={setCommentDraft}
                multiline
              />
              <TouchableOpacity
                style={[s.commentSend, { backgroundColor: commentDraft.trim() ? c.primary : c.muted }]}
                disabled={!commentDraft.trim()}
                onPress={handleSendComment}
              >
                <Feather name="send" size={18} color={commentDraft.trim() ? "#fff" : c.mutedForeground} />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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

  feed: { paddingHorizontal: 20, gap: 16 },
  postCard: {
    borderRadius: 20, borderWidth: 1, overflow: "hidden",
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  postBanner: { height: 120, padding: 12, justifyContent: "flex-start" },
  postBannerImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  videoOverlay: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.18)" },
  videoTag: { flexDirection: "row", alignItems: "center", gap: 4 },
  postImageBanner: { height: 180, position: "relative" },
  postImageBannerImg: { width: "100%", height: "100%" },
  postTypeTag: {
    alignSelf: "flex-start",
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.22)",
  },
  postTypeTagFloat: {
    position: "absolute", top: 12, left: 12,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  postTypeTagText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: 0.2 },

  postBody: { padding: 16, gap: 10 },
  postBizRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  postBizLogo: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  postBizLogoImg: { width: 40, height: 40, borderRadius: 12 },
  postBizLogoEmoji: { fontSize: 22 },
  postBizNameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  postBizName: { flexShrink: 1, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  postBizMeta: { fontSize: 12.5, fontFamily: "Inter_400Regular", marginTop: 1 },
  postTime: { fontSize: 12, fontFamily: "Inter_400Regular" },

  postTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  postTitle: { flex: 1, fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  typeChipInline: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  typeChipInlineText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  postText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },

  priceTag: {
    alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1,
  },
  priceTagText: { fontSize: 16, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },

  pollWrap: { gap: 8 },
  pollOption: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  pollFill: { ...StyleSheet.absoluteFillObject, right: undefined },
  pollOptionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 12, gap: 8 },
  pollLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  pollResultRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  pollPct: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  pollMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },

  actionRow: { flexDirection: "row", alignItems: "center", gap: 18, paddingTop: 12, borderTopWidth: 1 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  messageBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 12, borderRadius: 14, borderWidth: 1,
  },
  messageBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  emptyState: { alignItems: "center", paddingHorizontal: 40, paddingTop: 80, gap: 12 },
  emptyIcon: { width: 60, height: 60, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },

  commentOverlay: { flex: 1, justifyContent: "flex-end" },
  commentBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  commentSheet: {
    maxHeight: "78%", borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderWidth: 1, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16,
  },
  commentHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.12)", marginBottom: 10 },
  commentHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  commentTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  commentList: { maxHeight: 360 },
  commentEmpty: { alignItems: "center", gap: 10, paddingVertical: 36 },
  commentEmptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 20 },
  commentItem: { flexDirection: "row", gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  commentAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  commentAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  commentText: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: 2, lineHeight: 20 },
  commentTime: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 3 },
  commentInputRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, paddingTop: 12, borderTopWidth: 1 },
  commentInput: { flex: 1, maxHeight: 100, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, fontFamily: "Inter_400Regular" },
  commentSend: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
