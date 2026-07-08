import { themed } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Full-screen celebration shown once when an account qualifies for the Founder
 * Badge Programme. Announces the permanent founding badge and the complimentary
 * 12-month Premium window, then drops the user into the app.
 */
export default function FounderCelebration({
  visible,
  founderNumber,
  onContinue,
}: {
  visible: boolean;
  founderNumber: number;
  onContinue: () => void;
}) {
  const insets = useSafeAreaInsets();

  const rewards = [
    {
      icon: "award" as const,
      title: "Founding Duo Badge",
      subtitle: "A permanent badge — always yours",
    },
    {
      icon: "star" as const,
      title: "12 Months Premium",
      subtitle: "Complimentary, on us",
    },
    {
      icon: "zap" as const,
      title: "Early Access",
      subtitle: "First to try what's next",
    },
  ];

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onContinue}>
      <LinearGradient colors={["#4C29B3", "#2E1873"]} style={styles.fill}>
        <View style={[styles.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.hero}>
            <View style={styles.badgeRing}>
              <Text style={styles.badgeMark}>✦</Text>
            </View>
            <Text style={styles.eyebrow}>FOUNDER PROGRAMME</Text>
            <Text style={styles.title}>You're a Founding Member</Text>
            <Text style={styles.subtitle}>
              You're founder #{founderNumber.toLocaleString()} of the first 1,000. Thank you for
              being here from the start.
            </Text>
          </View>

          <View style={styles.rewards}>
            {rewards.map((r) => (
              <View key={r.title} style={styles.rewardRow}>
                <View style={styles.rewardIcon}>
                  <Feather name={r.icon} size={18} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rewardTitle}>{r.title}</Text>
                  <Text style={styles.rewardSub}>{r.subtitle}</Text>
                </View>
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.cta} onPress={onContinue} activeOpacity={0.85}>
            <Text style={styles.ctaText}>Continue to DuoDate</Text>
            <Feather name="arrow-right" size={18} color="#4C29B3" />
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </Modal>
  );
}

const styles = themed((c) => StyleSheet.create({
  fill: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 28, justifyContent: "space-between" },
  hero: { alignItems: "center", marginTop: 24 },
  badgeRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.5)",
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
  },
  badgeMark: { fontSize: 46, color: "#FFFFFF" },
  eyebrow: {
    fontSize: 12,
    letterSpacing: 2,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.7)",
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    textAlign: "center",
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.82)",
    textAlign: "center",
    marginTop: 12,
    paddingHorizontal: 8,
  },
  rewards: { gap: 12, marginVertical: 24 },
  rewardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    padding: 16,
  },
  rewardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  rewardTitle: { fontSize: 15.5, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  rewardSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: c.card,
    borderRadius: 16,
    paddingVertical: 16,
  },
  ctaText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.primary },
}));
