import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Experience } from "@/data/mockData";

const CATEGORY_COLORS: Record<string, [string, string]> = {
  bar: ["#4C29B3", "#34659E"],
  restaurant: ["#FF6B6B", "#B3622E"],
  games: ["#2ECC71", "#1ABC9C"],
  bowling: ["#9B59B6", "#8E44AD"],
  outdoor: ["#27AE60", "#2ECC71"],
  networking: ["#F39C12", "#E67E22"],
};

const VENUE_IMAGES: Record<string, number | null> = {
  venue_bar: require("../assets/images/venue_bar.png"),
  venue_bowling: require("../assets/images/venue_bowling.png"),
  venue_restaurant: require("../assets/images/venue_restaurant.png"),
};

interface ExperienceCardProps {
  experience: Experience;
  onPress: () => void;
}

export default function ExperienceCard({ experience, onPress }: ExperienceCardProps) {
  const colors = useColors();
  const gradient = CATEGORY_COLORS[experience.category] ?? ["#4C29B3", "#34659E"];
  const imageSource = experience.imageAsset ? VENUE_IMAGES[experience.imageAsset] : null;

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.background, borderColor: activeColors().border}]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.imageContainer}>
        {imageSource ? (
          <Image source={imageSource as number} style={styles.image} />
        ) : (
          <LinearGradient
            colors={gradient}
            style={styles.imagePlaceholder}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
        )}
        {!experience.available && (
          <View style={styles.soldOutBadge}>
            <Text style={styles.soldOutText}>Sold Out</Text>
          </View>
        )}
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{experience.category}</Text>
        </View>
      </View>

      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
          {experience.name}
        </Text>
        <Text style={[styles.venue, { color: colors.mutedForeground }]} numberOfLines={1}>
          {experience.venue}
        </Text>

        <View style={styles.row}>
          <View style={styles.ratingRow}>
            <Feather name="star" size={12} color={activeColors().text} />
            <Text style={[styles.rating, { color: colors.foreground }]}>
              {experience.rating}
            </Text>
            <Text style={[styles.reviews, { color: colors.mutedForeground }]}>
              ({experience.reviews})
            </Text>
          </View>
          <View style={styles.meta}>
            <Feather name="map-pin" size={11} color={colors.mutedForeground} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {experience.distance}
            </Text>
          </View>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: colors.foreground }]}>
              £{experience.price}
            </Text>
            <Text style={[styles.perCouple, { color: colors.mutedForeground }]}>
              {" "}/ couple
            </Text>
          </View>
          <View style={styles.durationBadge}>
            <Feather name="clock" size={11} color={colors.mutedForeground} />
            <Text style={[styles.duration, { color: colors.mutedForeground }]}>
              {experience.duration}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = themed((c) => StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: c.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 3,
    borderWidth: 1,
  },
  imageContainer: {
    height: 140,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
  },
  soldOutBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  soldOutText: {
    color: "#fff",
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  categoryBadge: {
    position: "absolute",
    bottom: 10,
    left: 10,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  categoryText: {
    color: "#fff",
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "capitalize",
  },
  info: {
    padding: 12,
    gap: 4,
  },
  name: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  venue: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  rating: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  reviews: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  metaText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  price: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  perCouple: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  durationBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  duration: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
}));
