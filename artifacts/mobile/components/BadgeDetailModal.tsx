import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getBadge } from "@/data/badgeData";

/**
 * Bottom-sheet detail for a single badge.
 *
 * Props:
 * - badgeId: the badge to show (null hides the modal)
 * - earnedDate: ISO string if the user has earned it (shows "Earned" state)
 * - onClose: dismiss callback
 */
export default function BadgeDetailModal({
  badgeId,
  earnedDate,
  onClose,
}: {
  badgeId: string | null;
  earnedDate?: string | null;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const def = badgeId ? getBadge(badgeId) : undefined;
  const earned = !!earnedDate;

  const earnedLabel = earnedDate
    ? new Date(earnedDate).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <Modal visible={!!def} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.handle} />
          {def && (
            <>
              <View style={[styles.badgeHero, { backgroundColor: def.color + "14" }]}>
                <View style={[styles.badgeCircle, { borderColor: activeColors().border}]}>
                  <Text style={styles.badgeEmoji}>{def.emoji}</Text>
                </View>
              </View>

              <Text style={styles.name}>{def.name}</Text>
              <Text style={[styles.meaning, { color: def.color }]}>{def.meaning}</Text>

              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: earned ? def.color + "18" : "rgba(76,41,179,0.28)",
                  },
                ]}
              >
                <Feather
                  name={earned ? "check-circle" : "lock"}
                  size={13}
                  color={earned ? def.color : "rgba(0,0,0,0.4)"}
                />
                <Text
                  style={[
                    styles.statusText,
                    { color: earned ? def.color : "rgba(0,0,0,0.45)" },
                  ]}
                >
                  {earned ? `Earned${earnedLabel ? ` · ${earnedLabel}` : ""}` : "Not earned yet"}
                </Text>
              </View>

              <Text style={styles.desc}>{def.description}</Text>

              <View style={styles.reqBox}>
                <Text style={styles.reqHeader}>HOW TO EARN</Text>
                {def.requirements.map((r, i) => (
                  <View key={i} style={styles.reqRow}>
                    <View style={[styles.reqDot, { backgroundColor: def.color }]} />
                    <Text style={styles.reqText}>{r}</Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.85}>
                <Text style={styles.closeBtnText}>Got it</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = themed((c) => StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  backdrop: { ...StyleSheet.absoluteFillObject },
  sheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.15)",
    alignSelf: "center",
    marginBottom: 18,
  },
  badgeHero: {
    alignSelf: "center",
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  badgeCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: c.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  badgeEmoji: { fontSize: 38 },
  name: {
    fontSize: 22,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
    textAlign: "center",
    letterSpacing: -0.5,
  },
  meaning: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
    marginTop: 4,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    marginTop: 12,
  },
  statusText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold" },
  desc: {
    fontSize: 14,
    lineHeight: 21,
    color: c.mutedForeground,
    textAlign: "center",
    marginTop: 16,
  },
  reqBox: {
    backgroundColor: c.card,
    borderRadius: 14,
    padding: 16,
    marginTop: 20,
    gap: 10,
    borderWidth: 1,
    borderColor: c.border,
  },
  reqHeader: {
    fontSize: 11,
    letterSpacing: 1,
    fontFamily: "Inter_600SemiBold",
    color: c.mutedForeground,
    marginBottom: 2,
  },
  reqRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  reqDot: { width: 6, height: 6, borderRadius: 3 },
  reqText: { fontSize: 13.5, color: c.text, fontFamily: "Inter_400Regular", flex: 1 },
  closeBtn: {
    backgroundColor: "#15101F",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 22,
  },
  closeBtnText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_600SemiBold" },
}));
