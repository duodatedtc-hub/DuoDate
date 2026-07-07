import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MOCK_EXPERIENCES } from "@/data/mockData";
import { EXPERIENCE_PACKAGES, CANCELLATION_POLICY_TEXT } from "@/data/bookingData";
import { useColors } from "@/hooks/useColors";

const VENUE_IMAGES: Record<string, number> = {
  venue_bar: require("../../assets/images/venue_bar.png"),
  venue_bowling: require("../../assets/images/venue_bowling.png"),
  venue_restaurant: require("../../assets/images/venue_restaurant.png"),
};

const CATEGORY_GRADIENT: Record<string, [string, string]> = {
  bar:        ["#4C29B3", "#34659E"],
  restaurant: ["#FF6B6B", "#B3622E"],
  games:      ["#2ECC71", "#1ABC9C"],
  bowling:    ["#9B59B6", "#8E44AD"],
  outdoor:    ["#27AE60", "#2ECC71"],
  networking: ["#F39C12", "#E67E22"],
};

function StarRow({ rating, count }: { rating: number; count: number }) {
  const colors = useColors();
  return (
    <View style={ss.starRow}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Feather key={s} name="star" size={14} color={s <= Math.round(rating) ? "#FF9500" : colors.border} />
      ))}
      <Text style={[ss.starText, { color: colors.mutedForeground }]}>
        {rating.toFixed(1)} · {count} reviews
      </Text>
    </View>
  );
}

function IncludedRow({ text, yes }: { text: string; yes: boolean }) {
  const colors = useColors();
  return (
    <View style={ss.includedRow}>
      <View style={[ss.includedDot, { backgroundColor: yes ? "#248B3E" : "#B32922" }]}>
        <Feather name={yes ? "check" : "x"} size={10} color="#fff" />
      </View>
      <Text style={[ss.includedText, { color: colors.foreground }]}>{text}</Text>
    </View>
  );
}

