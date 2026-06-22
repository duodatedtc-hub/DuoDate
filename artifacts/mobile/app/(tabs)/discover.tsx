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
import { coupleImage } from "@/data/imageAssets";
import {
  distanceMiles,
  formatDistance,
  useLocation,
} from "@/hooks/useLocation";
import { calcCompatibility } from "@/hooks/useCompatibility";
import { useColors } from "@/hooks/useColors";
import { useNotifications } from "@/hooks/useNotifications";
import NotificationPrompt from "@/components/NotificationPrompt";
import VibePickerSheet from "@/components/VibePickerSheet";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

// Approximate tab-bar + home-indicator height on native.
// Dimensions.get("window") returns the full window height including the tab bar,
// so we subtract it to get the space the screen content actually occupies.
const TAB_BAR_H = Platform.OS === "web" ? 64 : 83;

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
  const {
    profile,
    liked,
    passed,
    likeCouple,
    passCouple,
    isPremium,
    remaining,
    revealedIds,
    revealLike,
    promptUpgrade,
    isFollowing,
    followCouple,
    unfollowCouple,
    blocked,
    sendVibe,
  } = useApp();
  const location = useLocation();
  const notif = useNotifications();

  const [matchModalCouple, setMatchModalCouple] = useState<string | null>(null);
  const [vibeSheetVisible, setVibeSheetVisible] = useState(false);
  const [radiusFilter, setRadiusFilter] = useState<RadiusValue>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const matchAnim = useRef(new Animated.Value(0)).current;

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
      (c) => !liked.includes(c.id) && !passed.includes(c.id) && !blocked.includes(c.id)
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
  }, [couplesWithDistance, liked, passed, blocked, radiusFilter, location.coords]);

  // Couples that have "liked you" (demo: not yet in your liked/passed list)
  const whoLikedYou = useMemo(() => {
    return MOCK_COUPLES.filter(
      (c) => !liked.includes(c.id) && !passed.includes(c.id) && !blocked.includes(c.id)
    ).slice(0, 6);
  }, [liked, passed, blocked]);

  function handleToggleFollow(coupleId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isFollowing(coupleId)) unfollowCouple(coupleId);
    else followCouple(coupleId);
  }

  function outOfSwipes(): boolean {
    if (isPremium || remaining.swipes > 0) return false;
    promptUpgrade({
      title: "That's all for today",
      message:
        "You've reached your 25 daily Discover swipes. Upgrade to DuoDate Premium for unlimited swiping — or check back tomorrow.",
    });
    return true;
  }

  function outOfLikes(): boolean {
    if (isPremium || remaining.likes > 0) return false;
    promptUpgrade({
      title: "Out of likes for today",
      message:
        "Free members can send 10 likes a day. Upgrade to DuoDate Premium for unlimited likes.",
    });
    return true;
  }

  function handleLike(coupleId: string) {
    if (outOfSwipes() || outOfLikes()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const isMatch = likeCouple(coupleId);
    if (isMatch) showMatchModal(coupleId);
  }

  function handlePass(coupleId: string) {
    if (outOfSwipes()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    passCouple(coupleId);
  }

  function handleLikedTap(coupleId: string) {
    if (isPremium || revealedIds.includes(coupleId)) {
      router.push(`/couple/${coupleId}` as any);
      return;
    }
    if (revealLike(coupleId)) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push(`/couple/${coupleId}` as any);
    } else {
      promptUpgrade({
        title: "See who liked you",
        message:
          "You've used today's free reveal. Upgrade to DuoDate Premium to instantly see everyone who liked you.",
      });
    }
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

  function handleStartChat() {
    const id = matchModalCouple;
    closeMatchModal();
    if (id) router.push(`/chat/${id}` as any);
  }

  function handleOpenVibe() {
    Haptics.selectionAsync();
    setVibeSheetVisible(true);
  }

  function handleSendVibe(vibeId: string) {
    if (matchModalCouple) sendVibe(matchModalCouple, vibeId);
    setVibeSheetVisible(false);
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

  const topPad   = Platform.OS === "web" ? 18 : insets.top;
  const matchCouple = MOCK_COUPLES.find((c) => c.id === matchModalCouple);
  const topCards = remainingCouples.slice(0, 3);
  const nearbyCount = remainingCouples.length;

  // ── Accurate card-area height ──────────────────────────────────────────────
  // We subtract TAB_BAR_H because Dimensions.height includes the tab bar area.
  const HEADER_H  = topPad + 44;                              // compact header
  const LIKED_H   = whoLikedYou.length > 0 ? 56 : 0;         // single-row strip
  const FILTER_H  = showFilterPanel ? 144 : 0;
  const ACTIONS_H = insets.bottom + 84;                       // slightly compact buttons
  const cardAreaHeight = Math.max(
    SCREEN_HEIGHT - TAB_BAR_H - HEADER_H - LIKED_H - FILTER_H - ACTIONS_H,
    300,
  );

  return (
    <View style={[ss.container, { backgroundColor: "#FFFFFF" }]}>

      {/* ── Header ── */}
      <LinearGradient
        colors={["#F1EAFF", "#F6F0FF", "#FFFFFF"]}
        style={[ss.headerGrad, { paddingTop: topPad }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      >
        <View style={ss.headerInner}>
          <Text style={ss.discoverTitle}>Discover</Text>
          <View style={ss.headerRight}>
            {!isPremium && (
              <View
                style={[
                  ss.nearbyPill,
                  { backgroundColor: "rgba(108,59,255,0.10)", borderColor: "rgba(108,59,255,0.22)" },
                ]}
              >
                <Feather name="zap" size={11} color="#6C3BFF" />
                <Text style={[ss.nearbyText, { color: "#6C3BFF" }]}>{remaining.swipes} left</Text>
              </View>
            )}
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
                size={16}
                color={radiusFilter !== null ? "#6C3BFF" : "rgba(0,0,0,0.5)"}
              />
              {radiusFilter !== null && <View style={ss.filterActiveDot} />}
            </TouchableOpacity>
          </View>
        </View>

        {/* Location row — doubles as GPS nudge when idle */}
        <TouchableOpacity
          style={ss.locationSubRow}
          onPress={location.status === "idle" ? handleLocationRequest : undefined}
          activeOpacity={location.status === "idle" ? 0.7 : 1}
        >
          <Feather
            name={location.status === "idle" ? "navigation" : "map-pin"}
            size={11}
            color={location.status === "granted" ? "#6C3BFF" : "rgba(0,0,0,0.35)"}
          />
          <Text style={[
            ss.locationSubText,
            { color: location.status === "granted" ? "#9B7BFF" : "rgba(0,0,0,0.35)" }
          ]}>
            {location.status === "idle"
              ? "Tap to sort by distance · South London"
              : location.status === "granted" && radiusFilter !== null
              ? `Within ${radiusFilter} mi · South London`
              : location.status === "granted"
              ? "South London · Sorted by distance"
              : "South London"}
          </Text>
          {location.status === "requesting" && (
            <ActivityIndicator size="small" color="#6C3BFF" style={{ marginLeft: 4 }} />
          )}
          {location.status === "idle" && (
            <Feather name="chevron-right" size={11} color="rgba(0,0,0,0.35)" />
          )}
        </TouchableOpacity>
      </LinearGradient>

      {/* ── Who Liked You — compact single row ── */}
      {whoLikedYou.length > 0 && (
        <View style={ss.likedRow}>
          {/* Label */}
          <View style={ss.likedLabel}>
            <View style={ss.likedDot} />
            <Text style={ss.likedLabelText}>
              {whoLikedYou.length} liked you
            </Text>
          </View>

          {/* Avatars */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={ss.likedAvatarList}
            style={ss.likedAvatarScroll}
          >
            {whoLikedYou.map((couple, idx) => {
              const initials = couple.names[0][0] + couple.names[1][0];
              const revealed = isPremium || revealedIds.includes(couple.id);
              return (
                <TouchableOpacity
                  key={couple.id}
                  onPress={() => handleLikedTap(couple.id)}
                  activeOpacity={0.8}
                  style={ss.likedAvatarBtn}
                >
                  {couple.photoUrl ? (
                    <Image
                      source={coupleImage(couple.photoUrl)!}
                      style={[ss.likedAvatar, !revealed && ss.likedAvatarBlur]}
                    />
                  ) : (
                    <LinearGradient
                      colors={couple.gradientColors as [string, string]}
                      style={[ss.likedAvatar, !revealed && ss.likedAvatarBlur]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Text style={ss.likedInitials}>{initials}</Text>
                    </LinearGradient>
                  )}
                  {!revealed && (
                    <View style={ss.likedLock}>
                      <Feather name="lock" size={8} color="#fff" />
                    </View>
                  )}
                  <View style={[
                    ss.likedHeart,
                    { backgroundColor: idx % 2 === 0 ? "#6C3BFF" : "#FF8C42" }
                  ]}>
                    <Text style={ss.likedHeartText}>♥</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Unlock / View all */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={ss.likedUnlockBtn}
            onPress={() => router.push("/premium")}
          >
            <LinearGradient
              colors={["#6C3BFF", "#4A90E2"]}
              style={ss.likedUnlockGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={ss.likedUnlockText}>
                {isPremium ? "View all" : "✦ Unlock"}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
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

      {/* ── Card area ── */}
      <View style={[ss.cardArea, { height: cardAreaHeight }]}>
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
        <View style={[ss.actions, { paddingBottom: insets.bottom + (Platform.OS === "web" ? 16 : 8) }]}>
          <TouchableOpacity
            style={ss.passBtn}
            onPress={() => handlePass(remainingCouples[0].id)}
            activeOpacity={0.8}
          >
            <Feather name="x" size={24} color="#FF3B30" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[ss.followBtn, isFollowing(remainingCouples[0].id) && ss.followBtnActive]}
            onPress={() => handleToggleFollow(remainingCouples[0].id)}
            activeOpacity={0.8}
          >
            <Feather
              name={isFollowing(remainingCouples[0].id) ? "check" : "user-plus"}
              size={20}
              color="#6C3BFF"
            />
          </TouchableOpacity>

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
              <Feather name="heart" size={24} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Match modal ── */}
      <Modal visible={!!matchModalCouple} transparent animationType="fade">
        <View style={ss.modalOverlay}>
          <LinearGradient
            colors={["rgba(255,255,255,0.92)", "rgba(247,246,251,0.97)"]}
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
                    <Image source={coupleImage(matchCouple.photoUrl)!} style={ss.matchAvatarImg} />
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
                    <Image source={coupleImage(matchCouple.photoUrl)!} style={ss.matchAvatarImg} />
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

            <TouchableOpacity style={ss.matchChatBtn} onPress={handleStartChat} activeOpacity={0.85}>
              <LinearGradient
                colors={["#6C3BFF", "#4A90E2"]}
                style={ss.matchChatGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Feather name="message-circle" size={18} color="#fff" />
                <Text style={ss.matchChatText}>Keep Chatting</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity style={ss.matchVibeBtn} onPress={handleOpenVibe} activeOpacity={0.85}>
              <Text style={ss.matchVibeEmoji}>✦</Text>
              <Text style={ss.matchVibeText}>Send a Vibe</Text>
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

      <VibePickerSheet
        visible={vibeSheetVisible}
        coupleName={matchCouple ? `${matchCouple.names[0]} & ${matchCouple.names[1]}` : ""}
        onClose={() => setVibeSheetVisible(false)}
        onSend={handleSendVibe}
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

  // ── Header ──────────────────────────────────────────────────────────────────
  headerGrad: { paddingHorizontal: 16, paddingBottom: 3 },
  headerInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 1,
  },
  discoverTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#15101F",
    letterSpacing: -0.5,
  },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  nearbyPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(52,199,89,0.12)", borderRadius: 20,
    paddingHorizontal: 9, paddingVertical: 4,
    borderWidth: 1.5, borderColor: "rgba(52,199,89,0.25)",
  },
  nearbyDot: { width: 6, height: 6, borderRadius: 3 },
  nearbyText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#1F9E45" },
  filterIconBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.04)",
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.22)",
    alignItems: "center", justifyContent: "center",
  },
  filterIconBtnActive: { backgroundColor: "#6C3BFF", borderColor: "#6C3BFF" },
  filterActiveDot: {
    position: "absolute", top: 5, right: 5,
    width: 6, height: 6, borderRadius: 3, backgroundColor: "#FF8C42",
  },
  locationSubRow: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingTop: 3, paddingBottom: 0,
  },
  locationSubText: { fontSize: 11, fontFamily: "Inter_500Medium", flex: 1 },

  // ── Who Liked You — compact single row ──────────────────────────────────────
  likedRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(108,59,255,0.20)",
  },
  likedLabel: { flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 0 },
  likedDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#FF8C42" },
  likedLabelText: {
    fontSize: 11, fontFamily: "Inter_700Bold", color: "rgba(0,0,0,0.5)",
    whiteSpace: "nowrap",
  } as any,
  likedAvatarScroll: { flex: 1 },
  likedAvatarList: { flexDirection: "row", gap: 6, alignItems: "center" },
  likedAvatarBtn: { position: "relative" },
  likedAvatar: {
    width: 38, height: 38, borderRadius: 19,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "rgba(108,59,255,0.20)",
  },
  likedAvatarBlur: { opacity: 0.3 },
  likedInitials: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff" },
  likedLock: {
    position: "absolute", top: "50%", left: "50%",
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: "rgba(108,59,255,0.9)",
    alignItems: "center", justifyContent: "center",
    transform: [{ translateX: -8 }, { translateY: -8 }],
  },
  likedHeart: {
    position: "absolute", bottom: -2, right: -2,
    width: 13, height: 13, borderRadius: 7,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "#FFFFFF",
  },
  likedHeartText: { fontSize: 7, color: "#fff" },
  likedUnlockBtn: { borderRadius: 12, overflow: "hidden", flexShrink: 0 },
  likedUnlockGrad: { paddingHorizontal: 10, paddingVertical: 6 },
  likedUnlockText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },

  // ── Filter panel ─────────────────────────────────────────────────────────────
  filterPanel: {
    marginHorizontal: 14, marginBottom: 6,
    backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)", gap: 8,
    shadowColor: "#2A0E63", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 12, elevation: 6,
  },
  locBannerBtn: { borderRadius: 10, overflow: "hidden" },
  locBannerGrad: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
  },
  locBannerText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#9B7BFF", flex: 1 },
  locGrantedRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  locGrantedText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  filterSectionLabel: {
    fontSize: 10, fontFamily: "Inter_700Bold",
    letterSpacing: 1.5, color: "rgba(0,0,0,0.35)", textTransform: "uppercase",
  },
  radiusChips: { gap: 6, flexDirection: "row", paddingBottom: 2 },
  radiusChip: {
    borderRadius: 14, borderWidth: 1.5, borderColor: "rgba(108,59,255,0.22)", overflow: "hidden",
  },
  radiusChipActive: { borderColor: "#6C3BFF" },
  radiusChipGrad: { paddingHorizontal: 10, paddingVertical: 5 },
  radiusChipText: {
    paddingHorizontal: 10, paddingVertical: 5,
    fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(0,0,0,0.5)",
  },

  // ── Card area ─────────────────────────────────────────────────────────────────
  cardArea: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },

  emptyState: { alignItems: "center", gap: 14, paddingHorizontal: 40 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, alignItems: "center", justifyContent: "center" },
  emptyIconEmoji: { fontSize: 34 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#15101F", textAlign: "center" },
  emptySub: {
    fontSize: 13, fontFamily: "Inter_400Regular",
    color: "rgba(0,0,0,0.5)", textAlign: "center", lineHeight: 20,
  },
  clearBtn: {
    marginTop: 4, borderRadius: 20, borderWidth: 1.5,
    borderColor: "rgba(108,59,255,0.20)",
    paddingHorizontal: 22, paddingVertical: 10,
  },
  clearBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#9B7BFF" },

  // ── Action buttons ───────────────────────────────────────────────────────────
  actions: {
    flexDirection: "row", justifyContent: "center", alignItems: "center",
    gap: 18, paddingTop: 8, paddingHorizontal: 40,
  },
  passBtn: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: "rgba(255,59,48,0.1)",
    borderWidth: 2, borderColor: "rgba(255,59,48,0.35)",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#FF3B30", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 10, elevation: 4,
  },
  followBtn: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: "rgba(108,59,255,0.10)",
    borderWidth: 2, borderColor: "rgba(108,59,255,0.35)",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#6C3BFF", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 10, elevation: 4,
  },
  followBtnActive: {
    backgroundColor: "rgba(108,59,255,0.20)",
    borderColor: "#6C3BFF",
  },
  likeBtn: {
    width: 64, height: 64, borderRadius: 32, overflow: "hidden",
    shadowColor: "#2A0E63", shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5, shadowRadius: 14, elevation: 7,
  },
  likeBtnGrad: { flex: 1, alignItems: "center", justifyContent: "center" },

  // ── Match modal ──────────────────────────────────────────────────────────────
  modalOverlay: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  matchBg: StyleSheet.absoluteFillObject,
  ring1: {
    position: "absolute", width: 360, height: 360, borderRadius: 180,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)", alignSelf: "center", top: "25%",
  },
  ring2: {
    position: "absolute", width: 220, height: 220, borderRadius: 110,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)", alignSelf: "center", top: "30%",
  },
  matchCard: {
    width: "100%", backgroundColor: "#FFFFFF", borderRadius: 28,
    paddingHorizontal: 28, paddingVertical: 32,
    alignItems: "center", gap: 14,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
    shadowColor: "#2A0E63", shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.2, shadowRadius: 32, elevation: 20,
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
    width: 36, height: 36, borderRadius: 18, backgroundColor: "#FFFFFF",
    alignItems: "center", justifyContent: "center", zIndex: 3,
    borderWidth: 2, borderColor: "rgba(108,59,255,0.4)",
  },
  matchHeartEmoji: { fontSize: 16 },
  matchSparkText: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#15101F", letterSpacing: 0.2 },
  matchSub: {
    fontSize: 15, fontFamily: "Inter_400Regular",
    color: "rgba(0,0,0,0.5)", textAlign: "center", lineHeight: 23,
  },
  matchChatBtn: { width: "100%", borderRadius: 16, overflow: "hidden", marginTop: 8 },
  matchChatGrad: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 16,
  },
  matchChatText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  matchVibeBtn: {
    width: "100%", borderRadius: 16, marginTop: 10,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 15,
    backgroundColor: "#F0EBFF", borderWidth: 1.5, borderColor: "#6C3BFF",
  },
  matchVibeEmoji: { fontSize: 15, color: "#6C3BFF" },
  matchVibeText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#6C3BFF" },
  matchSkip: { paddingVertical: 6, marginTop: 4 },
  matchSkipText: { fontSize: 14, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.35)" },
});
