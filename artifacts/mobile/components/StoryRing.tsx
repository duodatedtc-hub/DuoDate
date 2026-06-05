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

const RING_SIZE = 72;
const INNER_SIZE = RING_SIZE - 5;
const AVATAR_SIZE = INNER_SIZE - 5;

export default function StoryRing({ couple, viewed, isYours, onPress }: StoryRingProps) {
  const colors = useColors();
  const initials = couple.names[0][0].toUpperCase() + couple.names[1][0].toUpperCase();
  const displayName = isYours ? "Your Story" : couple.names[0];

  return (
    <TouchableOpacity
      style={ss.container}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      activeOpacity={0.8}
    >
      {viewed ? (
        <View style={[ss.ring, { borderColor: "transparent", backgroundColor: colors.muted }]}>
          <View style={[ss.inner, { backgroundColor: colors.background }]}>
            <LinearGradient
              colors={couple.gradientColors as [string, string]}
              style={ss.avatar}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={[ss.initials, { opacity: 0.7 }]}>{initials}</Text>
            </LinearGradient>
          </View>
        </View>
      ) : (
        <LinearGradient
          colors={["#6C3BFF", "#FF8C42", "#4A90E2"]}
          style={ss.ring}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={[ss.inner, { backgroundColor: colors.background }]}>
            <LinearGradient
              colors={couple.gradientColors as [string, string]}
              style={ss.avatar}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={ss.initials}>{initials}</Text>
            </LinearGradient>
          </View>
        </LinearGradient>
      )}

      {/* Unread indicator dot */}
      {!viewed && (
        <View style={[ss.unreadDot, { backgroundColor: "#6C3BFF", borderColor: colors.background }]} />
      )}

      {/* Verified badge */}
      {couple.verified && !viewed && (
        <View style={[ss.verifiedBadge, { borderColor: colors.background }]}>
          <View style={ss.verifiedInner} />
        </View>
      )}

      <Text
        style={[ss.name, { color: viewed ? colors.mutedForeground : colors.foreground }]}
        numberOfLines={1}
      >
        {displayName}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({});

const ss = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 5,
    width: 80,
  },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  inner: {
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
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  unreadDot: {
    position: "absolute",
    top: 3,
    left: 6,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  verifiedBadge: {
    position: "absolute",
    top: 2,
    right: 7,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#4A90E2",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  verifiedInner: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#fff",
  },
  name: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
    maxWidth: 76,
  },
});
