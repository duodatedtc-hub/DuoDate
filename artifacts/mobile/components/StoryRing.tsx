import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Couple } from "@/data/mockData";

interface StoryRingProps {
  couple: Couple;
  viewed: boolean;
  isYours?: boolean;
  onPress: () => void;
}

export default function StoryRing({ couple, viewed, isYours, onPress }: StoryRingProps) {
  const colors = useColors();
  const initials = couple.names[0][0].toUpperCase() + couple.names[1][0].toUpperCase();
  const displayName = isYours ? "Your Story" : couple.names[0];

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      activeOpacity={0.85}
    >
      {/* Gradient ring for unseen, grey for seen */}
      {viewed ? (
        <View style={[styles.ring, { borderColor: colors.border, backgroundColor: colors.border }]}>
          <View style={[styles.innerCircle, { backgroundColor: colors.card }]}>
            <LinearGradient
              colors={couple.gradientColors as [string, string]}
              style={styles.avatar}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.initials}>{initials}</Text>
            </LinearGradient>
          </View>
        </View>
      ) : (
        <LinearGradient
          colors={["#6C3BFF", "#FF8C42", "#4A90E2"]}
          style={styles.ring}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={[styles.innerCircle, { backgroundColor: colors.background }]}>
            <LinearGradient
              colors={couple.gradientColors as [string, string]}
              style={styles.avatar}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.initials}>{initials}</Text>
            </LinearGradient>
          </View>
        </LinearGradient>
      )}

      {couple.verified && !viewed && (
        <View style={styles.verifiedDot}>
          <View style={[styles.verifiedInner, { backgroundColor: "#4A90E2" }]} />
        </View>
      )}

      <Text
        style={[
          styles.name,
          { color: viewed ? colors.mutedForeground : colors.foreground },
        ]}
        numberOfLines={1}
      >
        {displayName}
      </Text>
    </TouchableOpacity>
  );
}

const RING_SIZE = 68;
const INNER_SIZE = RING_SIZE - 5;
const AVATAR_SIZE = INNER_SIZE - 5;

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 5,
    width: 76,
  },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  innerCircle: {
    width: INNER_SIZE,
    height: INNER_SIZE,
    borderRadius: INNER_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  verifiedDot: {
    position: "absolute",
    top: 2,
    right: 6,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  verifiedInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  name: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
    maxWidth: 72,
  },
});
