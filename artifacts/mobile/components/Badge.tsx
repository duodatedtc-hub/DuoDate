import { themed, activeColors } from "@/constants/theme";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { getBadge } from "@/data/badgeData";

type BadgeSize = "sm" | "md" | "lg";

const SIZES: Record<BadgeSize, { box: number; emoji: number }> = {
  sm: { box: 22, emoji: 12 },
  md: { box: 30, emoji: 16 },
  lg: { box: 44, emoji: 24 },
};

/**
 * A single badge chip rendered from a badge id.
 *
 * Props:
 * - id: badge id from badgeData (BADGES)
 * - size: "sm" | "md" | "lg" (default "md")
 * - showLabel: render the badge name next to the emoji (default false)
 * - onPress: optional — makes the badge tappable (e.g. to open a detail sheet)
 */
export default function Badge({
  id,
  size = "md",
  showLabel = false,
  onPress,
}: {
  id: string;
  size?: BadgeSize;
  showLabel?: boolean;
  onPress?: () => void;
}) {
  const def = getBadge(id);
  if (!def) return null;
  const s = SIZES[size];

  const content = (
    <View style={styles.row}>
      <View
        style={[
          styles.circle,
          {
            width: s.box,
            height: s.box,
            borderRadius: s.box / 2,
            backgroundColor: def.color + "1A",
            borderColor: activeColors().border,
          },
        ]}
      >
        <Text style={{ fontSize: s.emoji }}>{def.emoji}</Text>
      </View>
      {showLabel && (
        <Text style={[styles.label, { color: def.color }]} numberOfLines={1}>
          {def.name}
        </Text>
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

const styles = themed((c) => StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  circle: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
}));
