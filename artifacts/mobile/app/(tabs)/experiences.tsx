import { themed, activeColors } from "@/constants/theme";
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
import { BLUE, ORANGE, PINK, accentAt } from "@/constants/accents";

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

  const topPad = (Platform.OS === "web" ? 18 : insets.top) + 12;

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
      <View style={[styles.header, { paddingTop: topPad }]}>
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>Experiences</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Curated for couples in South London
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.doubleDateBadge, { backgroundColor: BLUE.soft, borderColor: activeColors().border}]}
          onPress={() => {
            Haptics.selectionAsync();
            router.push("/bookings");
          }}
          activeOpacity={0.8}
        >
          <Feather name="calendar" size={12} color={BLUE.solid} />
          <Text style={[styles.doubleDateBadgeText, { color: activeColors().text }]}>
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
        {CATEGORIES.map((cat, index) => {
          const active = activeCategory === cat.id;
          const accent = accentAt(index);
          return (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: active ? accent.solid : accent.soft,
                  borderColor: activeColors().border,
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
                color={active ? accent.on : accent.solid}
              />
              <Text
                style={[
                  styles.categoryLabel,
                  { color: active ? accent.on : accent.solid },
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Invite hint banner */}
      <View style={[styles.hintBanner, { backgroundColor: ORANGE.soft, borderColor: activeColors().border}]}>
        <Feather name="calendar" size={13} color={ORANGE.solid} />
        <Text style={[styles.hintText, { color: colors.foreground }]}>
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
            <Feather name="map" size={40} color={PINK.solid} />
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

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 2,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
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
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
    marginRight: 4,
  },
  doubleDateBadgeText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  categories: { flexGrow: 0, marginBottom: 4 },
  categoriesContainer: {
    paddingHorizontal: 20,
    gap: 8,
    paddingTop: 4,
    paddingBottom: 8,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  categoryLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  hintBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 8,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  hintText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 18,
  },
  grid: {
    paddingHorizontal: 20,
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
}));
