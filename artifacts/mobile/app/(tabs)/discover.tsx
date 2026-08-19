import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useScreenFocused } from "@/hooks/useScreenFocused";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewToken,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeedCard from "@/components/FeedCard";
import NotificationPrompt from "@/components/NotificationPrompt";
import VibePickerSheet from "@/components/VibePickerSheet";
import { useApp } from "@/context/AppContext";
import { coupleImage } from "@/data/imageAssets";
import { ALL_INTERESTS, INTERESTS_PREVIEW_COUNT, VIBES, type Couple } from "@/data/mockData";
import { calcCompatibility, feedScore } from "@/hooks/useCompatibility";
import { distanceMiles, formatDistance, useLocation } from "@/hooks/useLocation";
import { useNotifications } from "@/hooks/useNotifications";
import SponsoredCard, { buildAdPool, type AdUnit } from "@/components/SponsoredCard";
import { MOCK_SPONSORED } from "@/data/promotionData";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const TAB_BAR_H = Platform.OS === "web" ? 64 : 83;

const RADIUS_OPTIONS = [
  { label: "0.5 mi", value: 0.5 },
  { label: "1 mi", value: 1 },
  { label: "2 mi", value: 2 },
  { label: "5 mi", value: 5 },
  { label: "Any", value: null },
] as const;

type RadiusValue = 0.5 | 1 | 2 | 5 | null;

type AgeRange = [number, number];

const AGE_OPTIONS: { label: string; value: AgeRange | null }[] = [
  { label: "Any", value: null },
  { label: "18–29", value: [18, 29] },
  { label: "30–39", value: [30, 39] },
  { label: "40–49", value: [40, 49] },
  { label: "50+", value: [50, 120] },
];

type FeedCouple = Couple & { gpsDistance: number | null };
/** Deck page: a profile card or a full-height sponsored placement. */
type DeckItem = FeedCouple | { sponsoredAd: AdUnit; id: string };

