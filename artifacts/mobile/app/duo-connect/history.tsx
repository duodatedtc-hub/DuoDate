import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import DuoAnswerCard from "@/components/DuoAnswerCard";
import PageHeader from "@/components/PageHeader";
import { useApp, type DuoAnswer } from "@/context/AppContext";
import {
  currentDailyQuestion,
  duoCategoryMeta,
  duoConnectQuestions,
  getDuoQuestion,
  sentQuestionResponders,
} from "@/data/duoConnectData";

const PURPLE = "#4C29B3";
const BORDER = "#000000";

interface HistoryEntry {
  instanceId: string;
  prompt: string;
  category: string;
  answers: DuoAnswer[];
  favourite: boolean;
}

export default function DuoConnectHistoryScreen() {
  const insets = useSafeAreaInsets();
  const { profile, duoConnect, toggleDuoFavourite } = useApp();
  const [query, setQuery] = useState("");
  const [favOnly, setFavOnly] = useState(false);

  const members = useMemo(() => {
    if (!profile) return [];
    return [profile.name1, profile.name2, ...(profile.groupMembers ?? [])]
      .map((n) => n?.trim())
      .filter((n): n is string => !!n);
  }, [profile]);

  const accountType = profile?.accountType;
  const anchor = duoConnect.anchor;

  // Resolve a readable prompt + category for any answered instance.
  function resolveInstance(instanceId: string): { prompt: string; category: string } {
    if (instanceId.startsWith("daily-")) {
      const idx = parseInt(instanceId.slice("daily-".length), 10);
      const pool = duoConnectQuestions(accountType);
      const q = pool.length ? pool[idx % pool.length] : currentDailyQuestion(anchor, accountType);
      return { prompt: q.prompt, category: q.category };
    }
    const sent = duoConnect.sent.find((s) => s.id === instanceId);
    if (sent) {
      const q = sent.questionId ? getDuoQuestion(sent.questionId) : undefined;
      return { prompt: sent.customPrompt ?? q?.prompt ?? "Question", category: sent.category };
    }
    return { prompt: "Question", category: "random" };
  }

  const entries = useMemo<HistoryEntry[]>(() => {
    const list: HistoryEntry[] = [];
    for (const [instanceId, answers] of Object.entries(duoConnect.answers)) {
      if (!answers.length) continue;
      const who = new Set(answers.map((a) => a.member));
      // Sent questions gate on their canonical responder set; daily questions
      // require every current member. Keeps history consistent with the send screen.
      const sent = duoConnect.sent.find((s) => s.id === instanceId);
      const responders = sent ? sentQuestionResponders(sent, members) : members;
      const complete = responders.length > 0 && responders.every((m) => who.has(m));
      if (!complete) continue;
      const { prompt, category } = resolveInstance(instanceId);
      list.push({
        instanceId,
        prompt,
        category,
        answers,
        favourite: duoConnect.favourites.includes(instanceId),
      });
    }
    // Latest first (daily-N ordering + sent timestamp both trend newest last-added).
    return list.reverse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duoConnect, members, accountType, anchor]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (favOnly && !e.favourite) return false;
      if (q && !e.prompt.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [entries, query, favOnly]);

  if (!profile) return null;

  return (
    <View style={styles.container}>
      <PageHeader title="History" subtitle="Your shared answers" />
      <View style={styles.controls}>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color="rgba(0,0,0,0.5)" />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Search questions..."
            placeholderTextColor="rgba(0,0,0,0.4)"
          />
        </View>
        <TouchableOpacity
          style={[styles.favToggle, favOnly && styles.favToggleActive]}
          onPress={() => setFavOnly((v) => !v)}
          activeOpacity={0.85}
        >
          <Feather name="star" size={16} color={favOnly ? "#fff" : PURPLE} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="clock" size={26} color="rgba(0,0,0,0.35)" />
            <Text style={styles.emptyTitle}>
              {favOnly ? "No saved answers yet" : "No answers yet"}
            </Text>
            <Text style={styles.emptyText}>
              {favOnly
                ? "Tap the star on a question to save it here."
                : "Answer today's question together to start building your history."}
            </Text>
          </View>
        ) : (
          filtered.map((e) => {
            const cat = duoCategoryMeta(e.category);
            return (
              <View key={e.instanceId} style={styles.entry}>
                <View style={styles.entryTop}>
                  <Text style={styles.entryCat}>{cat.emoji} {cat.label}</Text>
                  <TouchableOpacity onPress={() => toggleDuoFavourite(e.instanceId)} activeOpacity={0.7} hitSlop={8}>
                    <Feather name="star" size={18} color={e.favourite ? PURPLE : "rgba(0,0,0,0.3)"} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.entryPrompt}>{e.prompt}</Text>
                <View style={{ gap: 10, marginTop: 12 }}>
                  {members.map((m, i) => {
                    const a = e.answers.find((x) => x.member === m);
                    if (!a) return null;
                    return <DuoAnswerCard key={m} answer={a} colorIndex={i} />;
                  })}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  controls: { flexDirection: "row", gap: 10, paddingHorizontal: 20, paddingTop: 14 },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", color: "#000000", padding: 0 },
  favToggle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  favToggleActive: { backgroundColor: PURPLE },
  scroll: { padding: 20, gap: 14 },
  entry: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 16,
    backgroundColor: "#FFFFFF",
  },
  entryTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  entryCat: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(0,0,0,0.6)" },
  entryPrompt: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000000", lineHeight: 22 },
  empty: { alignItems: "center", gap: 10, paddingTop: 60, paddingHorizontal: 30 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#000000" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", textAlign: "center", lineHeight: 20 },
});
