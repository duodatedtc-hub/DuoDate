import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import type { PurchasesPackage } from "react-native-purchases";
import PageHeader from "@/components/PageHeader";
import { notify } from "@/utils/dialog";
import { useApp } from "@/context/AppContext";
import { useSubscription } from "@/lib/revenuecat";

// `swipe: true` marks features that only pay off while matching is ON (they live
// in the Discover swipe deck). When a user has matching switched off we push
// these below the matching-independent perks so the paywall stays relevant.
const FEATURES = [
  { icon: "message-circle", title: "Message any duo", sub: "Start a chat without waiting to match first" },
  { icon: "eye", title: "See who viewed you", sub: "Reveal every duo who's been checking out your profile" },
  { icon: "user-check", title: "See who follows you", sub: "Reveal every duo following your profile" },
  { icon: "zap", title: "Unlimited vibes", sub: "Send as many vibes as you like — free gets 1 a day" },
  { icon: "users", title: "Unlimited circles", sub: "Create & join as many circles as you like — free gets 3" },
  { icon: "image", title: "Unlimited posts & photos", sub: "Share your story with no weekly or gallery limits" },
  { icon: "eye", title: "See who likes you", sub: "Instantly reveal every duo who liked your profile", swipe: true },
  { icon: "trending-up", title: "Boost your profile", sub: "Jump to the front of Discover for 30 minutes", swipe: true },
  { icon: "rotate-ccw", title: "Rewind your swipes", sub: "Changed your mind? Undo your last swipe", swipe: true },
  { icon: "sliders", title: "Advanced filters", sub: "Filter Discover by distance, age, interests and vibe", swipe: true },
  { icon: "heart", title: "Unlimited likes & swipes", sub: "Never run out of couples to connect with", swipe: true },
  { icon: "eye-off", title: "Pause matching", sub: "Take a break — stay hidden from Discover" },
];

const COMPARE = [
  { feature: "Message a duo without matching", free: false, premium: true },
  { feature: "See who viewed you", free: false, premium: true },
  { feature: "See who follows you", free: false, premium: true },
  { feature: "Daily vibes", free: "1 / day", premium: "Unlimited" },
  { feature: "Circles", free: "Up to 3", premium: "Unlimited" },
  { feature: "Daily stories", free: "3 / day", premium: "Unlimited" },
  { feature: "Weekly posts", free: "5 / week", premium: "Unlimited" },
  { feature: "Profile photos", free: "Up to 10", premium: "Unlimited" },
  { feature: "Premium badge", free: false, premium: true },
  { feature: "Pause matching", free: false, premium: true },
  { feature: "Daily swipes", free: "25 / day", premium: "Unlimited", swipe: true },
  { feature: "Daily likes", free: "10 / day", premium: "Unlimited", swipe: true },
  { feature: "See who likes you", free: "1 / day", premium: "Unlimited", swipe: true },
  { feature: "Profile boost", free: false, premium: true, swipe: true },
  { feature: "Rewind last swipe", free: false, premium: true, swipe: true },
  { feature: "Advanced Discover filters", free: false, premium: true, swipe: true },
];

