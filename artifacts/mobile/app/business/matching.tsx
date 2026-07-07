import { themed } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { BIZ, openWebsite } from "@/utils/businessUi";
import { matchingCandidates, type BusinessCard } from "@/data/businessData";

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

  // Ads not yet acted on this session, seeded from persisted swipes.
  const initialBoard = useMemo(
    () => matchingCandidates().filter((b) => !businessSwipes[b.id]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [board, setBoard] = useState<BusinessCard[]>(initialBoard);
  const [matchModal, setMatchModal] = useState<BusinessCard | null>(null);

  function gateAlert() {
    Haptics.selectionAsync();
    Alert.alert(
      "Business accounts only",
      "Connecting with other businesses requires a business account.",
    );
  }

  function act(direction: "interested" | "skip", card: BusinessCard) {
    if (!isBusiness) {
      gateAlert();
      return;
    }
    const matched = swipeBusiness(card.id, direction);
    setBoard((prev) => prev.filter((b) => b.id !== card.id));
    if (direction === "interested" && matched) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMatchModal(card);
    } else {
      Haptics.selectionAsync();
    }
  }

  function openMatchChat(card: BusinessCard) {
    setMatchModal(null);
    if (businessConnections[card.id] !== "connected") requestBusinessConnection(card.id);
    router.push(`/chat/${card.id}` as any);
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  return (
    <View style={[s.container, { backgroundColor: c.muted }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#15101F" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Partner Board</Text>
          <Text style={s.headerSub} numberOfLines={1}>Businesses open to connect</Text>
        </View>
        {businessMatches.length > 0 ? (
          <TouchableOpacity
            style={[s.matchPill, { backgroundColor: c.primary + "14" }]}
            onPress={() => router.push("/(tabs)/messages" as any)}
            activeOpacity={0.85}
          >
            <Feather name="zap" size={13} color={c.primary} />
            <Text style={[s.matchPillText, { color: c.primary }]}>{businessMatches.length}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}
      >
        {!isBusiness ? (
          <TouchableOpacity
            style={[s.upsellBanner, { backgroundColor: c.primary + "0F", borderColor: "rgba(0,0,0,0.08)" }]}
            onPress={() => router.push("/business-hub" as any)}
            activeOpacity={0.85}
          >
            <Feather name="shield" size={16} color={c.primary} />
            <Text style={[s.upsellText, { color: c.foreground }]}>
              Browsing as a guest. A business account is needed to connect.
            </Text>
            <Feather name="chevron-right" size={16} color={c.primary} />
          </TouchableOpacity>
        ) : (
          <View style={s.boardIntro}>
            <Text style={[s.boardIntroTitle, { color: c.foreground }]}>
              {board.length} {board.length === 1 ? "partner" : "partners"} looking to collaborate
            </Text>
            <Text style={[s.boardIntroSub, { color: c.mutedForeground }]}>
              Tap Connect to start a conversation, or pass to remove an ad.
            </Text>
          </View>
        )}

        {board.length === 0 ? (
          <View style={s.gateWrap}>
            <View style={[s.gateCard, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)" }]}>
              <View style={[s.gateIcon, { backgroundColor: c.green + "14" }]}>
                <Feather name="check-circle" size={26} color={c.green} />
              </View>
              <Text style={[s.gateTitle, { color: c.foreground }]}>You're all caught up</Text>
              <Text style={[s.gateText, { color: c.mutedForeground }]}>
                You've reviewed every business for now. Check back soon for new partners.
              </Text>
              {businessMatches.length > 0 ? (
                <TouchableOpacity
                  style={[s.gateBtn, { backgroundColor: c.primary }]}
                  onPress={() => router.push("/(tabs)/messages" as any)}
                  activeOpacity={0.85}
                >
                  <Feather name="message-circle" size={16} color="#fff" />
                  <Text style={s.gateBtnText}>View your matches</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        ) : (
          board.map((card) => (
            <AdCard
              key={card.id}
              card={card}
              c={c}
              onConnect={() => act("interested", card)}
              onPass={() => act("skip", card)}
            />
          ))
        )}
      </ScrollView>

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
              <Text style={[s.matchSecondaryText, { color: c.mutedForeground }]}>Keep browsing</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function AdCard({
  card,
  c,
  onConnect,
  onPass,
}: {
  card: BusinessCard;
  c: typeof BIZ;
  onConnect: () => void;
  onPass: () => void;
}) {
  return (
    <View style={[s.adCard, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)" }]}>
      <LinearGradient colors={card.gradient} style={s.adBanner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={s.adBannerTop}>
          <View style={s.adRating}>
            <Feather name="star" size={12} color="#FFD66B" />
            <Text style={s.adRatingText}>{card.rating.toFixed(1)}</Text>
          </View>
          {card.verified ? (
            <View style={s.adVerified}>
              <Feather name="check-circle" size={12} color="#fff" />
              <Text style={s.adVerifiedText}>Verified</Text>
            </View>
          ) : null}
        </View>
        <View style={s.adLogoWrap}>
          <View style={s.adLogo}>
            <Text style={s.adLogoEmoji}>{card.logoEmoji}</Text>
          </View>
        </View>
        <View>
          <Text style={s.adName} numberOfLines={1}>{card.name}</Text>
          <Text style={s.adOwners} numberOfLines={1}>{card.owners}</Text>
        </View>
      </LinearGradient>

      <View style={s.adBody}>
        <View style={s.adTags}>
          <View style={[s.adTag, { backgroundColor: c.primary + "12" }]}>
            <Feather name="briefcase" size={11} color={c.primary} />
            <Text style={[s.adTagText, { color: c.primary }]} numberOfLines={1}>{card.industry}</Text>
          </View>
          <View style={[s.adTag, { backgroundColor: c.blue + "12" }]}>
            <Feather name="map-pin" size={11} color={c.blue} />
            <Text style={[s.adTagText, { color: c.blue }]} numberOfLines={1}>{card.location}</Text>
          </View>
        </View>

        <Text style={[s.adDesc, { color: c.mutedForeground }]} numberOfLines={3}>{card.description}</Text>

        <View style={s.adMeta}>
          <Text style={[s.adReviews, { color: c.mutedForeground }]}>{card.reviews} reviews</Text>
          {card.website ? (
            <TouchableOpacity style={s.adLink} onPress={() => openWebsite(card.website)} activeOpacity={0.7}>
              <Feather name="external-link" size={13} color={c.blue} />
              <Text style={[s.adLinkText, { color: c.blue }]} numberOfLines={1}>{card.website}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={s.adActions}>
          <TouchableOpacity
            style={[s.passBtn, { borderColor: "rgba(0,0,0,0.12)" }]}
            onPress={onPass}
            activeOpacity={0.85}
          >
            <Feather name="x" size={17} color={c.mutedForeground} />
            <Text style={[s.passBtnText, { color: c.mutedForeground }]}>Pass</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.connectBtn, { backgroundColor: c.primary }]}
            onPress={onConnect}
            activeOpacity={0.9}
          >
            <Feather name="zap" size={17} color="#fff" />
            <Text style={s.connectBtnText}>Connect</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 14,
    backgroundColor: c.card, borderBottomWidth: 1, borderBottomColor: c.border,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: "#F4F4F7",
    borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.7)", marginTop: 1 },
  matchPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  matchPillText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  scroll: { paddingHorizontal: 16, paddingTop: 14 },

  boardIntro: { paddingHorizontal: 4, marginBottom: 14 },
  boardIntroTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  boardIntroSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 3, lineHeight: 18 },

  upsellBanner: {
    flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 16,
    paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1,
  },
  upsellText: { flex: 1, fontSize: 12.5, fontFamily: "Inter_500Medium", lineHeight: 17 },

  gateWrap: { alignItems: "center", justifyContent: "center", paddingVertical: 40 },
  gateCard: {
    width: "100%", borderRadius: 22, borderWidth: 1, padding: 26, alignItems: "center", gap: 12,
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  gateIcon: { width: 58, height: 58, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  gateTitle: { fontSize: 19, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  gateText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 21 },
  gateBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, marginTop: 6 },
  gateBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },

  adCard: {
    borderRadius: 20, borderWidth: 1, overflow: "hidden", marginBottom: 16,
    shadowColor: "#15101F", shadowOpacity: 0.07, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  adBanner: { height: 158, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14 },
  adBannerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  adRating: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(0,0,0,0.22)", paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999 },
  adRatingText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },
  adVerified: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: c.secondary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  adVerifiedText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  adLogoWrap: { flex: 1, justifyContent: "center", alignItems: "flex-start" },
  adLogo: {
    width: 60, height: 60, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.20)", alignItems: "center", justifyContent: "center",
  },
  adLogoEmoji: { fontSize: 32 },
  adName: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.3 },
  adOwners: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.88)", marginTop: 2 },

  adBody: { padding: 16, gap: 11 },
  adTags: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  adTag: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  adTagText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  adDesc: { fontSize: 13.5, fontFamily: "Inter_400Regular", lineHeight: 20 },
  adMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  adReviews: { fontSize: 12.5, fontFamily: "Inter_500Medium" },
  adLink: { flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 1 },
  adLinkText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold" },

  adActions: { flexDirection: "row", gap: 10, marginTop: 3 },
  passBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
    paddingVertical: 13, paddingHorizontal: 18, borderRadius: 14, borderWidth: 1,
  },
  passBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  connectBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 13, borderRadius: 14,
  },
  connectBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },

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
}));
