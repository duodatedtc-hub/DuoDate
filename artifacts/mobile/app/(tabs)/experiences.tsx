import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import DoubleDateSheet from "@/components/DoubleDateSheet";
import ExperienceCard from "@/components/ExperienceCard";
import { MOCK_EXPERIENCES, type Experience } from "@/data/mockData";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const CATEGORIES = [
  { id: "all", label: "All", icon: "grid" },
  { id: "bar", label: "Bars", icon: "coffee" },
  { id: "restaurant", label: "Dining", icon: "server" },
  { id: "bowling", label: "Bowling", icon: "target" },
  { id: "games", label: "Games", icon: "zap" },
  { id: "outdoor", label: "Outdoor", icon: "sun" },
  { id: "networking", label: "Network", icon: "users" },
];

export default function ExperiencesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState("all");
  const [sheetExperience, setSheetExperience] = useState<Experience | null>(null);

  const filtered =
    activeCategory === "all"
      ? MOCK_EXPERIENCES
      : MOCK_EXPERIENCES.filter((e) => e.category === activeCategory);

  const topPad = Platform.OS === "web" ? 18 : insets.top;

  function handleCardPress(experienceId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const exp = MOCK_EXPERIENCES.find((e) => e.id === experienceId);
    if (!exp) return;
    if (exp.available) {
      router.push({ pathname: "/experience/[id]", params: { id: experienceId } });
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setSheetExperience(exp);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.glow, styles.glowTop, { backgroundColor: colors.primary }]} />
      <View style={[styles.glow, styles.glowBottom, { backgroundColor: colors.accent }]} />
      <View style={[styles.header, { paddingTop: topPad }]}>
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>Experiences</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Curated for couples in South London
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.doubleDateBadge, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "25" }]}
          onPress={() => {
            Haptics.selectionAsync();
            router.push("/bookings");
          }}
          activeOpacity={0.8}
        >
          <Feather name="calendar" size={12} color={colors.primary} />
          <Text style={[styles.doubleDateBadgeText, { color: colors.primary }]}>
            My Bookings
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesContainer}
        style={styles.categories}
      >
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: active ? colors.primary : colors.card,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                setActiveCategory(cat.id);
              }}
              activeOpacity={0.8}
            >
              <Feather
                name={cat.icon as "grid"}
                size={14}
                color={active ? "#fff" : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.categoryLabel,
                  { color: active ? "#fff" : colors.foreground },
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Invite hint banner */}
      <View style={[styles.hintBanner, { backgroundColor: colors.accent + "10", borderColor: colors.accent + "25" }]}>
        <Feather name="calendar" size={13} color={colors.accent} />
        <Text style={[styles.hintText, { color: colors.accent }]}>
          Tap any venue to propose it as a double date with one of your matches
        </Text>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.columnWrapper}
        showsVerticalScrollIndicator={false}
        scrollEnabled={filtered.length > 0}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="map" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No experiences in this category yet.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.cardWrapper}>
            <ExperienceCard experience={item} onPress={() => handleCardPress(item.id)} />
          </View>
        )}
      />

      <DoubleDateSheet
        experience={sheetExperience}
        onClose={() => setSheetExperience(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  glow: { position: "absolute", borderRadius: 9999, opacity: 0.07, pointerEvents: "none" },
  glowTop: { width: 300, height: 300, top: -110, right: -90 },
  glowBottom: { width: 260, height: 260, bottom: -80, left: -80 },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 2,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#15101F",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  doubleDateBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    marginTop: 6,
    marginRight: 4,
  },
  doubleDateBadgeText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  categories: { flexGrow: 0, marginBottom: 4 },
  categoriesContainer: {
    paddingHorizontal: 16,
    gap: 8,
    paddingTop: 4,
    paddingBottom: 8,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  categoryLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  hintBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  hintText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 17,
  },
  grid: {
    paddingHorizontal: 16,
    paddingBottom: 100,
    paddingTop: 8,
    gap: 12,
  },
  columnWrapper: { gap: 12 },
  cardWrapper: { flex: 1 },
  emptyState: {
    alignItems: "center",
    gap: 12,
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
