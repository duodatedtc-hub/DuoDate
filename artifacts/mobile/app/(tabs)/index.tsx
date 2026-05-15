import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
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
import StoryRing from "@/components/StoryRing";
import StoryViewer from "@/components/StoryViewer";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES, type Couple } from "@/data/mockData";
import {
  distanceMiles,
  formatDistance,
  useLocation,
} from "@/hooks/useLocation";
import { calcCompatibility } from "@/hooks/useCompatibility";
import { useColors } from "@/hooks/useColors";
import { useNotifications } from "@/hooks/useNotifications";
import NotificationPrompt from "@/components/NotificationPrompt";

const RADIUS_OPTIONS = [
  { label: "0.5 mi", value: 0.5 },
  { label: "1 mi", value: 1 },
  { label: "2 mi", value: 2 },
  { label: "5 mi", value: 5 },
  { label: "Any", value: null },
] as const;

type RadiusValue = 0.5 | 1 | 2 | 5 | null;

export default function DiscoverScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, liked, passed, likeCouple, passCouple } = useApp();
  const location = useLocation();
  const notif = useNotifications();
  const [matchModalCouple, setMatchModalCouple] = useState<string | null>(null);
  const [radiusFilter, setRadiusFilter] = useState<RadiusValue>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const matchAnim = useRef(new Animated.Value(0)).current;
  const [viewedStories, setViewedStories] = useState<Set<string>>(new Set());
  const [activeStory, setActiveStory] = useState<Couple | null>(null);

  // Couples with real-time GPS distances attached
  const couplesWithDistance = useMemo(() => {
    return MOCK_COUPLES.map((c) => {
      const gpsDistance =
        location.coords
          ? distanceMiles(location.coords.lat, location.coords.lng, c.lat, c.lng)
          : null;
      return { ...c, gpsDistance };
    });
  }, [location.coords]);

  // Filter: exclude liked/passed, apply radius, then sort by distance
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

  function handleLike(coupleId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const isMatch = likeCouple(coupleId);
    if (isMatch) showMatchModal(coupleId);
  }

  function handlePass(coupleId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    passCouple(coupleId);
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
      // After match celebration, prompt for notifications (600ms delay feels natural)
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

  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;
  const matchCouple = MOCK_COUPLES.find((c) => c.id === matchModalCouple);
  const topCards = remainingCouples.slice(0, 3);

  const locationLabel =
    location.status === "granted" && radiusFilter !== null
      ? `Within ${radiusFilter} mi`
      : location.status === "granted"
      ? "South London · Sorted by distance"
      : "South London";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Discover
          </Text>
          <View style={styles.locationRow}>
            <Feather
              name="map-pin"
              size={12}
              color={
                location.status === "granted"
                  ? colors.primary
                  : colors.mutedForeground
              }
            />
            <Text
              style={[
                styles.headerSub,
                {
                  color:
                    location.status === "granted"
                      ? colors.primary
                      : colors.mutedForeground,
                },
              ]}
            >
              {locationLabel}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={[
            styles.filterBtn,
            {
              backgroundColor:
                radiusFilter !== null ? colors.primary : colors.card,
              borderColor:
                radiusFilter !== null ? colors.primary : colors.border,
            },
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowFilterPanel((v) => !v);
          }}
          activeOpacity={0.8}
        >
          <Feather
            name="sliders"
            size={18}
            color={radiusFilter !== null ? "#fff" : colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Filter panel */}
      {showFilterPanel && (
        <View
          style={[
            styles.filterPanel,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {/* Location row */}
          {location.status !== "granted" ? (
            <LocationBanner
              status={location.status}
              canAskAgain={location.canAskAgain}
              onRequest={handleLocationRequest}
              colors={colors}
            />
          ) : (
            <View style={styles.locationGranted}>
              <Feather name="check-circle" size={14} color={colors.success} />
              <Text style={[styles.locationGrantedText, { color: colors.success }]}>
                Using your live location
              </Text>
            </View>
          )}

          {/* Radius chips */}
          <Text style={[styles.filterLabel, { color: colors.mutedForeground }]}>
            DISTANCE RADIUS
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.radiusRow}
          >
            {RADIUS_OPTIONS.map((opt) => {
              const active = radiusFilter === opt.value;
              const disabled = opt.value !== null && location.status !== "granted";
              return (
                <TouchableOpacity
                  key={String(opt.value)}
                  style={[
                    styles.radiusChip,
                    {
                      backgroundColor: active
                        ? colors.primary
                        : colors.background,
                      borderColor: active ? colors.primary : colors.border,
                      opacity: disabled ? 0.4 : 1,
                    },
                  ]}
                  onPress={() =>
                    !disabled && handleRadiusSelect(opt.value as RadiusValue)
                  }
                  activeOpacity={disabled ? 1 : 0.8}
                >
                  <Text
                    style={[
                      styles.radiusChipText,
                      { color: active ? "#fff" : colors.foreground },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Inline GPS banner (when not in filter panel) */}
      {!showFilterPanel && location.status === "idle" && (
        <TouchableOpacity
          style={[
            styles.gpsBanner,
            { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" },
          ]}
          onPress={handleLocationRequest}
          activeOpacity={0.85}
        >
          <Feather name="navigation" size={14} color={colors.primary} />
          <Text style={[styles.gpsBannerText, { color: colors.primary }]}>
            Enable location to sort by distance
          </Text>
          <Feather name="chevron-right" size={14} color={colors.primary} />
        </TouchableOpacity>
      )}

      {location.status === "requesting" && (
        <View style={styles.requestingRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.requestingText, { color: colors.mutedForeground }]}>
            Getting your location…
          </Text>
        </View>
      )}

      {/* Stories row */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.storiesRow}
        style={styles.storiesScroll}
      >
        {MOCK_COUPLES.map((couple) => (
          <StoryRing
            key={couple.id}
            couple={couple}
            viewed={viewedStories.has(couple.id)}
            onPress={() => setActiveStory(couple)}
          />
        ))}
      </ScrollView>

      {/* Card area */}
      <View style={styles.cardArea}>
        {remainingCouples.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="users" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {radiusFilter !== null
                ? `No couples within ${radiusFilter} mi`
                : "You've seen everyone!"}
            </Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              {radiusFilter !== null
                ? "Try increasing your distance radius in the filter."
                : "Check back tomorrow for new couples in your area."}
            </Text>
            {radiusFilter !== null && (
              <TouchableOpacity
                style={[styles.clearFilterBtn, { borderColor: colors.primary }]}
                onPress={() => { Haptics.selectionAsync(); setRadiusFilter(null); }}
                activeOpacity={0.8}
              >
                <Text style={[styles.clearFilterText, { color: colors.primary }]}>
                  Clear Filter
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          [...topCards].reverse().map((couple, reversedIdx) => {
            const stackIndex = topCards.length - 1 - reversedIdx;
            const compatScore = profile
              ? calcCompatibility(profile, couple)
              : null;
            return (
              <CoupleCard
                key={couple.id}
                couple={couple}
                isTop={stackIndex === 0}
                stackIndex={stackIndex}
                onLike={() => handleLike(couple.id)}
                onPass={() => handlePass(couple.id)}
                liveDistance={
                  couple.gpsDistance !== null
                    ? formatDistance(couple.gpsDistance)
                    : null
                }
                compatScore={compatScore}
              />
            );
          })
        )}
      </View>

      {/* Action buttons */}
      {remainingCouples.length > 0 && (
        <View style={[styles.actions, { paddingBottom: insets.bottom + 16 }]}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.passBtn, { borderColor: colors.pass }]}
            onPress={() => handlePass(remainingCouples[0].id)}
            activeOpacity={0.8}
          >
            <Feather name="x" size={28} color={colors.pass} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.likeBtn, { backgroundColor: colors.primary }]}
            onPress={() => handleLike(remainingCouples[0].id)}
            activeOpacity={0.8}
          >
            <Feather name="heart" size={28} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {/* Match modal */}
      <Modal visible={!!matchModalCouple} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.matchCard,
              {
                backgroundColor: colors.card,
                transform: [
                  {
                    scale: matchAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.8, 1],
                    }),
                  },
                ],
                opacity: matchAnim,
              },
            ]}
          >
            <View style={styles.matchEmoji}>
              <Feather name="heart" size={48} color={colors.primary} />
            </View>
            <Text style={[styles.matchTitle, { color: colors.foreground }]}>
              It's a Match!
            </Text>
            {matchCouple && (
              <Text style={[styles.matchSub, { color: colors.mutedForeground }]}>
                You and {matchCouple.names[0]} & {matchCouple.names[1]} liked
                each other.
              </Text>
            )}
            <TouchableOpacity
              style={[styles.matchBtn, { backgroundColor: colors.primary }]}
              onPress={closeMatchModal}
              activeOpacity={0.85}
            >
              <Text style={styles.matchBtnText}>Start Chatting</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={closeMatchModal} style={styles.matchSkip}>
              <Text style={[styles.matchSkipText, { color: colors.mutedForeground }]}>
                Keep Discovering
              </Text>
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

      <StoryViewer
        couple={activeStory}
        onClose={() => setActiveStory(null)}
        onViewed={(coupleId) =>
          setViewedStories((prev) => new Set([...prev, coupleId]))
        }
      />
    </View>
  );
}

function LocationBanner({
  status,
  canAskAgain,
  onRequest,
  colors,
}: {
  status: string;
  canAskAgain: boolean;
  onRequest: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  if (status === "denied" && !canAskAgain) {
    return (
      <View style={styles.locationBannerDenied}>
        <Feather name="alert-circle" size={14} color={colors.mutedForeground} />
        <Text style={[styles.locationBannerText, { color: colors.mutedForeground }]}>
          Location access was denied. Radius filter requires location.
        </Text>
      </View>
    );
  }
  return (
    <TouchableOpacity
      style={[styles.locationBannerBtn, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "40" }]}
      onPress={onRequest}
      activeOpacity={0.8}
    >
      <Feather name="navigation" size={14} color={colors.primary} />
      <Text style={[styles.locationBannerText, { color: colors.primary }]}>
        Tap to enable live location sorting
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerLeft: { gap: 3 },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold" },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  headerSub: { fontSize: 13, fontFamily: "Inter_500Medium" },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  storiesScroll: {
    flexShrink: 0,
  },
  storiesRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  filterPanel: {
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    gap: 10,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  filterLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  radiusRow: { gap: 8, paddingBottom: 2 },
  radiusChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  radiusChipText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  locationGranted: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  locationGrantedText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  locationBannerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  locationBannerDenied: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  locationBannerText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  gpsBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  gpsBannerText: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1 },
  requestingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingBottom: 8,
  },
  requestingText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  cardArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  emptyState: {
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  emptySub: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  clearFilterBtn: {
    marginTop: 4,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  clearFilterText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  actions: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 24,
    paddingTop: 16,
    paddingHorizontal: 40,
  },
  actionBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  passBtn: { backgroundColor: "#fff", borderWidth: 2 },
  likeBtn: {},
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  matchCard: {
    width: "100%",
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  matchEmoji: { marginBottom: 8 },
  matchTitle: { fontSize: 28, fontFamily: "Inter_700Bold" },
  matchSub: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  matchBtn: {
    marginTop: 12,
    width: "100%",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  matchBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  matchSkip: { paddingVertical: 8 },
  matchSkipText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
