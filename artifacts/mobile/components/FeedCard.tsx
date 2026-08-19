import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ImageSourcePropType,
} from "react-native";
import type { Couple, FeedMedia } from "@/data/mockData";
import { coupleImage, feedMediaSource } from "@/data/imageAssets";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.3;

interface FeedCardProps {
  couple: Couple;
  height: number;
  topInset: number;
  isActive: boolean;
  compatScore: number | null;
  liveDistance: string | null;
  isFollowing: boolean;
  onLike: () => void;
  onPass: () => void;
  onToggleFollow: () => void;
  onOpenProfile: () => void;
  onPremium: () => void;
  /** Premium accounts see the Sound rail button in place of the Premium one. */
  isPremium?: boolean;
}

export default function FeedCard({
  couple,
  height,
  topInset,
  isActive,
  compatScore,
  liveDistance,
  isFollowing,
  onLike,
  onPass,
  onToggleFollow,
  onOpenProfile,
  onPremium,
  isPremium = false,
}: FeedCardProps) {
  const pan = useRef(new Animated.ValueXY()).current;
  const [mediaIndex, setMediaIndex] = useState(0);

  // The PanResponder below is created once (useRef), so it would otherwise
  // capture the first render's onLike/onPass — firing stale daily-limit gating
  // on every swipe. Keep the callbacks fresh via a ref updated each render.
  const handlersRef = useRef({ onLike, onPass });
  handlersRef.current.onLike = onLike;
  handlersRef.current.onPass = onPass;

  // Resolve media list: explicit media → fall back to single photo → gradient.
  const media: FeedMedia[] = useMemo(() => {
    if (couple.media && couple.media.length > 0) return couple.media;
    if (couple.photoUrl) return [{ key: couple.photoUrl, kind: "image" }];
    return [];
  }, [couple.media, couple.photoUrl]);

  // Reset to first media whenever this card scrolls away, so it re-opens clean.
  useEffect(() => {
    if (!isActive) setMediaIndex(0);
  }, [isActive]);

  const current = media[Math.min(mediaIndex, media.length - 1)];
  const source = current ? feedMediaSource(current) : undefined;

  const rotate = pan.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ["-8deg", "0deg", "8deg"],
    extrapolate: "clamp",
  });
  const likeOpacity = pan.x.interpolate({
    inputRange: [0, SCREEN_WIDTH * 0.18],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const passOpacity = pan.x.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.18, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  // Spring the card back to center (drag released without a decision, or the
  // gesture got interrupted) — snappy but not bouncy.
  const settleToCenter = () => {
    Animated.spring(pan, {
      toValue: { x: 0, y: 0 },
      useNativeDriver: true,
      friction: 7,
      tension: 70,
    }).start();
  };

  // Fling the card off-screen, then fire the decision. Faster flicks fling out
  // quicker (clamped) so decisive swipes feel instant without ever looking rushed.
  const flingOff = (dir: "like" | "pass", velocity: number) => {
    const toX = dir === "like" ? SCREEN_WIDTH + 120 : -SCREEN_WIDTH - 120;
    const speed = Math.min(Math.abs(velocity), 3);
    const duration = Math.max(150, 260 - speed * 40);
    Animated.timing(pan, {
      toValue: { x: toX, y: 0 },
      duration,
      useNativeDriver: true,
    }).start(() => {
      pan.setValue({ x: 0, y: 0 });
      if (dir === "like") handlersRef.current.onLike();
      else handlersRef.current.onPass();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      // Never claim on simple taps — let media tap-zones / buttons handle those.
      onStartShouldSetPanResponder: () => false,
      // Only claim clearly-horizontal drags so the vertical feed keeps paging.
      onMoveShouldSetPanResponder: (_e, g) =>
        Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
      // Once we own a horizontal drag, keep it — that was the main source of
      // "sticky" swipes. But if the drag turns clearly vertical (curved gesture),
      // release it back so the parent FlatList can resume paging.
      onPanResponderTerminationRequest: (_e, g) =>
        Math.abs(g.dy) > Math.abs(g.dx) * 1.4,
      onPanResponderMove: (_e, g) => {
        pan.setValue({ x: g.dx, y: g.dy * 0.12 });
      },
      onPanResponderRelease: (_e, g) => {
        // A quick horizontal flick counts even below the distance threshold, so
        // short decisive swipes register immediately instead of springing back.
        const flick = Math.abs(g.vx) > 0.35 && Math.abs(g.vx) > Math.abs(g.vy);
        if (g.dx > SWIPE_THRESHOLD || (flick && g.vx > 0)) {
          flingOff("like", g.vx);
        } else if (g.dx < -SWIPE_THRESHOLD || (flick && g.vx < 0)) {
          flingOff("pass", g.vx);
        } else {
          settleToCenter();
        }
      },
      // If the gesture is interrupted, animate back instead of freezing.
      onPanResponderTerminate: () => settleToCenter(),
    })
  ).current;

  function prevMedia() {
    setMediaIndex((i) => Math.max(0, i - 1));
  }
  function nextMedia() {
    setMediaIndex((i) => Math.min(media.length - 1, i + 1));
  }

  const isGroup = couple.accountType === "group";
  const isBusiness = couple.accountType === "business";
  // Video sound is controlled from the action rail (next to / replacing Premium).
  // Always resets to muted when the card scrolls out of view.
  const [videoMuted, setVideoMuted] = useState(true);
  useEffect(() => {
    if (!isActive) setVideoMuted(true);
  }, [isActive]);
  const hasVideo = current?.kind === "video";
  const fallback = coupleImage(couple.photoUrl);
  const compatColor =
    compatScore == null
      ? "#4C29B3"
      : compatScore >= 88
      ? "#4C29B3"
      : compatScore >= 74
      ? "#248B3E"
      : "#B3622E";

  return (
    <View style={[styles.card, { height }]}>
      {/* ── Media background ── */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] },
        ]}
        {...panResponder.panHandlers}
      >
        {source && current ? (
          current.kind === "video" ? (
            <FeedVideo source={source as number} paused={!isActive} muted={videoMuted} />
          ) : (
            <Image
              source={source as ImageSourcePropType}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={180}
            />
          )
        ) : (
          <LinearGradient
            colors={[couple.gradientColors[0], couple.gradientColors[1]]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
          >
            <View style={styles.fallbackInitials}>
              <Text style={styles.fallbackInitialsText}>
                {couple.names[0][0]}
                {couple.names[1][0]}
              </Text>
            </View>
          </LinearGradient>
        )}

        {/* Legibility gradients */}
        <LinearGradient
          colors={["rgba(0,0,0,0.45)", "transparent"]}
          style={styles.topScrim}
          pointerEvents="none"
        />
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.35)", "rgba(0,0,0,0.86)"]}
          style={styles.bottomScrim}
          locations={[0, 0.45, 1]}
          pointerEvents="none"
        />

        {/* Swipe stamps */}
        <Animated.View
          style={[styles.stamp, styles.likeStamp, { opacity: likeOpacity, top: topInset + 70 }]}
        >
          <Text style={styles.likeStampText}>VIBE</Text>
        </Animated.View>
        <Animated.View
          style={[styles.stamp, styles.passStamp, { opacity: passOpacity, top: topInset + 70 }]}
        >
          <Text style={styles.passStampText}>PASS</Text>
        </Animated.View>
      </Animated.View>

      {/* ── Media tap zones (prev / next) ── */}
      {media.length > 1 && (
        <View style={[styles.tapZones, { top: topInset + 40, bottom: 240 }]} pointerEvents="box-none">
          <Pressable style={styles.tapZone} onPress={prevMedia} />
          <Pressable style={styles.tapZone} onPress={nextMedia} />
        </View>
      )}

      {/* ── Story progress segments ── */}
      {media.length > 1 && (
        <View style={[styles.progressRow, { top: topInset + 8 }]} pointerEvents="none">
          {media.map((m, i) => (
            <View key={`${m.key}-${i}`} style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: i <= mediaIndex ? "100%" : "0%" },
                ]}
              />
            </View>
          ))}
        </View>
      )}

      {/* ── Top badges ── */}
      <View style={[styles.topBadges, { top: topInset + (media.length > 1 ? 26 : 12) }]} pointerEvents="none">
        {compatScore != null && (
          <View style={[styles.compatPill, { borderColor: "#000000"}]}>
            <Feather name="zap" size={11} color={compatColor} />
            <Text style={[styles.compatText, { color: compatColor }]}>{compatScore}% match</Text>
          </View>
        )}
        {couple.verified && (
          <View style={styles.verifiedPill}>
            <Feather name="check-circle" size={11} color="#FFFFFF" />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        )}
      </View>

      {/* ── Right action rail ── */}
      <View style={styles.rail}>
        <RailButton
          icon="x"
          label="Pass"
          onPress={onPass}
          bg="rgba(0,0,0,0.4)"
          color="#FFFFFF"
        />
        <RailButton
          icon={isFollowing ? "check" : "user-plus"}
          label={isFollowing ? "Following" : "Follow"}
          onPress={onToggleFollow}
          bg={isFollowing ? "rgba(76,41,179,0.9)" : "rgba(0,0,0,0.4)"}
          color="#FFFFFF"
        />
        <RailButton
          icon="zap"
          label="Vibe"
          onPress={onLike}
          bg="#4C29B3"
          color="#FFFFFF"
          big
        />
        {hasVideo && (
          <RailButton
            icon={videoMuted ? "volume-x" : "volume-2"}
            label="Sound"
            onPress={() => setVideoMuted((m) => !m)}
            bg={videoMuted ? "rgba(0,0,0,0.4)" : "rgba(76,41,179,0.9)"}
            color="#FFFFFF"
          />
        )}
        {!isPremium && (
          <RailButton
            icon="star"
            label="Premium"
            onPress={onPremium}
            bg="rgba(0,0,0,0.4)"
            color="#FFD36B"
          />
        )}
      </View>

      {/* ── Bottom info ── */}
      <View style={styles.info} pointerEvents="box-none">
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onOpenProfile}
          style={styles.nameRow}
        >
          <Text style={styles.name} numberOfLines={1}>
            {couple.names[0]} & {couple.names[1]}
          </Text>
          <View style={styles.agePill}>
            <Text style={styles.agePillText}>
              {couple.ages[0]} & {couple.ages[1]}
            </Text>
          </View>
        </TouchableOpacity>

        {(couple.duoName || isGroup || isBusiness) && (
          <View style={styles.handleRow}>
            {couple.duoName && (
              <Text style={styles.handle} numberOfLines={1}>
                @{couple.duoName}
              </Text>
            )}
            {(isGroup || isBusiness) && (
              <View style={styles.typeChip}>
                <Feather
                  name={isBusiness ? "briefcase" : "users"}
                  size={9}
                  color="#FFFFFF"
                />
                <Text style={styles.typeChipText}>{isBusiness ? "Business" : "Group"}</Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.metaRow}>
          <Feather name={liveDistance ? "navigation" : "map-pin"} size={12} color="rgba(255,255,255,0.85)" />
          <Text style={styles.metaText} numberOfLines={1}>
            {couple.location}
            {liveDistance ? ` · ${liveDistance}` : couple.distance ? ` · ${couple.distance}` : ""}
          </Text>
          {liveDistance && (
            <View style={styles.liveDot}>
              <Text style={styles.liveDotText}>LIVE</Text>
            </View>
          )}
        </View>

        <Text style={styles.bio} numberOfLines={2}>
          {couple.bio}
        </Text>

        <View style={styles.vibeRow}>
          <Feather name="zap" size={11} color="#FFD36B" />
          <Text style={styles.vibeText}>{couple.vibe}</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
          style={styles.chipsScroll}
        >
          {couple.interests.map((interest) => (
            <View key={interest} style={styles.chip}>
              <Text style={styles.chipText}>{interest}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

function RailButton({
  icon,
  label,
  onPress,
  bg,
  color,
  big,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  bg: string;
  color: string;
  big?: boolean;
}) {
  return (
    <View style={styles.railItem}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        style={[
          styles.railBtn,
          big && styles.railBtnBig,
          { backgroundColor: bg },
        ]}
      >
        <Feather name={icon} size={big ? 22 : 18} color={color} />
      </TouchableOpacity>
      <Text style={styles.railLabel}>{label}</Text>
    </View>
  );
}

function FeedVideo({ source, paused, muted }: { source: number; paused: boolean; muted: boolean }) {
  // Mute is controlled by the card's rail Sound button.
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    if (!paused) p.play();
  });

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  useEffect(() => {
    if (paused) player.pause();
    else player.play();
  }, [paused, player]);

  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    width: SCREEN_WIDTH,
    backgroundColor: "#0A0020",
    overflow: "hidden",
  },
  fallbackInitials: { flex: 1, alignItems: "center", justifyContent: "center" },
  fallbackInitialsText: {
    fontSize: 64,
    fontFamily: "Inter_700Bold",
    color: "rgba(255,255,255,0.9)",
  },
  topScrim: { position: "absolute", top: 0, left: 0, right: 0, height: 160 },
  bottomScrim: { position: "absolute", bottom: 0, left: 0, right: 0, height: 360 },

  stamp: {
    position: "absolute",
    zIndex: 20,
    borderWidth: 3,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  likeStamp: {
    left: 22,
    borderColor: "#000000",
    backgroundColor: "rgba(76,41,179,0.85)",
    transform: [{ rotate: "-12deg" }],
  },
  likeStampText: { color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 22, letterSpacing: 3 },
  passStamp: {
    right: 22,
    borderColor: "#000000",
    backgroundColor: "rgba(179,41,34,0.85)",
    transform: [{ rotate: "12deg" }],
  },
  passStampText: { color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 22, letterSpacing: 3 },

  tapZones: { position: "absolute", left: 0, right: 0, flexDirection: "row", zIndex: 6 },
  tapZone: { flex: 1 },

  progressRow: {
    position: "absolute",
    left: 12,
    right: 12,
    flexDirection: "row",
    gap: 4,
    zIndex: 12,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.3)",
    overflow: "hidden",
  },
  progressFill: { height: 3, borderRadius: 2, backgroundColor: "#FFFFFF" },

  topBadges: {
    position: "absolute",
    left: 16,
    flexDirection: "row",
    gap: 8,
    zIndex: 12,
  },
  compatPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 11,
    borderWidth: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  compatText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 11,
    backgroundColor: "rgba(52,101,158,0.85)",
  },
  verifiedText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },

  rail: {
    position: "absolute",
    right: 12,
    bottom: 200,
    alignItems: "center",
    gap: 14,
    zIndex: 14,
  },
  railItem: { alignItems: "center", gap: 4 },
  railBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#000000",
  },
  railBtnBig: { width: 50, height: 50, borderRadius: 25 },
  railLabel: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    color: "#FFFFFF",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },

  info: {
    position: "absolute",
    left: 18,
    right: 84,
    bottom: 26,
    zIndex: 10,
  },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: -0.4,
    flexShrink: 1,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  agePill: {
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "#000000",
  },
  agePillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  handleRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 },
  handle: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.8)",
    flexShrink: 1,
  },
  typeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(76,41,179,0.85)",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  typeChipText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 6 },
  metaText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.85)",
    flexShrink: 1,
  },
  liveDot: {
    backgroundColor: "rgba(36,139,62,0.9)",
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  liveDotText: { fontSize: 8, fontFamily: "Inter_700Bold", color: "#FFFFFF", letterSpacing: 0.5 },
  bio: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.92)",
    lineHeight: 18,
    marginTop: 6,
  },
  vibeRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 8 },
  vibeText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#FFFFFF",
    fontStyle: "italic",
  },
  chipsScroll: { marginTop: 8, marginRight: -84 },
  chipsRow: { flexDirection: "row", gap: 6, paddingRight: 90 },
  chip: {
    backgroundColor: "rgba(255,255,255,0.16)",
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#000000",
  },
  chipText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#FFFFFF" },
});