export default function DiscoverScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile,
    liked,
    passed,
    blocked,
    hiddenFrom,
    couples,
    likeCouple,
    passCouple,
    lastSwipe,
    undoSwipe,
    isPremium,
    remaining,
    revealedIds,
    revealLike,
    promptUpgrade,
    isFollowing,
    followCouple,
    unfollowCouple,
    sendVibe,
    matchingEnabled,
    campaigns,
    boostActive,
    boostUntil,
    activateBoost,
  } = useApp();
  const location = useLocation();
  const notif = useNotifications();

  const [activeId, setActiveId] = useState<string | null>(null);
  const screenFocused = useScreenFocused();
  const [matchModalCouple, setMatchModalCouple] = useState<string | null>(null);
  const [vibeSheetVisible, setVibeSheetVisible] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showLikes, setShowLikes] = useState(false);
  const matchAnim = useRef(new Animated.Value(0)).current;

  // ── Filter state ──
  const [radiusFilter, setRadiusFilter] = useState<RadiusValue>(null);
  const [ageFilter, setAgeFilter] = useState<AgeRange | null>(null);
  const [filterInterests, setFilterInterests] = useState<string[]>([]);
  const [filterVibes, setFilterVibes] = useState<string[]>([]);
  const [matchingOnly, setMatchingOnly] = useState(false);

  function clearFilters() {
    setRadiusFilter(null);
    setAgeFilter(null);
    setFilterInterests([]);
    setFilterVibes([]);
    setMatchingOnly(false);
  }

  const cardHeight = Math.max(SCREEN_HEIGHT - TAB_BAR_H, 400);
  const topInset = Platform.OS === "web" ? 12 : insets.top;

  const withDistance: FeedCouple[] = useMemo(
    () =>
      couples.map((c) => ({
        ...c,
        gpsDistance: location.coords
          ? distanceMiles(location.coords.lat, location.coords.lng, c.lat, c.lng)
          : null,
      })),
    [couples, location.coords]
  );

  const feed = useMemo(() => {
    let list = withDistance.filter(
      (c) =>
        !liked.includes(c.id) &&
        !passed.includes(c.id) &&
        !blocked.includes(c.id) &&
        !hiddenFrom.discover.includes(c.id) &&
        !hiddenFrom.profile.includes(c.id)
    );

    if (radiusFilter !== null && location.coords) {
      list = list.filter(
        (c) => c.gpsDistance !== null && c.gpsDistance <= radiusFilter
      );
    }
    if (ageFilter) {
      list = list.filter((c) =>
        c.ages.some((a) => a >= ageFilter[0] && a <= ageFilter[1])
      );
    }
    if (filterInterests.length > 0) {
      list = list.filter((c) =>
        c.interests.some((i) => filterInterests.includes(i))
      );
    }
    if (filterVibes.length > 0) {
      list = list.filter((c) => filterVibes.includes(c.vibe));
    }
    if (matchingOnly && profile?.matchingInterests?.length) {
      const mi = profile.matchingInterests;
      list = list.filter((c) => c.interests.some((i) => mi.includes(i)));
    }

    // Rank by the blended feed algorithm (compatibility + proximity + follow…).
    if (profile) {
      list = [...list].sort(
        (a, b) =>
          feedScore(profile, b, {
            distanceMi: b.gpsDistance,
            isFollowing: isFollowing(b.id),
          }) -
          feedScore(profile, a, {
            distanceMi: a.gpsDistance,
            isFollowing: isFollowing(a.id),
          })
      );
    }
    return list;
  }, [
    withDistance,
    liked,
    passed,
    blocked,
    hiddenFrom,
    radiusFilter,
    ageFilter,
    location.coords,
    filterInterests,
    filterVibes,
    matchingOnly,
    profile,
    isFollowing,
  ]);

  const whoLikedYou = useMemo(
    () =>
      withDistance
        .filter(
          (c) =>
            !liked.includes(c.id) &&
            !passed.includes(c.id) &&
            !blocked.includes(c.id) &&
            !hiddenFrom.discover.includes(c.id) &&
            !hiddenFrom.profile.includes(c.id)
        )
        .slice(0, 8),
    [withDistance, liked, passed, blocked, hiddenFrom]
  );

  const activeFilterCount =
    (radiusFilter !== null ? 1 : 0) +
    (ageFilter !== null ? 1 : 0) +
    (filterInterests.length > 0 ? 1 : 0) +
    (filterVibes.length > 0 ? 1 : 0) +
    (matchingOnly ? 1 : 0);

  // ── Limit gating ──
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

  async function handleLike(id: string) {
    if (outOfSwipes() || outOfLikes()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const isMatch = await likeCouple(id);
    if (isMatch) showMatchModal(id);
  }
  function handlePass(id: string) {
    if (outOfSwipes()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    passCouple(id);
  }
  function handleToggleFollow(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isFollowing(id)) unfollowCouple(id);
    else followCouple(id);
  }

  function handleRewind() {
    if (!isPremium) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      promptUpgrade({
        title: "Rewind your last swipe",
        message:
          "Changed your mind? Premium members can undo their last swipe and bring that duo back. Upgrade to unlock Rewind.",
      });
      return;
    }
    if (undoSwipe()) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }

  function handleBoost() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (boostActive) return;
    activateBoost();
    if (isPremium) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  const boostMinsLeft =
    boostActive && boostUntil
      ? Math.max(1, Math.ceil((boostUntil - Date.now()) / 60000))
      : 0;

  function handleOpenFilters() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!isPremium) {
      promptUpgrade({
        title: "Advanced filters",
        message:
          "Narrow your Discover deck by distance, age, interests and vibe. Upgrade to Premium to unlock advanced filters.",
      });
      return;
    }
    setShowFilters(true);
  }

  function showMatchModal(id: string) {
    setMatchModalCouple(id);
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

  function handleLikedTap(id: string) {
    if (isPremium || revealedIds.includes(id)) {
      setShowLikes(false);
      router.push(`/couple/${id}` as any);
      return;
    }
    if (revealLike(id)) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setShowLikes(false);
      router.push(`/couple/${id}` as any);
    } else {
      promptUpgrade({
        title: "See who liked you",
        message:
          "You've used today's free reveal. Upgrade to DuoDate Premium to instantly see everyone who liked you.",
      });
    }
  }

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0) {
        setActiveId((viewableItems[0].item as DeckItem).id);
      }
    }
  ).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 80 }).current;

  const getItemLayout = useCallback(
    (_: unknown, index: number) => ({
      length: cardHeight,
      offset: cardHeight * index,
      index,
    }),
    [cardHeight]
  );

  // Defined as a plain function (not memoized) so each render captures the
  // latest action handlers/state — avoids stale-closure swipes/limit gating.
  const renderItem = ({ item }: { item: DeckItem }) => {
    if ("sponsoredAd" in item) {
      return (
        <View style={{ height: cardHeight, justifyContent: "center", paddingTop: topInset }}>
          <SponsoredCard ad={item.sponsoredAd} />
        </View>
      );
    }
    const compat = profile ? calcCompatibility(profile, item) : null;
    return (
      <FeedCard
        couple={item}
        height={cardHeight}
        topInset={topInset}
        isActive={screenFocused && item.id === activeId}
        isPremium={isPremium}
        compatScore={compat}
        liveDistance={
          item.gpsDistance !== null ? formatDistance(item.gpsDistance) : null
        }
        isFollowing={isFollowing(item.id)}
        onLike={() => handleLike(item.id)}
        onPass={() => handlePass(item.id)}
        onToggleFollow={() => handleToggleFollow(item.id)}
        onOpenProfile={() => router.push(`/couple/${item.id}` as any)}
        onPremium={() => router.push("/premium" as any)}
      />
    );
  };

  // Sponsored pages: full-height, clearly labelled, one after every 6 profiles.
  const adPool = useMemo(() => buildAdPool(campaigns, MOCK_SPONSORED), [campaigns]);
  const deckData: DeckItem[] = useMemo(() => {
    const out: DeckItem[] = [];
    let ai = 0;
    feed.forEach((c, i) => {
      out.push(c);
      if ((i + 1) % 6 === 0 && ai < adPool.length) {
        out.push({ sponsoredAd: adPool[ai], id: "sponsored:" + adPool[ai].id });
        ai++;
      }
    });
    return out;
  }, [feed, adPool]);

  const matchCouple = couples.find((c) => c.id === matchModalCouple);

  if (!matchingEnabled) {
    return <MatchingOff insets={insets} onEnable={() => router.push("/settings/visibility" as any)} />;
  }

  return (
    <View style={styles.container}>
      {/* ── Feed ── */}
      {feed.length === 0 ? (
        <EmptyState
          hasFilters={activeFilterCount > 0}
          onClear={() => {
            Haptics.selectionAsync();
            clearFilters();
          }}
        />
      ) : (
        <FlatList
          data={deckData}
          keyExtractor={(c) => c.id}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          snapToInterval={cardHeight}
          snapToAlignment="start"
          disableIntervalMomentum
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={3}
          removeClippedSubviews
        />
      )}

      {/* ── Floating header ── */}
      <View style={[styles.header, { top: topInset + 4 }]} pointerEvents="box-none">
        <Text style={styles.title}>Discover</Text>
        <View style={styles.headerRight}>
          {whoLikedYou.length > 0 && (
            <TouchableOpacity
              style={styles.likesPill}
              activeOpacity={0.85}
              onPress={() => {
                Haptics.selectionAsync();
                setShowLikes(true);
              }}
            >
              <Feather name="heart" size={13} color="#FFFFFF" />
              <Text style={styles.likesPillText}>{whoLikedYou.length}</Text>
            </TouchableOpacity>
          )}
          {!isPremium && (
            <View style={styles.swipesPill}>
              <Feather name="zap" size={11} color="#FFD36B" />
              <Text style={styles.swipesPillText}>{remaining.swipes}</Text>
            </View>
          )}
          {boostActive ? (
            <View style={styles.boostPill}>
              <Feather name="trending-up" size={12} color="#4C29B3" />
              <Text style={styles.boostPillText}>{boostMinsLeft}m</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.iconBtn}
              activeOpacity={0.85}
              onPress={handleBoost}
            >
              <Feather name="trending-up" size={17} color="#FFFFFF" />
              {!isPremium && (
                <View style={styles.iconLock}>
                  <Feather name="lock" size={9} color="#FFFFFF" />
                </View>
              )}
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.85}
            onPress={handleOpenFilters}
          >
            <Feather name="sliders" size={17} color="#FFFFFF" />
            {isPremium && activeFilterCount > 0 && (
              <View style={styles.filterDot}>
                <Text style={styles.filterDotText}>{activeFilterCount}</Text>
              </View>
            )}
            {!isPremium && (
              <View style={styles.iconLock}>
                <Feather name="lock" size={9} color="#FFFFFF" />
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Rewind (premium) ── */}
      {lastSwipe && (
        <TouchableOpacity
          style={[styles.rewindBtn, { bottom: TAB_BAR_H + 24 }]}
          activeOpacity={0.85}
          onPress={handleRewind}
        >
          <Feather name="rotate-ccw" size={20} color="#4C29B3" />
          {!isPremium && (
            <View style={styles.rewindLock}>
              <Feather name="lock" size={9} color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>
      )}

      {/* ── Filters overlay ── */}
      <Filtersmodal
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        radiusFilter={radiusFilter}
        setRadiusFilter={setRadiusFilter}
        ageFilter={ageFilter}
        setAgeFilter={setAgeFilter}
        filterInterests={filterInterests}
        setFilterInterests={setFilterInterests}
        filterVibes={filterVibes}
        setFilterVibes={setFilterVibes}
        matchingOnly={matchingOnly}
        setMatchingOnly={setMatchingOnly}
        hasMatchingInterests={!!profile?.matchingInterests?.length}
        location={location}
        onClearAll={clearFilters}
      />

      {/* ── Who liked you ── */}
      <WhoLikedYouModal
        visible={showLikes}
        onClose={() => setShowLikes(false)}
        couples={whoLikedYou}
        isPremium={isPremium}
        revealedIds={revealedIds}
        onTap={handleLikedTap}
        onUpgrade={() => {
          setShowLikes(false);
          router.push("/premium" as any);
        }}
      />

      {/* ── Match modal ── */}
      <Modal visible={!!matchModalCouple} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <LinearGradient
            colors={["rgba(255,255,255,0.92)", "rgba(247,246,251,0.97)"]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
          <Animated.View
            style={[
              styles.matchCard,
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
              <View style={styles.matchAvatars}>
                <View style={[styles.matchAvatar, { marginRight: -16 }]}>
                  {matchCouple.photoUrl ? (
                    <Image source={coupleImage(matchCouple.photoUrl)!} style={styles.matchAvatarImg} />
                  ) : (
                    <LinearGradient
                      colors={matchCouple.gradientColors as [string, string]}
                      style={styles.matchAvatarImg}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    />
                  )}
                </View>
                <View style={styles.matchHeartCircle}>
                  <Text style={styles.matchHeartEmoji}>🧊</Text>
                </View>
                <View style={[styles.matchAvatar, { marginLeft: -16 }]}>
                  {matchCouple.photoUrl ? (
                    <Image source={coupleImage(matchCouple.photoUrl)!} style={styles.matchAvatarImg} />
                  ) : (
                    <LinearGradient
                      colors={[matchCouple.gradientColors[1], matchCouple.gradientColors[0]]}
                      style={styles.matchAvatarImg}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    />
                  )}
                </View>
              </View>
            )}

            <View style={styles.matchSparkRow}>
              <Feather name="zap" size={20} color="#4C29B3" />
              <Text style={styles.matchSparkText}>It's a Vibe!</Text>
              <Feather name="zap" size={20} color="#4C29B3" />
            </View>
            {matchCouple && (
              <Text style={styles.matchSub}>
                You and{" "}
                <Text style={{ color: "#000000", fontFamily: "Inter_700Bold" }}>
                  {matchCouple.names[0]} & {matchCouple.names[1]}
                </Text>
                {"\n"}both swiped right on each other.
              </Text>
            )}

            <TouchableOpacity style={styles.matchChatBtn} onPress={handleStartChat} activeOpacity={0.85}>
              <LinearGradient
                colors={["#4C29B3", "#34659E"]}
                style={styles.matchChatGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Feather name="message-circle" size={18} color="#fff" />
                <Text style={styles.matchChatText}>Keep Chatting</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity style={styles.matchVibeBtn} onPress={handleOpenVibe} activeOpacity={0.85}>
              <Feather name="zap" size={16} color="#4C29B3" style={styles.matchVibeEmoji} />
              <Text style={styles.matchVibeText}>Send a Vibe</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={closeMatchModal} style={styles.matchSkip}>
              <Text style={styles.matchSkipText}>Keep Discovering</Text>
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

// ── Filters modal ──────────────────────────────────────────────────────────
function FiltersmodalChip({
  label,
  active,
  onPress,
  disabled,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[fs.chip, active && fs.chipActive, disabled && { opacity: 0.35 }]}
      activeOpacity={disabled ? 1 : 0.8}
      onPress={() => !disabled && onPress()}
    >
      <Text style={[fs.chipText, active && fs.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Filtersmodal({
  visible,
  onClose,
  radiusFilter,
  setRadiusFilter,
  ageFilter,
  setAgeFilter,
  filterInterests,
  setFilterInterests,
  filterVibes,
  setFilterVibes,
  matchingOnly,
  setMatchingOnly,
  hasMatchingInterests,
  location,
  onClearAll,
}: {
  visible: boolean;
  onClose: () => void;
  radiusFilter: RadiusValue;
  setRadiusFilter: (v: RadiusValue) => void;
  ageFilter: AgeRange | null;
  setAgeFilter: (v: AgeRange | null) => void;
  filterInterests: string[];
  setFilterInterests: React.Dispatch<React.SetStateAction<string[]>>;
  filterVibes: string[];
  setFilterVibes: React.Dispatch<React.SetStateAction<string[]>>;
  matchingOnly: boolean;
  setMatchingOnly: (v: boolean) => void;
  hasMatchingInterests: boolean;
  location: ReturnType<typeof useLocation>;
  onClearAll: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [showAllFilterInterests, setShowAllFilterInterests] = useState(false);

  function toggle(
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) {
    Haptics.selectionAsync();
    setter((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={fs.overlay}>
        <TouchableOpacity style={fs.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={[fs.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={fs.handle} />
          <View style={fs.headerRow}>
            <Text style={fs.title}>Filters</Text>
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Feather name="x" size={22} color="rgba(0,0,0,0.5)" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: SCREEN_HEIGHT * 0.62 }}>
            {/* Location */}
            <Text style={fs.section}>LOCATION</Text>
            {location.status !== "granted" ? (
              <TouchableOpacity
                style={fs.locBtn}
                activeOpacity={0.85}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  location.requestLocation();
                }}
              >
                <Feather name="navigation" size={14} color="#4C29B3" />
                <Text style={fs.locBtnText}>
                  {location.status === "denied" && !location.canAskAgain
                    ? "Location denied — open Settings"
                    : "Enable live location · South London"}
                </Text>
                {location.status === "requesting" && (
                  <ActivityIndicator size="small" color="#4C29B3" />
                )}
              </TouchableOpacity>
            ) : (
              <View style={fs.locGranted}>
                <Feather name="check-circle" size={14} color="#248B3E" />
                <Text style={fs.locGrantedText}>Using your live location · South London</Text>
              </View>
            )}

            {/* Distance */}
            <Text style={fs.section}>DISTANCE</Text>
            <View style={fs.chipsWrap}>
              {RADIUS_OPTIONS.map((opt) => {
                const disabled = opt.value !== null && location.status !== "granted";
                return (
                  <FiltersmodalChip
                    key={String(opt.value)}
                    label={opt.label}
                    active={radiusFilter === opt.value}
                    disabled={disabled}
                    onPress={() => setRadiusFilter(opt.value as RadiusValue)}
                  />
                );
              })}
            </View>

            {/* Age */}
            <Text style={fs.section}>AGE</Text>
            <View style={fs.chipsWrap}>
              {AGE_OPTIONS.map((opt) => (
                <FiltersmodalChip
                  key={opt.label}
                  label={opt.label}
                  active={
                    opt.value === null
                      ? ageFilter === null
                      : ageFilter !== null &&
                        ageFilter[0] === opt.value[0] &&
                        ageFilter[1] === opt.value[1]
                  }
                  onPress={() => setAgeFilter(opt.value)}
                />
              ))}
            </View>

            {/* Interests */}
            <Text style={fs.section}>INTERESTS</Text>
            <View style={fs.chipsWrap}>
              {(showAllFilterInterests
                ? ALL_INTERESTS
                : [
                    ...ALL_INTERESTS.slice(0, INTERESTS_PREVIEW_COUNT),
                    ...filterInterests.filter((i) => !ALL_INTERESTS.slice(0, INTERESTS_PREVIEW_COUNT).includes(i)),
                  ]
              ).map((i) => (
                <FiltersmodalChip
                  key={i}
                  label={i}
                  active={filterInterests.includes(i)}
                  onPress={() => toggle(setFilterInterests, i)}
                />
              ))}
            </View>
            <TouchableOpacity
              onPress={() => setShowAllFilterInterests((v) => !v)}
              activeOpacity={0.7}
              style={{ alignSelf: "center", marginTop: 8, flexDirection: "row", alignItems: "center", gap: 5 }}
            >
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: "#4C29B3" }}>
                {showAllFilterInterests ? "Show less" : `Show more (${ALL_INTERESTS.length - INTERESTS_PREVIEW_COUNT})`}
              </Text>
              <Feather name={showAllFilterInterests ? "chevron-up" : "chevron-down"} size={15} color="#4C29B3" />
            </TouchableOpacity>

            {/* Lifestyle / Vibes */}
            <Text style={fs.section}>LIFESTYLE & VIBES</Text>
            <View style={fs.chipsWrap}>
              {VIBES.map((v) => (
                <FiltersmodalChip
                  key={v.label}
                  label={v.label}
                  active={filterVibes.includes(v.label)}
                  onPress={() => toggle(setFilterVibes, v.label)}
                />
              ))}
            </View>

            {/* Matching interests */}
            <Text style={fs.section}>MATCHING INTERESTS</Text>
            <TouchableOpacity
              style={fs.toggleRow}
              activeOpacity={0.85}
              disabled={!hasMatchingInterests}
              onPress={() => {
                Haptics.selectionAsync();
                setMatchingOnly(!matchingOnly);
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={[fs.toggleLabel, !hasMatchingInterests && { opacity: 0.4 }]}>
                  Only show duos who share my matching interests
                </Text>
                {!hasMatchingInterests && (
                  <Text style={fs.toggleHint}>Set matching interests in your profile first</Text>
                )}
              </View>
              <View style={[fs.switch, matchingOnly && fs.switchOn, !hasMatchingInterests && { opacity: 0.4 }]}>
                <View style={[fs.knob, matchingOnly && fs.knobOn]} />
              </View>
            </TouchableOpacity>
          </ScrollView>

          <View style={fs.footer}>
            <TouchableOpacity
              style={fs.clearBtn}
              activeOpacity={0.85}
              onPress={() => {
                Haptics.selectionAsync();
                onClearAll();
              }}
            >
              <Text style={fs.clearBtnText}>Clear all</Text>
            </TouchableOpacity>
            <TouchableOpacity style={fs.applyBtn} activeOpacity={0.9} onPress={onClose}>
              <LinearGradient
                colors={["#4C29B3", "#34659E"]}
                style={fs.applyGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={fs.applyText}>Show duos</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ── Who liked you modal ─────────────────────────────────────────────────────
function WhoLikedYouModal({
  visible,
  onClose,
  couples,
  isPremium,
  revealedIds,
  onTap,
  onUpgrade,
}: {
  visible: boolean;
  onClose: () => void;
  couples: Couple[];
  isPremium: boolean;
  revealedIds: string[];
  onTap: (id: string) => void;
  onUpgrade: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={fs.overlay}>
        <TouchableOpacity style={fs.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={[fs.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={fs.handle} />
          <View style={fs.headerRow}>
            <Text style={fs.title}>{couples.length} liked you</Text>
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Feather name="x" size={22} color="rgba(0,0,0,0.5)" />
            </TouchableOpacity>
          </View>
          {!isPremium && (
            <Text style={ws.hint}>
              Tap to reveal · free members get 1 reveal a day
            </Text>
          )}
          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: SCREEN_HEIGHT * 0.5 }}>
            <View style={ws.grid}>
              {couples.map((c) => {
                const revealed = isPremium || revealedIds.includes(c.id);
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={ws.tile}
                    activeOpacity={0.85}
                    onPress={() => onTap(c.id)}
                  >
                    {c.photoUrl ? (
                      <Image
                        source={coupleImage(c.photoUrl)!}
                        style={ws.tileImg}
                        contentFit="cover"
                        blurRadius={revealed ? 0 : 28}
                      />
                    ) : (
                      <LinearGradient
                        colors={c.gradientColors as [string, string]}
                        style={ws.tileImg}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      />
                    )}
                    {!revealed && (
                      <View style={ws.lock}>
                        <Feather name="lock" size={18} color="#FFFFFF" />
                      </View>
                    )}
                    <Text style={ws.tileName} numberOfLines={1}>
                      {revealed ? `${c.names[0]} & ${c.names[1]}` : "Someone nearby"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
          {!isPremium && (
            <TouchableOpacity style={fs.applyBtn} activeOpacity={0.9} onPress={onUpgrade}>
              <LinearGradient
                colors={["#4C29B3", "#34659E"]}
                style={fs.applyGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Feather name="star" size={15} color="#FFFFFF" />
                <Text style={fs.applyText}>Unlock Premium — see everyone</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

function EmptyState({ hasFilters, onClear }: { hasFilters: boolean; onClear: () => void }) {
  return (
    <View style={styles.emptyState}>
      <LinearGradient
        colors={["#4C29B3", "#34659E"]}
        style={styles.emptyIcon}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.emptyIconEmoji}>💜</Text>
      </LinearGradient>
      <Text style={styles.emptyTitle}>
        {hasFilters ? "No duos match your filters" : "You've seen everyone!"}
      </Text>
      <Text style={styles.emptySub}>
        {hasFilters
          ? "Try widening your distance or clearing some filters."
          : "Check back tomorrow — new duos join daily."}
      </Text>
      {hasFilters && (
        <TouchableOpacity style={styles.clearBtn} onPress={onClear} activeOpacity={0.85}>
          <Text style={styles.clearBtnText}>Clear filters</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function MatchingOff({
  insets,
  onEnable,
}: {
  insets: { top: number };
  onEnable: () => void;
}) {
  return (
    <View style={[styles.emptyState, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={["#4C29B3", "#34659E"]}
        style={styles.emptyIcon}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Feather name="heart" size={34} color="#fff" />
      </LinearGradient>
      <Text style={styles.emptyTitle}>Matching is turned off</Text>
      <Text style={styles.emptySub}>
        You're not appearing in discovery and swiping is paused. You can still
        browse the feed, experiences and messages. Turn matching back on any time.
      </Text>
      <TouchableOpacity style={styles.clearBtn} onPress={onEnable} activeOpacity={0.85}>
        <Text style={styles.clearBtnText}>Matching settings</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },

  header: {
    position: "absolute",
    left: 18,
    right: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 50,
  },
  title: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: -0.5,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  likesPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(76,41,179,0.9)",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  likesPillText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  swipesPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0,0,0,0.4)",
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: "#000000",
  },
  swipesPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(0,0,0,0.4)",
    borderWidth: 1,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  filterDot: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: "#B3622E",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#000000",
  },
  filterDotText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  iconLock: {
    position: "absolute",
    top: -3,
    right: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#4C29B3",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#000000",
  },

  // Boost
  boostPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 10,
    height: 34,
    borderWidth: 1,
    borderColor: "#000000",
  },
  boostPillText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },

  // Rewind
  rewindBtn: {
    position: "absolute",
    left: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  rewindLock: {
    position: "absolute",
    top: -3,
    right: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#4C29B3",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#000000",
  },

  // Empty
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, backgroundColor: "#FFFFFF" },
  emptyIcon: { width: 88, height: 88, borderRadius: 44, alignItems: "center", justifyContent: "center", marginBottom: 22 },
  emptyIconEmoji: { fontSize: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#000000", textAlign: "center", marginBottom: 8 },
  emptySub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", textAlign: "center", lineHeight: 21 },
  clearBtn: {
    marginTop: 22,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#000000",
  },
  clearBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },

  // Match modal
  modalOverlay: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  matchCard: { width: "100%", alignItems: "center" },
  matchAvatars: { flexDirection: "row", alignItems: "center", marginBottom: 24 },
  matchAvatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    overflow: "hidden",
    borderWidth: 3,
    borderColor: "#000000",
    backgroundColor: "#EEE",
  },
  matchAvatarImg: { width: "100%", height: "100%" },
  matchHeartCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 3,
    shadowColor: "#4C29B3",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  matchHeartEmoji: { fontSize: 22 },
  matchSparkRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 10 },
  matchSparkText: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#4C29B3", textAlign: "center" },
  matchSub: { fontSize: 15, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", textAlign: "center", lineHeight: 22, marginBottom: 26 },
  matchChatBtn: { width: "100%", borderRadius: 14, overflow: "hidden", marginBottom: 12 },
  matchChatGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 15 },
  matchChatText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  matchVibeBtn: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#000000",
    marginBottom: 6,
  },
  matchVibeEmoji: { fontSize: 16, color: "#4C29B3" },
  matchVibeText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },
  matchSkip: { paddingVertical: 12 },
  matchSkipText: { fontSize: 14, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.45)" },
});

const fs = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)" },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.15)", marginBottom: 12 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  title: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#000000" },
  section: { fontSize: 11, fontFamily: "Inter_700Bold", color: "rgba(0,0,0,0.4)", letterSpacing: 0.8, marginTop: 18, marginBottom: 10 },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#000000",
    backgroundColor: "#FFFFFF",
  },
  chipActive: { backgroundColor: "#4C29B3", borderColor: "#000000"},
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.7)" },
  chipTextActive: { color: "#FFFFFF" },
  locBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: "rgba(76,41,179,0.08)",
    borderWidth: 1,
    borderColor: "#000000",
  },
  locBtnText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", color: "#000000" },
  locGranted: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  locGrantedText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.7)" },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  toggleLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: "#000000", lineHeight: 20 },
  toggleHint: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.45)", marginTop: 3 },
  switch: { width: 48, height: 28, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.15)", padding: 3, justifyContent: "center" },
  switchOn: { backgroundColor: "#4C29B3" },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#FFFFFF" },
  knobOn: { alignSelf: "flex-end" },
  footer: { flexDirection: "row", gap: 12, marginTop: 16 },
  clearBtn: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  clearBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "rgba(0,0,0,0.6)" },
  applyBtn: { flex: 1, borderRadius: 14, overflow: "hidden" },
  applyGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 15 },
  applyText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
});

const ws = StyleSheet.create({
  hint: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", marginBottom: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, paddingBottom: 8 },
  tile: { width: (SCREEN_HEIGHT > 0 ? Dimensions.get("window").width - 40 - 24 : 0) / 3, gap: 6 },
  tileImg: { width: "100%", aspectRatio: 1, borderRadius: 14, backgroundColor: "#ECE7F6" },
  lock: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    top: undefined,
    height: "100%",
  },
  tileName: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.7)", textAlign: "center" },
});