export default function ExperienceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [showFull, setShowFull] = useState(false);

  const exp = MOCK_EXPERIENCES.find((e) => e.id === id);
  const pkg = EXPERIENCE_PACKAGES.find((p) => p.experienceId === id);

  if (!exp || !pkg) {
    return (
      <View style={[ss.container, { backgroundColor: colors.background }]}>
        <TouchableOpacity style={[ss.backBtn, { top: insets.top + 12 }]} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={[{ color: colors.foreground, textAlign: "center", marginTop: 200 }]}>
          Experience not found.
        </Text>
      </View>
    );
  }

  const grad = CATEGORY_GRADIENT[exp.category] ?? ["#4C29B3", "#34659E"];
  const policy = CANCELLATION_POLICY_TEXT[pkg.cancellationPolicy];

  return (
    <View style={[ss.container, { backgroundColor: colors.background }]}>
      {/* ── Hero ── */}
      <View style={ss.hero}>
        {exp.imageAsset && VENUE_IMAGES[exp.imageAsset] ? (
          <Image source={VENUE_IMAGES[exp.imageAsset]} style={ss.heroImg} resizeMode="cover" />
        ) : (
          <LinearGradient colors={grad} style={ss.heroImg} />
        )}
        <LinearGradient colors={["transparent", "rgba(0,0,0,0.75)"]} style={ss.heroOverlay} />

        <TouchableOpacity
          style={[ss.backBtn, { top: (Platform.OS === "ios" ? insets.top : 16) + 8 }]}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Feather name="arrow-left" size={20} color="#fff" />
        </TouchableOpacity>

        <View style={ss.heroBadges}>
          <View style={[ss.catBadge, { backgroundColor: grad[0] + "CC" }]}>
            <Text style={ss.catBadgeText}>{exp.category.toUpperCase()}</Text>
          </View>
          <View style={[ss.availBadge, { backgroundColor: exp.available ? "rgba(36,139,62,0.85)" : "rgba(179,41,34,0.85)" }]}>
            <Text style={ss.availBadgeText}>{exp.available ? "● Bookable" : "● Unavailable"}</Text>
          </View>
        </View>

        <View style={ss.heroBottom}>
          <Text style={ss.heroTitle}>{exp.name}</Text>
          <Text style={ss.heroVenue}>{exp.venue} · {exp.location}</Text>
          <StarRow rating={exp.rating} count={exp.reviews} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[ss.body, { paddingBottom: insets.bottom + 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Facts row */}
        <View style={[ss.factsRow, { backgroundColor: colors.card, borderColor: activeColors().border}]}>
          {([
            { icon: "clock" as const,   label: exp.duration },
            { icon: "map-pin" as const, label: exp.location },
            { icon: "users" as const,   label: `Up to ${pkg.maxCapacity}` },
          ]).map((f) => (
            <View key={f.label} style={ss.factItem}>
              <Feather name={f.icon} size={14} color={colors.primary} />
              <Text style={[ss.factText, { color: colors.foreground }]}>{f.label}</Text>
            </View>
          ))}
        </View>

        {/* Price card */}
        <View style={[ss.priceCard, { backgroundColor: colors.primary + "10", borderColor: activeColors().border}]}>
          <View>
            <Text style={[ss.priceAmt, { color: colors.primary }]}>£{pkg.priceAmount}</Text>
            <Text style={[ss.priceType, { color: colors.mutedForeground }]}>
              {pkg.pricingType === "per_couple" ? "per couple" : "per person"}
            </Text>
          </View>
          <View style={[ss.policyChip, { backgroundColor: policy.color + "15", borderColor: activeColors().border}]}>
            <Feather name="shield" size={12} color={policy.color} />
            <Text style={[ss.policyChipText, { color: policy.color }]}>{policy.label}</Text>
          </View>
        </View>

        {/* Description */}
        <View style={[ss.section, { backgroundColor: colors.card }]}>
          <Text style={[ss.pkgName, { color: colors.foreground }]}>{pkg.name}</Text>
          <Text style={[ss.desc, { color: colors.mutedForeground }]} numberOfLines={showFull ? undefined : 3}>
            {pkg.description}
          </Text>
          <TouchableOpacity onPress={() => setShowFull((v) => !v)}>
            <Text style={[ss.readMore, { color: colors.primary }]}>{showFull ? "Show less" : "Read more"}</Text>
          </TouchableOpacity>
        </View>

        {/* What's included */}
        <View style={[ss.section, { backgroundColor: colors.card }]}>
          <Text style={[ss.sectionTitle, { color: colors.foreground }]}>What's Included</Text>
          {pkg.included.map((item) => <IncludedRow key={item} text={item} yes />)}
          {pkg.notIncluded.length > 0 && (
            <>
              <View style={[ss.divider, { backgroundColor: colors.border }]} />
              <Text style={[ss.notIncludedLabel, { color: colors.mutedForeground }]}>Not Included</Text>
              {pkg.notIncluded.map((item) => <IncludedRow key={item} text={item} yes={false} />)}
            </>
          )}
        </View>

        {/* Availability */}
        <View style={[ss.section, { backgroundColor: colors.card }]}>
          <Text style={[ss.sectionTitle, { color: colors.foreground }]}>Available Dates</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ss.datesRow}>
            {pkg.availableDates.map((d) => (
              <View key={d} style={[ss.dateChip, { backgroundColor: colors.primary + "10", borderColor: activeColors().border}]}>
                <Text style={[ss.dateChipText, { color: colors.primary }]}>{d}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={ss.timesRow}>
            {pkg.availableTimes.map((t) => (
              <View key={t} style={[ss.timeChip, { backgroundColor: colors.muted, borderColor: activeColors().border}]}>
                <Feather name="clock" size={12} color={colors.mutedForeground} />
                <Text style={[ss.timeChipText, { color: colors.foreground }]}>{t}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Cancellation policy */}
        <View style={[ss.section, { backgroundColor: colors.card }]}>
          <Text style={[ss.sectionTitle, { color: colors.foreground }]}>Cancellation Policy</Text>
          <View style={[ss.policyBox, { backgroundColor: policy.color + "10", borderColor: activeColors().border}]}>
            <Feather name="shield" size={18} color={policy.color} />
            <View style={{ flex: 1 }}>
              <Text style={[ss.policyLabel, { color: policy.color }]}>{policy.label}</Text>
              <Text style={[ss.policyDetail, { color: colors.mutedForeground }]}>{policy.detail}</Text>
            </View>
          </View>
        </View>

        {/* Venue rules */}
        <View style={[ss.section, { backgroundColor: colors.card }]}>
          <Text style={[ss.sectionTitle, { color: colors.foreground }]}>Venue Rules</Text>
          {[
            "18+ only — valid ID may be required on arrival",
            "Smart casual dress code applies",
            "Arrive at least 10 minutes before your time slot",
            "DuoDate Community Guidelines apply throughout",
          ].map((rule) => (
            <View key={rule} style={ss.ruleRow}>
              <Feather name="check-circle" size={14} color={colors.primary} />
              <Text style={[ss.ruleText, { color: colors.mutedForeground }]}>{rule}</Text>
            </View>
          ))}
        </View>

        {/* Disclaimer */}
        <View style={[ss.disclaimerBox, { backgroundColor: colors.muted, borderColor: activeColors().border}]}>
          <Text style={[ss.disclaimerTitle, { color: colors.foreground }]}>Booking Disclaimer</Text>
          <Text style={[ss.disclaimerText, { color: colors.mutedForeground }]}>
            DuoDate acts as the booking platform facilitating experiences with partner venues. Venue partners are responsible for delivering the booked experience. Any food, drinks, services or upgrades outside the listed package are payable directly to the venue and are not included in your DuoDate booking unless expressly stated.
          </Text>
        </View>
      </ScrollView>

      {/* Book CTA */}
      {exp.available && (
        <View style={[ss.cta, { paddingBottom: insets.bottom + 12, backgroundColor: colors.background, borderTopColor: "#000000"}]}>
          <View>
            <Text style={[ss.ctaPrice, { color: colors.foreground }]}>£{pkg.priceAmount}</Text>
            <Text style={[ss.ctaPriceType, { color: colors.mutedForeground }]}>
              {pkg.pricingType === "per_couple" ? "per couple" : "per person"}
            </Text>
          </View>
          <TouchableOpacity
            style={[ss.ctaBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push({ pathname: "/experience/book", params: { id } });
            }}
            activeOpacity={0.85}
          >
            <Text style={ss.ctaBtnText}>Book Now</Text>
            <Feather name="arrow-right" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const ss = themed((c) => StyleSheet.create({
  container: { flex: 1 },
  hero: { height: 290, position: "relative" },
  heroImg: { width: "100%", height: "100%" },
  heroOverlay: { ...StyleSheet.absoluteFillObject },
  backBtn: {
    position: "absolute", left: 16, width: 40, height: 40,
    borderRadius: 20, backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center", justifyContent: "center", zIndex: 10,
  },
  heroBadges: { position: "absolute", top: 60, right: 16, gap: 6, alignItems: "flex-end" },
  catBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  catBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: 1 },
  availBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  availBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  heroBottom: { position: "absolute", bottom: 16, left: 16, right: 16, gap: 4 },
  heroTitle: { fontSize: 24, fontFamily: "Inter_600SemiBold", color: "#fff", letterSpacing: -0.5 },
  heroVenue: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  starRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
  starText: { fontSize: 12, fontFamily: "Inter_400Regular", marginLeft: 4 },
  body: { gap: 12, paddingTop: 16, paddingHorizontal: 16 },
  factsRow: {
    flexDirection: "row", borderRadius: 14, borderWidth: 1, borderColor: c.border,
    paddingVertical: 14, paddingHorizontal: 12, justifyContent: "space-around",
  },
  factItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  factText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  priceCard: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    borderRadius: 16, borderWidth: 1, borderColor: c.border, paddingHorizontal: 18, paddingVertical: 14,
  },
  priceAmt: { fontSize: 32, fontFamily: "Inter_600SemiBold", letterSpacing: -0.5 },
  priceType: { fontSize: 13, fontFamily: "Inter_400Regular" },
  policyChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1,
  },
  policyChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  section: { borderRadius: 16, padding: 16, gap: 10 },
  pkgName: { fontSize: 18, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  desc: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  readMore: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  divider: { height: 1, marginVertical: 2 },
  notIncludedLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  includedRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  includedDot: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  includedText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },
  datesRow: { gap: 8, paddingVertical: 4 },
  dateChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: c.border},
  dateChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  timesRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  timeChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1, borderColor: c.border},
  timeChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  policyBox: { flexDirection: "row", alignItems: "flex-start", gap: 12, borderRadius: 12, borderWidth: 1, padding: 14 },
  policyLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  policyDetail: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2, lineHeight: 18 },
  ruleRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  ruleText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 20 },
  disclaimerBox: { borderRadius: 14, borderWidth: 1, borderColor: c.border, padding: 14, gap: 6 },
  disclaimerTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  disclaimerText: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  cta: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth,
  },
  ctaPrice: { fontSize: 26, fontFamily: "Inter_600SemiBold", letterSpacing: -0.5 },
  ctaPriceType: { fontSize: 12, fontFamily: "Inter_400Regular" },
  ctaBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14,
  },
  ctaBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));
