import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

type PlanValue = boolean | string;

const COMPARISON: { feature: string; free: PlanValue; premium: PlanValue }[] = [
  { feature: "Message a duo without matching", free: false, premium: true },
  { feature: "See who viewed or followed you", free: false, premium: true },
  { feature: "Daily vibes", free: "1 / day", premium: "Unlimited" },
  { feature: "Circles", free: "Up to 3", premium: "Unlimited" },
  { feature: "Daily stories", free: "3 / day", premium: "Unlimited" },
  { feature: "Weekly posts", free: "5 / week", premium: "Unlimited" },
  { feature: "Profile photos", free: "Up to 10", premium: "Unlimited" },
  { feature: "Matching likes & swipes", free: "Daily limits", premium: "Unlimited" },
  { feature: "Boost, rewind & advanced Discover filters", free: false, premium: true },
  { feature: "Pause matching", free: false, premium: true },
];

function PlanValueCell({ value, premium }: { value: PlanValue; premium?: boolean }) {
  const c = useColors();
  if (typeof value === "boolean") {
    return (
      <Feather
        name={value ? "check" : "minus"}
        size={17}
        color={value ? (premium ? "#fff" : c.primary) : c.mutedForeground}
      />
    );
  }
  return (
    <Text style={[s.value, { color: premium ? "#fff" : c.text }]} numberOfLines={1}>
      {value}
    </Text>
  );
}

export default function PlansScreen() {
  const c = useColors();
  const router = useRouter();
  const { isPremium } = useApp();

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <PageHeader title="Plans & Premium" subtitle="See exactly what each plan includes" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={[s.statusCard, { backgroundColor: isPremium ? c.primary : c.card, borderColor: isPremium ? c.primary : c.border }]}>
          <View style={[s.statusIcon, { backgroundColor: isPremium ? "rgba(255,255,255,0.18)" : c.primary + "18" }]}>
            <Feather name={isPremium ? "star" : "heart"} size={18} color={isPremium ? "#fff" : c.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.statusTitle, { color: isPremium ? "#fff" : c.text }]}>
              {isPremium ? "You have DuoDate Premium" : "You are on the Free plan"}
            </Text>
            <Text style={[s.statusSub, { color: isPremium ? "rgba(255,255,255,0.8)" : c.mutedForeground }]}>
              {isPremium ? "All Premium features are currently unlocked." : "Use the essentials, or upgrade whenever you want more."}
            </Text>
          </View>
        </View>

        <View style={[s.table, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[s.headerRow, { borderBottomColor: c.border }]}>
            <Text style={[s.featureHeader, { color: c.mutedForeground }]}>FEATURE</Text>
            <Text style={[s.planHeader, { color: c.mutedForeground }]}>FREE</Text>
            <View style={[s.premiumHeader, { backgroundColor: c.primary }]}>
              <Feather name="star" size={11} color="#fff" />
              <Text style={s.premiumHeaderText}>PREMIUM</Text>
            </View>
          </View>
          {COMPARISON.map((item, index) => (
            <View key={item.feature} style={[s.featureRow, index < COMPARISON.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.border }]}>
              <Text style={[s.feature, { color: c.text }]}>{item.feature}</Text>
              <View style={s.cell}><PlanValueCell value={item.free} /></View>
              <View style={[s.cell, s.premiumCell, { backgroundColor: c.primary }]}>
                <PlanValueCell value={item.premium} premium />
              </View>
            </View>
          ))}
        </View>

        {!isPremium && (
          <TouchableOpacity
            style={[s.cta, { backgroundColor: c.primary }]}
            activeOpacity={0.85}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push("/premium");
            }}
          >
            <Text style={s.ctaText}>Explore Premium</Text>
            <Feather name="arrow-right" size={17} color="#fff" />
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 56, gap: 14 },
  statusCard: { flexDirection: "row", gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, alignItems: "center" },
  statusIcon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  statusTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  statusSub: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18, marginTop: 2 },
  table: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  headerRow: { flexDirection: "row", alignItems: "center", minHeight: 48, borderBottomWidth: 1 },
  featureHeader: { flex: 1, paddingHorizontal: 14, fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.7 },
  planHeader: { width: 72, textAlign: "center", fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.7 },
  premiumHeader: { width: 92, minHeight: 48, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 4 },
  premiumHeaderText: { color: "#fff", fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 },
  featureRow: { flexDirection: "row", alignItems: "stretch", minHeight: 52 },
  feature: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 17 },
  cell: { width: 72, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  premiumCell: { width: 92 },
  value: { fontSize: 11, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  cta: { minHeight: 52, borderRadius: 14, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  ctaText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});