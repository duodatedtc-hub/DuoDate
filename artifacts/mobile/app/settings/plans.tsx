import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

type PlanValue = boolean | string;

const STANDARD_COMPARISON: { feature: string; free: PlanValue; premium: PlanValue }[] = [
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

const BUSINESS_COMPARISON: { feature: string; free: PlanValue; premium: PlanValue }[] = [
  { feature: "Business Hub access", free: true, premium: true },
  { feature: "View & chat", free: true, premium: true },
  { feature: "Connections & matching", free: true, premium: true },
  { feature: "Express collab interest", free: true, premium: true },
  { feature: "Analytics & Community", free: true, premium: true },
  { feature: "Publish to Business Feed", free: false, premium: true },
  { feature: "Create collab listings", free: false, premium: true },
  { feature: "Create exclusive deals", free: false, premium: true },
];

function PlanValueCell({ value, premium }: { value: PlanValue; premium?: boolean }) {
  const c = useColors();
  if (typeof value === "boolean") {
    return (
      <Feather
        name={value ? "check" : "minus"}
        size={17}
        color={value ? (premium ? c.primary : c.text) : c.mutedForeground}
      />
    );
  }
  return (
    <Text style={[s.value, { color: premium ? c.primary : c.text }]} numberOfLines={1}>
      {value}
    </Text>
  );
}

function ComparisonTable({ data }: { data: typeof STANDARD_COMPARISON }) {
  const c = useColors();
  return (
    <View style={[s.table, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={[s.headerRow, { borderBottomColor: c.border }]}>
        <Text style={[s.featureHeader, { color: c.mutedForeground }]}>FEATURE</Text>
        <Text style={[s.planHeader, { color: c.mutedForeground }]}>FREE</Text>
        <View style={[s.premiumHeader, { backgroundColor: c.primary + "10" }]}>
          <Feather name="star" size={11} color={c.primary} />
          <Text style={[s.premiumHeaderText, { color: c.primary }]}>PREMIUM</Text>
        </View>
      </View>
      {data.map((item, index) => (
        <View key={item.feature} style={[s.featureRow, index < data.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.border }]}>
          <Text style={[s.feature, { color: c.text }]}>{item.feature}</Text>
          <View style={s.cell}><PlanValueCell value={item.free} /></View>
          <View style={[s.cell, s.premiumCell, { backgroundColor: c.primary + "05" }]}>
            <PlanValueCell value={item.premium} premium />
          </View>
        </View>
      ))}
    </View>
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

        <View style={[s.statusCard, { backgroundColor: c.card, borderColor: isPremium ? c.primary + "70" : c.border }]}>
          <View style={[s.statusIcon, { backgroundColor: isPremium ? c.primary + "15" : c.text + "08" }]}>
            <Feather name={isPremium ? "star" : "heart"} size={18} color={isPremium ? c.primary : c.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.statusTitle, { color: c.text }]}>
              {isPremium ? "You have DuoDate Premium" : "You are on the Free plan"}
            </Text>
            <Text style={[s.statusSub, { color: c.mutedForeground }]}>
              {isPremium ? "All Premium features are currently unlocked." : "Use the essentials, or upgrade whenever you want more."}
            </Text>
          </View>
        </View>

        <View style={s.section}>
          <Text style={[s.sectionTitle, { color: c.text }]}>Standard Accounts</Text>
          <ComparisonTable data={STANDARD_COMPARISON} />
        </View>

        <View style={s.section}>
          <Text style={[s.sectionTitle, { color: c.text }]}>Business Accounts</Text>
          <ComparisonTable data={BUSINESS_COMPARISON} />
          <View style={[s.infoBox, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={[s.infoBoxIcon, { backgroundColor: "rgba(74, 144, 226, 0.12)" }]}>
              <Feather name="shield" size={18} color="#4A90E2" />
            </View>
            <Text style={[s.infoBoxText, { color: c.mutedForeground }]}>
              <Text style={{ color: c.text, fontFamily: "Inter_600SemiBold" }}>Verification is separate. </Text>
              Business verification is based on authentic identity details and is entirely separate from Premium.
            </Text>
          </View>
        </View>

        <View style={s.section}>
          <Text style={[s.sectionTitle, { color: c.text }]}>Creator Accounts</Text>
          <View style={[s.infoBox, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={[s.infoBoxIcon, { backgroundColor: c.primary + "12" }]}>
              <Feather name="pen-tool" size={18} color={c.primary} />
            </View>
            <Text style={[s.infoBoxText, { color: c.mutedForeground }]}>
              <Text style={{ color: c.text, fontFamily: "Inter_600SemiBold" }}>Free for creators. </Text>
              Creator badges, content tools, posting, and analytics are free. Normal Premium perks still apply account-wide if the account subscribes.
            </Text>
          </View>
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
  content: { padding: 20, paddingBottom: 56, gap: 24 },

  statusCard: { flexDirection: "row", gap: 14, padding: 18, borderRadius: 20, borderWidth: 1, alignItems: "center" },
  statusIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  statusTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  statusSub: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginTop: 2 },

  section: { gap: 14 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3, marginLeft: 4 },

  table: { borderRadius: 20, borderWidth: 1, overflow: "hidden" },
  headerRow: { flexDirection: "row", alignItems: "center", minHeight: 48, borderBottomWidth: 1 },
  featureHeader: { flex: 1, paddingHorizontal: 16, fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.7 },
  planHeader: { width: 76, textAlign: "center", fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.7 },
  premiumHeader: { width: 96, minHeight: 48, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 4 },
  premiumHeaderText: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 },

  featureRow: { flexDirection: "row", alignItems: "stretch", minHeight: 52 },
  feature: { flex: 1, paddingHorizontal: 16, paddingVertical: 14, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  cell: { width: 76, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  premiumCell: { width: 96 },
  value: { fontSize: 12, fontFamily: "Inter_600SemiBold", textAlign: "center" },

  infoBox: { flexDirection: "row", padding: 16, borderRadius: 20, borderWidth: 1, gap: 14, alignItems: "center" },
  infoBoxIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  infoBoxText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },

  cta: { minHeight: 52, borderRadius: 14, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, marginTop: 8 },
  ctaText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
