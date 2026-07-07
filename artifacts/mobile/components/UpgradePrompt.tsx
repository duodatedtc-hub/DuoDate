import { themed } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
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
          <View style={s.badge}>
            <Feather name="star" size={26} color="#fff" />
          </View>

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
            <View style={s.ctaSolid}>
              <Text style={s.ctaText}>See Premium</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={s.later} onPress={onClose} activeOpacity={0.7}>
            <Text style={s.laterText}>Maybe later</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const s = themed((c) => StyleSheet.create({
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
    backgroundColor: c.card,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    shadowColor: c.primary,
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    backgroundColor: c.primary,
  },
  title: {
    fontSize: 19,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  message: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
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
  ctaSolid: {
    alignItems: "center",
    paddingVertical: 14,
    backgroundColor: c.primary,
  },
  ctaText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  later: { marginTop: 12, paddingVertical: 6 },
  laterText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
}));
