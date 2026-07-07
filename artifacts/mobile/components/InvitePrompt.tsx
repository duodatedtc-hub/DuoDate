import { themed } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSegments } from "expo-router";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useApp } from "@/context/AppContext";
import { useShare } from "@/context/ShareContext";

/**
 * Non-intrusive "Invite your friends" prompt. Visibility is driven entirely by
 * AppContext milestones (after onboarding, first post, and profile-completion
 * thresholds) — each fires at most once. Rendered at the nav root but gated to
 * the main app so it never overlays auth/onboarding flows.
 */
export default function InvitePrompt() {
  const segments = useSegments();
  const { profile, inviteVisible, dismissInvite } = useApp();
  const { shareContent } = useShare();

  const group = segments[0] as string | undefined;
  const inApp = group === "(tabs)";

  if (!inviteVisible || !inApp || !profile) return null;

  const creator = profile.name2
    ? `${profile.name1} & ${profile.name2}`
    : profile.name1;

  function handleShare() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    dismissInvite();
    shareContent({
      type: "profile",
      title: `${creator} on DuoDate`,
      body: "Join us on DuoDate — meet other couples, duos and groups for double dates, social experiences and networking.",
      creator,
      imageSource: profile?.profilePhoto ? { uri: profile.profilePhoto } : null,
    });
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismissInvite}>
      <View style={s.overlay}>
        <TouchableOpacity style={s.backdrop} activeOpacity={1} onPress={dismissInvite} />
        <View style={s.card}>
          <View style={s.badge}>
            <Feather name="user-plus" size={24} color="#fff" />
          </View>

          <Text style={s.title}>Invite your friends to DuoDate</Text>
          <Text style={s.message}>
            Know another Couple, Duo or Group? Invite them to join DuoDate and grow your Circle.
          </Text>

          <TouchableOpacity style={s.cta} activeOpacity={0.9} onPress={handleShare}>
            <View style={s.ctaSolid}>
              <Feather name="share-2" size={16} color="#fff" />
              <Text style={s.ctaText}>Share Profile</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={s.later} onPress={dismissInvite} activeOpacity={0.7}>
            <Text style={s.laterText}>Maybe Later</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const s = themed((c) => StyleSheet.create({
  overlay: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(20,16,31,0.55)" },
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
  cta: { width: "100%", borderRadius: 14, overflow: "hidden" },
  ctaSolid: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    backgroundColor: c.primary,
  },
  ctaText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  later: { marginTop: 12, paddingVertical: 6 },
  laterText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
}));
