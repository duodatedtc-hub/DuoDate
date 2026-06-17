import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface UpgradePromptProps {
  visible: boolean;
  title: string;
  message: string;
  onUpgrade: () => void;
  onClose: () => void;
}

export default function UpgradePrompt({
  visible,
  title,
  message,
  onUpgrade,
  onClose,
}: UpgradePromptProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.overlay}>
        <TouchableOpacity style={s.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={s.card}>
          <LinearGradient
            colors={["#6C3BFF", "#4A90E2"]}
            style={s.badge}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={s.badgeText}>✦</Text>
          </LinearGradient>

          <Text style={s.title}>{title}</Text>
          <Text style={s.message}>{message}</Text>

          <TouchableOpacity
            style={s.cta}
            activeOpacity={0.9}
            onPress={() => {
              Haptics.selectionAsync();
              onUpgrade();
            }}
          >
            <LinearGradient
              colors={["#6C3BFF", "#4A90E2"]}
              style={s.ctaGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={s.ctaText}>See Premium ✦</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={s.later} onPress={onClose} activeOpacity={0.7}>
            <Text style={s.laterText}>Maybe later</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(20,16,31,0.55)",
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  badgeText: { fontSize: 26, color: "#fff" },
  title: {
    fontSize: 19,
    fontFamily: "Inter_700Bold",
    color: "#15101F",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  message: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(0,0,0,0.55)",
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 20,
  },
  cta: {
    width: "100%",
    borderRadius: 14,
    overflow: "hidden",
  },
  ctaGrad: {
    alignItems: "center",
    paddingVertical: 15,
  },
  ctaText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff" },
  later: { marginTop: 12, paddingVertical: 6 },
  laterText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "rgba(0,0,0,0.4)" },
});
