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
  { icon: "eye", title: "See who likes you", sub: "Instantly reveal every duo who liked your profile" },
  { icon: "eye", title: "See who viewed you", sub: "Reveal every duo who's been checking out your profile" },
  { icon: "trending-up", title: "Boost your profile", sub: "Jump to the front of Discover for 30 minutes" },
  { icon: "zap", title: "Unlimited vibes", sub: "Send as many vibes as you like — free gets 1 a day" },
  { icon: "message-circle", title: "Message any duo", sub: "Start a chat without waiting to match first" },
  { icon: "rotate-ccw", title: "Rewind your swipes", sub: "Changed your mind? Undo your last swipe" },
  { icon: "sliders", title: "Advanced filters", sub: "Filter Discover by distance, age, interests and vibe" },
  { icon: "users", title: "Unlimited circles", sub: "Create & join as many circles as you like — free gets 3" },
  { icon: "heart", title: "Unlimited likes & swipes", sub: "Never run out of couples to connect with" },
  { icon: "eye-off", title: "Pause matching", sub: "Take a break — stay hidden from Discover" },
];

const COMPARE = [
  { feature: "Daily swipes", free: "25 / day", premium: "Unlimited" },
  { feature: "Daily likes", free: "10 / day", premium: "Unlimited" },
  { feature: "Daily vibes", free: "1 / day", premium: "Unlimited" },
  { feature: "See who likes you", free: "1 / day", premium: "Unlimited" },
  { feature: "See who viewed you", free: false, premium: true },
  { feature: "Profile boost", free: false, premium: true },
  { feature: "Circles", free: "Up to 3", premium: "Unlimited" },
  { feature: "Daily stories", free: "3 / day", premium: "Unlimited" },
  { feature: "Weekly posts", free: "5 / week", premium: "Unlimited" },
  { feature: "Profile photos", free: "Up to 10", premium: "Unlimited" },
  { feature: "Message a duo without matching", free: false, premium: true },
  { feature: "Rewind last swipe", free: false, premium: true },
  { feature: "Advanced Discover filters", free: false, premium: true },
  { feature: "Pause matching", free: false, premium: true },
  { feature: "Premium badge", free: false, premium: true },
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
            <Feather name="star" size={26} color="#4C29B3" />
          </View>
          <Text style={s.heroTitle}>Unlock everything</Text>
          <Text style={s.heroSub}>Go further, match faster, and get the most out of every connection.</Text>
        </View>

        {/* Features */}
        <View style={s.features}>
          {FEATURES.map((f) => (
            <View key={f.title} style={s.featureRow}>
              <View style={s.featureIcon}>
                <Feather name={f.icon as any} size={16} color="#4C29B3" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.featureTitle}>{f.title}</Text>
                <Text style={s.featureSub}>{f.sub}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Standard vs Premium comparison */}
        <Text style={s.plansLabel}>Standard vs Premium</Text>
        <View style={s.compare}>
          <View style={s.compareHead}>
            <View style={{ flex: 1 }} />
            <View style={s.compareCol}>
              <Text style={s.compareColFree}>Standard</Text>
            </View>
            <View style={s.compareCol}>
              <View style={s.comparePremiumPill}>
                <Feather name="star" size={10} color="#4C29B3" />
                <Text style={s.comparePremiumText}>Premium</Text>
              </View>
            </View>
          </View>
          {COMPARE.map((row, i) => (
            <View key={row.feature} style={[s.compareRow, i > 0 && s.compareRowBorder]}>
              <Text style={s.compareFeature}>{row.feature}</Text>
              <View style={s.compareCol}>
                {typeof row.free === "boolean" ? (
                  row.free ? (
                    <Feather name="check" size={16} color="rgba(0,0,0,0.4)" />
                  ) : (
                    <Feather name="x" size={16} color="rgba(0,0,0,0.25)" />
                  )
                ) : (
                  <Text style={s.compareFreeVal}>{row.free}</Text>
                )}
              </View>
              <View style={s.compareCol}>
                {typeof row.premium === "boolean" ? (
                  row.premium ? (
                    <Feather name="check" size={16} color="#4C29B3" />
                  ) : (
                    <Feather name="x" size={16} color="rgba(0,0,0,0.25)" />
                  )
                ) : (
                  <Text style={s.comparePremiumVal}>{row.premium}</Text>
                )}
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
                style={[s.plan, { borderColor: "#000000", backgroundColor: sel ? "rgba(76,41,179,0.04)" : "#FFFFFF" }]}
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
                <View style={[s.radio, sel && { borderColor: "#000000"}]}>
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
  hero: { borderRadius: 20, padding: 22, alignItems: "center", gap: 8, backgroundColor: "#FF8C1F", borderWidth: 1, borderColor: "#000000"},
  heroBadge: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", marginBottom: 4, backgroundColor: "rgba(255,255,255,0.35)" },
  heroTitle: { fontSize: 22, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.5 },
  heroSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)", textAlign: "center", lineHeight: 20 },
  features: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 8, borderWidth: 1, borderColor: "#000000"},
  featureRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10 },
  featureIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(76,41,179,0.1)", alignItems: "center", justifyContent: "center" },
  featureTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#000000" },
  featureSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)", marginTop: 1 },
  plansLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "rgba(0,0,0,0.56)", textTransform: "uppercase", letterSpacing: 0.5, marginLeft: 4, marginTop: 4 },
  compare: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 14, borderWidth: 1, borderColor: "#000000" },
  compareHead: { flexDirection: "row", alignItems: "center", paddingBottom: 10 },
  compareCol: { width: 80, alignItems: "center" },
  compareColFree: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(0,0,0,0.56)" },
  comparePremiumPill: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(76,41,179,0.08)", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  comparePremiumText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },
  compareRow: { flexDirection: "row", alignItems: "center", paddingVertical: 11 },
  compareRowBorder: { borderTopWidth: 1, borderTopColor: "rgba(0,0,0,0.08)" },
  compareFeature: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#000000" },
  compareFreeVal: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", textAlign: "center" },
  comparePremiumVal: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#4C29B3", textAlign: "center" },
  plans: { gap: 12 },
  plan: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, borderRadius: 16, borderWidth: 1 },
  planTag: { position: "absolute", top: -10, left: 16, backgroundColor: "#4C29B3", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  planTagText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: 0.5 },
  planLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000000" },
  planNote: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)", marginTop: 2 },
  planPrice: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.3 },
  planPer: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)" },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: "#000000", alignItems: "center", justifyContent: "center", marginLeft: 4 },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#4C29B3" },
  cta: { borderRadius: 14, overflow: "hidden", marginTop: 4 },
  ctaBtn: { alignItems: "center", paddingVertical: 14, backgroundColor: "#4C29B3", borderRadius: 14 },
  ctaText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  note: { textAlign: "center", fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.4)" },
});
