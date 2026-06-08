import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef } from "react";
import {
  Animated,
  Dimensions,
  Image,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import type { Couple } from "@/data/mockData";

const SCREEN_WIDTH = Dimensions.get("window").width;
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.28;
const CARD_HEIGHT = Platform.OS === "web" ? 460 : 490;

const MATCH_TYPE_META: Record<string, { label: string; icon: string }> = {
  "double-date": { label: "Double Date", icon: "coffee" },
  networking:    { label: "Networking",  icon: "briefcase" },
  friendship:    { label: "Friendship",  icon: "heart" },
  social:        { label: "Social",      icon: "star" },
};

interface CoupleCardProps {
  couple: Couple;
  onLike: () => void;
  onPass: () => void;
  onPress?: () => void;
  isTop: boolean;
  stackIndex: number;
  liveDistance?: string | null;
  compatScore?: number | null;
}

export default function CoupleCard({
  couple,
  onLike,
  onPass,
  onPress,
  isTop,
  stackIndex,
  liveDistance,
  compatScore,
}: CoupleCardProps) {
  const position = useRef(new Animated.ValueXY()).current;
  const isDragging = useRef(false);

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ["-10deg", "0deg", "10deg"],
    extrapolate: "clamp",
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [0, SCREEN_WIDTH * 0.15],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const passOpacity = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.15, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_evt, gesture) => {
        if (!isTop) return false;
        return Math.abs(gesture.dx) > 6 || Math.abs(gesture.dy) > 6;
      },
      onPanResponderGrant: () => { isDragging.current = true; },
      onPanResponderMove: (_evt, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy });
      },
      onPanResponderRelease: (_evt, gesture) => {
        isDragging.current = false;
        if (gesture.dx > SWIPE_THRESHOLD) {
          Animated.timing(position, {
            toValue: { x: SCREEN_WIDTH + 100, y: gesture.dy },
            duration: 260,
            useNativeDriver: true,
          }).start(() => {
            position.setValue({ x: 0, y: 0 });
            onLike();
          });
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          Animated.timing(position, {
            toValue: { x: -SCREEN_WIDTH - 100, y: gesture.dy },
            duration: 260,
            useNativeDriver: true,
          }).start(() => {
            position.setValue({ x: 0, y: 0 });
            onPass();
          });
        } else {
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: true,
            friction: 6,
          }).start();
        }
      },
    })
  ).current;

  const cardStyle = isTop
    ? { transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }] }
    : { transform: [{ scale: 1 - stackIndex * 0.04 }, { translateY: stackIndex * 12 }] };

  const initial1 = couple.names[0][0].toUpperCase();
  const initial2 = couple.names[1][0].toUpperCase();
  const hasPhoto = !!couple.photoUrl;

  const compatColor =
    compatScore == null ? "#6C3BFF"
    : compatScore >= 88 ? "#6C3BFF"
    : compatScore >= 74 ? "#34C759"
    : "#FF8C42";

  return (
    <Animated.View
      style={[ss.card, cardStyle]}
      {...(isTop ? panResponder.panHandlers : {})}
    >
      {/* Background: real photo or gradient */}
      {hasPhoto ? (
        <Image
          source={{ uri: couple.photoUrl }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <LinearGradient
          colors={[couple.gradientColors[0] + "EE", couple.gradientColors[1] + "EE", "#0A0020"]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
        />
      )}

      {/* Dark overlay — always present, stronger when photo is shown */}
      <LinearGradient
        colors={
          hasPhoto
            ? ["rgba(0,0,0,0.08)", "rgba(0,0,0,0.12)", "rgba(10,0,32,0.92)"]
            : ["rgba(255,255,255,0.08)", "transparent"]
        }
        style={hasPhoto ? StyleSheet.absoluteFill : ss.topGlow}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />

      {/* Swipe stamps */}
      {isTop && (
        <>
          <Animated.View style={[ss.stamp, ss.likeStamp, { opacity: likeOpacity }]}>
            <Text style={ss.likeStampText}>💜  VIBE</Text>
          </Animated.View>
          <Animated.View style={[ss.stamp, ss.passStamp, { opacity: passOpacity }]}>
            <Text style={ss.passStampText}>PASS  ✕</Text>
          </Animated.View>
        </>
      )}

      {/* Top bar: compat + verified + view-profile */}
      <View style={ss.topBar}>
        {compatScore != null && (
          <View style={[ss.compatPill, { backgroundColor: compatColor + "22", borderColor: compatColor + "55" }]}>
            <Feather name="zap" size={11} color={compatColor} />
            <Text style={[ss.compatText, { color: compatColor }]}>{compatScore}% match</Text>
          </View>
        )}
        <View style={{ flex: 1 }} />
        {couple.verified && (
          <View style={ss.verifiedPill}>
            <Feather name="check-circle" size={11} color="#4A90E2" />
            <Text style={ss.verifiedPillText}>Verified</Text>
          </View>
        )}
        {onPress && isTop && (
          <TouchableOpacity style={ss.viewProfileBtn} onPress={onPress} activeOpacity={0.8}>
            <Feather name="chevron-up" size={14} color="rgba(255,255,255,0.9)" />
            <Text style={ss.viewProfileText}>Profile</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Avatar initials row — only when no real photo */}
      {!hasPhoto && (
        <>
          <View style={ss.avatarsRow}>
            <View style={[ss.avatarWrap, ss.avatarLeft]}>
              <LinearGradient
                colors={[couple.gradientColors[0], couple.gradientColors[1]]}
                style={ss.avatarGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={ss.avatarInitial}>{initial1}</Text>
              </LinearGradient>
              <View style={ss.avatarNameTag}>
                <Text style={ss.avatarNameText}>{couple.names[0]}</Text>
              </View>
            </View>

            <View style={ss.connector}>
              <Text style={ss.connectorHeart}>♥</Text>
            </View>

            <View style={[ss.avatarWrap, ss.avatarRight]}>
              <LinearGradient
                colors={[couple.gradientColors[1], couple.gradientColors[0]]}
                style={ss.avatarGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={ss.avatarInitial}>{initial2}</Text>
              </LinearGradient>
              <View style={ss.avatarNameTag}>
                <Text style={ss.avatarNameText}>{couple.names[1]}</Text>
              </View>
            </View>
          </View>

          <View style={ss.vibeCentre}>
            <Text style={ss.vibeEmoji}>✦</Text>
            <Text style={ss.vibeCentreText}>{couple.vibe}</Text>
            {couple.streakDays > 0 && (
              <View style={ss.streakPill}>
                <Text style={ss.streakPillText}>🔥 {couple.streakDays}d</Text>
              </View>
            )}
          </View>
        </>
      )}

      {/* Glass info panel — always at bottom */}
      <View style={ss.glassPanel}>
        <LinearGradient
          colors={["rgba(10,0,32,0.0)", "rgba(10,0,32,0.82)", "rgba(10,0,32,0.97)"]}
          style={ss.glassFade}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          pointerEvents="none"
        />
        <View style={ss.panelContent}>
          <View style={ss.nameAgeRow}>
            <Text style={ss.nameBig}>
              {couple.names[0]} & {couple.names[1]}
            </Text>
            <View style={ss.agePill}>
              <Text style={ss.agePillText}>{couple.ages[0]} & {couple.ages[1]}</Text>
            </View>
          </View>

          <View style={ss.locationRow}>
            <Feather
              name={liveDistance ? "navigation" : "map-pin"}
              size={12}
              color="rgba(255,255,255,0.65)"
            />
            <Text style={ss.locationText}>
              {couple.location}
              {liveDistance ? ` · ${liveDistance}` : couple.distance ? ` · ${couple.distance}` : ""}
            </Text>
            {liveDistance && (
              <View style={ss.liveDot}>
                <Text style={ss.liveDotText}>LIVE</Text>
              </View>
            )}
            <View style={ss.levelPill}>
              <Text style={ss.levelPillText}>Lv.{couple.coupleLevel}</Text>
            </View>
          </View>

          <Text style={ss.bio} numberOfLines={2}>{couple.bio}</Text>

          <View style={ss.interestsRow}>
            {couple.interests.slice(0, 4).map((interest) => (
              <View key={interest} style={ss.chip}>
                <Text style={ss.chipText}>{interest}</Text>
              </View>
            ))}
            {couple.interests.length > 4 && (
              <View style={ss.chip}>
                <Text style={ss.chipText}>+{couple.interests.length - 4}</Text>
              </View>
            )}
          </View>

          <View style={ss.matchTypesRow}>
            {couple.matchTypes.slice(0, 2).map((type) => {
              const meta = MATCH_TYPE_META[type];
              return meta ? (
                <View key={type} style={ss.matchTypePill}>
                  <Feather name={meta.icon as "star"} size={10} color="rgba(255,255,255,0.7)" />
                  <Text style={ss.matchTypePillText}>{meta.label}</Text>
                </View>
              ) : null;
            })}
            {/* Vibe pill in glass panel when photo is present */}
            {hasPhoto && (
              <View style={ss.vibePill}>
                <Text style={ss.vibePillText}>✦ {couple.vibe}</Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const ss = StyleSheet.create({
  card: {
    position: "absolute",
    width: SCREEN_WIDTH - 28,
    height: CARD_HEIGHT,
    borderRadius: 28,
    overflow: "hidden",
    shadowColor: "#6C3BFF",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 12,
    backgroundColor: "#1A0840",
  },
  topGlow: {
    position: "absolute",
    top: 0, left: 0, right: 0,
    height: 120,
  },
  stamp: {
    position: "absolute",
    top: 52, zIndex: 20,
    borderWidth: 3, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  likeStamp: {
    left: 18, borderColor: "#6C3BFF",
    backgroundColor: "rgba(108,59,255,0.2)",
    transform: [{ rotate: "-12deg" }],
  },
  likeStampText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 18, letterSpacing: 2 },
  passStamp: {
    right: 18, borderColor: "#FF3B30",
    backgroundColor: "rgba(255,59,48,0.2)",
    transform: [{ rotate: "12deg" }],
  },
  passStampText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 18, letterSpacing: 2 },

  topBar: {
    position: "absolute",
    top: 18, left: 16, right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    zIndex: 10,
  },
  compatPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1,
  },
  compatText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  verifiedPill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "rgba(74,144,226,0.2)",
    borderWidth: 1, borderColor: "rgba(74,144,226,0.4)",
  },
  verifiedPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#4A90E2" },
  viewProfileBtn: {
    flexDirection: "row", alignItems: "center", gap: 3,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.2)",
  },
  viewProfileText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.9)" },

  avatarsRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    marginTop: 54, gap: 0, zIndex: 5,
  },
  avatarWrap: { alignItems: "center", gap: 6 },
  avatarLeft: { marginRight: -10, zIndex: 2 },
  avatarRight: { marginLeft: -10, zIndex: 1 },
  avatarGrad: {
    width: 82, height: 82, borderRadius: 41,
    alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: "rgba(255,255,255,0.3)",
  },
  avatarInitial: {
    fontSize: 28, fontFamily: "Inter_700Bold", color: "#fff",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  avatarNameTag: {
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.2)",
  },
  avatarNameText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  connector: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.2)",
    zIndex: 3, marginBottom: 28,
  },
  connectorHeart: { fontSize: 14, color: "#FF8C42" },

  vibeCentre: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, marginTop: 14, paddingHorizontal: 20,
  },
  vibeEmoji: { fontSize: 11, color: "rgba(255,255,255,0.5)" },
  vibeCentreText: {
    fontSize: 13, fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.7)", fontStyle: "italic",
  },
  streakPill: {
    backgroundColor: "rgba(255,140,66,0.2)", borderRadius: 20,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  streakPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FF8C42" },

  glassPanel: {
    position: "absolute",
    bottom: 0, left: 0, right: 0,
    height: 220,
  },
  glassFade: { ...StyleSheet.absoluteFillObject },
  panelContent: {
    flex: 1,
    paddingHorizontal: 18, paddingTop: 28, paddingBottom: 18,
    gap: 6, justifyContent: "flex-end",
  },
  nameAgeRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  nameBig: {
    fontSize: 21, fontFamily: "Inter_700Bold", color: "#fff",
    flex: 1, letterSpacing: -0.3,
  },
  agePill: {
    backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.2)",
  },
  agePillText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.9)" },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  locationText: {
    fontSize: 12, fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.65)", flex: 1,
  },
  liveDot: {
    backgroundColor: "rgba(52,199,89,0.25)", borderRadius: 6,
    paddingHorizontal: 5, paddingVertical: 1,
    borderWidth: 1, borderColor: "rgba(52,199,89,0.5)",
  },
  liveDotText: { fontSize: 8, fontFamily: "Inter_700Bold", color: "#34C759", letterSpacing: 0.5 },
  levelPill: {
    backgroundColor: "rgba(255,215,0,0.18)", borderRadius: 8,
    paddingHorizontal: 7, paddingVertical: 2,
  },
  levelPillText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#FFD700" },
  bio: {
    fontSize: 13, fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)", lineHeight: 19,
  },
  interestsRow: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  chip: {
    backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.18)",
  },
  chipText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.9)" },
  matchTypesRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  matchTypePill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "rgba(108,59,255,0.25)", borderRadius: 20,
    paddingHorizontal: 9, paddingVertical: 4,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.4)",
  },
  matchTypePillText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.85)" },
  vibePill: {
    backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.2)",
  },
  vibePillText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.8)", fontStyle: "italic" },
});
