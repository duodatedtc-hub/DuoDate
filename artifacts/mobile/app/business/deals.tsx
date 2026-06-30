import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Image,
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
import { useColors } from "@/hooks/useColors";
import { getBusiness, type Deal } from "@/data/businessData";

function isImageUri(value?: string): boolean {
  return !!value && /^(file|https?|data|content|assets-library|ph):/.test(value);
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function expiryLabel(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const days = Math.floor(diff / (24 * 3600 * 1000));
  if (days >= 1) return `Ends in ${days} day${days === 1 ? "" : "s"}`;
  const hrs = Math.floor(diff / (3600 * 1000));
  if (hrs >= 1) return `Ends in ${hrs} hour${hrs === 1 ? "" : "s"}`;
  const mins = Math.max(1, Math.floor(diff / 60000));
  return `Ends in ${mins} min${mins === 1 ? "" : "s"}`;
}

interface DealBusinessInfo {
  name: string;
  owners?: string;
  industry?: string;
  location?: string;
  logoEmoji: string;
  logoImage?: string;
  gradient: [string, string];
  verified: boolean;
}

const EXPIRY_CHOICES: { key: string; label: string; days: number }[] = [
  { key: "1w", label: "1 week", days: 7 },
  { key: "2w", label: "2 weeks", days: 14 },
  { key: "1m", label: "1 month", days: 30 },
];

export default function BusinessDealsScreen() {
  const colors = useColors();
  const c = {
    ...colors,
    background: "#FFFFFF",
    card: "#FFFFFF",
    foreground: "#15101F",
    mutedForeground: "rgba(21,16,31,0.55)",
    muted: "#F4F4F7",
    border: "rgba(0,0,0,0.07)",
    primary: "#6C3BFF",
  };
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, businessDeals, createDeal } = useApp();

  const isBusiness = profile?.accountType === "business";
  const topPad = Platform.OS === "web" ? 52 : insets.top;

  const [composeOpen, setComposeOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [discount, setDiscount] = useState("");
  const [code, setCode] = useState("");
  const [expiryDays, setExpiryDays] = useState(7);

  const activeDeals = useMemo(
    () =>
      businessDeals
        .filter((d) => new Date(d.expiresAt).getTime() > Date.now())
        .sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        ),
    [businessDeals],
  );

  function resolveDealBusiness(deal: Deal): DealBusinessInfo {
    if (deal.businessId === "me") {
      const biz = profile?.business;
      const logoIsImage = isImageUri(biz?.logo);
      return {
        name: biz?.name ?? profile?.accountName ?? "Your Business",
        owners: [profile?.name1, profile?.name2].filter(Boolean).join(" & ") || undefined,
        industry: biz?.industry,
        location: biz?.location,
        logoEmoji: logoIsImage ? "💼" : (biz?.logo ?? "💼"),
        logoImage: logoIsImage ? biz?.logo : undefined,
        gradient: ["#6C3BFF", "#4A90E2"],
        verified: !!biz?.verified,
      };
    }
    const biz = getBusiness(deal.businessId);
    return {
      name: biz?.name ?? "Business",
      owners: biz?.owners,
      industry: biz?.industry,
      location: biz?.location,
      logoEmoji: biz?.logoEmoji ?? "💼",
      gradient: biz?.gradient ?? ["#6C3BFF", "#4A90E2"],
      verified: !!biz?.verified,
    };
  }

  function handleStartCreate() {
    Haptics.selectionAsync();
    if (!isBusiness) {
      Alert.alert(
        "Business accounts only",
        "Switch to a Business account in your profile to use this.",
      );
      return;
    }
    setComposeOpen(true);
  }

  function closeCompose() {
    setComposeOpen(false);
    setTitle("");
    setDescription("");
    setDiscount("");
    setCode("");
    setExpiryDays(7);
  }

  function handleSubmit() {
    if (!title.trim() || !description.trim() || !discount.trim()) return;
    if (!isBusiness) {
      Alert.alert(
        "Business accounts only",
        "Switch to a Business account in your profile to use this.",
      );
      return;
    }
    const expiresAt = new Date(Date.now() + expiryDays * 24 * 3600 * 1000).toISOString();
    createDeal({
      title: title.trim(),
      description: description.trim(),
      discount: discount.trim(),
      code: code.trim() || undefined,
      expiresAt,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeCompose();
  }

  function openMessage(deal: Deal) {
    Haptics.selectionAsync();
    const coupleId = getBusiness(deal.businessId)?.coupleId ?? deal.businessId;
    router.push(`/chat/${coupleId}` as any);
  }

  const canSubmit = !!title.trim() && !!description.trim() && !!discount.trim();

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#000000" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>DuoDate Deals</Text>
          <Text style={s.headerSub} numberOfLines={1}>Member offers from couple-run businesses</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.section}>
          <TouchableOpacity
            style={[s.createCta, { borderColor: c.border }]}
            activeOpacity={0.85}
            onPress={handleStartCreate}
          >
            <View style={[s.createIcon, { backgroundColor: c.primary }]}>
              <Feather name={isBusiness ? "plus" : "lock"} size={18} color="#fff" />
            </View>
            <Text style={[s.createCtaText, { color: c.mutedForeground }]}>
              Create a deal for the community…
            </Text>
          </TouchableOpacity>
          {!isBusiness ? (
            <View style={[s.gateNote, { backgroundColor: c.primary + "0A", borderColor: c.border }]}>
              <Feather name="info" size={16} color={c.primary} />
              <Text style={[s.gateNoteText, { color: c.mutedForeground }]}>
                Only business accounts can create deals. Switch to a business account to share offers with the DuoDate community.
              </Text>
            </View>
          ) : null}
        </View>

        <View style={s.feed}>
          {activeDeals.length === 0 ? (
            <View style={[s.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={[s.emptyIcon, { backgroundColor: c.primary + "12" }]}>
                <Feather name="tag" size={22} color={c.primary} />
              </View>
              <Text style={[s.emptyTitle, { color: c.foreground }]}>No active deals yet</Text>
              <Text style={[s.emptyText, { color: c.mutedForeground }]}>
                Check back soon, or create the first deal to reach the DuoDate community.
              </Text>
            </View>
          ) : (
            activeDeals.map((deal) => {
              const biz = resolveDealBusiness(deal);
              return (
                <View key={deal.id} style={[s.dealCard, { backgroundColor: c.card, borderColor: c.border }]}>
                  <View style={s.dealTopRow}>
                    <View style={[s.dealLogo, { backgroundColor: biz.gradient[0] + "18" }]}>
                      {biz.logoImage ? (
                        <Image source={{ uri: biz.logoImage }} style={s.dealLogoImg} />
                      ) : (
                        <Text style={s.dealLogoEmoji}>{biz.logoEmoji}</Text>
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={s.dealNameRow}>
                        <Text style={[s.dealBizName, { color: c.foreground }]} numberOfLines={1}>{biz.name}</Text>
                        {biz.verified ? (
                          <Feather name="check-circle" size={13} color="#4A90E2" />
                        ) : null}
                      </View>
                      <Text style={[s.dealBizMeta, { color: c.mutedForeground }]} numberOfLines={1}>
                        {[biz.industry, biz.location].filter(Boolean).join(" · ")}
                      </Text>
                    </View>
                    <Text style={[s.dealTime, { color: c.mutedForeground }]}>{timeAgo(deal.timestamp)}</Text>
                  </View>

                  <View style={s.dealHeadlineRow}>
                    <View style={[s.discountBadge, { backgroundColor: c.primary + "15", borderColor: c.primary + "33" }]}>
                      <Feather name="tag" size={13} color={c.primary} />
                      <Text style={[s.discountText, { color: c.primary }]}>{deal.discount}</Text>
                    </View>
                    <View style={[s.expiryPill, { backgroundColor: c.muted }]}>
                      <Feather name="clock" size={11} color={c.mutedForeground} />
                      <Text style={[s.expiryText, { color: c.mutedForeground }]}>{expiryLabel(deal.expiresAt)}</Text>
                    </View>
                  </View>

                  <Text style={[s.dealTitle, { color: c.foreground }]}>{deal.title}</Text>
                  <Text style={[s.dealText, { color: c.mutedForeground }]}>{deal.description}</Text>

                  {deal.code ? (
                    <View style={[s.codePill, { borderColor: c.primary + "55" }]}>
                      <Feather name="hash" size={13} color={c.primary} />
                      <Text style={[s.codeText, { color: c.primary }]}>{deal.code}</Text>
                    </View>
                  ) : null}

                  {deal.businessId !== "me" && (
                    <TouchableOpacity
                      style={[s.messageBtn, { borderColor: c.border }]}
                      activeOpacity={0.85}
                      onPress={() => openMessage(deal)}
                    >
                      <Feather name="message-circle" size={15} color={c.primary} />
                      <Text style={[s.messageBtnText, { color: c.primary }]}>Message</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      <Modal visible={composeOpen} transparent animationType="slide" onRequestClose={closeCompose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={s.modalOverlay}
        >
          <TouchableOpacity style={s.modalBackdrop} activeOpacity={1} onPress={closeCompose} />
          <View style={[s.modalSheet, { backgroundColor: c.card, borderColor: c.border, paddingBottom: insets.bottom + 16 }]}>
            <View style={s.modalHandle} />
            <View style={s.modalHeaderRow}>
              <Text style={[s.modalTitle, { color: c.foreground }]}>Create a deal</Text>
              <TouchableOpacity onPress={closeCompose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Feather name="x" size={22} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 8 }}>
              <TextInput
                style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Deal title"
                placeholderTextColor={c.mutedForeground}
                value={title}
                onChangeText={setTitle}
                maxLength={80}
              />
              <TextInput
                style={[s.input, s.inputMulti, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Describe the offer…"
                placeholderTextColor={c.mutedForeground}
                value={description}
                onChangeText={setDescription}
                multiline
                maxLength={400}
              />
              <TextInput
                style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Discount (e.g. 20% off)"
                placeholderTextColor={c.mutedForeground}
                value={discount}
                onChangeText={setDiscount}
                maxLength={40}
              />
              <TextInput
                style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Code (optional)"
                placeholderTextColor={c.mutedForeground}
                value={code}
                onChangeText={setCode}
                autoCapitalize="characters"
                maxLength={24}
              />
              <Text style={[s.fieldLabel, { color: c.foreground }]}>Expires in</Text>
              <View style={s.chipRow}>
                {EXPIRY_CHOICES.map((choice) => {
                  const sel = expiryDays === choice.days;
                  return (
                    <TouchableOpacity
                      key={choice.key}
                      style={[s.chip, {
                        backgroundColor: sel ? c.primary + "15" : c.muted,
                        borderColor: sel ? c.primary : c.border,
                      }]}
                      onPress={() => { Haptics.selectionAsync(); setExpiryDays(choice.days); }}
                      activeOpacity={0.85}
                    >
                      <Text style={[s.chipText, { color: sel ? c.primary : c.mutedForeground }]}>{choice.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: c.border }]}
                onPress={closeCompose}
              >
                <Text style={[s.cancelBtnText, { color: c.mutedForeground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.submitBtn, { backgroundColor: canSubmit ? c.primary : c.muted }]}
                onPress={handleSubmit}
                disabled={!canSubmit}
              >
                <Text style={[s.submitBtnText, { color: canSubmit ? "#fff" : c.mutedForeground }]}>
                  Post deal
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.07)",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F4F4F7",
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#15101F" },
  headerSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.55)", marginTop: 1 },

  section: { paddingHorizontal: 20, paddingTop: 18, gap: 14 },
  createCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: "#FFFFFF",
    shadowColor: "#15101F",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  createIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  createCtaText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },

  gateNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  gateNoteText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 19 },

  feed: { paddingHorizontal: 20, paddingTop: 18, gap: 16 },

  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
    gap: 10,
  },
  emptyIcon: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },

  dealCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 12,
    shadowColor: "#15101F",
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  dealTopRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  dealLogo: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  dealLogoEmoji: { fontSize: 20 },
  dealLogoImg: { width: 40, height: 40, borderRadius: 12 },
  dealNameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  dealBizName: { flexShrink: 1, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  dealBizMeta: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 1 },
  dealTime: { fontSize: 12, fontFamily: "Inter_400Regular" },

  dealHeadlineRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  discountBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  discountText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  expiryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  expiryText: { fontSize: 12, fontFamily: "Inter_500Medium" },

  dealTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  dealText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },

  codePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: "dashed",
  },
  codeText: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: 1 },

  messageBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 2,
  },
  messageBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  modalSheet: {
    maxHeight: "88%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
  },
  modalHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.18)",
    marginTop: 10,
    marginBottom: 8,
  },
  modalHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  modalTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },

  input: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  inputMulti: { minHeight: 100, textAlignVertical: "top" },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  chipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  modalActions: { flexDirection: "row", gap: 12, marginTop: 14 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, borderWidth: 1, alignItems: "center" },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  submitBtn: { flex: 2, paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  submitBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
