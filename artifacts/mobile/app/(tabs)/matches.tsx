import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";

export default function MatchesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { matches } = useApp();

  const matchedCouples = MOCK_COUPLES.filter((c) => matches.includes(c.id));
  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;

  function goToCouple(coupleId: string) {
    router.push(`/couple/${coupleId}`);
  }

  function goToChat(coupleId: string) {
    router.push(`/chat/${coupleId}`);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Matches</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {matchedCouples.length} couple{matchedCouples.length !== 1 ? "s" : ""} liked you back
        </Text>
      </View>

      <FlatList
        data={matchedCouples}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        scrollEnabled={matchedCouples.length > 0}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="heart" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No matches yet</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Start discovering couples and you'll see your matches here.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, { backgroundColor: colors.card }]}
            onPress={() => goToCouple(item.id)}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={item.gradientColors as [string, string]}
              style={styles.cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.cardInner}>
                <View style={styles.avatarContainer}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {item.names[0][0]}{item.names[1][0]}
                    </Text>
                  </View>
                  {item.verified && (
                    <View style={styles.verifiedBadge}>
                      <Feather name="check" size={10} color="#fff" />
                    </View>
                  )}
                </View>

                <View style={styles.cardContent}>
                  <Text style={styles.coupleNames}>
                    {item.names[0]} & {item.names[1]}
                  </Text>
                  <View style={styles.metaRow}>
                    <Feather name="map-pin" size={11} color="rgba(255,255,255,0.75)" />
                    <Text style={styles.metaText}>{item.distance}</Text>
                    <Text style={styles.dot}>·</Text>
                    <Text style={styles.metaText}>Lv.{item.coupleLevel}</Text>
                  </View>
                  <View style={styles.interestsRow}>
                    {item.interests.slice(0, 2).map((i) => (
                      <View key={i} style={styles.interestChip}>
                        <Text style={styles.interestText}>{i}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.chatButton}
                  onPress={(e) => { e.stopPropagation(); goToChat(item.id); }}
                  activeOpacity={0.8}
                >
                  <Feather name="message-circle" size={22} color="#fff" />
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 2,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 100,
    gap: 12,
  },
  card: {
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  cardGradient: { borderRadius: 20 },
  cardInner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  avatarContainer: { position: "relative" },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
  },
  avatarText: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  verifiedBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#4A90E2",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  cardContent: { flex: 1, gap: 4 },
  coupleNames: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
  },
  dot: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 12,
  },
  interestsRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 2,
  },
  interestChip: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  interestText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: "#ffffff",
  },
  chatButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    gap: 12,
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  emptySub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 21,
  },
});
