import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import DuoAnswerCard from "@/components/DuoAnswerCard";
import DuoAnswerInput, { type DuoAnswerPayload } from "@/components/DuoAnswerInput";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import {
  currentDailyQuestion,
  currentWeeklyChallenge,
  dailyInstanceId,
  dailyPeriodIndex,
  duoCategoryMeta,
  msUntilNextDaily,
  sentQuestionResponders,
  weeklyChallengeInstanceId,
} from "@/data/duoConnectData";

const REACTIONS = ["❤️", "😂", "😮", "👏", "🔥"];

function formatCountdown(ms: number) {
  const hours = Math.floor(ms / (60 * 60 * 1000));
  if (hours >= 24) {
    const d = Math.floor(hours / 24);
    return `${d}d ${hours % 24}h`;
  }
  if (hours >= 1) return `${hours}h`;
  const mins = Math.max(1, Math.floor(ms / (60 * 1000)));
  return `${mins}m`;
}

export default function DuoConnectScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile,
    duoConnect,
    answerDuoConnect,
    reactDuoConnect,
    commentDuoConnect,
    toggleDuoFavourite,
    completeWeeklyChallenge,
  } = useApp();

  const members = useMemo(() => {
    if (!profile) return [];
    return [profile.name1, profile.name2, ...(profile.groupMembers ?? [])]
      .map((n) => n?.trim())
      .filter((n): n is string => !!n);
  }, [profile]);

  const [activeMember, setActiveMember] = useState<string>(members[0] ?? "");
  const [commentText, setCommentText] = useState("");
  const speaker = activeMember || members[0] || "You";

  const accountType = profile?.accountType;
  const anchor = duoConnect.anchor;
  const question = useMemo(
    () => currentDailyQuestion(anchor, accountType),
    [anchor, accountType],
  );
  const instanceId = useMemo(() => dailyInstanceId(anchor), [anchor]);
  const cat = duoCategoryMeta(question.category);

  const answers = duoConnect.answers[instanceId] ?? [];
  const answeredBy = new Set(answers.map((a) => a.member));
  const myAnswer = answers.find((a) => a.member === speaker);
  const everyoneAnswered = members.length > 0 && members.every((m) => answeredBy.has(m));
  const revealed = everyoneAnswered;

  const reactions = duoConnect.reactions[instanceId] ?? [];
  const myReaction = reactions.find((r) => r.member === speaker)?.emoji;
  const comments = duoConnect.comments[instanceId] ?? [];
  const isFavourite = duoConnect.favourites.includes(instanceId);

  // Weekly challenge for the current window.
  const challenge = useMemo(
    () => currentWeeklyChallenge(duoConnect.challengeAnchor),
    [duoConnect.challengeAnchor],
  );
  const weekId = useMemo(
    () => weeklyChallengeInstanceId(duoConnect.challengeAnchor),
    [duoConnect.challengeAnchor],
  );
  const challengeDone = duoConnect.completedChallenges.includes(weekId);

  // ── Derived stats ──
  const stats = useMemo(() => {
    const entries = Object.entries(duoConnect.answers);
    let completed = 0;
    const perMember: Record<string, number> = {};
    for (const [id, ans] of entries) {
      const who = new Set(ans.map((a) => a.member));
      // A question counts as completed once its canonical responders answered:
      // sent questions use asker+recipient (or everyone); dailies need all members.
      const sent = duoConnect.sent.find((s) => s.id === id);
      const responders = sent ? sentQuestionResponders(sent, members) : members;
      if (responders.length > 0 && responders.every((m) => who.has(m))) completed += 1;
      for (const a of ans) perMember[a.member] = (perMember[a.member] ?? 0) + 1;
    }
    // Current streak: consecutive completed daily windows ending at the latest.
    let streak = 0;
    const nowIdx = dailyPeriodIndex(anchor);
    for (let i = nowIdx; i >= 0; i--) {
      const ans = duoConnect.answers[`daily-${i}`] ?? [];
      const who = new Set(ans.map((a) => a.member));
      if (members.length > 0 && members.every((m) => who.has(m))) streak += 1;
      else break;
    }
    let topMember = "";
    let topCount = 0;
    for (const [m, c] of Object.entries(perMember)) {
      if (c > topCount) {
        topCount = c;
        topMember = m;
      }
    }
    return {
      completed,
      challenges: duoConnect.completedChallenges.length,
      streak,
      favourites: duoConnect.favourites.length,
      topMember,
    };
  }, [duoConnect, members, anchor]);

  const countdown = formatCountdown(msUntilNextDaily(anchor));

  function submitAnswer(payload: DuoAnswerPayload) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    answerDuoConnect(instanceId, {
      member: speaker,
      type: question.type,
      at: new Date().toISOString(),
      ...payload,
    });
  }

  function handleComment() {
    if (!commentText.trim()) return;
    commentDuoConnect(instanceId, speaker, commentText.trim());
    setCommentText("");
  }

  if (!profile) return null;

  return (
    <View style={styles.container}>
      <PageHeader title="Duo Connect" subtitle="Private · just your account" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Speaking-as selector */}
        {members.length > 1 && (
          <View style={styles.speakerBar}>
            <Text style={styles.speakerLabel}>You're</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.speakerChips}>
              {members.map((m) => {
                const active = m === speaker;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.speakerChip, active && styles.speakerChipActive]}
                    onPress={() => {
                      setActiveMember(m);
                      Haptics.selectionAsync();
                    }}
                    activeOpacity={0.85}
                  >
                    {answeredBy.has(m) && (
                      <Feather name="check" size={12} color={active ? "#fff" : activeColors().primary} />
                    )}
                    <Text style={[styles.speakerChipText, active && styles.speakerChipTextActive]} numberOfLines={1}>
                      {m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Current question card */}
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <View style={styles.catChip}>
              <Text style={styles.catChipText}>{cat.emoji} {cat.label}</Text>
            </View>
            <TouchableOpacity onPress={() => toggleDuoFavourite(instanceId)} activeOpacity={0.7} hitSlop={8}>
              <Feather name="star" size={20} color={isFavourite ? activeColors().primary : "rgba(0,0,0,0.3)"} />
            </TouchableOpacity>
          </View>

          <Text style={styles.prompt}>{question.prompt}</Text>
          <Text style={styles.meta}>Next question in {countdown}</Text>

          {!revealed && (
            <>
              <View style={styles.progressRow}>
                <Feather name="lock" size={13} color="rgba(0,0,0,0.5)" />
                <Text style={styles.progressText}>
                  {answers.length} of {members.length} answered · everyone answers to reveal
                </Text>
              </View>
              {myAnswer ? (
                <View style={styles.waiting}>
                  <Feather name="check-circle" size={16} color={activeColors().primary} />
                  <Text style={styles.waitingText}>
                    You've answered. Waiting for {members.filter((m) => !answeredBy.has(m)).join(", ")}.
                  </Text>
                </View>
              ) : (
                <View style={styles.inputWrap}>
                  <DuoAnswerInput
                    type={question.type}
                    options={question.options}
                    memberLabel={speaker}
                    onSubmit={submitAnswer}
                  />
                </View>
              )}
            </>
          )}

          {revealed && (
            <View style={styles.answers}>
              {members.map((m, i) => {
                const a = answers.find((x) => x.member === m);
                if (!a) return null;
                return <DuoAnswerCard key={m} answer={a} colorIndex={i} />;
              })}

              {/* Reactions */}
              <View style={styles.reactRow}>
                {REACTIONS.map((emo) => {
                  const active = myReaction === emo;
                  const count = reactions.filter((r) => r.emoji === emo).length;
                  return (
                    <TouchableOpacity
                      key={emo}
                      style={[styles.reactBtn, active && styles.reactBtnActive]}
                      onPress={() => {
                        reactDuoConnect(instanceId, speaker, emo);
                        Haptics.selectionAsync();
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.reactEmoji}>{emo}</Text>
                      {count > 0 && <Text style={styles.reactCount}>{count}</Text>}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Comments */}
              {comments.length > 0 && (
                <View style={styles.comments}>
                  {comments.map((c) => (
                    <View key={c.id} style={styles.commentRow}>
                      <Text style={styles.commentMember}>{c.member}</Text>
                      <Text style={styles.commentText}>{c.text}</Text>
                    </View>
                  ))}
                </View>
              )}
              <View style={styles.commentInputRow}>
                <TextInput
                  style={styles.commentInput}
                  value={commentText}
                  onChangeText={setCommentText}
                  placeholder={`Add a note as ${speaker}...`}
                  placeholderTextColor={activeColors().mutedForeground}
                  maxLength={280}
                />
                <TouchableOpacity
                  style={[styles.commentSend, !commentText.trim() && styles.commentSendOff]}
                  onPress={handleComment}
                  disabled={!commentText.trim()}
                  activeOpacity={0.85}
                >
                  <Feather name="send" size={16} color={commentText.trim() ? "#fff" : "rgba(0,0,0,0.4)"} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Weekly challenge */}
        <Text style={styles.sectionTitle}>This week's challenge</Text>
        <View style={styles.challengeCard}>
          <Text style={styles.challengeEmoji}>{challenge.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.challengeTitle}>{challenge.title}</Text>
            <Text style={styles.challengeDesc}>{challenge.description}</Text>
          </View>
          <TouchableOpacity
            style={[styles.challengeBtn, challengeDone && styles.challengeBtnDone]}
            onPress={() => {
              if (challengeDone) return;
              completeWeeklyChallenge(weekId);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }}
            activeOpacity={0.85}
            disabled={challengeDone}
          >
            <Feather name={challengeDone ? "check" : "circle"} size={16} color={challengeDone ? "#fff" : activeColors().primary} />
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <Text style={styles.sectionTitle}>Your togetherness</Text>
        <View style={styles.statsRow}>
          <Stat value={String(stats.completed)} label="Answered" />
          <Stat value={String(stats.streak)} label="Streak" />
          <Stat value={String(stats.challenges)} label="Challenges" />
          <Stat value={String(stats.favourites)} label="Saved" />
        </View>
        {stats.topMember ? (
          <Text style={styles.topMember}>Most active: {stats.topMember} ✨</Text>
        ) : null}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionBtn}
            activeOpacity={0.85}
            onPress={() => router.push("/duo-connect/send" as never)}
          >
            <Feather name="send" size={17} color={activeColors().primary} />
            <Text style={styles.actionText}>Ask a question</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            activeOpacity={0.85}
            onPress={() => router.push("/duo-connect/history" as never)}
          >
            <Feather name="clock" size={17} color={activeColors().primary} />
            <Text style={styles.actionText}>History</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  scroll: { padding: 20, gap: 4 },
  speakerBar: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  speakerLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  speakerChips: { gap: 8, paddingRight: 8 },
  speakerChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
    backgroundColor: c.card,
  },
  speakerChipActive: { backgroundColor: activeColors().primary },
  speakerChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, maxWidth: 120 },
  speakerChipTextActive: { color: "#FFFFFF" },
  card: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 16,
    padding: 18,
    backgroundColor: c.card,
    marginBottom: 8,
  },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  catChip: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 12,
    backgroundColor: c.muted,
  },
  catChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.text },
  prompt: { fontSize: 21, fontFamily: "Inter_600SemiBold", color: c.text, lineHeight: 28, letterSpacing: -0.3 },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 8 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 16 },
  progressText: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  inputWrap: { marginTop: 14 },
  waiting: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    padding: 14,
    borderRadius: 14,
    backgroundColor: c.muted,
  },
  waitingText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
  answers: { marginTop: 16, gap: 12 },
  reactRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  reactBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: c.card,
  },
  reactBtnActive: { backgroundColor: "#EEE8FA", borderColor: activeColors().primary },
  reactEmoji: { fontSize: 16 },
  reactCount: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.text },
  comments: { gap: 8, marginTop: 2 },
  commentRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  commentMember: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  commentText: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, flexShrink: 1 },
  commentInputRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 14,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: c.text,
  },
  commentSend: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: activeColors().primary,
    borderWidth: 1,
    borderColor: activeColors().border,
    alignItems: "center",
    justifyContent: "center",
  },
  commentSendOff: { backgroundColor: c.muted },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 18, marginBottom: 10 },
  challengeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 16,
    padding: 16,
    backgroundColor: c.card,
  },
  challengeEmoji: { fontSize: 30 },
  challengeTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  challengeDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 3, lineHeight: 17 },
  challengeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: activeColors().border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.card,
  },
  challengeBtnDone: { backgroundColor: activeColors().primary },
  statsRow: { flexDirection: "row", gap: 10 },
  stat: {
    flex: 1,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: c.card,
  },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold", color: activeColors().primary },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: c.mutedForeground, marginTop: 2 },
  topMember: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text, marginTop: 10, textAlign: "center" },
  actions: { flexDirection: "row", gap: 12, marginTop: 20 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    paddingVertical: 15,
    backgroundColor: c.card,
  },
  actionText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
}));
