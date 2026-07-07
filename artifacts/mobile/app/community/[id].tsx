import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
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
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { communityCategoryMeta } from "@/data/communityData";
import { confirmDialog, notify } from "@/utils/dialog";


function relative(iso: string) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return `${Math.floor(d / 7)}w ago`;
}

export default function CommunityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    communityQuestions,
    replyToQuestion,
    toggleQuestionLike,
    toggleReplyLike,
    toggleFollowQuestion,
    toggleSaveQuestion,
    reportQuestion,
  } = useApp();

  const question = useMemo(
    () => communityQuestions.find((q) => q.id === id),
    [communityQuestions, id],
  );

  const [reply, setReply] = useState("");

  if (!question) {
    return (
      <View style={styles.container}>
        <PageHeader title="Question" />
        <View style={styles.missing}>
          <Feather name="help-circle" size={28} color={activeColors().primary} />
          <Text style={styles.missingText}>This question is no longer available.</Text>
          <TouchableOpacity style={styles.backLink} onPress={() => router.back()} activeOpacity={0.8}>
            <Text style={styles.backLinkText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const meta = communityCategoryMeta(question.category);
  const replies = [...question.replies].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );

  function submitReply() {
    const text = reply.trim();
    if (!text) return;
    replyToQuestion(question!.id, text);
    setReply("");
  }

  async function onShare() {
    try {
      await Share.share({
        message: `"${question!.title}" — join the conversation on DuoDate's community.`,
      });
    } catch {
      // dismissed
    }
  }

  function onReport() {
    confirmDialog({
      title: "Report question",
      message: "Report this question for review? It will be hidden from your community feed.",
      confirmText: "Report",
      destructive: true,
      onConfirm: () => {
        reportQuestion(question!.id);
        notify("Reported", "Thanks — our team will take a look.");
        router.back();
      },
    });
  }

  return (
    <View style={styles.container}>
      <PageHeader title="Question" subtitle={question.category} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={90}
      >
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Question */}
          <View style={styles.qCard}>
            <View style={styles.qHead}>
              <View style={[styles.catPill, { backgroundColor: meta.color }]}>
                <Feather name={meta.icon} size={11} color="#fff" />
                <Text style={styles.catPillText}>{question.category}</Text>
              </View>
              <TouchableOpacity onPress={onReport} hitSlop={8}>
                <Feather name="flag" size={16} color="rgba(0,0,0,0.4)" />
              </TouchableOpacity>
            </View>

            <Text style={styles.qTitle}>{question.title}</Text>
            {question.body ? <Text style={styles.qBody}>{question.body}</Text> : null}

            <View style={styles.authorRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{question.author.name.slice(0, 1).toUpperCase()}</Text>
              </View>
              <Text style={styles.authorName} numberOfLines={1}>
                {question.author.name}
              </Text>
              {question.author.verified ? <Feather name="check-circle" size={13} color="#34659E" /> : null}
              {question.author.business ? (
                <View style={styles.bizTag}>
                  <Text style={styles.bizTagText}>Business</Text>
                </View>
              ) : null}
              <Text style={styles.timeText}>· {relative(question.timestamp)}</Text>
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => toggleQuestionLike(question.id)} activeOpacity={0.7}>
                <Feather name="heart" size={16} color={question.likedByMe ? "#B32922" : "rgba(0,0,0,0.55)"} />
                <Text style={[styles.actionText, question.likedByMe && { color: "#B32922" }]}>{question.likes}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => toggleFollowQuestion(question.id)} activeOpacity={0.7}>
                <Feather name="bell" size={16} color={question.followedByMe ? activeColors().primary : "rgba(0,0,0,0.55)"} />
                <Text style={[styles.actionText, question.followedByMe && { color: activeColors().primary }]}>
                  {question.followedByMe ? "Following" : "Follow"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => toggleSaveQuestion(question.id)} activeOpacity={0.7}>
                <Feather name="bookmark" size={16} color={question.savedByMe ? activeColors().primary : "rgba(0,0,0,0.55)"} />
                <Text style={[styles.actionText, question.savedByMe && { color: activeColors().primary }]}>
                  {question.savedByMe ? "Saved" : "Save"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtnEnd} onPress={onShare} activeOpacity={0.7}>
                <Feather name="share-2" size={16} color="rgba(0,0,0,0.55)" />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.repliesLabel}>
            {replies.length} {replies.length === 1 ? "reply" : "replies"}
          </Text>

          {replies.length === 0 ? (
            <View style={styles.noReplies}>
              <Text style={styles.noRepliesText}>No replies yet. Be the first to help!</Text>
            </View>
          ) : (
            replies.map((r) => (
              <View key={r.id} style={styles.replyCard}>
                <View style={styles.replyHead}>
                  <View style={[styles.avatar, styles.avatarSm]}>
                    <Text style={styles.avatarText}>{r.author.name.slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <Text style={styles.replyAuthor} numberOfLines={1}>
                    {r.author.name}
                  </Text>
                  {r.author.verified ? <Feather name="check-circle" size={11} color="#34659E" /> : null}
                  {r.author.business ? (
                    <View style={styles.bizTag}>
                      <Text style={styles.bizTagText}>Business</Text>
                    </View>
                  ) : null}
                  <Text style={styles.timeText}>· {relative(r.timestamp)}</Text>
                </View>
                <Text style={styles.replyText}>{r.text}</Text>
                <TouchableOpacity
                  style={styles.replyLike}
                  onPress={() => toggleReplyLike(question.id, r.id)}
                  activeOpacity={0.7}
                >
                  <Feather name="heart" size={13} color={r.likedByMe ? "#B32922" : "rgba(0,0,0,0.45)"} />
                  <Text style={[styles.replyLikeText, r.likedByMe && { color: "#B32922" }]}>{r.likes}</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </ScrollView>

        {/* Reply composer */}
        <View style={[styles.composer, { paddingBottom: insets.bottom + 8 }]}>
          <TextInput
            style={styles.composerInput}
            value={reply}
            onChangeText={setReply}
            placeholder="Share your advice…"
            placeholderTextColor={activeColors().mutedForeground}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, !reply.trim() && styles.sendBtnDisabled]}
            onPress={submitReply}
            disabled={!reply.trim()}
            activeOpacity={0.85}
          >
            <Feather name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  missing: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 40 },
  missingText: { fontSize: 14.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center" },
  backLink: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, backgroundColor: activeColors().primary },
  backLinkText: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
  qCard: {
    margin: 16,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.card,
  },
  qHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  catPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  qTitle: { fontSize: 19, fontFamily: "Inter_600SemiBold", color: c.text, lineHeight: 26 },
  qBody: { fontSize: 14.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 10, lineHeight: 21 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 14 },
  avatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: activeColors().primary, alignItems: "center", justifyContent: "center" },
  avatarSm: { width: 26, height: 26, borderRadius: 13 },
  avatarText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
  authorName: { fontSize: 13.5, fontFamily: "Inter_500Medium", color: c.text, maxWidth: 150 },
  bizTag: { backgroundColor: "#15101F", borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  bizTagText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#fff" },
  timeText: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionBtnEnd: { marginLeft: "auto" },
  actionText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  repliesLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: c.mutedForeground,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  noReplies: { alignItems: "center", paddingVertical: 24 },
  noRepliesText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  replyCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: "#FAFAFC",
  },
  replyHead: { flexDirection: "row", alignItems: "center", gap: 7 },
  replyAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, maxWidth: 150 },
  replyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 8, lineHeight: 20 },
  replyLike: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 10 },
  replyLikeText: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: activeColors().border,
    backgroundColor: c.card,
  },
  composerInput: {
    flex: 1,
    maxHeight: 100,
    minHeight: 44,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 12 : 8,
    paddingBottom: Platform.OS === "ios" ? 12 : 8,
    fontSize: 14.5,
    fontFamily: "Inter_400Regular",
    color: c.text,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: activeColors().primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: { opacity: 0.4 },
}));
