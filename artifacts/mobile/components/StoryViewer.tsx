import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Couple } from "@/data/mockData";

interface StoryViewerProps {
  couple: Couple | null;
  onClose: () => void;
  onViewed: (coupleId: string) => void;
}

const SLIDE_DURATION = 4500; // ms per slide
const TICK = 40; // ms per interval tick
const { width: W } = Dimensions.get("window");

interface Slide {
  type: "intro" | "interests" | "about";
}

const SLIDES: Slide[] = [
  { type: "intro" },
  { type: "interests" },
  { type: "about" },
];

const MATCH_TYPE_ICONS: Record<string, string> = {
  "double-date": "🍽️",
  networking: "🤝",
  friendship: "💛",
  social: "🎉",
};

export default function StoryViewer({ couple, onClose, onViewed }: StoryViewerProps) {
  const insets = useSafeAreaInsets();
  const [slideIdx, setSlideIdx] = useState(0);
  const [progress, setProgress] = useState(0); // 0..1 for current slide
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef(0);

  const visible = !!couple;

  // Reset when a new couple's story opens
  useEffect(() => {
    if (!couple) return;
    setSlideIdx(0);
    setProgress(0);
    elapsedRef.current = 0;
  }, [couple?.id]);

  // Timer
  useEffect(() => {
    if (!visible || paused) return;
    timerRef.current = setInterval(() => {
      elapsedRef.current += TICK;
      const pct = Math.min(elapsedRef.current / SLIDE_DURATION, 1);
      setProgress(pct);
      if (pct >= 1) {
        advance();
      }
    }, TICK);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [visible, paused, slideIdx]);

  function stopTimer() {
    if (timerRef.current) clearInterval(timerRef.current);
  }

  function advance() {
    stopTimer();
    if (slideIdx < SLIDES.length - 1) {
      setSlideIdx((i) => i + 1);
      setProgress(0);
      elapsedRef.current = 0;
    } else {
      // Story finished
      if (couple) onViewed(couple.id);
      onClose();
    }
  }

  function goBack() {
    stopTimer();
    if (slideIdx > 0) {
      setSlideIdx((i) => i - 1);
      setProgress(0);
      elapsedRef.current = 0;
    } else {
      setProgress(0);
      elapsedRef.current = 0;
    }
  }

  function handleTap(isLeft: boolean) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isLeft) goBack(); else advance();
  }

  function handleClose() {
    if (couple) onViewed(couple.id);
    onClose();
  }

  if (!couple) return null;

  const slide = SLIDES[slideIdx];
  const initials = couple.names[0][0].toUpperCase() + couple.names[1][0].toUpperCase();
  const topPad = insets.top + 12;

  function renderSlideContent() {
    switch (slide.type) {
      case "intro":
        return (
          <View style={styles.slideContent}>
            <View style={styles.largeAvatarWrap}>
              <Text style={styles.largeAvatarText}>{initials}</Text>
            </View>
            <Text style={styles.slideName}>
              {couple!.names[0]} & {couple!.names[1]}
            </Text>
            <View style={styles.slideRow}>
              <Feather name="map-pin" size={14} color="rgba(255,255,255,0.85)" />
              <Text style={styles.slideMeta}>{couple!.location}</Text>
            </View>
            <View style={styles.badgeRow}>
              <View style={styles.slideBadge}>
                <Text style={styles.slideBadgeText}>Level {couple!.coupleLevel}</Text>
              </View>
              <View style={styles.slideBadge}>
                <Text style={styles.slideBadgeText}>{couple!.vibe}</Text>
              </View>
              {couple!.verified && (
                <View style={[styles.slideBadge, styles.verifiedBadge]}>
                  <Feather name="check" size={11} color="#fff" />
                  <Text style={styles.slideBadgeText}>Verified</Text>
                </View>
              )}
            </View>
            {couple!.streakDays > 0 && (
              <View style={styles.streakRow}>
                <Feather name="zap" size={14} color="#FF8C42" />
                <Text style={styles.streakText}>{couple!.streakDays}-day streak</Text>
              </View>
            )}
          </View>
        );

      case "interests":
        return (
          <View style={styles.slideContent}>
            <Text style={styles.slideEmoji}>✨</Text>
            <Text style={styles.slideHeading}>What We Love</Text>
            <View style={styles.interestsWrap}>
              {couple!.interests.map((interest, i) => (
                <View key={interest} style={[styles.interestBubble, { backgroundColor: BUBBLE_COLORS[i % BUBBLE_COLORS.length] }]}>
                  <Text style={styles.interestBubbleText}>{interest}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.slideSubheading}>
              "{couple!.vibe}"
            </Text>
          </View>
        );

      case "about":
        return (
          <View style={styles.slideContent}>
            <Text style={styles.slideEmoji}>💬</Text>
            <Text style={styles.slideHeading}>About Us</Text>
            <Text style={styles.slideBio} numberOfLines={5}>
              {couple!.bio}
            </Text>
            <View style={styles.matchTypesRow}>
              {couple!.matchTypes.map((type) => (
                <View key={type} style={styles.matchTypeChip}>
                  <Text style={styles.matchTypeEmoji}>
                    {MATCH_TYPE_ICONS[type] ?? "🎯"}
                  </Text>
                  <Text style={styles.matchTypeText}>
                    {type.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        );
    }
  }

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={handleClose}>
      <LinearGradient
        colors={[
          couple.gradientColors[0],
          couple.gradientColors[1],
          "#0A0A18",
        ]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Progress bars */}
      <View style={[styles.progressRow, { marginTop: topPad }]}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.progressTrack, { flex: 1 }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width:
                    i < slideIdx
                      ? "100%"
                      : i === slideIdx
                      ? `${progress * 100}%`
                      : "0%",
                },
              ]}
            />
          </View>
        ))}
      </View>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <LinearGradient
            colors={couple.gradientColors as [string, string]}
            style={styles.headerAvatar}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.headerInitials}>{initials}</Text>
          </LinearGradient>
          <View style={styles.headerInfo}>
            <Text style={styles.headerName}>
              {couple.names[0]} & {couple.names[1]}
            </Text>
            <Text style={styles.headerSub}>{couple.location}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleClose} style={styles.closeBtn} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Feather name="x" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Tap zones — left / right */}
      <View style={styles.tapZones}>
        <TouchableWithoutFeedback onPress={() => handleTap(true)} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)}>
          <View style={{ flex: 1, height: "100%" }} />
        </TouchableWithoutFeedback>
        <TouchableWithoutFeedback onPress={() => handleTap(false)} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)}>
          <View style={{ flex: 1.5, height: "100%" }} />
        </TouchableWithoutFeedback>
      </View>

      {/* Slide content */}
      <View style={styles.body} pointerEvents="none">
        {renderSlideContent()}
      </View>

      {/* Slide hint */}
      <View style={[styles.hint, { paddingBottom: insets.bottom + 24 }]} pointerEvents="none">
        <Text style={styles.hintText}>
          {slideIdx < SLIDES.length - 1 ? "Tap to continue →" : "Tap to finish"}
        </Text>
      </View>
    </Modal>
  );
}

