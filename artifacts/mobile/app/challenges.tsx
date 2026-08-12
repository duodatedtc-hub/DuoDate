import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import React, { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { useShare } from "@/context/ShareContext";
import {
  challengeCategoryMeta,
  DIFFICULTY_COLORS,
  weeklyChallengeDeadline,
  type ChallengeCompletion,
} from "@/data/challengeData";
import { notify } from "@/utils/dialog";
import {
  cancelChallengeReminder,
  scheduleChallengeReminder,
} from "@/utils/challengeReminders";
import { captureMedia, pickMediaMulti, type PickedMedia } from "@/utils/media";


function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const hrs = Math.floor(m / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const d = Math.floor(hrs / 24);
  return `${d}d ago`;
}

export default function ChallengesScreen() {
  const insets = useSafeAreaInsets();
  const { shareContent } = useShare();
  const {
    weeklyChallenge,
    challengeCompletions,
    joinedChallenges,
    joinChallenge,
    leaveChallenge,
    completeChallenge,
    toggleChallengeLike,
    commentOnChallenge,
  } = useApp();

  const meta = challengeCategoryMeta(weeklyChallenge.category);
  const joined = joinedChallenges.includes(weeklyChallenge.id);

  // Frontend-only participant count: a stable base derived from the challenge
  // id, plus the current duo when they've joined.
  const joinedCount = useMemo(() => {
    let h = 0;
    for (let i = 0; i < weeklyChallenge.id.length; i++) {
      h = (h * 31 + weeklyChallenge.id.charCodeAt(i)) >>> 0;
    }
    return 60 + (h % 180) + (joined ? 1 : 0);
  }, [weeklyChallenge.id, joined]);

  // Live countdown to the challenge deadline (next Monday). Only ticks while the
  // reminder banner is visible (i.e. the duo has joined).
  const deadline = useMemo(
    () => weeklyChallengeDeadline(weeklyChallenge),
    [weeklyChallenge],
  );
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!joined) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, [joined]);

  const msLeft = Math.max(0, deadline - now);
  const runningOut = msLeft <= 24 * 60 * 60 * 1000; // final day
  const countdownLabel = useMemo(() => {
    if (msLeft <= 0) return "Time's up";
    const totalMins = Math.floor(msLeft / 60000);
    const days = Math.floor(totalMins / (60 * 24));
    const hours = Math.floor((totalMins % (60 * 24)) / 60);
    const mins = totalMins % 60;
    if (days > 0) return `${days}d ${hours}h left`;
    if (hours > 0) return `${hours}h ${mins}m left`;
    return `${mins}m left`;
  }, [msLeft]);

  // Schedule (or cancel) a "time running out" local reminder as the duo
  // joins/leaves the challenge.
  function handleJoin() {
    joinChallenge(weeklyChallenge.id);
    scheduleChallengeReminder(weeklyChallenge.id, weeklyChallenge.title, deadline);
  }
  function handleLeave() {
    leaveChallenge(weeklyChallenge.id);
    cancelChallengeReminder(weeklyChallenge.id);
  }

  const completions = useMemo(
    () =>
      challengeCompletions
        .filter((c) => c.challengeId === weeklyChallenge.id)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [challengeCompletions, weeklyChallenge.id],
  );

  // Complete modal
  const [completeOpen, setCompleteOpen] = useState(false);
  const [cMedia, setCMedia] = useState<PickedMedia[]>([]);
  const [cCaption, setCCaption] = useState("");
  const [cFeed, setCFeed] = useState(true);
  const [cStory, setCStory] = useState(false);

  // Comment modal
  const [commentOn, setCommentOn] = useState<ChallengeCompletion | null>(null);
  const [commentText, setCommentText] = useState("");

  function openComplete() {
    setCMedia([]);
    setCCaption("");
    setCFeed(true);
    setCStory(false);
    setCompleteOpen(true);
  }

  async function addMedia(fromCamera: boolean) {
    if (fromCamera) {
      const m = await captureMedia();
      if (m) setCMedia((prev) => [...prev, m]);
    } else {
      const m = await pickMediaMulti(6);
      if (m.length) setCMedia((prev) => [...prev, ...m]);
    }
  }

  function confirmComplete() {
    const media = cMedia.map((m) => ({ uri: m.uri, kind: m.kind, width: m.width, height: m.height }));
    completeChallenge(weeklyChallenge, {
      caption: cCaption.trim() || undefined,
      media: media.length ? media : undefined,
      shareToFeed: cFeed,
      shareToStory: cStory,
    });
    setCompleteOpen(false);
    notify("Challenge complete! 🎉", "Added to your DuoDate Passport.");
  }

  function submitComment() {
    if (!commentOn) return;
    commentOnChallenge(commentOn.id, commentText);
    setCommentText("");
    setCommentOn(null);
  }

  return (
    <View style={styles.container}>
      <PageHeader title="Weekly Challenge" subtitle="A fresh dare for you both, every Monday" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Featured challenge */}
        <View style={styles.hero}>
          <View style={styles.heroTopRow}>
            <View style={[styles.emojiWrap, { backgroundColor: meta.color }]}>
              <Text style={styles.emoji}>{weeklyChallenge.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroLabel}>THIS WEEK'S CHALLENGE</Text>
              <Text style={styles.heroTitle}>{weeklyChallenge.title}</Text>
            </View>
            <TouchableOpacity
              style={styles.heroShareBtn}
              onPress={() =>
                shareContent({
                  type: "challenge",
                  title: `${weeklyChallenge.emoji} ${weeklyChallenge.title}`,
                  body: `This week's DuoDate challenge: ${weeklyChallenge.description}`,
                })
              }
              activeOpacity={0.7}
            >
              <Feather name="share-2" size={18} color={activeColors().primary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.heroDesc}>{weeklyChallenge.description}</Text>

          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: meta.color }]}>
              <Feather name={meta.icon} size={12} color="#fff" />
              <Text style={styles.badgeText}>{weeklyChallenge.category}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: DIFFICULTY_COLORS[weeklyChallenge.difficulty] }]}>
              <Feather name="bar-chart-2" size={12} color="#fff" />
              <Text style={styles.badgeText}>{weeklyChallenge.difficulty}</Text>
            </View>
            <View style={[styles.badge, styles.badgeGhost]}>
              <Feather name="clock" size={12} color={activeColors().primary} />
              <Text style={[styles.badgeText, { color: activeColors().primary }]}>{weeklyChallenge.estimatedTime}</Text>
            </View>
          </View>

          <View style={styles.joinedStat}>
            <Feather name="users" size={14} color={activeColors().primary} />
            <Text style={styles.joinedStatText}>
              {joinedCount.toLocaleString()} duos joined this week
            </Text>
          </View>

          {joined && (
            <View style={[styles.reminder, runningOut && styles.reminderUrgent]}>
              <Feather
                name={runningOut ? "alert-triangle" : "clock"}
                size={15}
                color={runningOut ? "#B32922" : activeColors().primary}
              />
              <Text
                style={[styles.reminderText, runningOut && styles.reminderTextUrgent]}
              >
                {runningOut
                  ? `Time's running out — ${countdownLabel} to complete this challenge!`
                  : `Reminder set · ${countdownLabel} to complete this challenge`}
              </Text>
            </View>
          )}

          <View style={styles.heroActions}>
            {joined ? (
              <TouchableOpacity
                style={[styles.joinBtn, styles.joinedBtn]}
                onPress={handleLeave}
                activeOpacity={0.85}
              >
                <Feather name="check" size={15} color={activeColors().primary} />
                <Text style={[styles.joinBtnText, { color: activeColors().primary }]}>Joined</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.joinBtn}
                onPress={handleJoin}
                activeOpacity={0.85}
              >
                <Feather name="plus" size={15} color="#fff" />
                <Text style={styles.joinBtnText}>Join challenge</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.completeBtn} onPress={openComplete} activeOpacity={0.9}>
              <Feather name="camera" size={15} color="#fff" />
              <Text style={styles.completeBtnText}>Mark complete</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Completions feed */}
        <View style={styles.feedHeader}>
          <Text style={styles.feedTitle}>Completed by the community</Text>
          <Text style={styles.feedCount}>{completions.length}</Text>
        </View>

        {completions.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="award" size={26} color={activeColors().primary} />
            <Text style={styles.emptyText}>Be the first duo to complete this challenge!</Text>
          </View>
        ) : (
          completions.map((c) => (
            <View key={c.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{c.author.name.charAt(0)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.authorName} numberOfLines={1}>{c.author.name}</Text>
                    {c.author.verified ? (
                      <Feather name="check-circle" size={13} color={activeColors().primary} />
                    ) : null}
                  </View>
                  <Text style={styles.timeText}>{timeAgo(c.timestamp)}</Text>
                </View>
              </View>

              {c.caption ? <Text style={styles.caption}>{c.caption}</Text> : null}

              {c.media && c.media.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, marginTop: 10 }}
                >
                  {c.media.map((m, i) => (
                    <View key={i} style={styles.thumbWrap}>
                      <Image source={{ uri: m.uri }} style={styles.thumb} contentFit="cover" />
                      {m.kind === "video" ? (
                        <View style={styles.playBadge}>
                          <Feather name="play" size={12} color="#fff" />
                        </View>
                      ) : null}
                    </View>
                  ))}
                </ScrollView>
              ) : null}

              <View style={styles.socialRow}>
                <TouchableOpacity
                  style={styles.socialBtn}
                  onPress={() => toggleChallengeLike(c.id)}
                  activeOpacity={0.7}
                >
                  <Feather
                    name="heart"
                    size={16}
                    color={c.likedByMe ? "#B32922" : "rgba(0,0,0,0.55)"}
                  />
                  <Text style={[styles.socialText, c.likedByMe && { color: "#B32922" }]}>{c.likes}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.socialBtn}
                  onPress={() => {
                    setCommentText("");
                    setCommentOn(c);
                  }}
                  activeOpacity={0.7}
                >
                  <Feather name="message-circle" size={16} color="rgba(0,0,0,0.55)" />
                  <Text style={styles.socialText}>{c.comments.length}</Text>
                </TouchableOpacity>
              </View>

              {c.comments.length > 0 ? (
                <View style={styles.comments}>
                  {c.comments.map((cm) => (
                    <View key={cm.id} style={styles.commentRow}>
                      <Text style={styles.commentAuthor}>{cm.author.name}</Text>
                      <Text style={styles.commentText}>{cm.text}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>

      {/* Complete modal */}
      <Modal visible={completeOpen} animationType="slide" transparent onRequestClose={() => setCompleteOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Mark complete 🎉</Text>
            <Text style={styles.sheetSub} numberOfLines={2}>{weeklyChallenge.title}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Add photos or video (optional)</Text>
              <View style={styles.mediaBtnRow}>
                <TouchableOpacity style={styles.mediaBtn} onPress={() => addMedia(true)} activeOpacity={0.8}>
                  <Feather name="camera" size={15} color={activeColors().primary} />
                  <Text style={styles.mediaBtnText}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.mediaBtn} onPress={() => addMedia(false)} activeOpacity={0.8}>
                  <Feather name="image" size={15} color={activeColors().primary} />
                  <Text style={styles.mediaBtnText}>Gallery</Text>
                </TouchableOpacity>
              </View>
              {cMedia.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {cMedia.map((m, i) => (
                    <View key={i} style={styles.thumbWrap}>
                      <Image source={{ uri: m.uri }} style={styles.thumb} contentFit="cover" />
                      <TouchableOpacity
                        style={styles.thumbRemove}
                        onPress={() => setCMedia((prev) => prev.filter((_, j) => j !== i))}
                      >
                        <Feather name="x" size={11} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              ) : null}

              <Text style={styles.inputLabel}>Caption (optional)</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={cCaption}
                onChangeText={setCCaption}
                placeholder="How did it go? Add a few #hashtags"
                placeholderTextColor={activeColors().mutedForeground}
                multiline
              />

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { flex: 1 }]}>Share to feed</Text>
                <Switch value={cFeed} onValueChange={setCFeed} trackColor={{ true: activeColors().primary, false: "#ccc" }} />
              </View>
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { flex: 1 }]}>Add to our Story (24h)</Text>
                <Switch value={cStory} onValueChange={setCStory} trackColor={{ true: activeColors().primary, false: "#ccc" }} />
              </View>
              {cMedia.length === 0 && (cFeed || cStory) ? (
                <Text style={styles.hintText}>Add media to share to your feed or story.</Text>
              ) : null}
            </ScrollView>

            <View style={styles.sheetActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setCompleteOpen(false)} activeOpacity={0.8}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={confirmComplete} activeOpacity={0.9}>
                <Text style={styles.saveBtnText}>Complete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Comment modal */}
      <Modal visible={!!commentOn} animationType="slide" transparent onRequestClose={() => setCommentOn(null)}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <View style={styles.modalBackdrop}>
            <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>Add a comment</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={commentText}
                onChangeText={setCommentText}
                placeholder="Say something nice…"
                placeholderTextColor={activeColors().mutedForeground}
                multiline
                autoFocus
              />
              <View style={styles.sheetActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setCommentOn(null)} activeOpacity={0.8}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, !commentText.trim() && styles.saveBtnDisabled]}
                  onPress={submitComment}
                  disabled={!commentText.trim()}
                  activeOpacity={0.9}
                >
                  <Text style={styles.saveBtnText}>Post</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  hero: {
    margin: 16,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: "#F7F4FF",
  },
  heroTopRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  heroShareBtn: {
    width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: c.border, backgroundColor: "rgba(76,41,179,0.06)",
  },
  emojiWrap: {
    width: 54,
    height: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: { fontSize: 28 },
  heroLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: activeColors().primary,
    letterSpacing: 0.6,
  },
  heroTitle: { fontSize: 19, fontFamily: "Inter_700Bold", color: c.text, marginTop: 3, letterSpacing: -0.3 },
  heroDesc: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 20, marginTop: 14 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeGhost: { backgroundColor: c.card, borderWidth: 1, borderColor: activeColors().border },
  badgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },
  heroActions: { flexDirection: "row", gap: 10, marginTop: 18 },
  joinBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#15101F",
  },
  joinedBtn: { backgroundColor: c.card, borderWidth: 1, borderColor: activeColors().primary },
  joinedStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 14,
  },
  joinedStatText: { color: activeColors().primary, fontSize: 13, fontFamily: "Inter_600SemiBold" },
  reminder: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: activeColors().primary,
    backgroundColor: "#F1ECFB",
  },
  reminderUrgent: { borderColor: c.destructive, backgroundColor: "#FBECEA" },
  reminderText: {
    flex: 1,
    color: activeColors().primary,
    fontSize: 12.5,
    lineHeight: 17,
    fontFamily: "Inter_600SemiBold",
  },
  reminderTextUrgent: { color: c.destructive },
  joinBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  completeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: activeColors().primary,
  },
  completeBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  feedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 8,
  },
  feedTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  feedCount: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
  empty: { alignItems: "center", gap: 8, paddingVertical: 30, paddingHorizontal: 30 },
  emptyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center" },
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.card,
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: activeColors().primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  authorName: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: c.text },
  timeText: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  caption: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 20, marginTop: 10 },
  thumbWrap: { width: 84, height: 84, borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: activeColors().border },
  thumb: { width: "100%", height: "100%" },
  playBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbRemove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  socialRow: { flexDirection: "row", gap: 18, marginTop: 14 },
  socialBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  socialText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  comments: { marginTop: 12, gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border },
  commentRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  commentAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  commentText: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, flex: 1 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: activeColors().border,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#ddd",
    marginBottom: 12,
  },
  sheetTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text, marginBottom: 4 },
  sheetSub: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginBottom: 8 },
  inputLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 14, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 9,
    fontSize: 14.5,
    fontFamily: "Inter_400Regular",
    color: c.text,
    backgroundColor: c.card,
  },
  inputMultiline: { minHeight: 72, textAlignVertical: "top", marginTop: 6 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16 },
  switchLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: c.text },
  mediaBtnRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  mediaBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: "#F7F4FF",
  },
  mediaBtnText: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  hintText: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.accent, marginTop: 8 },
  sheetActions: { flexDirection: "row", gap: 12, marginTop: 16 },
  cancelBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.card,
  },
  cancelBtnText: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: c.text },
  saveBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: activeColors().primary,
  },
  saveBtnDisabled: { opacity: 0.4 },
  saveBtnText: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));