export default function PremiumScreen() {
  const { matchingEnabled, isPremium, upgradeToPremium } = useApp();
  const {
    offerings,
    purchase,
    restore,
    isPurchasing,
    isRestoring,
    isLoading: subLoading,
  } = useSubscription();
  const matchOff = !matchingEnabled;

  // Real plans come from the RevenueCat offering — never hardcode prices.
  const packages: PurchasesPackage[] = offerings?.current?.availablePackages ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected =
    packages.find((p) => p.identifier === selectedId) ?? packages[0] ?? null;
  const [confirmVisible, setConfirmVisible] = useState(false);

  function planLabel(pkg: PurchasesPackage): { label: string; per: string; note: string } {
    switch (pkg.packageType) {
      case "ANNUAL":
        return { label: "Annual", per: "/year", note: "Best value" };
      case "MONTHLY":
        return { label: "Monthly", per: "/month", note: "Cancel anytime" };
      case "WEEKLY":
        return { label: "Weekly", per: "/week", note: "Cancel anytime" };
      default:
        return { label: pkg.product.title || pkg.identifier, per: "", note: "Cancel anytime" };
    }
  }

  async function completePurchase() {
    if (!selected) return;
    setConfirmVisible(false);
    try {
      await purchase(selected);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Wait for the server to verify the entitlement before promising access.
      const premiumActive = await upgradeToPremium();
      if (premiumActive) {
        notify("Welcome to Premium!", "Your subscription is active — everything is unlocked.");
      } else {
        notify(
          "Purchase complete",
          "We're confirming your subscription now. Premium will unlock as soon as it is verified.",
        );
      }
    } catch (err: any) {
      if (!err?.userCancelled) {
        notify("Purchase failed", "Something went wrong — you haven't been charged. Please try again.");
      }
    }
  }

  async function handleRestore() {
    try {
      await restore();
      const premiumActive = await upgradeToPremium();
      notify(
        premiumActive ? "Purchases restored" : "Restore complete",
        premiumActive
          ? "Your active subscription is verified and Premium is unlocked."
          : "We're confirming any active subscription now. Premium will unlock as soon as it is verified.",
      );
    } catch {
      notify("Restore failed", "We couldn't restore your purchases. Please try again.");
    }
  }

  // When matching is off, lead with the perks that still work and push the
  // swipe-only ones to the bottom (stable order within each group).
  const features = matchOff
    ? [...FEATURES.filter((f) => !f.swipe), ...FEATURES.filter((f) => f.swipe)]
    : FEATURES;
  const compare = matchOff
    ? [...COMPARE.filter((r) => !r.swipe), ...COMPARE.filter((r) => r.swipe)]
    : COMPARE;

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
          <Text style={s.heroSub}>
            {matchOff
              ? "No swiping? No problem. Premium unlocks a whole social side of DuoDate."
              : "Go further, match faster, and get the most out of every connection."}
          </Text>
        </View>

        {/* Matching-off context banner */}
        {matchOff && (
          <View style={s.matchBanner}>
            <View style={s.matchBannerIcon}>
              <Feather name="eye-off" size={15} color="#4C29B3" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.matchBannerTitle}>Matching is off — and that's fine</Text>
              <Text style={s.matchBannerSub}>
                Premium still lets you message any duo, see who viewed you, and go unlimited on vibes, circles & posts.
              </Text>
            </View>
          </View>
        )}

        {/* Features */}
        <View style={s.features}>
          {features.map((f) => (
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
          {compare.map((row, i) => (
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
        {isPremium ? (
          <View style={s.activeCard}>
            <Feather name="check-circle" size={18} color="#248B3E" />
            <Text style={s.activeText}>You're a Premium member — everything above is unlocked.</Text>
          </View>
        ) : subLoading ? (
          <ActivityIndicator color="#4C29B3" style={{ marginTop: 8 }} />
        ) : packages.length === 0 ? (
          <Text style={s.note}>Plans aren't available right now. Please try again later.</Text>
        ) : (
          <>
            <View style={s.plans}>
              {packages.map((pkg) => {
                const sel = selected?.identifier === pkg.identifier;
                const meta = planLabel(pkg);
                return (
                  <TouchableOpacity
                    key={pkg.identifier}
                    style={[s.plan, { borderColor: activeColors().border, backgroundColor: sel ? "rgba(76,41,179,0.04)" : "#FFFFFF" }]}
                    onPress={() => { Haptics.selectionAsync(); setSelectedId(pkg.identifier); }}
                    activeOpacity={0.85}
                  >
                    {pkg.packageType === "ANNUAL" && (
                      <View style={s.planTag}><Text style={s.planTagText}>POPULAR</Text></View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={s.planLabel}>{meta.label}</Text>
                      <Text style={s.planNote}>{meta.note}</Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={s.planPrice}>{pkg.product.priceString}</Text>
                      <Text style={s.planPer}>{meta.per}</Text>
                    </View>
                    <View style={[s.radio, sel && { borderColor: activeColors().border}]}>
                      {sel && <View style={s.radioDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={s.cta}
              onPress={() => {
                if (!selected || isPurchasing) return;
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setConfirmVisible(true);
              }}
              activeOpacity={0.9}
              disabled={!selected || isPurchasing}
            >
              <View style={s.ctaBtn}>
                {isPurchasing ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.ctaText}>
                    {selected ? `Subscribe · ${selected.product.priceString}` : "Subscribe"}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleRestore} disabled={isRestoring} activeOpacity={0.7}>
              <Text style={s.restore}>{isRestoring ? "Restoring…" : "Restore purchases"}</Text>
            </TouchableOpacity>
            <Text style={s.note}>Billed through your app store · Cancel anytime</Text>
          </>
        )}
      </ScrollView>

      {/* Purchase confirmation — required so test-store purchases are never
          triggered silently; also a sane double-check on real stores. */}
      <Modal visible={confirmVisible} transparent animationType="fade" onRequestClose={() => setConfirmVisible(false)}>
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>Confirm subscription</Text>
            <Text style={s.modalBody}>
              {selected
                ? `Subscribe to DuoDate Premium (${planLabel(selected).label}) for ${selected.product.priceString}${planLabel(selected).per}?`
                : ""}
            </Text>
            <View style={s.modalRow}>
              <TouchableOpacity style={s.modalCancel} onPress={() => setConfirmVisible(false)} activeOpacity={0.8}>
                <Text style={s.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.modalConfirm} onPress={completePurchase} activeOpacity={0.8}>
                <Text style={s.modalConfirmText}>Subscribe</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  content: { padding: 20, paddingBottom: 60, gap: 20 },
  hero: { borderRadius: 20, padding: 22, alignItems: "center", gap: 8, backgroundColor: "#FF8C1F", borderWidth: 1, borderColor: c.border},
  heroBadge: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", marginBottom: 4, backgroundColor: "rgba(255,255,255,0.35)" },
  heroTitle: { fontSize: 22, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.5 },
  heroSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", lineHeight: 20 },
  matchBanner: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(76,41,179,0.06)", borderRadius: 16, padding: 14, borderWidth: 1, borderColor: c.border },
  matchBannerIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(76,41,179,0.12)", alignItems: "center", justifyContent: "center" },
  matchBannerTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  matchBannerSub: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2, lineHeight: 18 },
  features: { backgroundColor: c.card, borderRadius: 20, padding: 8, borderWidth: 1, borderColor: c.border},
  featureRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10 },
  featureIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(76,41,179,0.1)", alignItems: "center", justifyContent: "center" },
  featureTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  featureSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  plansLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.mutedForeground, textTransform: "uppercase", letterSpacing: 0.5, marginLeft: 4, marginTop: 4 },
  compare: { backgroundColor: c.card, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: c.border },
  compareHead: { flexDirection: "row", alignItems: "center", paddingBottom: 10 },
  compareCol: { width: 80, alignItems: "center" },
  compareColFree: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
  comparePremiumPill: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(76,41,179,0.08)", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  comparePremiumText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.primary },
  compareRow: { flexDirection: "row", alignItems: "center", paddingVertical: 11 },
  compareRowBorder: { borderTopWidth: 1, borderTopColor: c.border },
  compareFeature: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: c.text },
  compareFreeVal: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center" },
  comparePremiumVal: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.primary, textAlign: "center" },
  plans: { gap: 12 },
  plan: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18, borderRadius: 16, borderWidth: 1 },
  planTag: { position: "absolute", top: -10, left: 16, backgroundColor: c.primary, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  planTagText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: 0.5 },
  planLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text },
  planNote: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  planPrice: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.3 },
  planPer: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", marginLeft: 4 },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary },
  cta: { borderRadius: 14, overflow: "hidden", marginTop: 4 },
  ctaBtn: { alignItems: "center", paddingVertical: 14, backgroundColor: c.primary, borderRadius: 14 },
  ctaText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  note: { textAlign: "center", fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  restore: { textAlign: "center", fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.primary, paddingVertical: 4 },
  activeCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "rgba(36,139,62,0.08)", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.border },
  activeText: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text, lineHeight: 20 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", padding: 28 },
  modalCard: { width: "100%", backgroundColor: "#FFFFFF", borderRadius: 20, padding: 22, gap: 10 },
  modalTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: c.text },
  modalBody: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 20 },
  modalRow: { flexDirection: "row", gap: 10, marginTop: 8 },
  modalCancel: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: c.border },
  modalCancelText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  modalConfirm: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 12, backgroundColor: c.primary },
  modalConfirmText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
}));