const BUBBLE_COLORS = [
  "rgba(108,59,255,0.75)",
  "rgba(74,144,226,0.75)",
  "rgba(255,140,66,0.75)",
  "rgba(52,199,89,0.75)",
  "rgba(255,59,48,0.75)",
];

const styles = StyleSheet.create({
  progressRow: {
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.3)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 8,
    zIndex: 10,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.6)",
  },
  headerInitials: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  headerInfo: { gap: 1 },
  headerName: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  headerSub: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  tapZones: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    top: 120,
  },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  slideContent: {
    alignItems: "center",
    gap: 16,
    width: "100%",
  },
  largeAvatarWrap: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.4)",
    marginBottom: 8,
  },
  largeAvatarText: {
    fontSize: 42,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  slideName: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    textAlign: "center",
  },
  slideRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  slideMeta: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.85)",
  },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: 4,
  },
  slideBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  verifiedBadge: {
    backgroundColor: "rgba(74,144,226,0.5)",
  },
  slideBadgeText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#ffffff",
  },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,140,66,0.2)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  streakText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#FF8C42",
  },
  slideEmoji: {
    fontSize: 48,
    marginBottom: 4,
  },
  slideHeading: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    textAlign: "center",
  },
  slideSubheading: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
    fontStyle: "italic",
    textAlign: "center",
  },
  interestsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
  },
  interestBubble: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 24,
  },
  interestBubbleText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#ffffff",
  },
  slideBio: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.9)",
    textAlign: "center",
    lineHeight: 24,
  },
  matchTypesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
    marginTop: 8,
  },
  matchTypeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  matchTypeEmoji: { fontSize: 14 },
  matchTypeText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "#ffffff",
  },
  hint: {
    alignItems: "center",
    paddingTop: 8,
  },
  hintText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.5)",
    letterSpacing: 0.3,
  },
});
