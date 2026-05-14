import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CoupleCard from "@/components/CoupleCard";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";

export default function DiscoverScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { liked, passed, likeCouple, passCouple, matches } = useApp();
  const [matchModalCouple, setMatchModalCouple] = useState<string | null>(null);
  const matchAnim = useRef(new Animated.Value(0)).current;

  const remainingCouples = useMemo(
    () => MOCK_COUPLES.filter((c) => !liked.includes(c.id) && !passed.includes(c.id)),
    [liked, passed]
  );

  function handleLike(coupleId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const isMatch = likeCouple(coupleId);
    if (isMatch) {
      showMatchModal(coupleId);
    }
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
    }).start(() => setMatchModalCouple(null));
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;
  const matchCouple = MOCK_COUPLES.find((c) => c.id === matchModalCouple);

  const topCards = remainingCouples.slice(0, 3);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad }]}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Discover</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            South London
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.filterBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          activeOpacity={0.8}
        >
          <Feather name="sliders" size={18} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.cardArea}>
        {remainingCouples.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="users" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              You've seen everyone!
            </Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Check back tomorrow for new couples in your area.
            </Text>
          </View>
        ) : (
          [...topCards].reverse().map((couple, reversedIdx) => {
            const stackIndex = topCards.length - 1 - reversedIdx;
            return (
              <CoupleCard
                key={couple.id}
                couple={couple}
                isTop={stackIndex === 0}
                stackIndex={stackIndex}
                onLike={() => handleLike(couple.id)}
                onPass={() => handlePass(couple.id)}
              />
            );
          })
        )}
      </View>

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
                You and {matchCouple.names[0]} & {matchCouple.names[1]} liked each other.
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
  headerSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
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
  passBtn: {
    backgroundColor: "#fff",
    borderWidth: 2,
  },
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
  matchEmoji: {
    marginBottom: 8,
  },
  matchTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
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
  matchBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  matchSkip: { paddingVertical: 8 },
  matchSkipText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
});
