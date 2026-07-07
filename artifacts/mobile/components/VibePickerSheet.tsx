import { themed } from "@/constants/theme";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { VIBE_OPTIONS } from "@/data/vibeData";

/**
 * Bottom sheet for picking one of the 7 DuoDate vibes.
 *
 * A vibe is a social gesture (NOT a chat message). On confirm, onSend(vibeId)
 * fires and the sheet shows a brief "sent" confirmation before closing.
 *
 * Props:
 * - visible: controls the sheet
 * - coupleName: display name of the recipient duo (e.g. "Amy & Jordan")
 * - onClose: dismiss without sending
 * - onSend: (vibeId) => void — called when the user confirms a vibe
 */
export default function VibePickerSheet({
  visible,
  coupleName,
  onClose,
  onSend,
}: {
  visible: boolean;
  coupleName: string;
  onClose: () => void;
  onSend: (vibeId: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      translateY.setValue(0);
      setSelected(null);
      setSent(false);
    }
  }, [visible, translateY]);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 8 && g.dy > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.8) {
          Animated.timing(translateY, { toValue: 700, duration: 200, useNativeDriver: true }).start(
            () => {
              translateY.setValue(0);
              onClose();
            },
          );
        } else {
          Animated.spring(translateY, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
        }
      },
    }),
  ).current;

  const selectedVibe = VIBE_OPTIONS.find((v) => v.id === selected);

  function handleSend() {
    if (!selected) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSent(true);
    setTimeout(() => {
      onSend(selected);
    }, 850);
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
        <Animated.View
          style={[styles.sheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY }] }]}
          {...pan.panHandlers}
        >
          <View style={styles.handle} />

          {sent ? (
            <View style={styles.sentBox}>
              <Text style={styles.sentEmoji}>{selectedVibe?.emoji}</Text>
              <Text style={styles.sentTitle}>Vibe sent!</Text>
              <Text style={styles.sentSub}>
                {selectedVibe?.title} sent to {coupleName}
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.title}>Send a Vibe</Text>
              <Text style={styles.sub}>
                A friendly social gesture for{" "}
                <Text style={styles.subStrong}>{coupleName}</Text>
              </Text>

              <View style={styles.grid}>
                {VIBE_OPTIONS.map((vibe) => {
                  const active = selected === vibe.id;
                  return (
                    <TouchableOpacity
                      key={vibe.id}
                      style={[styles.tile, active && styles.tileActive]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setSelected(vibe.id);
                      }}
                      activeOpacity={0.85}
                    >
                      {active && (
                        <View style={styles.tileCheck}>
                          <Text style={styles.tileCheckMark}>✓</Text>
                        </View>
                      )}
                      <Text style={[styles.tileEmoji, active && styles.tileEmojiActive]}>{vibe.emoji}</Text>
                      <Text style={[styles.tileTitle, active && styles.tileTitleActive]} numberOfLines={1}>
                        {vibe.title}
                      </Text>
                      <Text style={[styles.tileMeaning, active && styles.tileMeaningActive]} numberOfLines={1}>
                        {vibe.meaning}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {selectedVibe && (
                <Text style={styles.purpose}>{selectedVibe.purpose}</Text>
              )}

              <TouchableOpacity
                style={[styles.sendBtn, !selected && styles.sendBtnDisabled]}
                onPress={handleSend}
                disabled={!selected}
                activeOpacity={0.9}
              >
                <View style={styles.sendBtnSolid}>
                  <Text style={styles.sendBtnText}>
                    {selectedVibe ? `Send ${selectedVibe.title}` : "Pick a vibe"}
                  </Text>
                </View>
              </TouchableOpacity>
            </>
          )}
        </Animated.View>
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
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.15)",
    alignSelf: "center",
    marginBottom: 16,
  },
  title: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: c.text, textAlign: "center" },
  sub: {
    fontSize: 13.5,
    color: c.mutedForeground,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 18,
  },
  subStrong: { color: c.text, fontFamily: "Inter_600SemiBold" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
  },
  tile: {
    width: "31%",
    backgroundColor: c.muted,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: c.border,
  },
  tileActive: {
    borderColor: c.primary,
    borderWidth: 2,
    backgroundColor: "rgba(76,41,179,0.14)",
    transform: [{ scale: 1.05 }],
    shadowColor: c.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  tileCheck: {
    position: "absolute",
    top: -7,
    right: -7,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    zIndex: 2,
  },
  tileCheckMark: { color: "#FFFFFF", fontSize: 11, fontFamily: "Inter_700Bold", lineHeight: 14 },
  tileEmoji: { fontSize: 28, marginBottom: 6 },
  tileEmojiActive: { fontSize: 30 },
  tileTitle: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: c.text },
  tileTitleActive: { color: c.primary, fontFamily: "Inter_700Bold" },
  tileMeaning: { fontSize: 10.5, color: c.mutedForeground, marginTop: 1 },
  tileMeaningActive: { color: "rgba(76,41,179,0.75)" },
  purpose: {
    fontSize: 13,
    lineHeight: 19,
    color: c.mutedForeground,
    textAlign: "center",
    marginTop: 16,
    paddingHorizontal: 8,
  },
  sendBtn: { marginTop: 18, borderRadius: 14, overflow: "hidden" },
  sendBtnDisabled: { opacity: 0.6 },
  sendBtnSolid: { paddingVertical: 14, alignItems: "center", backgroundColor: c.primary },
  sendBtnText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  sentBox: { alignItems: "center", paddingVertical: 30 },
  sentEmoji: { fontSize: 48, marginBottom: 12 },
  sentTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: c.text },
  sentSub: { fontSize: 14, color: c.mutedForeground, marginTop: 4 },
}));
