import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";
import {
  buildInsights,
  calcCompatibility,
  compatTier,
} from "@/hooks/useCompatibility";

export default function CoupleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, matches, unmatch } = useApp();

  const couple = MOCK_COUPLES.find((c) => c.id === id);
  const isMatch = matches.includes(id ?? "");

  const compatScore = profile && couple ? calcCompatibility(profile, couple) : null;
  const tier = compatScore != null ? compatTier(compatScore) : null;
  const insights = profile && couple ? buildInsights(profile, couple) : [];

  if (!couple) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.foreground, padding: 24 }}>Couple not found.</Text>
      </View>
    );
  }

  const initials = couple.names[0][0].toUpperCase() + couple.names[1][0].toUpperCase();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  function handleUnmatch() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      "Unmatch",
      `Are you sure you want to unmatch with ${couple!.names[0]} & ${couple!.names[1]}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Unmatch",
          style: "destructive",
          onPress: () => {
            unmatch(id ?? "");
            router.back();
          },
        },
      ]
    );
  }

  function handleReport() {
    Alert.alert("Report", "Thank you for keeping DuoDate safe. Our moderation team will review this couple within 24 hours.", [{ text: "OK" }]);
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
    >
      <LinearGradient
        colors={couple.gradientColors as [string, string]}
        style={[styles.heroGradient, { paddingTop: topPad }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.heroHeader}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
            <Feather name="arrow-left" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.reportBtn} onPress={handleReport} activeOpacity={0.8}>
            <Feather name="flag" size={18} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </View>

        <View style={styles.heroContent}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            {couple.verified && (
              <View style={styles.verifiedBadge}>
                <Feather name="check" size={12} color="#fff" />
              </View>
            )}
          </View>

          <Text style={styles.coupleNames}>
            {couple.names[0]} & {couple.names[1]}
          </Text>

          <View style={styles.metaRow}>
            <Feather name="map-pin" size={13} color="rgba(255,255,255,0.8)" />
            <Text style={styles.metaText}>{couple.location} · {couple.distance}</Text>
          </View>

          <View style={styles.badgeRow}>
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>Level {couple.coupleLevel}</Text>
            </View>
            <View style={styles.vibeBadge}>
              <Text style={styles.vibeText}>{couple.vibe}</Text>
            </View>
            {couple.streakDays > 0 && (
              <View style={styles.streakBadge}>
                <Feather name="zap" size={12} color="#FF8C42" />
                <Text style={styles.streakText}>{couple.streakDays}d streak</Text>
              </View>
            )}
          </View>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <View style={[styles.bioCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.bioLabel, { color: colors.mutedForeground }]}>ABOUT US</Text>
          <Text style={[styles.bioText, { color: colors.foreground }]}>{couple.bio}</Text>
        </View>

        {insights.length > 0 && compatScore != null && (
          <View
            style={[
              styles.insightsCard,
              {
                backgroundColor: colors.card,
                borderColor:
                  tier === "high"
                    ? colors.primary + "40"
                    : tier === "mid"
                    ? colors.success + "40"
                    : colors.accent + "40",
              },
            ]}
          >
            <View style={styles.insightsHeader}>
              <View style={styles.insightsTitleRow}>
                <Feather name="zap" size={14} color={colors.primary} />
                <Text style={[styles.insightsTitle, { color: colors.mutedForeground }]}>
                  WHY YOU'D GET ALONG
                </Text>
              </View>
              <View
                style={[
                  styles.scoreChip,
                  {
                    backgroundColor:
                      tier === "high"
                        ? colors.primary
                        : tier === "mid"
                        ? colors.success
                        : colors.accent,
                  },
                ]}
              >
                <Text style={styles.scoreChipText}>{compatScore}% match</Text>
              </View>
            </View>

            <View style={styles.insightsList}>
              {insights.map((insight, idx) => (
                <View key={idx} style={styles.insightRow}>
                  <View
                    style={[
                      styles.insightIconWrap,
                      {
                        backgroundColor: insight.highlight
                          ? colors.primary + "15"
                          : colors.muted,
                      },
                    ]}
                  >
                    <Feather
                      name={insight.icon as any}
                      size={13}
                      color={insight.highlight ? colors.primary : colors.mutedForeground}
                    />
                  </View>
                  <Text
                    style={[
                      styles.insightText,
                      {
                        color: insight.highlight ? colors.foreground : colors.mutedForeground,
                        fontFamily: insight.highlight
                          ? "Inter_500Medium"
                          : "Inter_400Regular",
                      },
                    ]}
                  >
                    {insight.text}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>INTERESTS</Text>
          <View style={styles.chipsRow}>
            {couple.interests.map((interest) => (
              <View key={interest} style={[styles.chip, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "30" }]}>
                <Text style={[styles.chipText, { color: colors.primary }]}>{interest}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>LOOKING FOR</Text>
          <View style={styles.chipsRow}>
            {couple.matchTypes.map((type) => (
              <View key={type} style={[styles.chip, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Text style={[styles.chipText, { color: colors.foreground }]}>
                  {type.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.statsRow]}>
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{couple.ages[0]}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{couple.names[0]}</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{couple.ages[1]}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{couple.names[1]}</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.statValue, { color: colors.accent }]}>{couple.streakDays}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Streak</Text>
          </View>
        </View>

        {isMatch && (
          <TouchableOpacity
            style={[styles.chatBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push(`/chat/${id}`)}
            activeOpacity={0.85}
          >
            <Feather name="message-circle" size={20} color="#fff" />
            <Text style={styles.chatBtnText}>Send Message</Text>
          </TouchableOpacity>
        )}

        {isMatch && (
          <TouchableOpacity
            style={[styles.unmatchBtn, { borderColor: colors.destructive + "50" }]}
            onPress={handleUnmatch}
            activeOpacity={0.8}
          >
            <Text style={[styles.unmatchText, { color: colors.destructive }]}>Unmatch</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroGradient: {
    paddingBottom: 32,
  },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  reportBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroContent: {
    alignItems: "center",
    paddingHorizontal: 24,
    gap: 10,
  },
  avatarContainer: { position: "relative" },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.5)",
  },
  avatarText: {
    fontSize: 38,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  verifiedBadge: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#4A90E2",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  coupleNames: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    textAlign: "center",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  levelBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  levelText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#ffffff",
  },
  vibeBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  vibeText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#ffffff",
    fontStyle: "italic",
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,140,66,0.25)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  streakText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#FF8C42",
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 12,
  },
  bioCard: {
    borderRadius: 16,
    padding: 16,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  bioLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  bioText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 23,
  },
  section: {
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    gap: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  statValue: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  chatBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 8,
  },
  chatBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  unmatchBtn: {
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  unmatchText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  insightsCard: {
    borderRadius: 16,
    padding: 16,
    gap: 14,
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  insightsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  insightsTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  insightsTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  scoreChip: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  scoreChipText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  insightsList: {
    gap: 10,
  },
  insightRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  insightIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginTop: 1,
  },
  insightText: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
});
