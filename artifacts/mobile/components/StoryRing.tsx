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

// Two intertwined circles — one per partner — to represent the duo.
const CIRCLE = 46;
const OVERLAP = 16;
const DUO_WIDTH = CIRCLE * 2 - OVERLAP;
const PHOTO = CIRCLE - 6;

export default function StoryRing({ couple, viewed, isYours, onPress }: StoryRingProps) {
  const colors = useColors();
  const initial1 = (couple.names[0]?.[0] ?? "").toUpperCase();
  const initial2 = (couple.names[1]?.[0] ?? "").toUpperCase();
  const memberNames = couple.names[1]?.trim()
    ? `${couple.names[0]} & ${couple.names[1]}`
    : couple.names[0];
  const isGroupLike =
    couple.accountType === "group" || couple.accountType === "business";
  const displayName = isYours
    ? "Our Story"
    : isGroupLike && couple.duoName?.trim()
      ? couple.duoName.trim()
      : memberNames;
  const ringColor = accountColor(couple.accountType);
  const borderColor = viewed ? colors.border : ringColor;
  const opacity = viewed ? 0.65 : 1;

  const photo = couple.photoUrl ? coupleImage(couple.photoUrl) : null;
  // Live Story cover images (picked from profile posts) take priority over the
  // profile photo / gradient fallbacks. These are plain URIs, not asset keys.
  const cover0 = couple.storyCovers?.[0] || undefined;
  const cover1 = couple.storyCovers?.[1] || undefined;

  return (
    <TouchableOpacity
      style={ss.container}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      activeOpacity={0.8}
    >
      <View style={ss.duo}>
        {/* Left circle — partner one */}
        <View
          style={[
            ss.circle,
            ss.left,
            { borderColor, backgroundColor: colors.background },
          ]}
        >
          {cover0 ? (
            <Image source={{ uri: cover0 }} style={[ss.photo, { opacity }]} resizeMode="cover" />
          ) : photo ? (
            <Image source={photo} style={[ss.photo, { opacity }]} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={couple.gradientColors as [string, string]}
              style={ss.photo}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={[ss.initial, { opacity }]}>{initial1}</Text>
            </LinearGradient>
          )}
        </View>

        {/* Right circle — partner two, with a background-coloured rim so the
            two circles read as intertwined where they overlap. */}
        <View
          style={[
            ss.circle,
            ss.right,
            { borderColor, backgroundColor: colors.background },
          ]}
        >
          {cover1 ? (
            <Image source={{ uri: cover1 }} style={[ss.photo, { opacity }]} resizeMode="cover" />
          ) : photo ? (
            <Image source={photo} style={[ss.photo, { opacity }]} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={[...couple.gradientColors].reverse() as [string, string]}
              style={ss.photo}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={[ss.initial, { opacity }]}>{initial2 || initial1}</Text>
            </LinearGradient>
          )}
        </View>
      </View>

      {couple.verified && !viewed && (
        <View style={[ss.verifiedBadge, { borderColor: "#000000"}]}>
          <View style={ss.verifiedInner} />
        </View>
      )}

      <Text
        style={[ss.name, { color: viewed ? colors.mutedForeground : colors.foreground }]}
        numberOfLines={2}
      >
        {displayName}
      </Text>
    </TouchableOpacity>
  );
}

const ss = StyleSheet.create({
  container: { alignItems: "center", gap: 5, width: 80 },
  duo: {
    width: DUO_WIDTH,
    height: CIRCLE,
    justifyContent: "center",
  },
  circle: {
    position: "absolute",
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  left: { left: 0, zIndex: 1 },
  right: { right: 0, zIndex: 2 },
  photo: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: PHOTO / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#fff" },
  verifiedBadge: {
    position: "absolute", top: 2, right: 8,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: "#34659E",
    alignItems: "center", justifyContent: "center", borderWidth: 2,
  },
  verifiedInner: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#fff" },
  name: { fontSize: 11, fontFamily: "Inter_500Medium", textAlign: "center", maxWidth: 76 },
});
