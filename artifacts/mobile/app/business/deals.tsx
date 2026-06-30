import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { BusinessLockedScreen } from "@/components/BusinessGate";
import { BIZ, expiresIn } from "@/utils/businessUi";
import { getBusiness, type BusinessDeal } from "@/data/businessData";

const DURATIONS: { label: string; days: number }[] = [
  { label: "3 days", days: 3 },
  { label: "1 week", days: 7 },
  { label: "2 weeks", days: 14 },
  { label: "1 month", days: 30 },
];

export default function DealsScreen() {
  const c = BIZ;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile,
    activeDeals,
    claimedDeals,
    claimDeal,
    createBusinessDeal,
    isPremium,
    upgradeToPremium,
    isVerifiedBusiness,
  } = useApp();

  const [composeOpen, setComposeOpen] = useState(false);
  const [dTitle, setDTitle] = useState("");
  const [dDesc, setDDesc] = useState("");
  const [dCode, setDCode] = useState("");
  const [dDays, setDDays] = useState(7);

  function handleStartCreate() {
    Haptics.selectionAsync();
    if (!isVerifiedBusiness) {
      Alert.alert(
        "Verified businesses only",
        "Creating DuoDate Deals requires a verified business account. Verify your business in the Business Hub.",
      );
      return;
    }
    setComposeOpen(true);
  }

  const canSubmit = !!dTitle.trim() && !!dDesc.trim();

  function handleSubmit() {
    if (!canSubmit) return;
    createBusinessDeal({
      title: dTitle.trim(),
      description: dDesc.trim(),
      code: dCode.trim() || undefined,
      durationDays: dDays,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setComposeOpen(false);
    setDTitle(""); setDDesc(""); setDCode(""); setDDays(7);
  }

  function handleClaim(deal: BusinessDeal) {
    if (claimedDeals.includes(deal.id)) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    claimDeal(deal.id);
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  if (!isPremium) {
    return (
      <BusinessLockedScreen
        icon="tag"
        title="DuoDate Deals"
        subtitle="Exclusive offers for duos"
        message="DuoDate Deals is a Premium feature. Upgrade to discover and claim exclusive offers from couple-run businesses."
        ctaLabel="Upgrade to Premium"
        onCta={upgradeToPremium}
        onBack={() => router.back()}
      />
    );
  }

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#000000" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>DuoDate Deals</Text>
          <Text style={s.headerSub} numberOfLines={1}>Exclusive offers for duos</Text>
        </View>
        <TouchableOpacity style={[s.newBtn, { backgroundColor: c.primary }]} onPress={handleStartCreate} activeOpacity={0.85}>
          <Feather name={isVerifiedBusiness ? "plus" : "lock"} size={16} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: insets.bottom + 40, gap: 14 }} showsVerticalScrollIndicator={false}>
        {activeDeals.length === 0 ? (
          <View style={s.empty}>
            <Feather name="tag" size={34} color={c.mutedForeground} />
            <Text style={[s.emptyText, { color: c.mutedForeground }]}>No live deals right now. Check back soon.</Text>
          </View>
        ) : (
          activeDeals.map((deal) => {
            const biz = deal.businessId === "me" ? null : getBusiness(deal.businessId);
            const name = deal.businessId === "me" ? (profile?.business?.name ?? "Your Business") : (biz?.name ?? "Business");
            const gradient = deal.businessId === "me" ? (["#6C3BFF", "#4A90E2"] as [string, string]) : (biz?.gradient ?? (["#6C3BFF", "#4A90E2"] as [string, string]));
            const claimed = claimedDeals.includes(deal.id);
            const mine = deal.businessId === "me";
            return (
              <View key={deal.id} style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
                <LinearGradient colors={gradient} style={s.ticket} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <View style={s.ticketTop}>
                    <View style={s.ticketBadge}>
                      <Feather name="tag" size={12} color="#fff" />
                      <Text style={s.ticketBadgeText}>DUODATE DEAL</Text>
                    </View>
                    <Text style={s.ticketExpiry}>{expiresIn(deal.expiresAt)}</Text>
                  </View>
                  <Text style={s.ticketTitle} numberOfLines={2}>{deal.title}</Text>
                  <Text style={s.ticketBiz} numberOfLines={1}>{name}</Text>
                </LinearGradient>

                <View style={s.cardBody}>
                  <Text style={[s.dealDesc, { color: c.mutedForeground }]}>{deal.description}</Text>

                  {claimed && deal.code ? (
                    <View style={[s.codeRow, { borderColor: c.primary + "40", backgroundColor: c.primary + "0A" }]}>
                      <Feather name="gift" size={15} color={c.primary} />
                      <Text style={[s.codeText, { color: c.primary }]}>Code: {deal.code}</Text>
                    </View>
                  ) : null}

                  <View style={[s.cardFoot, { borderTopColor: c.border }]}>
                    <Text style={[s.claimCount, { color: c.mutedForeground }]}>{deal.claimed} claimed</Text>
                    {mine ? (
                      <View style={[s.ownBadge, { backgroundColor: c.muted }]}>
                        <Feather name="user" size={12} color={c.mutedForeground} />
                        <Text style={[s.ownBadgeText, { color: c.mutedForeground }]}>Your deal</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={[s.claimBtn, {
                          backgroundColor: claimed ? c.green + "16" : c.primary,
                          borderColor: claimed ? c.green : c.primary,
                        }]}
                        onPress={() => handleClaim(deal)}
                        disabled={claimed}
                        activeOpacity={0.85}
                      >
                        <Feather name={claimed ? "check" : "gift"} size={14} color={claimed ? c.green : "#fff"} />
                        <Text style={[s.claimBtnText, { color: claimed ? c.green : "#fff" }]}>
                          {claimed ? "Claimed" : "Claim deal"}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={composeOpen} transparent animationType="slide" onRequestClose={() => setComposeOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={s.modalOverlay}>
          <TouchableOpacity style={s.modalBackdrop} activeOpacity={1} onPress={() => setComposeOpen(false)} />
          <View style={[s.sheet, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={s.handle} />
            <View style={s.sheetHeadRow}>
              <Text style={[s.sheetTitle, { color: c.foreground }]}>Create a deal</Text>
              <TouchableOpacity onPress={() => setComposeOpen(false)}>
                <Feather name="x" size={22} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>
              <TextInput
                style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Deal title (e.g. 20% off date nights)"
                placeholderTextColor={c.mutedForeground}
                value={dTitle}
                onChangeText={setDTitle}
                maxLength={70}
              />
              <TextInput
                style={[s.input, s.inputMulti, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Describe the offer & how to redeem it…"
                placeholderTextColor={c.mutedForeground}
                value={dDesc}
                onChangeText={setDDesc}
                multiline
                maxLength={300}
              />
              <TextInput
                style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Promo code (optional)"
                placeholderTextColor={c.mutedForeground}
                value={dCode}
                onChangeText={setDCode}
                autoCapitalize="characters"
                maxLength={20}
              />
              <Text style={[s.fieldLabel, { color: c.foreground }]}>Expires in</Text>
              <View style={s.durRow}>
                {DURATIONS.map((d) => {
                  const sel = dDays === d.days;
                  return (
                    <TouchableOpacity
                      key={d.days}
                      style={[s.durChip, { backgroundColor: sel ? c.primary + "15" : c.muted, borderColor: sel ? c.primary : c.border }]}
                      onPress={() => { Haptics.selectionAsync(); setDDays(d.days); }}
                    >
                      <Text style={[s.durChipText, { color: sel ? c.primary : c.mutedForeground }]}>{d.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TouchableOpacity
                style={[s.submitBtn, { backgroundColor: canSubmit ? c.primary : c.muted }]}
                onPress={handleSubmit}
                disabled={!canSubmit}
              >
                <Text style={[s.submitText, { color: canSubmit ? "#fff" : c.mutedForeground }]}>Publish deal</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 14,
    backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.07)",
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: "#F4F4F7",
    borderWidth: 1, borderColor: "rgba(0,0,0,0.07)", alignItems: "center", justifyContent: "center",
  },
  newBtn: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.55)", marginTop: 1 },

  empty: { alignItems: "center", gap: 12, paddingVertical: 60 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },

  card: {
    borderRadius: 20, borderWidth: 1, overflow: "hidden",
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  ticket: { padding: 18, gap: 6 },
  ticketTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  ticketBadge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999 },
  ticketBadgeText: { fontSize: 10.5, fontFamily: "Inter_600SemiBold", color: "#fff", letterSpacing: 0.8 },
  ticketExpiry: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.92)" },
  ticketTitle: { fontSize: 19, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.3, marginTop: 4, lineHeight: 25 },
  ticketBiz: { fontSize: 13.5, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.85)" },

  cardBody: { padding: 16, gap: 12 },
  dealDesc: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  codeRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderStyle: "dashed" },
  codeText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  cardFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, paddingTop: 12 },
  claimCount: { fontSize: 12.5, fontFamily: "Inter_500Medium" },
  ownBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  ownBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  claimBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 11, borderWidth: 1 },
  claimBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: { maxHeight: "88%", borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, paddingHorizontal: 20, paddingBottom: 24 },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.18)", marginTop: 10, marginBottom: 8 },
  sheetHeadRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  sheetTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  input: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  inputMulti: { minHeight: 90, textAlignVertical: "top" },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  durRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  durChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  durChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  submitBtn: { paddingVertical: 15, borderRadius: 14, alignItems: "center", marginTop: 4 },
  submitText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
