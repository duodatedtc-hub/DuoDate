import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { BIZ, timeAgo } from "@/utils/businessUi";
import {
  BIZ_COMMUNITY_TOPICS,
  BIZ_COMMUNITY_TOPIC_FILTERS,
  type BizCommunityQuestion,
  type BizCommunityTopic,
} from "@/data/businessData";

export default function CommunityScreen() {
  const c = BIZ;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile,
    businessCommunityQuestions,
    askBusinessCommunityQuestion,
    answerBusinessCommunityQuestion,
    businessCommunityUpvotes,
    toggleBusinessCommunityUpvote,
  } = useApp();

  const isBusiness = profile?.accountType === "business";

  const [filter, setFilter] = useState<(typeof BIZ_COMMUNITY_TOPIC_FILTERS)[number]>("All");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const [composeOpen, setComposeOpen] = useState(false);
  const [qTitle, setQTitle] = useState("");
  const [qBody, setQBody] = useState("");
  const [qTopic, setQTopic] = useState<BizCommunityTopic>("General");
  // Business Hub questions only hit the main Feed when the author opts in.
  const [qShareToFeed, setQShareToFeed] = useState(false);

  const filtered = useMemo(() => {
    const list = businessCommunityQuestions.filter((q) => filter === "All" || q.topic === filter);
    return [...list].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [businessCommunityQuestions, filter]);

  const totalAnswers = useMemo(
    () => businessCommunityQuestions.reduce((n, q) => n + q.answers.length, 0),
    [businessCommunityQuestions],
  );

  function guardBusiness(action: string): boolean {
    if (isBusiness) return true;
    Alert.alert(
      "Business accounts only",
      `${action} in the community is for business accounts. Switch to a business profile to join the conversation.`,
    );
    return false;
  }

  function handleStartAsk() {
    Haptics.selectionAsync();
    if (!guardBusiness("Asking questions")) return;
    setComposeOpen(true);
  }

  const canSubmit = !!qTitle.trim();

  function handleSubmit() {
    if (!canSubmit) return;
    askBusinessCommunityQuestion({
      title: qTitle.trim(),
      body: qBody.trim(),
      topic: qTopic,
      shareToFeed: qShareToFeed,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setComposeOpen(false);
    setQTitle("");
    setQBody("");
    setQTopic("General");
    setQShareToFeed(false);
  }

  function toggleExpand(id: string) {
    Haptics.selectionAsync();
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleUpvote(id: string) {
    if (!guardBusiness("Upvoting")) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleBusinessCommunityUpvote(id);
  }

  function upvoteCount(base: number, id: string): number {
    return base + (businessCommunityUpvotes.includes(id) ? 1 : 0);
  }

  function handleAnswer(q: BizCommunityQuestion) {
    const text = (drafts[q.id] ?? "").trim();
    if (!text) return;
    if (!guardBusiness("Answering")) return;
    answerBusinessCommunityQuestion(q.id, text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setDrafts((prev) => ({ ...prev, [q.id]: "" }));
    setExpanded((prev) => ({ ...prev, [q.id]: true }));
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color={activeColors().text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Ask the Community</Text>
          <Text style={s.headerSub} numberOfLines={1}>Questions & peer advice</Text>
        </View>
        <TouchableOpacity
          style={[s.newBtn, { backgroundColor: c.primary }]}
          onPress={handleStartAsk}
          activeOpacity={0.85}
        >
          <Feather name={isBusiness ? "edit-3" : "lock"} size={16} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Intro band */}
      <View style={[s.introRow, { borderBottomColor: "#000000" }]}>
        <View style={[s.introPill, { backgroundColor: c.primary + "12" }]}>
          <Feather name="help-circle" size={12} color={c.primary} />
          <Text style={[s.introPillText, { color: c.primary }]}>{businessCommunityQuestions.length} questions</Text>
        </View>
        <View style={[s.introPill, { backgroundColor: c.green + "14" }]}>
          <Feather name="message-circle" size={12} color={c.green} />
          <Text style={[s.introPillText, { color: c.green }]}>{totalAnswers} answers</Text>
        </View>
      </View>

      {/* Topic filters */}
      <View style={s.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
          {BIZ_COMMUNITY_TOPIC_FILTERS.map((f) => {
            const sel = filter === f;
            return (
              <TouchableOpacity
                key={f}
                style={[s.filterChip, { backgroundColor: sel ? c.primary : c.muted, borderColor: activeColors().border }]}
                onPress={() => { Haptics.selectionAsync(); setFilter(f); }}
                activeOpacity={0.85}
              >
                <Text style={[s.filterText, { color: sel ? "#fff" : c.mutedForeground }]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 40, gap: 14, paddingTop: 14 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {filtered.length === 0 ? (
          <View style={s.empty}>
            <Feather name="message-square" size={34} color={c.mutedForeground} />
            <Text style={[s.emptyText, { color: c.mutedForeground }]}>No questions here yet.</Text>
            <TouchableOpacity
              style={[s.emptyBtn, { backgroundColor: c.primary }]}
              onPress={handleStartAsk}
              activeOpacity={0.85}
            >
              <Feather name="edit-3" size={14} color="#fff" />
              <Text style={s.emptyBtnText}>Ask a question</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filtered.map((q) => {
            const isOpen = !!expanded[q.id];
            const mine = q.authorId === "me";
            const answerCount = q.answers.length;
            return (
              <View key={q.id} style={[s.card, { backgroundColor: c.card, borderColor: activeColors().border }]}>
                <View style={s.cardTop}>
                  <View style={[s.typeTag, { backgroundColor: c.primary + "12" }]}>
                    <Text style={[s.typeTagText, { color: c.primary }]}>{q.topic}</Text>
                  </View>
                  <Text style={[s.cardTime, { color: c.mutedForeground }]}>{timeAgo(q.timestamp)}</Text>
                </View>

                <Text style={[s.cardTitle, { color: c.foreground }]}>{q.title}</Text>
                {q.body ? <Text style={[s.cardBody, { color: c.mutedForeground }]}>{q.body}</Text> : null}

                <View style={s.authorRow}>
                  <View style={[s.authorAvatar, { backgroundColor: c.muted }]}>
                    <Text style={s.authorEmoji}>{q.authorEmoji || "💼"}</Text>
                  </View>
                  <Text style={[s.authorName, { color: c.foreground }]} numberOfLines={1}>
                    {q.authorName}{mine ? " · You" : ""}
                  </Text>
                  {q.industry ? (
                    <Text style={[s.authorMeta, { color: c.mutedForeground }]} numberOfLines={1}>· {q.industry}</Text>
                  ) : null}
                </View>

                <View style={[s.cardFoot, { borderTopColor: "#000000" }]}>
                  <TouchableOpacity
                    style={s.footAction}
                    onPress={() => handleUpvote(q.id)}
                    activeOpacity={0.7}
                  >
                    <Feather
                      name="arrow-up"
                      size={15}
                      color={businessCommunityUpvotes.includes(q.id) ? c.primary : c.mutedForeground}
                    />
                    <Text
                      style={[
                        s.footActionText,
                        { color: businessCommunityUpvotes.includes(q.id) ? c.primary : c.mutedForeground },
                      ]}
                    >
                      {upvoteCount(q.upvotes, q.id)}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.footAction} onPress={() => toggleExpand(q.id)} activeOpacity={0.7}>
                    <Feather name="message-circle" size={15} color={c.mutedForeground} />
                    <Text style={[s.footActionText, { color: c.mutedForeground }]}>
                      {answerCount} {answerCount === 1 ? "answer" : "answers"}
                    </Text>
                    <Feather name={isOpen ? "chevron-up" : "chevron-down"} size={15} color={c.mutedForeground} />
                  </TouchableOpacity>
                </View>

                {isOpen ? (
                  <View style={s.thread}>
                    {q.answers.length === 0 ? (
                      <Text style={[s.noAnswers, { color: c.mutedForeground }]}>
                        No answers yet — be the first to help.
                      </Text>
                    ) : (
                      q.answers.map((a) => (
                        <View key={a.id} style={[s.answer, { borderColor: "rgba(0,0,0,0.1)" }]}>
                          <View style={s.answerHead}>
                            <View style={[s.answerAvatar, { backgroundColor: c.muted }]}>
                              <Text style={s.answerEmoji}>{a.authorEmoji || "💼"}</Text>
                            </View>
                            <Text style={[s.answerName, { color: c.foreground }]} numberOfLines={1}>
                              {a.authorName}{a.authorId === "me" ? " · You" : ""}
                            </Text>
                            <Text style={[s.answerTime, { color: c.mutedForeground }]}>{timeAgo(a.timestamp)}</Text>
                          </View>
                          <Text style={[s.answerBody, { color: c.foreground }]}>{a.body}</Text>
                          <TouchableOpacity
                            style={s.answerUpvote}
                            onPress={() => handleUpvote(a.id)}
                            activeOpacity={0.7}
                          >
                            <Feather
                              name="arrow-up"
                              size={13}
                              color={businessCommunityUpvotes.includes(a.id) ? c.primary : c.mutedForeground}
                            />
                            <Text
                              style={[
                                s.answerUpvoteText,
                                { color: businessCommunityUpvotes.includes(a.id) ? c.primary : c.mutedForeground },
                              ]}
                            >
                              Helpful · {upvoteCount(a.upvotes, a.id)}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ))
                    )}

                    <View style={s.replyRow}>
                      <TextInput
                        style={[s.replyInput, { backgroundColor: c.muted, color: c.foreground, borderColor: activeColors().border }]}
                        placeholder={isBusiness ? "Share your advice…" : "Business accounts can answer"}
                        placeholderTextColor={c.mutedForeground}
                        value={drafts[q.id] ?? ""}
                        onChangeText={(t) => setDrafts((prev) => ({ ...prev, [q.id]: t }))}
                        editable={isBusiness}
                        multiline
                        maxLength={500}
                      />
                      <TouchableOpacity
                        style={[
                          s.replyBtn,
                          { backgroundColor: (drafts[q.id] ?? "").trim() && isBusiness ? c.primary : c.muted },
                        ]}
                        onPress={() => handleAnswer(q)}
                        disabled={!(drafts[q.id] ?? "").trim() || !isBusiness}
                        activeOpacity={0.85}
                      >
                        <Feather
                          name="send"
                          size={16}
                          color={(drafts[q.id] ?? "").trim() && isBusiness ? "#fff" : c.mutedForeground}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={composeOpen} transparent animationType="slide" onRequestClose={() => setComposeOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={s.modalOverlay}>
          <TouchableOpacity style={s.modalBackdrop} activeOpacity={1} onPress={() => setComposeOpen(false)} />
          <View style={[s.sheet, { backgroundColor: c.card, borderColor: activeColors().border }]}>
            <View style={s.handle} />
            <View style={s.sheetHeadRow}>
              <Text style={[s.sheetTitle, { color: c.foreground }]}>Ask the community</Text>
              <TouchableOpacity onPress={() => setComposeOpen(false)}>
                <Feather name="x" size={22} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>
              <TextInput
                style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: activeColors().border }]}
                placeholder="Your question in one line"
                placeholderTextColor={c.mutedForeground}
                value={qTitle}
                onChangeText={setQTitle}
                maxLength={120}
              />
              <TextInput
                style={[s.input, s.inputMulti, { backgroundColor: c.muted, color: c.foreground, borderColor: activeColors().border }]}
                placeholder="Add context so people can help… #hashtags welcome"
                placeholderTextColor={c.mutedForeground}
                value={qBody}
                onChangeText={setQBody}
                multiline
                maxLength={600}
              />
              <Text style={[s.fieldLabel, { color: c.foreground }]}>Topic</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {BIZ_COMMUNITY_TOPICS.map((t) => {
                  const sel = qTopic === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[s.typeChipSel, { backgroundColor: sel ? c.primary + "15" : c.muted, borderColor: activeColors().border }]}
                      onPress={() => { Haptics.selectionAsync(); setQTopic(t); }}
                    >
                      <Text style={[s.typeChipSelText, { color: sel ? c.primary : c.mutedForeground }]}>{t}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              {/* Optional: also publish this question to the main Feed. */}
              <TouchableOpacity
                style={[s.feedOptRow, { borderColor: activeColors().border, backgroundColor: qShareToFeed ? c.primary + "10" : c.muted }]}
                onPress={() => { Haptics.selectionAsync(); setQShareToFeed((v) => !v); }}
                activeOpacity={0.8}
              >
                <View style={[s.feedOptCheck, { borderColor: qShareToFeed ? c.primary : c.mutedForeground, backgroundColor: qShareToFeed ? c.primary : "transparent" }]}>
                  {qShareToFeed && <Feather name="check" size={12} color="#fff" />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.feedOptTitle, { color: c.foreground }]}>Also share to the main Feed</Text>
                  <Text style={[s.feedOptSub, { color: c.mutedForeground }]}>
                    Off: Business Hub only · On: Business Hub + main Feed for maximum reach
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.submitBtn, { backgroundColor: canSubmit ? c.primary : c.muted }]}
                onPress={handleSubmit}
                disabled={!canSubmit}
              >
                <Text style={[s.submitText, { color: canSubmit ? "#fff" : c.mutedForeground }]}>Post question</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 14,
    backgroundColor: c.card, borderBottomWidth: 1, borderBottomColor: c.border,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: "#F4F4F7",
    borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center",
  },
  newBtn: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.7)", marginTop: 1 },

  introRow: {
    flexDirection: "row", gap: 8, paddingHorizontal: 20, paddingVertical: 12,
    borderBottomWidth: 1,
  },
  introPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  introPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  filterWrap: { borderBottomWidth: 1, borderBottomColor: c.border, paddingBottom: 8 },
  filterRow: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  filterText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  empty: { alignItems: "center", gap: 14, paddingVertical: 60 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  emptyBtn: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 12 },
  emptyBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },

  card: {
    borderRadius: 18, borderWidth: 1, padding: 16, gap: 10,
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  typeTag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  typeTagText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold" },
  cardTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cardTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2, lineHeight: 22 },
  cardBody: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },

  authorRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  authorAvatar: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  authorEmoji: { fontSize: 14 },
  authorName: { fontSize: 13, fontFamily: "Inter_600SemiBold", maxWidth: "50%" },
  authorMeta: { flex: 1, fontSize: 12.5, fontFamily: "Inter_400Regular" },

  cardFoot: { flexDirection: "row", alignItems: "center", gap: 20, borderTopWidth: 1, paddingTop: 12, marginTop: 2 },
  footAction: { flexDirection: "row", alignItems: "center", gap: 6 },
  footActionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  thread: { gap: 10, marginTop: 2 },
  noAnswers: { fontSize: 13, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  answer: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 7 },
  answerHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  answerAvatar: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  answerEmoji: { fontSize: 12 },
  answerName: { flex: 1, fontSize: 12.5, fontFamily: "Inter_600SemiBold" },
  answerTime: { fontSize: 11.5, fontFamily: "Inter_400Regular" },
  answerBody: { fontSize: 13.5, fontFamily: "Inter_400Regular", lineHeight: 19 },
  answerUpvote: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start" },
  answerUpvoteText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  replyRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginTop: 2 },
  replyInput: {
    flex: 1, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 14, fontFamily: "Inter_400Regular", maxHeight: 110, minHeight: 44,
  },
  replyBtn: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },

  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: { maxHeight: "88%", borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, paddingHorizontal: 20, paddingBottom: 24 },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.18)", marginTop: 10, marginBottom: 8 },
  sheetHeadRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  sheetTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  input: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  inputMulti: { minHeight: 90, textAlignVertical: "top" },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  typeChipSel: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  typeChipSelText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  submitBtn: { paddingVertical: 15, borderRadius: 14, alignItems: "center", marginTop: 4 },
  feedOptRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 2,
  },
  feedOptCheck: {
    width: 20, height: 20, borderRadius: 6, borderWidth: 1.5,
    alignItems: "center", justifyContent: "center",
  },
  feedOptTitle: { fontSize: 13.5, fontFamily: "Inter_600SemiBold" },
  feedOptSub: { fontSize: 11.5, fontFamily: "Inter_400Regular", marginTop: 1, lineHeight: 15 },
  submitText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
}));
