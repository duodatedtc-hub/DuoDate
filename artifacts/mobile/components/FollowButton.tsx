import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";

/**
 * Follow / Following toggle button.
 *
 * Follow is a lightweight social connection (distinct from a match). When
 * following, the button shows a subtle outlined "Following" state.
 *
 * Props:
 * - following: current follow state
 * - onToggle: called when tapped (parent owns the state)
 * - size: "sm" | "md" (default "md")
 * - followsYou: shows a "Follows you" hint when true and not yet following back
 */
export default function FollowButton({
  following,
  onToggle,
  size = "md",
  followsYou = false,
}: {
  following: boolean;
  onToggle: () => void;
  size?: "sm" | "md";
  followsYou?: boolean;
}) {
  const sm = size === "sm";
  const padV = sm ? 8 : 14;
  const padH = sm ? 14 : 20;
  const fontSize = sm ? 13 : 15;

  function handlePress() {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggle();
  }

  if (following) {
    return (
      <TouchableOpacity
        style={[styles.outline, { paddingVertical: padV, paddingHorizontal: padH }]}
        onPress={handlePress}
        activeOpacity={0.85}
      >
        <Feather name="check" size={sm ? 14 : 16} color={activeColors().text} />
        <Text style={[styles.outlineText, { fontSize }]}>Following</Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.9} style={styles.wrap}>
      <View style={[styles.solid, { paddingVertical: padV, paddingHorizontal: padH }]}>
        <Feather name="user-plus" size={sm ? 14 : 16} color="#FFFFFF" />
        <Text style={[styles.solidText, { fontSize }]}>
          {followsYou ? "Follow back" : "Follow"}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = themed((c) => StyleSheet.create({
  wrap: { borderRadius: 14, overflow: "hidden" },
  solid: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 14,
    backgroundColor: c.primary,
  },
  solidText: { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" },
  outline: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
  },
  outlineText: { color: c.text, fontFamily: "Inter_600SemiBold" },
}));

// Re-export a small inline counts row helper for convenience in profiles/cards.
export function FollowCounts({
  followers,
  following,
  onFollowers,
  onFollowing,
}: {
  followers: string;
  following: string;
  onFollowers?: () => void;
  onFollowing?: () => void;
}) {
  return (
    <View style={countStyles.row}>
      <TouchableOpacity
        style={countStyles.item}
        onPress={onFollowers}
        activeOpacity={onFollowers ? 0.6 : 1}
        disabled={!onFollowers}
      >
        <Text style={countStyles.value}>{followers}</Text>
        <Text style={countStyles.label}>Followers</Text>
      </TouchableOpacity>
      <View style={countStyles.divider} />
      <TouchableOpacity
        style={countStyles.item}
        onPress={onFollowing}
        activeOpacity={onFollowing ? 0.6 : 1}
        disabled={!onFollowing}
      >
        <Text style={countStyles.value}>{following}</Text>
        <Text style={countStyles.label}>Following</Text>
      </TouchableOpacity>
    </View>
  );
}

const countStyles = themed((c) => StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  item: { alignItems: "center", paddingHorizontal: 18 },
  value: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: c.text },
  label: { fontSize: 11.5, color: c.mutedForeground, marginTop: 1 },
  divider: { width: 1, height: 26, backgroundColor: "rgba(76,41,179,0.28)" },
}));
