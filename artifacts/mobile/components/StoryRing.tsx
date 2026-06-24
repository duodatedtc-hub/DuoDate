import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Couple } from "@/data/mockData";
import { coupleImage } from "@/data/imageAssets";
import { accountColor } from "@/constants/accountColors";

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

  const avatarContent = couple.photoUrl ? (
    <Image
      source={coupleImage(couple.photoUrl)!}
      style={[ss.avatar, { opacity: viewed ? 0.65 : 1 }]}
    />
  ) : (
    <LinearGradient
      colors={couple.gradientColors as [string, string]}
      style={ss.avatar}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <Text style={[ss.initials, { opacity: viewed ? 0.7 : 1 }]}>{initials}</Text>
    </LinearGradient>
  );

  return (
    <TouchableOpacity
      style={ss.container}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      activeOpacity={0.8}
    >
      {viewed ? (
        <View style={[ss.ring, { borderColor: colors.border, borderWidth: 1, backgroundColor: "transparent" }]}>
          <View style={[ss.inner, { backgroundColor: colors.background }]}>
            {avatarContent}
          </View>
        </View>
      ) : (
        <LinearGradient
          colors={["#6C3BFF", "#4A90E2"]}
          style={ss.ring}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={[ss.inner, { backgroundColor: colors.background }]}>
            {avatarContent}
          </View>
        </LinearGradient>
      )}

      <View
        pointerEvents="none"
        style={[ss.midLine, { backgroundColor: accountColor(couple.accountType) }]}
      />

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

const ss = StyleSheet.create({
  container: { alignItems: "center", gap: 5, width: 80 },
  ring: {
    width: RING_SIZE, height: RING_SIZE, borderRadius: RING_SIZE / 2,
    alignItems: "center", justifyContent: "center",
  },
  inner: {
    width: INNER_SIZE, height: INNER_SIZE, borderRadius: INNER_SIZE / 2,
    alignItems: "center", justifyContent: "center",
    overflow: "hidden",
  },
  avatar: {
    width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2,
    alignItems: "center", justifyContent: "center",
  },
  midLine: {
    position: "absolute",
    top: RING_SIZE / 2 - 1.5,
    left: (80 - RING_SIZE) / 2,
    width: RING_SIZE,
    height: 3,
    borderRadius: 2,
  },
  initials: { fontSize: 22, fontFamily: "Inter_600SemiBold", color: "#fff" },
  verifiedBadge: {
    position: "absolute", top: 2, right: 7,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: "#4A90E2",
    alignItems: "center", justifyContent: "center", borderWidth: 2,
  },
  verifiedInner: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#fff" },
  name: { fontSize: 11, fontFamily: "Inter_500Medium", textAlign: "center", maxWidth: 76 },
});
