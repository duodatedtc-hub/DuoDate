import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { answeredDuoQA } from "@/constants/profileDetails";

const PURPLE = "#6C3BFF";
const TEXT = "#000000";

type Props = {
  answers?: string[];
  accountType?: string;
};

// "Our Story" Q&A card shown below the about section on profiles. Collapsed it
// shows only the first answered question; a show more / show less toggle reveals
// the rest. Renders nothing when there are no answers.
export default function DuoStoryCard({ answers, accountType }: Props) {
  const [expanded, setExpanded] = useState(false);
  if (accountType === "business") return null;
  const qa = answeredDuoQA(answers, accountType);
  if (qa.length === 0) return null;

  const visible = expanded ? qa : qa.slice(0, 1);
  const hasMore = qa.length > 1;

  return (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <View style={s.cardHeaderLeft}>
          <View style={s.cardIcon}>
            <Feather name="book-open" size={13} color={PURPLE} />
          </View>
          <Text style={s.cardTitle}>Our Story</Text>
        </View>
      </View>

      <View style={{ gap: 14 }}>
        {visible.map((item, i) => (
          <View key={i} style={{ gap: 4 }}>
            <Text style={s.question}>{item.question}</Text>
            <Text style={s.answer}>{item.answer}</Text>
          </View>
        ))}
      </View>

      {hasMore && (
        <TouchableOpacity
          style={s.toggle}
          activeOpacity={0.7}
          onPress={() => {
            Haptics.selectionAsync();
            setExpanded((v) => !v);
          }}
        >
          <Text style={s.toggleText}>{expanded ? "Show less" : "Show more"}</Text>
          <Feather name={expanded ? "chevron-up" : "chevron-down"} size={16} color={PURPLE} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "rgba(108,59,255,0.34)",
    padding: 13,
    gap: 11,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 9, flex: 1 },
  cardIcon: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "rgba(108,59,255,0.18)",
  },
  cardTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: TEXT },
  question: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.5)" },
  answer: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: TEXT, lineHeight: 21 },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingTop: 2,
  },
  toggleText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: PURPLE },
});
