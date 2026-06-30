import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { BIZ } from "@/utils/businessUi";
import { matchingCandidates, getBusiness, type BusinessCard } from "@/data/businessData";

const { width: SCREEN_W } = Dimensions.get("window");
const SWIPE_THRESHOLD = SCREEN_W * 0.28;

export default function BusinessMatchingScreen() {
  const c = BIZ;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    businessSwipes,
    swipeBusiness,
    businessMatches,
    requestBusinessConnection,
    businessConnections,
    isBusiness,
  } = useApp();

  // Candidates not yet swiped this session start from persisted swipes.
  const initialDeck = useMemo(
    () => matchingCandidates().filter((b) => !businessSwipes[b.id]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [deck, setDeck] = useState<BusinessCard[]>(initialDeck);
  const [matchModal, setMatchModal] = useState<BusinessCard | null>(null);

  const position = useRef(new Animated.ValueXY()).current;

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_W / 2, 0, SCREEN_W / 2],
    outputRange: ["-9deg", "0deg", "9deg"],
  });
  const likeOpacity = position.x.interpolate({ inputRange: [0, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: "clamp" });
  const skipOpacity = position.x.interpolate({ inputRange: [-SWIPE_THRESHOLD, 0], outputRange: [1, 0], extrapolate: "clamp" });

  function advance(direction: "interested" | "skip", card: BusinessCard) {
    const matched = swipeBusiness(card.id, direction);
    setDeck((prev) => prev.slice(1));
    position.setValue({ x: 0, y: 0 });
    if (direction === "interested" && matched) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMatchModal(card);
    }
  }

  function forceSwipe(direction: "interested" | "skip") {
    const card = deck[0];
    if (!card) return;
    if (!isBusiness) {
      gateAlert();
      return;
    }
    Animated.timing(position, {
      toValue: { x: direction === "interested" ? SCREEN_W * 1.3 : -SCREEN_W * 1.3, y: 0 },
      duration: 220,
      useNativeDriver: false,
    }).start(() => advance(direction, card));
  }

  function gateAlert() {
    Haptics.selectionAsync();
    Alert.alert(
      "Business accounts only",
      "Swiping to match and connect with other businesses requires a business account.",
    );
  }

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => isBusiness,
        onMoveShouldSetPanResponder: (_, g) => isBusiness && Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: (_, g) => position.setValue({ x: g.dx, y: g.dy }),
        onPanResponderRelease: (_, g) => {
          const card = deck[0];
          if (!card) return;
          if (g.dx > SWIPE_THRESHOLD) {
            Animated.timing(position, { toValue: { x: SCREEN_W * 1.3, y: g.dy }, duration: 220, useNativeDriver: false }).start(() =>
              advance("interested", card),
            );
          } else if (g.dx < -SWIPE_THRESHOLD) {
            Animated.timing(position, { toValue: { x: -SCREEN_W * 1.3, y: g.dy }, duration: 220, useNativeDriver: false }).start(() =>
              advance("skip", card),
            );
          } else {
            Animated.spring(position, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 6 }).start();
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deck, isBusiness],
  );

  function openMatchChat(card: BusinessCard) {
    setMatchModal(null);
    if (businessConnections[card.id] !== "connected") requestBusinessConnection(card.id);
    router.push(`/chat/${card.id}` as any);
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#15101F" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Business Matching</Text>
          <Text style={s.headerSub} numberOfLines={1}>Swipe to connect with partners</Text>
        </View>
        {businessMatches.length > 0 ? (
          <View style={[s.matchPill, { backgroundColor: c.primary + "14" }]}>
            <Feather name="zap" size={13} color={c.primary} />
            <Text style={[s.matchPillText, { color: c.primary }]}>{businessMatches.length}</Text>
          </View>
        ) : null}
      </View>

      {!isBusiness ? (
        <TouchableOpacity
          style={[s.upsellBanner, { backgroundColor: c.primary + "0F", borderColor: "rgba(0,0,0,0.08)"}]}
          onPress={() => router.push("/business-hub" as any)}
          activeOpacity={0.85}
        >
          <Feather name="shield" size={16} color={c.primary} />
          <Text style={[s.upsellText, { color: c.foreground }]}>
            Browsing as a guest. A business account is needed to swipe and connect.
          </Text>
          <Feather name="chevron-right" size={16} color={c.primary} />
        </TouchableOpacity>
      ) : null}

      {deck.length === 0 ? (
        <View style={s.gateWrap}>
          <View style={[s.gateCard, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)"}]}>
            <View style={[s.gateIcon, { backgroundColor: c.green + "14" }]}>
              <Feather name="check-circle" size={26} color={c.green} />
            </View>
            <Text style={[s.gateTitle, { color: c.foreground }]}>You're all caught up</Text>
            <Text style={[s.gateText, { color: c.mutedForeground }]}>
              You've reviewed every business for now. Check back soon for new partners.
            </Text>
            {businessMatches.length > 0 ? (
              <TouchableOpacity style={[s.gateBtn, { backgroundColor: c.primary }]} onPress={() => router.push("/(tabs)/messages" as any)} activeOpacity={0.85}>
                <Feather name="message-circle" size={16} color="#fff" />
                <Text style={s.gateBtnText}>View your matches</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={s.deckWrap}>
          <View style={s.cardStack}>
            {deck.slice(0, 3).map((card, idx) => {
              const isTop = idx === 0;
              if (isTop) {
                return (
                  <Animated.View
                    key={card.id}
                    {...panResponder.panHandlers}
                    style={[
                      s.card,
                      { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)"},
                      { transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }] },
                    ]}
                  >
                    <Animated.View style={[s.stamp, s.stampLike, { opacity: likeOpacity }]}>
                      <Text style={[s.stampText, { color: c.green }]}>INTERESTED</Text>
                    </Animated.View>
                    <Animated.View style={[s.stamp, s.stampSkip, { opacity: skipOpacity }]}>
                      <Text style={[s.stampText, { color: c.destructive }]}>SKIP</Text>
                    </Animated.View>
                    <MatchCardContent card={card} c={c} />
                  </Animated.View>
                );
              }
              return (
                <View
                  key={card.id}
                  style={[
                    s.card,
                    s.cardBehind,
                    { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)", top: idx * 8, transform: [{ scale: 1 - idx * 0.04 }] },
                  ]}
                >
                  <MatchCardContent card={card} c={c} />
                </View>
              );
            })}
          </View>

          <View style={s.controls}>
            <TouchableOpacity style={[s.ctrlBtn, { borderColor: "rgba(0,0,0,0.08)", backgroundColor: c.card }]} onPress={() => forceSwipe("skip")} activeOpacity={0.85}>
              <Feather name="x" size={26} color={c.destructive} />
            </TouchableOpacity>
            <TouchableOpacity style={[s.ctrlBtnLg, { backgroundColor: c.primary }]} onPress={() => forceSwipe("interested")} activeOpacity={0.85}>
              <Feather name="zap" size={26} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {matchModal ? (
        <View style={s.matchOverlay}>
          <View style={[s.matchModal, { backgroundColor: c.card }]}>
            <LinearGradient colors={matchModal.gradient} style={s.matchLogo} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <Text style={s.matchLogoEmoji}>{matchModal.logoEmoji}</Text>
            </LinearGradient>
            <Text style={[s.matchTitle, { color: c.foreground }]}>It's a Business Match!</Text>
            <Text style={[s.matchSub, { color: c.mutedForeground }]}>
              You and {matchModal.name} are both interested in connecting.
            </Text>
            <TouchableOpacity style={[s.matchPrimary, { backgroundColor: c.primary }]} onPress={() => openMatchChat(matchModal)} activeOpacity={0.9}>
              <Feather name="message-circle" size={17} color="#fff" />
              <Text style={s.matchPrimaryText}>Send a message</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.matchSecondary} onPress={() => setMatchModal(null)} activeOpacity={0.8}>
              <Text style={[s.matchSecondaryText, { color: c.mutedForeground }]}>Keep swiping</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function MatchCardContent({ card, c }: { card: BusinessCard; c: typeof BIZ }) {
  return (
    <>
      <LinearGradient colors={card.gradient} style={s.cardBanner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={s.cardLogo}>
          <Text style={s.cardLogoEmoji}>{card.logoEmoji}</Text>
        </View>
        {card.verified ? (
          <View style={s.cardVerified}>
            <Feather name="check-circle" size={13} color="#fff" />
            <Text style={s.cardVerifiedText}>Verified</Text>
          </View>
        ) : null}
      </LinearGradient>
      <View style={s.cardBody}>
        <View style={s.cardNameRow}>
          <Text style={[s.cardName, { color: c.foreground }]} numberOfLines={1}>{card.name}</Text>
          <View style={s.cardRating}>
            <Feather name="star" size={13} color="#FF9500" />
            <Text style={[s.cardRatingText, { color: c.foreground }]}>{card.rating.toFixed(1)}</Text>
          </View>
        </View>
        <Text style={[s.cardOwners, { color: c.mutedForeground }]} numberOfLines={1}>{card.owners}</Text>
        <View style={s.cardTags}>
          <View style={[s.cardTag, { backgroundColor: c.primary + "12" }]}>
            <Feather name="briefcase" size={12} color={c.primary} />
            <Text style={[s.cardTagText, { color: c.primary }]}>{card.industry}</Text>
          </View>
          <View style={[s.cardTag, { backgroundColor: c.blue + "12" }]}>
            <Feather name="map-pin" size={12} color={c.blue} />
            <Text style={[s.cardTagText, { color: c.blue }]}>{card.location}</Text>
          </View>
        </View>
        <Text style={[s.cardDesc, { color: c.mutedForeground }]} numberOfLines={4}>{card.description}</Text>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 14,
    backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.08)",
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: "#F4F4F7",
    borderWidth: 1, borderColor: "rgba(0,0,0,0.08)", alignItems: "center", justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.55)", marginTop: 1 },
  matchPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  matchPillText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  gateWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  gateCard: {
    width: "100%", borderRadius: 22, borderWidth: 1, padding: 26, alignItems: "center", gap: 12,
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  gateIcon: { width: 58, height: 58, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  gateTitle: { fontSize: 19, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  gateText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 21 },
  gateBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, marginTop: 6 },
  gateBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },

  upsellBanner: {
    flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 20, marginTop: 14,
    paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1,
  },
  upsellText: { flex: 1, fontSize: 12.5, fontFamily: "Inter_500Medium", lineHeight: 17 },

  deckWrap: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  cardStack: { flex: 1, alignItems: "center" },
  card: {
    position: "absolute", width: "100%", height: "94%", borderRadius: 24, borderWidth: 1, overflow: "hidden",
    shadowColor: "#15101F", shadowOpacity: 0.1, shadowRadius: 20, shadowOffset: { width: 0, height: 12 }, elevation: 5,
  },
  cardBehind: { },
  cardBanner: { height: "44%", alignItems: "center", justifyContent: "center" },
  cardLogo: { width: 84, height: 84, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  cardLogoEmoji: { fontSize: 44 },
  cardVerified: { position: "absolute", top: 16, right: 16, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#34659E", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  cardVerifiedText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
  cardBody: { flex: 1, padding: 20, gap: 10 },
  cardNameRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardName: { flex: 1, fontSize: 20, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  cardRating: { flexDirection: "row", alignItems: "center", gap: 4 },
  cardRatingText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  cardOwners: { fontSize: 14, fontFamily: "Inter_400Regular" },
  cardTags: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  cardTag: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10 },
  cardTagText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold" },
  cardDesc: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, marginTop: 2 },

  stamp: { position: "absolute", top: 28, zIndex: 10, borderWidth: 2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: "rgba(255,255,255,0.82)" },
  stampLike: { left: 22, borderColor: "#1E7F50", transform: [{ rotate: "-14deg" }] },
  stampSkip: { right: 22, borderColor: "#B32922", transform: [{ rotate: "14deg" }] },
  stampText: { fontSize: 20, fontFamily: "Inter_700Bold", letterSpacing: 1.5 },

  controls: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 28, paddingVertical: 18 },
  ctrlBtn: { width: 60, height: 60, borderRadius: 30, borderWidth: 1, alignItems: "center", justifyContent: "center", shadowColor: "#15101F", shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  ctrlBtnLg: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center", shadowColor: "#15101F", shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 4 },

  matchOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(20,16,29,0.55)", alignItems: "center", justifyContent: "center", padding: 30 },
  matchModal: { width: "100%", borderRadius: 26, padding: 28, alignItems: "center", gap: 12 },
  matchLogo: { width: 88, height: 88, borderRadius: 26, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  matchLogoEmoji: { fontSize: 46 },
  matchTitle: { fontSize: 21, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  matchSub: { fontSize: 14.5, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 21 },
  matchPrimary: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", paddingVertical: 15, borderRadius: 16, marginTop: 8 },
  matchPrimaryText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  matchSecondary: { paddingVertical: 8 },
  matchSecondaryText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
