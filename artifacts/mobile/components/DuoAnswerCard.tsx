import { themed, activeColors } from "@/constants/theme";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import MediaView from "@/components/MediaView";
import type { DuoAnswer } from "@/context/AppContext";


const MEMBER_COLORS = ["#4C29B3", "#B3622E", "#34659E", "#248B3E", "#B32922", "#B39600"];

function initialOf(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

// Renders one member's revealed answer. The colour index keeps a member's
// avatar consistent across the whole feature (matches the answer order).
export default function DuoAnswerCard({ answer, colorIndex }: { answer: DuoAnswer; colorIndex: number }) {
  const color = MEMBER_COLORS[colorIndex % MEMBER_COLORS.length];
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={[styles.avatar, { backgroundColor: color }]}>
          <Text style={styles.avatarText}>{initialOf(answer.member)}</Text>
        </View>
        <Text style={styles.member}>{answer.member}</Text>
      </View>

      {answer.text ? <Text style={styles.body}>{answer.text}</Text> : null}
      {answer.choice ? (
        <View style={styles.choicePill}>
          <Text style={styles.choicePillText}>{answer.choice}</Text>
        </View>
      ) : null}
      {answer.emojis ? <Text style={styles.emojis}>{answer.emojis}</Text> : null}
      {answer.media ? (
        <View style={styles.media}>
          <MediaView uri={answer.media.uri} kind={answer.media.kind} scale controls={answer.media.kind === "video"} />
        </View>
      ) : null}
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 16,
    padding: 14,
    backgroundColor: c.card,
    gap: 8,
  },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: activeColors().border },
  avatarText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  member: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  body: { fontSize: 15, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 21 },
  choicePill: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 14,
    backgroundColor: c.muted,
  },
  choicePillText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  emojis: { fontSize: 30, letterSpacing: 4 },
  media: { marginTop: 2 },
}));
