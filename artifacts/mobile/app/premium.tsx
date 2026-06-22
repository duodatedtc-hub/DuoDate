import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import PageHeader from "@/components/PageHeader";
import { notify } from "@/utils/dialog";

const FEATURES = [
  { icon: "heart", title: "Unlimited likes", sub: "Never run out of couples to connect with" },
  { icon: "eye", title: "See who liked you", sub: "Skip the wait and match instantly" },
  { icon: "zap", title: "Priority matching", sub: "Be shown first to compatible couples" },
  { icon: "users", title: "Unlimited Circles", sub: "Organise as many connections as you like" },
  { icon: "star", title: "Early experience access", sub: "Book new South London venues first" },
  { icon: "shield", title: "Premium safety tools", sub: "Advanced controls and verified badge" },
];

const PLANS = [
  { id: "annual", label: "Annual", price: "£149.99", per: "/year", note: "Best value · £12.50/mo", highlight: true },
  { id: "monthly", label: "Monthly", price: "£24.99", per: "/month", note: "Cancel anytime", highlight: false },
];

export default function PremiumScreen() {
  const [plan, setPlan] = useState("annual");

  function handleJoin() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    notify(
      "You're on the list!",
      "DuoDate Premium is launching soon. We'll let you know the moment it's ready — you'll be first in line.",
    );
  }

  return (
    <View style={s.container}>
      <PageHeader title="DuoDate Premium" subtitle="The full experience" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.hero}>
          <View style={s.heroBadge}>
            <Feather name="star" size={26} color="#6C3BFF" />
          </View>
          <Text style={s.heroTitle}>Unlock everything</Text>
          <Text style={s.heroSub}>Go further, match faster, and get the most out of every connection.</Text>
        </View>

        {/* Features */}
        <View style={s.features}>
          {FEATURES.map((f) => (
            <View key={f.title} style={s.featureRow}>
              <View style={s.featureIcon}>
                <Feather name={f.icon as any} size={16} color="#6C3BFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.featureTitle}>{f.title}</Text>
                <Text style={s.featureSub}>{f.sub}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Plans */}
        <Text style={s.plansLabel}>Choose your plan</Text>
        <View style={s.plans}>
          {PLANS.map((p) => {
            const sel = plan === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                style={[s.plan, { borderColor: sel ? "rgba(108,59,255,0.45)" : "rgba(108,59,255,0.18)", backgroundColor: sel ? "rgba(108,59,255,0.04)" : "#FFFFFF" }]}
                onPress={() => { Haptics.selectionAsync(); setPlan(p.id); }}
                activeOpacity={0.85}
              >
                {p.highlight && (
                  <View style={s.planTag}><Text style={s.planTagText}>POPULAR</Text></View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={s.planLabel}>{p.label}</Text>
                  <Text style={s.planNote}>{p.note}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={s.planPrice}>{p.price}</Text>
                  <Text style={s.planPer}>{p.per}</Text>
                </View>
                <View style={[s.radio, sel && { borderColor: "#6C3BFF" }]}>
                  {sel && <View style={s.radioDot} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={s.cta} onPress={handleJoin} activeOpacity={0.9}>
          <View style={s.ctaBtn}>
            <Text style={s.ctaText}>Join the Waitlist</Text>
          </View>
        </TouchableOpacity>
        <Text style={s.note}>Premium is launching soon · No charge today · Cancel anytime</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  content: { padding: 20, paddingBottom: 60, gap: 20 },
  hero: { borderRadius: 20, padding: 22, alignItems: "center", gap: 8, backgroundColor: "#EFE9FB", borderWidth: 1, borderColor: "rgba(108,59,255,0.18)" },
  heroBadge: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", marginBottom: 4, backgroundColor: "rgba(108,59,255,0.1)" },
  heroTitle: { fontSize: 22, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.5 },
  heroSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", textAlign: "center", lineHeight: 20 },
  features: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 8, borderWidth: 1, borderColor: "rgba(108,59,255,0.18)" },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10 },
  featureIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(108,59,255,0.1)", alignItems: "center", justifyContent: "center" },
  featureTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#15101F" },
  featureSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", marginTop: 1 },
  plansLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "rgba(21,16,31,0.56)", textTransform: "uppercase", letterSpacing: 0.5, marginLeft: 4, marginTop: 4 },
  plans: { gap: 12 },
  plan: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, borderRadius: 16, borderWidth: 1 },
  planTag: { position: "absolute", top: -10, left: 16, backgroundColor: "#6C3BFF", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  planTagText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: 0.5 },
  planLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#15101F" },
  planNote: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", marginTop: 2 },
  planPrice: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  planPer: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)" },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: "rgba(0,0,0,0.2)", alignItems: "center", justifyContent: "center", marginLeft: 4 },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#6C3BFF" },
  cta: { borderRadius: 14, overflow: "hidden", marginTop: 4 },
  ctaBtn: { alignItems: "center", paddingVertical: 14, backgroundColor: "#6C3BFF", borderRadius: 14 },
  ctaText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  note: { textAlign: "center", fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.4)" },
});
