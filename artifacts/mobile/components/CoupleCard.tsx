import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef } from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Couple } from "@/data/mockData";

const SCREEN_WIDTH = Dimensions.get("window").width;
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.28;

interface CoupleCardProps {
  couple: Couple;
  onLike: () => void;
  onPass: () => void;
  isTop: boolean;
  stackIndex: number;
  liveDistance?: string | null;
  compatScore?: number | null;
}

export default function CoupleCard({
  couple,
  onLike,
  onPass,
  isTop,
  stackIndex,
  liveDistance,
  compatScore,
}: CoupleCardProps) {
  const colors = useColors();
  const position = useRef(new Animated.ValueXY()).current;

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ["-12deg", "0deg", "12deg"],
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
      onStartShouldSetPanResponder: () => isTop,
      onMoveShouldSetPanResponder: () => isTop,
      onPanResponderMove: (_evt, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy });
      },
      onPanResponderRelease: (_evt, gesture) => {
        if (gesture.dx > SWIPE_THRESHOLD) {
          Animated.timing(position, {
            toValue: { x: SCREEN_WIDTH + 100, y: gesture.dy },
            duration: 250,
            useNativeDriver: true,
          }).start(() => {
            position.setValue({ x: 0, y: 0 });
            onLike();
          });
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          Animated.timing(position, {
            toValue: { x: -SCREEN_WIDTH - 100, y: gesture.dy },
            duration: 250,
            useNativeDriver: true,
          }).start(() => {
            position.setValue({ x: 0, y: 0 });
            onPass();
          });
        } else {
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: true,
            friction: 5,
          }).start();
        }
      },
    })
  ).current;

  const cardStyle = isTop
    ? {
        transform: [
          { translateX: position.x },
          { translateY: position.y },
          { rotate },
        ],
      }
    : {
        transform: [
          { scale: 1 - stackIndex * 0.04 },
          { translateY: stackIndex * 10 },
        ],
      };

  const initials =
    couple.names[0][0].toUpperCase() + couple.names[1][0].toUpperCase();

  return (
    <Animated.View
      style={[styles.card, cardStyle]}
      {...(isTop ? panResponder.panHandlers : {})}
    >
      <LinearGradient
        colors={couple.gradientColors as [string, string]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {isTop && (
        <>
          <Animated.View
            style={[styles.stampContainer, styles.likeStamp, { opacity: likeOpacity }]}
          >
            <Text style={styles.likeStampText}>LIKE</Text>
          </Animated.View>
          <Animated.View
            style={[styles.stampContainer, styles.passStamp, { opacity: passOpacity }]}
          >
            <Text style={styles.passStampText}>PASS</Text>
          </Animated.View>
        </>
      )}

      {compatScore != null && (
        <View
          style={[
            styles.compatBadge,
            {
              backgroundColor:
                compatScore >= 88
                  ? "rgba(108,59,255,0.85)"
                  : compatScore >= 74
                  ? "rgba(52,199,89,0.85)"
                  : "rgba(255,140,66,0.85)",
            },
          ]}
        >
          <Feather name="zap" size={11} color="#fff" />
          <Text style={styles.compatText}>{compatScore}% match</Text>
        </View>
      )}

      <View style={styles.avatarContainer}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        {couple.verified && (
          <View style={styles.verifiedBadge}>
            <Feather name="check" size={10} color="#fff" />
          </View>
        )}
      </View>

      <View style={styles.infoContainer}>
        <View style={styles.nameRow}>
          <Text style={styles.names}>
            {couple.names[0]} & {couple.names[1]}
          </Text>
          <View style={styles.levelBadge}>
            <Text style={styles.levelText}>Lv.{couple.coupleLevel}</Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Feather
            name={liveDistance ? "navigation" : "map-pin"}
            size={12}
            color="rgba(255,255,255,0.8)"
          />
          <Text style={styles.metaText}>
            {couple.location} · {liveDistance ?? couple.distance}
          </Text>
          {liveDistance && (
            <View style={styles.liveBadge}>
              <Text style={styles.liveBadgeText}>LIVE</Text>
            </View>
          )}
        </View>

        <Text style={styles.bio} numberOfLines={2}>
          {couple.bio}
        </Text>

        <View style={styles.interestsRow}>
          {couple.interests.slice(0, 3).map((interest) => (
            <View key={interest} style={styles.interestChip}>
              <Text style={styles.interestText}>{interest}</Text>
            </View>
          ))}
          {couple.interests.length > 3 && (
            <View style={styles.interestChip}>
              <Text style={styles.interestText}>+{couple.interests.length - 3}</Text>
            </View>
          )}
        </View>

        <View style={styles.vibeRow}>
          <Text style={styles.vibeText}>{couple.vibe}</Text>
          {couple.streakDays > 0 && (
            <View style={styles.streakBadge}>
              <Feather name="zap" size={10} color="#FF8C42" />
              <Text style={styles.streakText}>{couple.streakDays}d</Text>
            </View>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

const CARD_HEIGHT = Platform.OS === "web" ? 420 : 440;

const styles = StyleSheet.create({
  card: {
    position: "absolute",
    width: SCREEN_WIDTH - 32,
    height: CARD_HEIGHT,
    borderRadius: 24,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
    backgroundColor: "#6C3BFF",
  },
  stampContainer: {
    position: "absolute",
    top: 50,
    zIndex: 10,
    borderWidth: 3,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  likeStamp: {
    left: 20,
    borderColor: "#6C3BFF",
    backgroundColor: "rgba(108, 59, 255, 0.15)",
    transform: [{ rotate: "-15deg" }],
  },
  passStamp: {
    right: 20,
    borderColor: "#FF3B30",
    backgroundColor: "rgba(255, 59, 48, 0.15)",
    transform: [{ rotate: "15deg" }],
  },
  likeStampText: {
    color: "#ffffff",
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    letterSpacing: 2,
  },
  passStampText: {
    color: "#ffffff",
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    letterSpacing: 2,
  },
  avatarContainer: {
    alignSelf: "center",
    marginTop: 48,
    position: "relative",
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.5)",
  },
  avatarText: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  verifiedBadge: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#4A90E2",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  infoContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  names: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    flex: 1,
  },
  levelBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  levelText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#ffffff",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 10,
  },
  metaText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
  bio: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.9)",
    lineHeight: 20,
    marginBottom: 12,
  },
  interestsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12,
  },
  interestChip: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  interestText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "#ffffff",
  },
  vibeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  vibeText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.7)",
    fontStyle: "italic",
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(255,140,66,0.2)",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  streakText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#FF8C42",
  },
  liveBadge: {
    backgroundColor: "rgba(255,255,255,0.25)",
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  liveBadgeText: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    letterSpacing: 0.5,
  },
  compatBadge: {
    position: "absolute",
    top: 14,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    zIndex: 5,
  },
  compatText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    letterSpacing: 0.2,
  },
});
