import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CoupleCard from "@/components/CoupleCard";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES } from "@/data/mockData";
import {
  distanceMiles,
  formatDistance,
  useLocation,
} from "@/hooks/useLocation";
import { calcCompatibility } from "@/hooks/useCompatibility";
import { useColors } from "@/hooks/useColors";
import { useNotifications } from "@/hooks/useNotifications";
import NotificationPrompt from "@/components/NotificationPrompt";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

const RADIUS_OPTIONS = [
  { label: "0.5 mi", value: 0.5 },
  { label: "1 mi",   value: 1 },
  { label: "2 mi",   value: 2 },
  { label: "5 mi",   value: 5 },
  { label: "Any",    value: null },
] as const;

type RadiusValue = 0.5 | 1 | 2 | 5 | null;

export default function DiscoverScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, liked, passed, likeCouple, passCouple, isPremium } = useApp();
  const location = useLocation();
  const notif = useNotifications();

  const [matchModalCouple, setMatchModalCouple] = useState<string | null>(null);
  const [radiusFilter, setRadiusFilter] = useState<RadiusValue>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const matchAnim = useRef(new Animated.Value(0)).current;
  const sparkAnim = useRef(new Animated.Value(1)).current;

  const couplesWithDistance = useMemo(() => {
    return MOCK_COUPLES.map((c) => {
      const gpsDistance = location.coords
        ? distanceMiles(location.coords.lat, location.coords.lng, c.lat, c.lng)
        : null;
      return { ...c, gpsDistance };
    });
  }, [location.coords]);

  const remainingCouples = useMemo(() => {
    let list = couplesWithDistance.filter(
      (c) => !liked.includes(c.id) && !passed.includes(c.id)
    );
    if (radiusFilter !== null && location.coords) {
      list = list.filter(
        (c) => c.gpsDistance !== null && c.gpsDistance <= radiusFilter
      );
    }
    if (location.coords) {
      list.sort((a, b) => (a.gpsDistance ?? 999) - (b.gpsDistance ?? 999));
    }
    return list;
  }, [couplesWithDistance, liked, passed, radiusFilter, location.coords]);

  // Couples that have "liked you" — not yet in your liked/passed list
  const whoLikedYou = useMemo(() => {
    return MOCK_COUPLES.filter(
      (c) => !liked.includes(c.id) && !passed.includes(c.id)
    ).slice(0, 6);
  }, [liked, passed]);

  function handleLike(coupleId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const isMatch = likeCouple(coupleId);
    if (isMatch) showMatchModal(coupleId);
  }

  function handlePass(coupleId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    passCouple(coupleId);
  }

  function handleSpark(coupleId: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.sequence([
      Animated.timing(sparkAnim, { toValue: 1.3, duration: 140, useNativeDriver: true }),
      Animated.spring(sparkAnim, { toValue: 1, useNativeDriver: true, friction: 4 }),
    ]).start();
    const isMatch = likeCouple(coupleId);
    if (isMatch) showMatchModal(coupleId);
  }

  function showMatchModal(coupleId: string) {
    setMatchModalCouple(coupleId);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.spring(matchAnim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 5,
      tension: 80,
    }).start();
  }

  function closeMatchModal() {
    Animated.timing(matchAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setMatchModalCouple(null);
      if (!notif.hasShownPrompt && notif.permStatus !== "granted") {
        setTimeout(() => notif.showPrompt(), 600);
      }
    });
  }

  function handleLocationRequest() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    location.requestLocation();
  }

  function handleRadiusSelect(value: RadiusValue) {
    Haptics.selectionAsync();
    setRadiusFilter(value);
    setShowFilterPanel(false);
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;
  const matchCouple = MOCK_COUPLES.find((c) => c.id === matchModalCouple);
  const topCards = remainingCouples.slice(0, 3);
  const nearbyCount = remainingCouples.length;

  // Height budget for card area
  const HEADER_H   = topPad + 72;
  const LIKED_H    = whoLikedYou.length > 0 ? 130 : 0;
  const GPS_H      = location.status === "idle" && !showFilterPanel ? 42 : 0;
  const ACTIONS_H  = insets.bottom + 108;
  const FILTER_H   = showFilterPanel ? 140 : 0;
  const cardAreaHeight = SCREEN_HEIGHT - HEADER_H - LIKED_H - GPS_H - ACTIONS_H - FILTER_H;

  return (
    <View style={[ss.container, { backgroundColor: "#0D0020" }]}>

      {/* ── Header ── */}
      <LinearGradient
        colors={["#1A0840", "#0D0020"]}
        style={[ss.headerGrad, { paddingTop: topPad }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      >
        <View style={ss.headerInner}>
          <Text style={ss.discoverTitle}>Discover</Text>
          <View style={ss.headerRight}>
            {nearbyCount > 0 && (
              <View style={ss.nearbyPill}>
                <View style={[ss.nearbyDot, { backgroundColor: "#34C759" }]} />
                <Text style={ss.nearbyText}>{nearbyCount} nearby</Text>
              </View>
            )}
            <TouchableOpacity
              style={[ss.filterIconBtn, radiusFilter !== null && ss.filterIconBtnActive]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowFilterPanel((v) => !v);
              }}
              activeOpacity={0.8}
            >
              <Feather
                name="sliders"
                size={17}
                color={radiusFilter !== null ? "#fff" : "rgba(255,255,255,0.7)"}
              />
              {radiusFilter !== null && <View style={ss.filterActiveDot} />}
            </TouchableOpacity>
          </View>
        </View>

        <View style={ss.locationSubRow}>
          <Feather
            name="map-pin"
            size={11}
            color={location.status === "granted" ? "#6C3BFF" : "rgba(255,255,255,0.4)"}
          />
          <Text style={[
            ss.locationSubText,
            { color: location.status === "granted" ? "#9B7BFF" : "rgba(255,255,255,0.4)" }
          ]}>
            {location.status === "granted" && radiusFilter !== null
              ? `Within ${radiusFilter} mi · South London`
              : location.status === "granted"
              ? "South London · Sorted by distance"
              : "South London"}
          </Text>
        </View>
      </LinearGradient>

      {/* ── Who Liked You ── */}
      {whoLikedYou.length > 0 && (
        <View style={ss.likedSection}>
          <View style={ss.likedHeader}>
            <View style={ss.likedHeaderLeft}>
              <View style={ss.likedDot} />
              <Text style={ss.likedTitle}>
                {whoLikedYou.length} couple{whoLikedYou.length !== 1 ? "s" : ""} liked you
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={["#6C3BFF", "#4A90E2"]}
                style={ss.likedViewAll}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={ss.likedViewAllText}>{isPremium ? "View All" : "✦ Unlock"}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={ss.likedScroll}
          >
            {whoLikedYou.map((couple, idx) => {
              const initials = couple.names[0][0] + couple.names[1][0];
              return (
                <TouchableOpacity
                  key={couple.id}
                  style={ss.likedCard}
                  onPress={() => isPremium && router.push(`/couple/${couple.id}` as any)}
                  activeOpacity={isPremium ? 0.85 : 1}
                >
                  <View style={ss.likedAvatarWrap}>
                    {couple.photoUrl ? (
                      <Image
                        source={{ uri: couple.photoUrl }}
                        style={[ss.likedAvatarPhoto, !isPremium && ss.likedAvatarBlur]}
                      />
                    ) : (
                      <LinearGradient
                        colors={couple.gradientColors as [string, string]}
                        style={[ss.likedAvatarGrad, !isPremium && ss.likedAvatarBlur]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <Text style={ss.likedInitials}>{initials}</Text>
                      </LinearGradient>
                    )}
                    {!isPremium && (
                      <View style={ss.likedLock}>
                        <Feather name="lock" size={10} color="#fff" />
                      </View>
                    )}
                    <View style={[ss.likedHeart, { backgroundColor: idx % 2 === 0 ? "#6C3BFF" : "#FF8C42" }]}>
                      <Text style={ss.likedHeartText}>♥</Text>
                    </View>
                  </View>
                  <Text style={ss.likedName} numberOfLines={1}>
                    {isPremium ? couple.names[0] : "???"}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {!isPremium && (
              <TouchableOpacity style={ss.likedUnlockCard} activeOpacity={0.85}>
                <LinearGradient
                  colors={["rgba(108,59,255,0.2)", "rgba(74,144,226,0.2)"]}
                  style={ss.likedUnlockGrad}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={ss.likedUnlockIcon}>✦</Text>
                  <Text style={ss.likedUnlockText}>See{"\n"}all</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      )}

      {/* ── Filter panel ── */}
      {showFilterPanel && (
        <View style={ss.filterPanel}>
          {location.status !== "granted" ? (
            <TouchableOpacity style={ss.locBannerBtn} onPress={handleLocationRequest} activeOpacity={0.8}>
              <LinearGradient
                colors={["rgba(108,59,255,0.15)", "rgba(74,144,226,0.15)"]}
                style={ss.locBannerGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Feather name="navigation" size={14} color="#9B7BFF" />
                <Text style={ss.locBannerText}>
                  {location.status === "denied" && !location.canAskAgain
                    ? "Location access denied — open Settings"
                    : "Tap to enable live location sorting"}
                </Text>
                {location.status !== "denied" && (
                  <Feather name="chevron-right" size={14} color="#9B7BFF" />
                )}
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <View style={ss.locGrantedRow}>
              <Feather name="check-circle" size={13} color="#34C759" />
              <Text style={[ss.locGrantedText, { color: "#34C759" }]}>Using your live location</Text>
            </View>
          )}
          <Text style={ss.filterSectionLabel}>DISTANCE RADIUS</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={ss.radiusChips}
          >
            {RADIUS_OPTIONS.map((opt) => {
              const active = radiusFilter === opt.value;
              const disabled = opt.value !== null && location.status !== "granted";
              return (
                <TouchableOpacity
                  key={String(opt.value)}
                  style={[ss.radiusChip, active && ss.radiusChipActive, disabled && { opacity: 0.35 }]}
                  onPress={() => !disabled && handleRadiusSelect(opt.value as RadiusValue)}
                  activeOpacity={disabled ? 1 : 0.8}
                >
                  {active ? (
                    <LinearGradient
                      colors={["#6C3BFF", "#4A90E2"]}
                      style={ss.radiusChipGrad}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      <Text style={[ss.radiusChipText, { color: "#fff" }]}>{opt.label}</Text>
                    </LinearGradient>
                  ) : (
                    <Text style={ss.radiusChipText}>{opt.label}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* ── GPS requesting ── */}
      {location.status === "requesting" && (
        <View style={ss.requestingRow}>
          <ActivityIndicator size="small" color="#6C3BFF" />
          <Text style={ss.requestingText}>Getting your location…</Text>
        </View>
      )}

      {/* ── GPS nudge banner ── */}
      {!showFilterPanel && location.status === "idle" && (
        <TouchableOpacity style={ss.gpsBanner} onPress={handleLocationRequest} activeOpacity={0.85}>
          <Feather name="navigation" size={13} color="#9B7BFF" />
          <Text style={ss.gpsBannerText}>Enable location to sort by distance</Text>
          <Feather name="chevron-right" size={13} color="#9B7BFF" />
        </TouchableOpacity>
      )}

      {/* ── Card area ── */}
      <View style={[ss.cardArea, { height: Math.max(cardAreaHeight, 280) }]}>
        {remainingCouples.length === 0 ? (
          <EmptyState
            radiusFilter={radiusFilter}
            onClear={() => { Haptics.selectionAsync(); setRadiusFilter(null); }}
          />
        ) : (
          [...topCards].reverse().map((couple, reversedIdx) => {
            const stackIndex = topCards.length - 1 - reversedIdx;
            const compatScore = profile ? calcCompatibility(profile, couple) : null;
            return (
              <CoupleCard
                key={couple.id}
                couple={couple}
                isTop={stackIndex === 0}
                stackIndex={stackIndex}
                onLike={() => handleLike(couple.id)}
                onPass={() => handlePass(couple.id)}
                onPress={stackIndex === 0 ? () => router.push(`/couple/${couple.id}`) : undefined}
                liveDistance={
                  couple.gpsDistance !== null ? formatDistance(couple.gpsDistance) : null
                }
                compatScore={compatScore}
              />
            );
          })
        )}
      </View>

      {/* ── Action buttons ── */}
      {remainingCouples.length > 0 && (
        <View style={[ss.actions, { paddingBottom: insets.bottom + 10 }]}>
          <TouchableOpacity
            style={ss.passBtn}
            onPress={() => handlePass(remainingCouples[0].id)}
            activeOpacity={0.8}
          >
            <Feather name="x" size={26} color="#FF3B30" />
          </TouchableOpacity>

          <Animated.View style={{ transform: [{ scale: sparkAnim }] }}>
            <TouchableOpacity
              style={ss.sparkBtn}
              onPress={() => handleSpark(remainingCouples[0].id)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={["#FF8C42", "#FFB347"]}
                style={ss.sparkGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={ss.sparkIcon}>✦</Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <TouchableOpacity
            style={ss.likeBtn}
            onPress={() => handleLike(remainingCouples[0].id)}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={["#6C3BFF", "#4A90E2"]}
              style={ss.likeBtnGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Feather name="heart" size={26} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Match modal ── */}
      <Modal visible={!!matchModalCouple} transparent animationType="fade">
        <View style={ss.modalOverlay}>
          <LinearGradient
            colors={["rgba(108,59,255,0.92)", "rgba(10,0,32,0.97)"]}
            style={ss.matchBg}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
          <View style={ss.ring1} />
          <View style={ss.ring2} />

          <Animated.View
            style={[
              ss.matchCard,
              {
                transform: [
                  { scale: matchAnim.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }) },
                  { translateY: matchAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) },
                ],
                opacity: matchAnim,
              },
            ]}
          >
            {matchCouple && (
              <View style={ss.matchAvatars}>
                <View style={[ss.matchAvatar, ss.matchAvatarL]}>
                  {matchCouple.photoUrl ? (
                    <Image source={{ uri: matchCouple.photoUrl }} style={ss.matchAvatarImg} />
                  ) : (
                    <LinearGradient
                      colors={matchCouple.gradientColors as [string, string]}
                      style={ss.matchAvatarGrad}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Text style={ss.matchAvatarInitial}>{matchCouple.names[0][0]}</Text>
                    </LinearGradient>
                  )}
                </View>
                <View style={ss.matchHeartCircle}>
                  <Text style={ss.matchHeartEmoji}>💜</Text>
                </View>
                <View style={[ss.matchAvatar, ss.matchAvatarR]}>
                  {matchCouple.photoUrl ? (
                    <Image source={{ uri: matchCouple.photoUrl }} style={ss.matchAvatarImg} />
                  ) : (
                    <LinearGradient
                      colors={[matchCouple.gradientColors[1], matchCouple.gradientColors[0]]}
                      style={ss.matchAvatarGrad}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Text style={ss.matchAvatarInitial}>{matchCouple.names[1][0]}</Text>
                    </LinearGradient>
                  )}
                </View>
              </View>
            )}

            <Text style={ss.matchSparkText}>✦  It's a Double Match!  ✦</Text>

            {matchCouple && (
              <Text style={ss.matchSub}>
                You and{" "}
                <Text style={{ color: "#9B7BFF", fontFamily: "Inter_700Bold" }}>
                  {matchCouple.names[0]} & {matchCouple.names[1]}
                </Text>
                {"\n"}both swiped right on each other.
              </Text>
            )}

            <TouchableOpacity style={ss.matchChatBtn} onPress={closeMatchModal} activeOpacity={0.85}>
              <LinearGradient
                colors={["#6C3BFF", "#4A90E2"]}
                style={ss.matchChatGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Feather name="message-circle" size={18} color="#fff" />
                <Text style={ss.matchChatText}>Start Chatting</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={closeMatchModal} style={ss.matchSkip}>
              <Text style={ss.matchSkipText}>Keep Discovering</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      <NotificationPrompt
        visible={notif.isVisible}
        trigger="match"
        onAllow={notif.requestPermission}
        onDismiss={notif.dismiss}
      />

    </View>
  );
}

function EmptyState({
  radiusFilter,
  onClear,
}: {
  radiusFilter: RadiusValue;
  onClear: () => void;
}) {
  return (
    <View style={ss.emptyState}>
      <LinearGradient
        colors={["#6C3BFF", "#4A90E2"]}
        style={ss.emptyIcon}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={ss.emptyIconEmoji}>💜</Text>
      </LinearGradient>
      <Text style={ss.emptyTitle}>
        {radiusFilter !== null ? `No couples within ${radiusFilter} mi` : "You've seen everyone!"}
      </Text>
      <Text style={ss.emptySub}>
        {radiusFilter !== null
          ? "Try increasing your distance radius in the filter."
          : "Check back tomorrow — new couples join daily."}
      </Text>
      {radiusFilter !== null && (
        <TouchableOpacity style={ss.clearBtn} onPress={onClear} activeOpacity={0.8}>
          <Text style={ss.clearBtnText}>Clear Filter</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const ss = StyleSheet.create({
  container: { flex: 1 },

  // Header
  headerGrad: { paddingHorizontal: 18, paddingBottom: 10 },
  headerInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
  },
  discoverTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: -0.3,
  },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  nearbyPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(52,199,89,0.12)", borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: "rgba(52,199,89,0.25)",
  },
  nearbyDot: { width: 7, height: 7, borderRadius: 4 },
  nearbyText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.85)" },
  filterIconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
    alignItems: "center", justifyContent: "center",
  },
  filterIconBtnActive: { backgroundColor: "#6C3BFF", borderColor: "#6C3BFF" },
  filterActiveDot: {
    position: "absolute", top: 6, right: 6,
    width: 7, height: 7, borderRadius: 4, backgroundColor: "#FF8C42",
  },
  locationSubRow: { flexDirection: "row", alignItems: "center", gap: 5, paddingTop: 4, paddingBottom: 2 },
  locationSubText: { fontSize: 12, fontFamily: "Inter_500Medium" },

  // Who Liked You
  likedSection: { paddingVertical: 8 },
  likedHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, marginBottom: 8,
  },
  likedHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 7 },
  likedDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#FF8C42" },
  likedTitle: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff" },
  likedViewAll: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 },
  likedViewAllText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },
  likedScroll: { paddingHorizontal: 14, gap: 10, paddingBottom: 2 },
  likedCard: { alignItems: "center", gap: 4, width: 58 },
  likedAvatarWrap: { position: "relative" },
  likedAvatarPhoto: {
    width: 54, height: 54, borderRadius: 27,
    borderWidth: 2, borderColor: "rgba(108,59,255,0.5)",
  },
  likedAvatarGrad: {
    width: 54, height: 54, borderRadius: 27,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "rgba(108,59,255,0.5)",
  },
  likedAvatarBlur: { opacity: 0.35 },
  likedInitials: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#fff" },
  likedLock: {
    position: "absolute", top: "50%", left: "50%",
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: "rgba(108,59,255,0.85)",
    alignItems: "center", justifyContent: "center",
    transform: [{ translateX: -10 }, { translateY: -10 }],
  },
  likedHeart: {
    position: "absolute", bottom: -2, right: -2,
    width: 16, height: 16, borderRadius: 8,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "#0D0020",
  },
  likedHeartText: { fontSize: 8, color: "#fff" },
  likedName: {
    fontSize: 10, fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.7)", textAlign: "center",
  },
  likedUnlockCard: { width: 54, alignItems: "center", justifyContent: "center", borderRadius: 12, overflow: "hidden" },
  likedUnlockGrad: {
    width: 54, height: 54, borderRadius: 12,
    alignItems: "center", justifyContent: "center", gap: 2,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.3)",
  },
  likedUnlockIcon: { fontSize: 12, color: "#9B7BFF" },
  likedUnlockText: { fontSize: 8, fontFamily: "Inter_700Bold", color: "#9B7BFF", textAlign: "center", lineHeight: 11 },

  // Filter panel
  filterPanel: {
    marginHorizontal: 14, marginBottom: 8,
    backgroundColor: "#1A0840", borderRadius: 18, padding: 14,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.25)", gap: 10,
    shadowColor: "#6C3BFF", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 12, elevation: 6,
  },
  locBannerBtn: { borderRadius: 12, overflow: "hidden" },
  locBannerGrad: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.25)",
  },
  locBannerText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#9B7BFF", flex: 1 },
  locGrantedRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  locGrantedText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  filterSectionLabel: {
    fontSize: 10, fontFamily: "Inter_700Bold",
    letterSpacing: 1.5, color: "rgba(255,255,255,0.35)", textTransform: "uppercase",
  },
  radiusChips: { gap: 8, flexDirection: "row", paddingBottom: 2 },
  radiusChip: {
    borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", overflow: "hidden",
  },
  radiusChipActive: { borderColor: "#6C3BFF" },
  radiusChipGrad: { paddingHorizontal: 16, paddingVertical: 9 },
  radiusChipText: {
    paddingHorizontal: 16, paddingVertical: 9,
    fontSize: 13, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.7)",
  },

  requestingRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 6,
  },
  requestingText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)" },
  gpsBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: 14, marginBottom: 4,
    borderRadius: 12, borderWidth: 1,
    borderColor: "rgba(108,59,255,0.2)",
    backgroundColor: "rgba(108,59,255,0.06)",
    paddingHorizontal: 14, paddingVertical: 8,
  },
  gpsBannerText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#9B7BFF", flex: 1 },

  // Card area
  cardArea: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },

  emptyState: { alignItems: "center", gap: 14, paddingHorizontal: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  emptyIconEmoji: { fontSize: 36 },
  emptyTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#fff", textAlign: "center" },
  emptySub: {
    fontSize: 14, fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.45)", textAlign: "center", lineHeight: 21,
  },
  clearBtn: {
    marginTop: 4, borderRadius: 20, borderWidth: 1,
    borderColor: "rgba(108,59,255,0.5)",
    paddingHorizontal: 24, paddingVertical: 11,
  },
  clearBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#9B7BFF" },

  actions: {
    flexDirection: "row", justifyContent: "center", alignItems: "center",
    gap: 20, paddingTop: 10, paddingHorizontal: 40,
  },
  passBtn: {
    width: 62, height: 62, borderRadius: 31,
    backgroundColor: "rgba(255,59,48,0.1)",
    borderWidth: 2, borderColor: "rgba(255,59,48,0.35)",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#FF3B30", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 10, elevation: 4,
  },
  sparkBtn: {
    width: 50, height: 50, borderRadius: 25, overflow: "hidden",
    shadowColor: "#FF8C42", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 6,
  },
  sparkGrad: { flex: 1, alignItems: "center", justifyContent: "center" },
  sparkIcon: { fontSize: 22, color: "#fff" },
  likeBtn: {
    width: 70, height: 70, borderRadius: 35, overflow: "hidden",
    shadowColor: "#6C3BFF", shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5, shadowRadius: 16, elevation: 8,
  },
  likeBtnGrad: { flex: 1, alignItems: "center", justifyContent: "center" },

  // Match modal
  modalOverlay: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  matchBg: StyleSheet.absoluteFillObject,
  ring1: {
    position: "absolute", width: 360, height: 360, borderRadius: 180,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.15)", alignSelf: "center", top: "25%",
  },
  ring2: {
    position: "absolute", width: 220, height: 220, borderRadius: 110,
    borderWidth: 1, borderColor: "rgba(74,144,226,0.12)", alignSelf: "center", top: "30%",
  },
  matchCard: {
    width: "100%", backgroundColor: "rgba(26,8,64,0.97)", borderRadius: 28,
    paddingHorizontal: 28, paddingVertical: 32,
    alignItems: "center", gap: 14,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.3)",
    shadowColor: "#6C3BFF", shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.5, shadowRadius: 32, elevation: 20,
  },
  matchAvatars: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  matchAvatar: {
    width: 74, height: 74, borderRadius: 37, overflow: "hidden",
    borderWidth: 3, borderColor: "rgba(108,59,255,0.5)",
  },
  matchAvatarL: { zIndex: 2, marginRight: -14 },
  matchAvatarR: { zIndex: 1, marginLeft: -14 },
  matchAvatarImg: { width: "100%", height: "100%", resizeMode: "cover" },
  matchAvatarGrad: { flex: 1, alignItems: "center", justifyContent: "center" },
  matchAvatarInitial: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#fff" },
  matchHeartCircle: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: "#1A0840",
    alignItems: "center", justifyContent: "center", zIndex: 3,
    borderWidth: 2, borderColor: "rgba(108,59,255,0.4)",
  },
  matchHeartEmoji: { fontSize: 16 },
  matchSparkText: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: 0.2 },
  matchSub: {
    fontSize: 15, fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.6)", textAlign: "center", lineHeight: 23,
  },
  matchChatBtn: { width: "100%", borderRadius: 16, overflow: "hidden", marginTop: 8 },
  matchChatGrad: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 16,
  },
  matchChatText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  matchSkip: { paddingVertical: 6 },
  matchSkipText: { fontSize: 14, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.35)" },
});
