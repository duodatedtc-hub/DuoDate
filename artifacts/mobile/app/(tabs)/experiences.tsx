import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ExperienceCard from "@/components/ExperienceCard";
import { MOCK_EXPERIENCES } from "@/data/mockData";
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
  const [activeCategory, setActiveCategory] = useState("all");

  const filtered =
    activeCategory === "all"
      ? MOCK_EXPERIENCES
      : MOCK_EXPERIENCES.filter((e) => e.category === activeCategory);

  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;

  function handleBook(experienceId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const exp = MOCK_EXPERIENCES.find((e) => e.id === experienceId);
    if (!exp) return;
    if (!exp.available) {
      Alert.alert("Sold Out", "This experience is fully booked. Check back soon!");
      return;
    }
    Alert.alert(
      "Book Experience",
      `Would you like to book "${exp.name}" at ${exp.venue} for £${exp.price} per couple?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Request Booking",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert(
              "Booking Requested!",
              "The venue will confirm your booking within 2 hours.",
              [{ text: "Excellent" }]
            );
          },
        },
      ]
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Experiences</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Curated for couples in South London
        </Text>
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
            <ExperienceCard experience={item} onPress={() => handleBook(item.id)} />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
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
  categories: { flexGrow: 0, marginBottom: 8 },
  categoriesContainer: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 4,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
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
