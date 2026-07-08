import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import PageHeader from "@/components/PageHeader";
import { getActiveScheme } from "@/constants/theme";
import { BADGES, BadgeDef } from "@/data/badgeData";
import { useColors } from "@/hooks/useColors";

/**
 * Badge accent colors are tuned for light surfaces; some (e.g. the near-black
 * Business badge) are unreadable on dark cards. In dark mode, lighten dark
 * accents towards white so meaning text and bullet dots stay legible.
 */
function legibleAccent(hex: string): string {
  if (getActiveScheme() !== "dark") return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (luminance >= 140) return hex;
  const mix = (v: number) =>
    Math.round(v + (255 - v) * 0.55)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(r)}${mix(g)}${mix(b)}`;
}

function BadgeCard({ badge }: { badge: BadgeDef }) {
  const c = useColors();
  const accent = legibleAccent(badge.color);
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={styles.cardTop}>
        <View style={[styles.emojiWrap, { backgroundColor: accent + "1A" }]}>
          <Text style={styles.emoji}>{badge.emoji}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: c.text }]}>{badge.name}</Text>
          <Text style={[styles.meaning, { color: accent }]}>{badge.meaning}</Text>
        </View>
      </View>
      <Text style={[styles.description, { color: c.mutedForeground }]}>{badge.description}</Text>
      <View style={styles.reqList}>
        {badge.requirements.map((req) => (
          <View key={req} style={styles.reqRow}>
            <View style={[styles.reqDot, { backgroundColor: accent }]} />
            <Text style={[styles.reqText, { color: c.mutedForeground }]}>{req}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function BadgesScreen() {
  const c = useColors();
  const founding = BADGES.find((b) => b.id === "founding");
  const achievements = BADGES.filter((b) => b.category === "achievement");
  const statuses = BADGES.filter((b) => b.category === "status" && b.id !== "founding");

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <PageHeader title="Badges" subtitle="What each badge means & how to earn it" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {founding && (
          <>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Founder badge</Text>
            <Text style={[styles.sectionSub, { color: c.mutedForeground }]}>
              Reserved for the first 1,000 verified members — once earned, it's yours forever.
            </Text>
            <BadgeCard badge={founding} />
          </>
        )}

        <Text style={[styles.sectionTitle, styles.sectionSpacer, { color: c.text }]}>
          Achievement badges
        </Text>
        <Text style={[styles.sectionSub, { color: c.mutedForeground }]}>
          Earned step by step as your duo grows — from your first post to community legend.
        </Text>
        {achievements.map((b) => (
          <BadgeCard key={b.id} badge={b} />
        ))}

        <Text style={[styles.sectionTitle, styles.sectionSpacer, { color: c.text }]}>
          Status badges
        </Text>
        <Text style={[styles.sectionSub, { color: c.mutedForeground }]}>
          Special badges that reflect who you are on DuoDate — trust, business, travel and more.
        </Text>
        {statuses.map((b) => (
          <BadgeCard key={b.id} badge={b} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 60, gap: 12 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", marginTop: 4 },
  sectionSpacer: { marginTop: 16 },
  sectionSub: { fontSize: 12.5, fontFamily: "Inter_400Regular", lineHeight: 18, marginTop: -6 },
  card: { borderRadius: 20, borderWidth: 1, padding: 16 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  emojiWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: { fontSize: 22 },
  name: { fontSize: 15.5, fontFamily: "Inter_600SemiBold" },
  meaning: { fontSize: 12.5, fontFamily: "Inter_500Medium", marginTop: 1 },
  description: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19, marginTop: 10 },
  reqList: { marginTop: 10, gap: 6 },
  reqRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  reqDot: { width: 5, height: 5, borderRadius: 3 },
  reqText: { fontSize: 12.5, fontFamily: "Inter_400Regular", flex: 1 },
});
