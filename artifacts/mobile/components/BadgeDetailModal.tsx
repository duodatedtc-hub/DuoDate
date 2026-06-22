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
              <LinearGradient
                colors={[def.color + "22", def.color + "08"]}
                style={styles.badgeHero}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={[styles.badgeCircle, { borderColor: def.color + "55" }]}>
                  <Text style={styles.badgeEmoji}>{def.emoji}</Text>
                </View>
              </LinearGradient>

              <Text style={styles.name}>{def.name}</Text>
              <Text style={[styles.meaning, { color: def.color }]}>{def.meaning}</Text>

              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: earned ? def.color + "18" : "rgba(0,0,0,0.05)",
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

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  backdrop: { ...StyleSheet.absoluteFillObject },
  sheet: {
    backgroundColor: "#FFFFFF",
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
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  badgeEmoji: { fontSize: 38 },
  name: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#15101F",
    textAlign: "center",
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
    borderRadius: 20,
    marginTop: 12,
  },
  statusText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold" },
  desc: {
    fontSize: 14,
    lineHeight: 21,
    color: "rgba(0,0,0,0.6)",
    textAlign: "center",
    marginTop: 16,
  },
  reqBox: {
    backgroundColor: "#F7F5FC",
    borderRadius: 18,
    padding: 16,
    marginTop: 20,
    gap: 10,
  },
  reqHeader: {
    fontSize: 11,
    letterSpacing: 1,
    fontFamily: "Inter_700Bold",
    color: "rgba(0,0,0,0.4)",
    marginBottom: 2,
  },
  reqRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  reqDot: { width: 6, height: 6, borderRadius: 3 },
  reqText: { fontSize: 13.5, color: "#15101F", fontFamily: "Inter_400Regular", flex: 1 },
  closeBtn: {
    backgroundColor: "#15101F",
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 22,
  },
  closeBtnText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
