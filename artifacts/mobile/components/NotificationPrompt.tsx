import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

interface NotificationPromptProps {
  visible: boolean;
  onAllow: () => void;
  onDismiss: () => void;
  trigger?: "match" | "messages";
}

const BENEFITS = [
  { icon: "heart", text: "Find out the moment you match with another couple" },
  { icon: "message-circle", text: "Never miss a message from your matches" },
  { icon: "calendar", text: "Get reminders for upcoming double dates" },
];

export default function NotificationPrompt({
  visible,
  onAllow,
  onDismiss,
  trigger = "match",
}: NotificationPromptProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(400)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          friction: 10,
          tension: 80,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 400,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const headline =
    trigger === "match"
      ? "Don't miss your next match"
      : "Stay on top of your chats";

  const subtext =
    trigger === "match"
      ? "Enable notifications so DuoDate can tell you the moment a couple likes you back."
      : "Enable notifications so you never miss a message from a couple you've matched with.";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[styles.backdrop, { opacity: backdropAnim }]}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            onPress={onDismiss}
            activeOpacity={1}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              paddingBottom: insets.bottom + 16,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Handle */}
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          {/* Icon */}
          <View style={[styles.iconRing, { backgroundColor: colors.primary + "15" }]}>
            <View style={[styles.iconInner, { backgroundColor: colors.primary }]}>
              <Feather name="bell" size={26} color="#fff" />
            </View>
          </View>

          {/* Copy */}
          <Text style={[styles.headline, { color: colors.foreground }]}>
            {headline}
          </Text>
          <Text style={[styles.subtext, { color: colors.mutedForeground }]}>
            {subtext}
          </Text>

          {/* Benefits */}
          <View style={[styles.benefitsList, { borderColor: activeColors().border}]}>
            {BENEFITS.map((b, i) => (
              <View
                key={i}
                style={[
                  styles.benefitRow,
                  i < BENEFITS.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: "#000000",
                  },
                ]}
              >
                <View
                  style={[
                    styles.benefitIcon,
                    { backgroundColor: colors.primary + "12" },
                  ]}
                >
                  <Feather name={b.icon as any} size={14} color={colors.primary} />
                </View>
                <Text style={[styles.benefitText, { color: colors.foreground }]}>
                  {b.text}
                </Text>
              </View>
            ))}
          </View>

          {/* CTA */}
          <TouchableOpacity
            style={[styles.allowBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onAllow();
            }}
            activeOpacity={0.88}
          >
            <Feather name="bell" size={18} color="#fff" />
            <Text style={styles.allowBtnText}>Enable Notifications</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.dismissBtn}
            onPress={onDismiss}
            activeOpacity={0.7}
          >
            <Text style={[styles.dismissText, { color: colors.mutedForeground }]}>
              Not now
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = themed((c) => StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 0,
    shadowColor: c.primary,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 16,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 24,
  },
  iconRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  iconInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  headline: {
    fontSize: 22,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtext: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 24,
  },
  benefitsList: {
    borderWidth: 1,
    borderRadius: 16,
    marginBottom: 24,
    overflow: "hidden",
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  benefitIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  benefitText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 19,
  },
  allowBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    paddingVertical: 14,
    marginBottom: 8,
  },
  allowBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  dismissBtn: {
    alignItems: "center",
    paddingVertical: 12,
  },
  dismissText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
}));
