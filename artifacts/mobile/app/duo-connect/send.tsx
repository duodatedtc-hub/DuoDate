import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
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
import { useApp, type SentDuoQuestion } from "@/context/AppContext";
import {
  DUO_CATEGORIES,
  DUO_EVERYONE,
  duoCategoryMeta,
  duoConnectQuestionsByCategory,
  getDuoQuestion,
  sentQuestionResponders,
} from "@/data/duoConnectData";
import { notify } from "@/utils/dialog";

const EVERYONE = DUO_EVERYONE;

export default function DuoConnectSendScreen() {
  const insets = useSafeAreaInsets();
  const { profile, duoConnect, sendDuoQuestion, answerDuoConnect } = useApp();

  const members = useMemo(() => {
    if (!profile) return [];
    return [profile.name1, profile.name2, ...(profile.groupMembers ?? [])]
      .map((n) => n?.trim())
      .filter((n): n is string => !!n);
  }, [profile]);

  const [speaker, setSpeaker] = useState<string>(members[0] ?? "");
  const asker = speaker || members[0] || "You";
  const recipientOptions = useMemo(
    () => [...members.filter((m) => m !== asker), EVERYONE],
    [members, asker],
  );
  const [toMember, setToMember] = useState<string>(recipientOptions[0] ?? EVERYONE);
  const [catKey, setCatKey] = useState<string>(DUO_CATEGORIES[0].key);
  const [customText, setCustomText] = useState("");

  const accountType = profile?.accountType;
  const catQuestions = useMemo(
    () => duoConnectQuestionsByCategory(catKey, accountType),
    [catKey, accountType],
  );

  function targetLabel(t: string) {
    return t === EVERYONE ? "Everyone" : t;
  }

  function send(questionId: string | undefined, type: SentDuoQuestion["type"], category: string, custom?: string) {
    const to = recipientOptions.includes(toMember) ? toMember : recipientOptions[0] ?? EVERYONE;
    sendDuoQuestion({
      fromMember: asker,
      toMember: to,
      type,
      category,
      questionId,
      customPrompt: custom,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    notify("Question sent", `Asked ${targetLabel(to)} — they'll see it here to answer.`);
  }

  function sendCustom() {
    const t = customText.trim();
    if (!t) return;
    send(undefined, "text", catKey, t);
    setCustomText("");
  }

  if (!profile) return null;

  return (
    <View style={styles.container}>
      <PageHeader title="Ask a question" subtitle="Send a prompt to your account" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* From */}
        {members.length > 1 && (
          <>
            <Text style={styles.label}>Asking as</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {members.map((m) => {
                const active = m === asker;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      setSpeaker(m);
                      setToMember(EVERYONE);
                      Haptics.selectionAsync();
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{m}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>To</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {recipientOptions.map((m) => {
                const active = m === toMember;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      setToMember(m);
                      Haptics.selectionAsync();
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{targetLabel(m)}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        )}

        {/* Custom question */}
        <Text style={styles.label}>Write your own</Text>
        <View style={styles.customRow}>
          <TextInput
            style={styles.customInput}
            value={customText}
            onChangeText={setCustomText}
            placeholder="Type a question..."
            placeholderTextColor={activeColors().mutedForeground}
            maxLength={200}
            multiline
          />
          <TouchableOpacity
            style={[styles.customSend, !customText.trim() && styles.customSendOff]}
            onPress={sendCustom}
            disabled={!customText.trim()}
            activeOpacity={0.85}
          >
            <Feather name="send" size={16} color={customText.trim() ? "#fff" : "rgba(0,0,0,0.4)"} />
          </TouchableOpacity>
        </View>

        {/* Category picker */}
        <Text style={styles.label}>Or pick from a category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {DUO_CATEGORIES.map((c) => {
            const active = c.key === catKey;
            return (
              <TouchableOpacity
                key={c.key}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => {
                  setCatKey(c.key);
                  Haptics.selectionAsync();
                }}
                activeOpacity={0.85}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.emoji} {c.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.bankList}>
          {catQuestions.length === 0 ? (
            <Text style={styles.empty}>No questions in this category yet.</Text>
          ) : (
            catQuestions.map((q) => (
              <TouchableOpacity
                key={q.id}
                style={styles.bankItem}
                activeOpacity={0.85}
                onPress={() => send(q.id, q.type, q.category)}
              >
                <Text style={styles.bankText}>{q.prompt}</Text>
                <Feather name="send" size={16} color={activeColors().primary} />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Sent / received */}
        {duoConnect.sent.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Asked questions</Text>
            <View style={{ gap: 12 }}>
              {duoConnect.sent.map((s) => (
                <SentCard
                  key={s.id}
                  sent={s}
                  members={members}
                  speaker={asker}
                  answers={duoConnect.answers[s.id] ?? []}
                  onAnswer={(payload) =>
                    answerDuoConnect(s.id, {
                      member: asker,
                      type: s.type,
                      at: new Date().toISOString(),
                      ...payload,
                    })
                  }
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function SentCard({
  sent,
  members,
  speaker,
  answers,
  onAnswer,
}: {
  sent: SentDuoQuestion;
  members: string[];
  speaker: string;
  answers: { member: string }[];
  onAnswer: (payload: DuoAnswerPayload) => void;
}) {
  const question = sent.questionId ? getDuoQuestion(sent.questionId) : undefined;
  const prompt = sent.customPrompt ?? question?.prompt ?? "Question";
  const cat = duoCategoryMeta(sent.category);
  const answeredBy = new Set(answers.map((a) => a.member));

  // Canonical responder set: direct sends need BOTH asker + recipient; an
  // "everyone" send needs all members. Reuses the shared helper so the send
  // and history screens gate reveals identically.
  const targets = sentQuestionResponders(sent, members);
  const revealed = targets.length > 0 && targets.every((m) => answeredBy.has(m));
  const myAnswer = answers.find((a) => (a as { member: string }).member === speaker);
  const speakerIsTarget = targets.includes(speaker);
  const pending = targets.filter((m) => !answeredBy.has(m));

  return (
    <View style={styles.sentCard}>
      <View style={styles.sentTop}>
        <Text style={styles.sentRoute}>
          {sent.fromMember} → {sent.toMember === EVERYONE ? "Everyone" : sent.toMember}
        </Text>
        <Text style={styles.sentCat}>{cat.emoji} {cat.label}</Text>
      </View>
      <Text style={styles.sentPrompt}>{prompt}</Text>

      {revealed ? (
        <View style={{ gap: 12, marginTop: 12 }}>
          {members.map((m, i) => {
            const a = (answers as any[]).find((x) => x.member === m);
            if (!a) return null;
            return <DuoAnswerCard key={m} answer={a} colorIndex={i} />;
          })}
        </View>
      ) : myAnswer ? (
        <View style={styles.sentWaiting}>
          <Feather name="check-circle" size={15} color={activeColors().primary} />
          <Text style={styles.sentWaitingText}>Answered — waiting to reveal.</Text>
        </View>
      ) : speakerIsTarget ? (
        <View style={{ marginTop: 12 }}>
          <DuoAnswerInput
            type={sent.type}
            options={question?.options}
            memberLabel={speaker}
            onSubmit={onAnswer}
          />
        </View>
      ) : (
        <View style={styles.sentWaiting}>
          <Feather name="clock" size={15} color="rgba(0,0,0,0.5)" />
          <Text style={styles.sentWaitingText}>
            Waiting for {pending.length ? pending.join(", ") : "everyone"} to answer.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  scroll: { padding: 20 },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 16, marginBottom: 8 },
  chips: { gap: 8, paddingRight: 8 },
  chip: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: c.card,
  },
  chipActive: { backgroundColor: activeColors().primary },
  chipText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  chipTextActive: { color: "#FFFFFF" },
  customRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  customInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    minHeight: 48,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: c.text,
    textAlignVertical: "top",
  },
  customSend: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: activeColors().primary,
    borderWidth: 1,
    borderColor: activeColors().border,
    alignItems: "center",
    justifyContent: "center",
  },
  customSendOff: { backgroundColor: c.muted },
  bankList: { gap: 10, marginTop: 12 },
  bankItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: c.card,
  },
  bankText: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium", color: c.text, lineHeight: 20 },
  empty: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", paddingVertical: 20 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 24, marginBottom: 12 },
  sentCard: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 16,
    padding: 16,
    backgroundColor: c.card,
  },
  sentTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  sentRoute: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  sentCat: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  sentPrompt: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text, lineHeight: 22 },
  sentWaiting: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: c.muted },
  sentWaitingText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
}));
