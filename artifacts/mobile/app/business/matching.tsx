import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { MOCK_BUSINESSES, type BusinessCard } from "@/data/businessData";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.3;

export default function BusinessMatchingScreen() {
  const colors = useColors();
  const c = {
    ...colors,
    background: "#FFFFFF",
    card: "#FFFFFF",
    foreground: "#15101F",
    mutedForeground: "rgba(21,16,31,0.55)",
    muted: "#F4F4F7",
    border: "rgba(0,0,0,0.07)",
    primary: "#6C3BFF",
  };
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile,
    businessMatchDecisions,
    businessMatches,
    swipeBusiness,
  } = useApp();

  const isBusiness = profile?.accountType === "business";
  const topPad = Platform.OS === "web" ? 52 : insets.top;

  const [matchBusiness, setMatchBusiness] = useState<BusinessCard | null>(null);

  const deck = useMemo(
    () => MOCK_BUSINESSES.filter((b) => !businessMatchDecisions[b.id]),
    [businessMatchDecisions],
  );

  const top = deck[0];
  const next = deck[1];

  // Keep latest top card available inside the (memoised) PanResponder closures.
  const topRef = useRef<BusinessCard | undefined>(top);
  topRef.current = top;

  const pan = useRef(new Animated.ValueXY()).current;

  const rotate = pan.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ["-9deg", "0deg", "9deg"],
    extrapolate: "clamp",
  });
  const interestedOpacity = pan.x.interpolate({
    inputRange: [0, SCREEN_WIDTH * 0.18],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const skipOpacity = pan.x.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.18, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  function applyDecision(business: BusinessCard, decision: "interested" | "skip") {
    const matched = swipeBusiness(business.id, decision);
    if (matched) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMatchBusiness(business);
    }
  }

  function animateOff(direction: 1 | -1, decision: "interested" | "skip") {
    const business = topRef.current;
    if (!business) return;
    Animated.timing(pan, {
      toValue: { x: direction * (SCREEN_WIDTH + 120), y: 0 },
      duration: 240,
      useNativeDriver: true,
    }).start(() => {
      pan.setValue({ x: 0, y: 0 });
      applyDecision(business, decision);
    });
  }

  function handleSkip() {
    if (!topRef.current) return;
    Haptics.selectionAsync();
    animateOff(-1, "skip");
  }

  function handleInterested() {
    if (!topRef.current) return;
    if (!isBusiness) {
      Alert.alert(
        "Business accounts only",
        "Switch to a Business account in your profile to use this.",
      );
      return;
    }
    Haptics.selectionAsync();
    animateOff(1, "interested");
  }

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_e, g) =>
        Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
      onPanResponderMove: (_e, g) => {
        pan.setValue({ x: g.dx, y: g.dy * 0.18 });
      },
      onPanResponderRelease: (_e, g) => {
        const business = topRef.current;
        if (g.dx > SWIPE_THRESHOLD) {
          if (!isBusiness) {
            Alert.alert(
              "Business accounts only",
              "Switch to a Business account in your profile to use this.",
            );
            Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true, friction: 6 }).start();
            return;
          }
          if (!business) return;
          Animated.timing(pan, {
            toValue: { x: SCREEN_WIDTH + 120, y: 0 },
            duration: 240,
            useNativeDriver: true,
          }).start(() => {
            pan.setValue({ x: 0, y: 0 });
            applyDecision(business, "interested");
          });
        } else if (g.dx < -SWIPE_THRESHOLD) {
          if (!business) return;
          Animated.timing(pan, {
            toValue: { x: -SCREEN_WIDTH - 120, y: 0 },
            duration: 240,
            useNativeDriver: true,
          }).start(() => {
            pan.setValue({ x: 0, y: 0 });
            applyDecision(business, "skip");
          });
        } else {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: true,
            friction: 6,
          }).start();
        }
      },
    }),
  ).current;

  function openMatchChat() {
    if (!matchBusiness) return;
    const id = matchBusiness.coupleId ?? matchBusiness.id;
    setMatchBusiness(null);
    Haptics.selectionAsync();
    router.push(`/chat/${id}`);
  }

  function renderCard(business: BusinessCard) {
    return (
      <>
        <LinearGradient
          colors={[business.gradient[0], business.gradient[1]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.cardBanner}
        >
          <View style={s.cardLogo}>
            <Text style={s.cardLogoEmoji}>{business.logoEmoji}</Text>
          </View>
          {business.verified ? (
            <View style={s.verifiedPill}>
              <Feather name="check-circle" size={12} color="#FFFFFF" />
              <Text style={s.verifiedText}>Verified</Text>
            </View>
          ) : null}
        </LinearGradient>

        <View style={s.cardBody}>
          <Text style={[s.cardName, { color: c.foreground }]} numberOfLines={1}>
            {business.name}
          </Text>
          <Text style={[s.cardOwners, { color: c.mutedForeground }]} numberOfLines={1}>
            {business.owners}
          </Text>

          <View style={s.chipRow}>
            <View style={[s.chip, { backgroundColor: c.muted, borderColor: c.border }]}>
              <Feather name="briefcase" size={12} color={c.primary} />
              <Text style={[s.chipText, { color: c.foreground }]} numberOfLines={1}>
                {business.industry}
              </Text>
            </View>
            <View style={[s.chip, { backgroundColor: c.muted, borderColor: c.border }]}>
              <Feather name="map-pin" size={12} color={c.mutedForeground} />
              <Text style={[s.chipText, { color: c.foreground }]} numberOfLines={1}>
                {business.location}
              </Text>
            </View>
          </View>

          <View style={s.ratingRow}>
            <Feather name="star" size={14} color="#FF8C42" />
            <Text style={[s.ratingText, { color: c.foreground }]}>{business.rating.toFixed(1)}</Text>
            <Text style={[s.reviewsText, { color: c.mutedForeground }]}>
              {business.reviews} reviews
            </Text>
          </View>

          <Text style={[s.cardDescription, { color: c.mutedForeground }]}>
            {business.description}
          </Text>
        </View>
      </>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#000000" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Business Matching</Text>
          <Text style={s.headerSub} numberOfLines={1}>Find duos to partner with</Text>
        </View>
        {businessMatches.length > 0 ? (
          <View style={[s.matchesChip, { backgroundColor: c.primary + "12", borderColor: c.primary + "33" }]}>
            <Feather name="heart" size={12} color={c.primary} />
            <Text style={[s.matchesChipText, { color: c.primary }]}>{businessMatches.length}</Text>
          </View>
        ) : null}
      </View>

      <View style={[s.deckArea, { paddingBottom: insets.bottom + 24 }]}>
        {top ? (
          <View style={s.cardStack}>
            {next ? (
              <View style={[s.cardBase, s.cardBehind, { backgroundColor: c.card, borderColor: c.border }]}>
                {renderCard(next)}
              </View>
            ) : null}

            <Animated.View
              style={[
                s.cardBase,
                {
                  backgroundColor: c.card,
                  borderColor: c.border,
                  transform: [
                    { translateX: pan.x },
                    { translateY: pan.y },
                    { rotate },
                  ],
                },
              ]}
              {...panResponder.panHandlers}
            >
              <Animated.View style={[s.stamp, s.stampInterested, { opacity: interestedOpacity }]}>
                <Text style={s.stampInterestedText}>INTERESTED</Text>
              </Animated.View>
              <Animated.View style={[s.stamp, s.stampSkip, { opacity: skipOpacity }]}>
                <Text style={s.stampSkipText}>SKIP</Text>
              </Animated.View>
              {renderCard(top)}
            </Animated.View>
          </View>
        ) : (
          <View style={s.emptyState}>
            <View style={[s.emptyIcon, { backgroundColor: c.primary + "12" }]}>
              <Feather name="check-circle" size={28} color={c.primary} />
            </View>
            <Text style={[s.emptyTitle, { color: c.foreground }]}>You're all caught up</Text>
            <Text style={[s.emptyText, { color: c.mutedForeground }]}>
              You've reviewed every business for now. Check back soon for new duos to partner with.
            </Text>
          </View>
        )}

        {top ? (
          <View style={s.actionRow}>
            <TouchableOpacity
              style={[s.actionBtn, { backgroundColor: c.card, borderColor: c.border }]}
              onPress={handleSkip}
              activeOpacity={0.85}
            >
              <Feather name="x" size={26} color="#FF3B30" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.actionBtn, s.actionBtnBig, { backgroundColor: c.primary }]}
              onPress={handleInterested}
              activeOpacity={0.85}
            >
              <Feather name="heart" size={28} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* ── It's a match! modal ─────────────────────────────────────── */}
      <Modal
        visible={!!matchBusiness}
        transparent
        animationType="fade"
        onRequestClose={() => setMatchBusiness(null)}
      >
        <View style={s.matchOverlay}>
          <View style={s.matchBackdrop} />
          <View style={[s.matchCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <LinearGradient
              colors={matchBusiness ? [matchBusiness.gradient[0], matchBusiness.gradient[1]] : ["#6C3BFF", "#4A90E2"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.matchLogo}
            >
              <Text style={s.matchLogoEmoji}>{matchBusiness?.logoEmoji ?? "🤝"}</Text>
            </LinearGradient>
            <Text style={[s.matchTitle, { color: c.foreground }]}>It's a match!</Text>
            <Text style={[s.matchText, { color: c.mutedForeground }]}>
              You and {matchBusiness?.name} are both interested in connecting. Start a conversation.
            </Text>
            <TouchableOpacity
              style={[s.matchMessageBtn, { backgroundColor: c.primary }]}
              onPress={openMatchChat}
              activeOpacity={0.9}
            >
              <Feather name="message-circle" size={18} color="#FFFFFF" />
              <Text style={s.matchMessageText}>Message</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.matchKeepBtn}
              onPress={() => setMatchBusiness(null)}
              activeOpacity={0.8}
            >
              <Text style={[s.matchKeepText, { color: c.mutedForeground }]}>Keep swiping</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.07)",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F4F4F7",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.07)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.55)", marginTop: 1 },
  matchesChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  matchesChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  deckArea: { flex: 1, paddingHorizontal: 20, paddingTop: 20, justifyContent: "space-between" },
  cardStack: { flex: 1, alignItems: "center", justifyContent: "center" },
  cardBase: {
    width: "100%",
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#15101F",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  cardBehind: {
    position: "absolute",
    top: 14,
    left: 0,
    right: 0,
    transform: [{ scale: 0.96 }],
    opacity: 0.6,
  },
  cardBanner: {
    height: 150,
    padding: 18,
    justifyContent: "space-between",
  },
  cardLogo: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
  },
  cardLogoEmoji: { fontSize: 30 },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: "rgba(74,144,226,0.9)",
  },
  verifiedText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },

  cardBody: { padding: 18, gap: 8 },
  cardName: { fontSize: 20, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  cardOwners: { fontSize: 14, fontFamily: "Inter_400Regular" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  ratingText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  reviewsText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  cardDescription: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, marginTop: 4 },

  stamp: {
    position: "absolute",
    zIndex: 20,
    top: 22,
    borderWidth: 3,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  stampInterested: {
    left: 22,
    borderColor: "#6C3BFF",
    backgroundColor: "rgba(108,59,255,0.12)",
    transform: [{ rotate: "-12deg" }],
  },
  stampInterestedText: { color: "#6C3BFF", fontFamily: "Inter_700Bold", fontSize: 18, letterSpacing: 2 },
  stampSkip: {
    right: 22,
    borderColor: "#FF3B30",
    backgroundColor: "rgba(255,59,48,0.12)",
    transform: [{ rotate: "12deg" }],
  },
  stampSkipText: { color: "#FF3B30", fontFamily: "Inter_700Bold", fontSize: 18, letterSpacing: 2 },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 28,
    paddingTop: 20,
  },
  actionBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    shadowColor: "#15101F",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  actionBtnBig: { width: 68, height: 68, borderRadius: 34, borderWidth: 0 },

  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, paddingHorizontal: 16 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, textAlign: "center" },

  matchOverlay: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  matchBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.5)" },
  matchCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    padding: 26,
    alignItems: "center",
    gap: 12,
  },
  matchLogo: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  matchLogoEmoji: { fontSize: 38 },
  matchTitle: { fontSize: 24, fontFamily: "Inter_700Bold", letterSpacing: -0.4 },
  matchText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, textAlign: "center" },
  matchMessageBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    alignSelf: "stretch",
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  matchMessageText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  matchKeepBtn: { paddingVertical: 8 },
  matchKeepText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
