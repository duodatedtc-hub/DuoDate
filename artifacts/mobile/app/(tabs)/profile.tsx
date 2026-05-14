import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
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
import { ACHIEVEMENTS } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, matches, liked, streakDays } = useApp();
  const router = useRouter();

  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;

  if (!profile) return null;

  const coupleLevel = profile.coupleLevel + Math.floor(matches.length / 2);
  const initials = profile.name1[0].toUpperCase() + profile.name2[0].toUpperCase();

  function handleLogout() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Reset Profile", "This will clear your profile and restart onboarding.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.clear();
          router.replace("/onboarding");
        },
      },
    ]);
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={["#6C3BFF", "#4A90E2"]}
        style={[styles.heroGradient, { paddingTop: topPad }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.heroContent}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={[styles.levelBadge, { backgroundColor: colors.accent }]}>
              <Text style={styles.levelBadgeText}>Lv.{coupleLevel}</Text>
            </View>
          </View>

          <Text style={styles.heroNames}>
            {profile.name1} & {profile.name2}
          </Text>
          <Text style={styles.heroVibe}>{profile.vibe}</Text>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{matches.length}</Text>
              <Text style={styles.statLabel}>Matches</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{liked.length}</Text>
              <Text style={styles.statLabel}>Liked</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{streakDays}</Text>
              <Text style={styles.statLabel}>Streak</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <View style={[styles.streakCard, { backgroundColor: colors.card }]}>
          <LinearGradient
            colors={["#FF8C42", "#FFB347"]}
            style={styles.streakGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.streakContent}>
              <Feather name="zap" size={28} color="#fff" />
              <View>
                <Text style={styles.streakDays}>{streakDays} Day Streak</Text>
                <Text style={styles.streakSub}>Keep exploring together!</Text>
              </View>
              <View style={styles.streakRight}>
                <Text style={styles.streakLevel}>Level {coupleLevel}</Text>
                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      { width: `${Math.min((matches.length % 5) * 20, 100)}%` },
                    ]}
                  />
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Achievements</Text>
        <View style={styles.achievementsGrid}>
          {ACHIEVEMENTS.map((ach) => (
            <View
              key={ach.id}
              style={[
                styles.achievementCard,
                {
                  backgroundColor: ach.earned ? colors.primary : colors.card,
                  opacity: ach.earned ? 1 : 0.6,
                },
              ]}
            >
              <Feather
                name={ach.earned ? "award" : "lock"}
                size={22}
                color={ach.earned ? "#fff" : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.achTitle,
                  { color: ach.earned ? "#fff" : colors.foreground },
                ]}
                numberOfLines={2}
              >
                {ach.title}
              </Text>
              <Text
                style={[
                  styles.achDesc,
                  { color: ach.earned ? "rgba(255,255,255,0.75)" : colors.mutedForeground },
                ]}
                numberOfLines={2}
              >
                {ach.description}
              </Text>
            </View>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Interests</Text>
        <View style={styles.interestsGrid}>
          {profile.interests.map((interest) => (
            <View
              key={interest}
              style={[styles.interestChip, { backgroundColor: colors.muted, borderColor: colors.border }]}
            >
              <Text style={[styles.interestText, { color: colors.foreground }]}>{interest}</Text>
            </View>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Looking For</Text>
        <View style={styles.goalsGrid}>
          {profile.matchTypes.map((type) => (
            <View key={type} style={[styles.goalChip, { backgroundColor: colors.primary + "20", borderColor: colors.primary + "40" }]}>
              <Text style={[styles.goalText, { color: colors.primary }]} numberOfLines={1}>
                {type.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
              </Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.editBtn, { borderColor: colors.primary }]}
          activeOpacity={0.8}
          onPress={() => Alert.alert("Edit Profile", "Profile editing coming soon!")}
        >
          <Feather name="edit-2" size={16} color={colors.primary} />
          <Text style={[styles.editBtnText, { color: colors.primary }]}>Edit Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.7}>
          <Text style={[styles.logoutText, { color: colors.mutedForeground }]}>Reset & Restart</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroGradient: {
    paddingBottom: 32,
  },
  heroContent: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 8,
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 4,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.5)",
  },
  avatarText: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  levelBadge: {
    position: "absolute",
    bottom: 0,
    right: -4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#fff",
  },
  levelBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  heroNames: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    textAlign: "center",
  },
  heroVibe: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
    fontStyle: "italic",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 24,
    width: "100%",
    gap: 0,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  statValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 12,
  },
  streakCard: {
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#FF8C42",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  streakGradient: { borderRadius: 20 },
  streakContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  streakDays: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  streakSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
  streakRight: {
    flex: 1,
    alignItems: "flex-end",
    gap: 6,
  },
  streakLevel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.9)",
  },
  progressBarContainer: {
    width: 80,
    height: 6,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginTop: 8,
  },
  achievementsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  achievementCard: {
    width: "47%",
    borderRadius: 16,
    padding: 16,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  achTitle: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },
  achDesc: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
  },
  interestsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  interestChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  interestText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  goalsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  goalChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  goalText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 8,
  },
  editBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  logoutBtn: {
    alignItems: "center",
    paddingVertical: 12,
  },
  logoutText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
});
