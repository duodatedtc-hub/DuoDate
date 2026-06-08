import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import PageHeader from "@/components/PageHeader";

const FEATURES = [
  { icon: "heart", title: "Unlimited likes", sub: "Never run out of couples to connect with" },
  { icon: "eye", title: "See who liked you", sub: "Skip the wait and match instantly" },
  { icon: "zap", title: "Priority matching", sub: "Be shown first to compatible couples" },
  { icon: "users", title: "Unlimited Circles", sub: "Organise as many connections as you like" },
  { icon: "star", title: "Early experience access", sub: "Book new South London venues first" },
  { icon: "shield", title: "Premium safety tools", sub: "Advanced controls and verified badge" },
];

const PLANS = [
  { id: "annual", label: "Annual", price: "£59.99", per: "/year", note: "Best value · £5/mo", highlight: true },
  { id: "monthly", label: "Monthly", price: "£9.99", per: "/month", note: "Cancel anytime", highlight: false },
];

export default function PremiumScreen() {
  const [plan, setPlan] = useState("annual");

  function handleJoin() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      "You're on the list! ✦",
      "DuoDate Premium is launching soon. We'll let you know the moment it's ready — you'll be first in line.",
      [{ text: "Great" }]
    );
  }

  return (
    <View style={s.container}>
      <PageHeader title="DuoDate Premium" subtitle="The full experience" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <LinearGradient
          colors={["#3A1B82", "#1E3A80"]}
          style={s.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <LinearGradient colors={["#FFD700", "#FFA500"]} style={s.heroBadge} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Text style={{ fontSize: 26 }}>✦</Text>
          </LinearGradient>
          <Text style={s.heroTitle}>Unlock everything</Text>
          <Text style={s.heroSub}>Go further, match faster, and get the most out of every connection.</Text>
        </LinearGradient>

        {/* Features */}
        <View style={s.features}>
          {FEATURES.map((f) => (
            <View key={f.title} style={s.featureRow}>
              <View style={s.featureIcon}>
                <Feather name={f.icon as any} size={16} color="#FFD700" />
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
                style={[s.plan, { borderColor: sel ? "#FFD700" : "rgba(255,255,255,0.12)", backgroundColor: sel ? "rgba(255,215,0,0.1)" : "rgba(255,255,255,0.03)" }]}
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
                <View style={[s.radio, sel && { borderColor: "#FFD700" }]}>
                  {sel && <View style={s.radioDot} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={s.cta} onPress={handleJoin} activeOpacity={0.9}>
          <LinearGradient colors={["#FFD700", "#FF8C42"]} style={s.ctaGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Text style={s.ctaText}>Join the Waitlist ✦</Text>
          </LinearGradient>
        </TouchableOpacity>
        <Text style={s.note}>Premium is launching soon · No charge today · Cancel anytime</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0D0020" },
  content: { padding: 16, paddingBottom: 60, gap: 16 },
  hero: { borderRadius: 20, padding: 22, alignItems: "center", gap: 8 },
  heroBadge: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  heroTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#fff" },
  heroSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)", textAlign: "center", lineHeight: 20 },
  features: { backgroundColor: "#140830", borderRadius: 18, padding: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10 },
  featureIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,215,0,0.15)", alignItems: "center", justifyContent: "center" },
  featureTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },
  featureSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)", marginTop: 1 },
  plansLabel: { fontSize: 13, fontFamily: "Inter_700Bold", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: 0.5, marginLeft: 4 },
  plans: { gap: 10 },
  plan: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 16, borderWidth: 1.5 },
  planTag: { position: "absolute", top: -8, left: 16, backgroundColor: "#FFD700", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  planTagText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#1C0845", letterSpacing: 0.5 },
  planLabel: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  planNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)", marginTop: 2 },
  planPrice: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#fff" },
  planPer: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)" },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: "#FFD700" },
  cta: { borderRadius: 16, overflow: "hidden", marginTop: 4 },
  ctaGrad: { alignItems: "center", paddingVertical: 16 },
  ctaText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#1C0845" },
  note: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.35)" },
});
