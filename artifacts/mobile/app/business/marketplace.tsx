import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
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
import { BIZ, timeAgo } from "@/utils/businessUi";
import {
  COLLAB_TYPES,
  COLLAB_TYPE_FILTERS,
  getBusiness,
  type CollabOpportunity,
  type CollabType,
} from "@/data/businessData";

export default function MarketplaceScreen() {
  const c = BIZ;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile,
    collabOpportunities,
    collabInterests,
    toggleCollabInterest,
    addCollabOpportunity,
    isPremium,
    upgradeToPremium,
    isVerifiedBusiness,
    requestBusinessConnection,
    businessConnections,
  } = useApp();

  const isBusiness = profile?.accountType === "business";

  const [filter, setFilter] = useState<(typeof COLLAB_TYPE_FILTERS)[number]>("All");
  const [industryFilter, setIndustryFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [composeOpen, setComposeOpen] = useState(false);
  const [cTitle, setCTitle] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cType, setCType] = useState<CollabType>("Cross-promotion");
  const [cIndustry, setCIndustry] = useState("");
  const [cLocation, setCLocation] = useState("");
  const [cBudget, setCBudget] = useState("");

  const industries = useMemo(
    () => ["All", ...Array.from(new Set(collabOpportunities.map((o) => o.industry)))],
    [collabOpportunities],
  );
  const locations = useMemo(
    () => ["All", ...Array.from(new Set(collabOpportunities.map((o) => o.location)))],
    [collabOpportunities],
  );

  const filtered = useMemo(() => {
    const list = collabOpportunities.filter(
      (o) =>
        (filter === "All" || o.collabType === filter) &&
        (industryFilter === "All" || o.industry === industryFilter) &&
        (locationFilter === "All" || o.location === locationFilter),
    );
    return [...list].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [collabOpportunities, filter, industryFilter, locationFilter]);

  function handleStartPost() {
    Haptics.selectionAsync();
    if (!isVerifiedBusiness) {
      Alert.alert(
        "Verified businesses only",
        "Posting collaboration opportunities requires a verified business account. Verify your business in the Business Hub.",
      );
      return;
    }
    setComposeOpen(true);
  }

  const canSubmit = !!cTitle.trim() && !!cDesc.trim() && !!cIndustry.trim() && !!cLocation.trim();

  function handleSubmit() {
    if (!canSubmit) return;
    addCollabOpportunity({
      title: cTitle.trim(),
      description: cDesc.trim(),
      collabType: cType,
      industry: cIndustry.trim(),
      location: cLocation.trim(),
      budget: cBudget.trim() || undefined,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setComposeOpen(false);
    setCTitle(""); setCDesc(""); setCType("Cross-promotion"); setCIndustry(""); setCLocation(""); setCBudget("");
  }

  function handleInterest(collab: CollabOpportunity) {
    if (!isVerifiedBusiness) {
      Alert.alert(
        "Verified businesses only",
        "Expressing interest in collaborations requires a verified business account. Verify your business in the Business Hub.",
      );
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleCollabInterest(collab.id);
  }

  function handleMessage(collab: CollabOpportunity) {
    if (!isVerifiedBusiness) {
      Alert.alert(
        "Verified businesses only",
        "Messaging about collaborations requires a verified business account. Verify your business in the Business Hub.",
      );
      return;
    }
    Haptics.selectionAsync();
    if (collab.businessId === "me") return;
    if (businessConnections[collab.businessId] !== "connected") requestBusinessConnection(collab.businessId);
    router.push(`/chat/${collab.businessId}` as any);
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  if (!isPremium) {
    return (
      <BusinessLockedScreen
        icon="star"
        title="Collaborations"
        subtitle="Find partners & projects"
        message="The Collaboration Marketplace is a Premium feature. Upgrade to browse and post partnership opportunities across the DuoDate business community."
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
          <Text style={s.headerTitle} numberOfLines={1}>Collaborations</Text>
          <Text style={s.headerSub} numberOfLines={1}>Find partners & projects</Text>
        </View>
        <TouchableOpacity style={[s.newBtn, { backgroundColor: c.primary }]} onPress={handleStartPost} activeOpacity={0.85}>
          <Feather name={isVerifiedBusiness ? "plus" : "lock"} size={16} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={s.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
          {COLLAB_TYPE_FILTERS.map((f) => {
            const sel = filter === f;
            return (
              <TouchableOpacity
                key={f}
                style={[s.filterChip, { backgroundColor: sel ? c.primary : c.muted, borderColor: sel ? c.primary : c.border }]}
                onPress={() => { Haptics.selectionAsync(); setFilter(f); }}
                activeOpacity={0.85}
              >
                <Text style={[s.filterText, { color: sel ? "#fff" : c.mutedForeground }]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.subFilterRow}>
          <View style={s.filterIconChip}>
            <Feather name="briefcase" size={12} color={c.mutedForeground} />
          </View>
          {industries.map((f) => {
            const sel = industryFilter === f;
            return (
              <TouchableOpacity
                key={`ind-${f}`}
                style={[s.subFilterChip, { backgroundColor: sel ? c.primary + "16" : c.muted, borderColor: sel ? c.primary : c.border }]}
                onPress={() => { Haptics.selectionAsync(); setIndustryFilter(f); }}
                activeOpacity={0.85}
              >
                <Text style={[s.subFilterText, { color: sel ? c.primary : c.mutedForeground }]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.subFilterRow}>
          <View style={s.filterIconChip}>
            <Feather name="map-pin" size={12} color={c.mutedForeground} />
          </View>
          {locations.map((f) => {
            const sel = locationFilter === f;
            return (
              <TouchableOpacity
                key={`loc-${f}`}
                style={[s.subFilterChip, { backgroundColor: sel ? c.primary + "16" : c.muted, borderColor: sel ? c.primary : c.border }]}
                onPress={() => { Haptics.selectionAsync(); setLocationFilter(f); }}
                activeOpacity={0.85}
              >
                <Text style={[s.subFilterText, { color: sel ? c.primary : c.mutedForeground }]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 40, gap: 14 }} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <View style={s.empty}>
            <Feather name="git-merge" size={34} color={c.mutedForeground} />
            <Text style={[s.emptyText, { color: c.mutedForeground }]}>No collaborations here yet.</Text>
          </View>
        ) : (
          filtered.map((collab) => {
            const biz = collab.businessId === "me" ? null : getBusiness(collab.businessId);
            const name = collab.businessId === "me" ? (profile?.business?.name ?? "Your Business") : (biz?.name ?? "Business");
            const interested = collabInterests.includes(collab.id);
            const mine = collab.businessId === "me";
            return (
              <View key={collab.id} style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={s.cardTop}>
                  <View style={[s.typeTag, { backgroundColor: c.primary + "12" }]}>
                    <Text style={[s.typeTagText, { color: c.primary }]}>{collab.collabType}</Text>
                  </View>
                  <Text style={[s.cardTime, { color: c.mutedForeground }]}>{timeAgo(collab.timestamp)}</Text>
                </View>
                <Text style={[s.cardTitle, { color: c.foreground }]}>{collab.title}</Text>
                <Text style={[s.cardDesc, { color: c.mutedForeground }]}>{collab.description}</Text>

                <View style={s.metaWrap}>
                  <View style={s.metaRow}>
                    <Feather name="briefcase" size={13} color={c.mutedForeground} />
                    <Text style={[s.metaText, { color: c.foreground }]} numberOfLines={1}>{name} · {collab.industry}</Text>
                  </View>
                  <View style={s.metaRow}>
                    <Feather name="map-pin" size={13} color={c.mutedForeground} />
                    <Text style={[s.metaText, { color: c.mutedForeground }]} numberOfLines={1}>{collab.location}</Text>
                  </View>
                  {collab.budget ? (
                    <View style={s.metaRow}>
                      <Feather name="dollar-sign" size={13} color={c.green} />
                      <Text style={[s.metaText, { color: c.green }]} numberOfLines={1}>{collab.budget}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={[s.cardFoot, { borderTopColor: c.border }]}>
                  <Text style={[s.interestCount, { color: c.mutedForeground }]}>
                    {collab.interested} interested
                  </Text>
                  {mine ? (
                    <View style={[s.ownBadge, { backgroundColor: c.muted }]}>
                      <Feather name="user" size={12} color={c.mutedForeground} />
                      <Text style={[s.ownBadgeText, { color: c.mutedForeground }]}>Your post</Text>
                    </View>
                  ) : (
                    <View style={s.footActions}>
                      <TouchableOpacity
                        style={[s.iconBtn, { borderColor: c.border }]}
                        onPress={() => handleMessage(collab)}
                        activeOpacity={0.85}
                      >
                        <Feather name="message-circle" size={15} color={c.foreground} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[s.interestBtn, {
                          backgroundColor: interested ? c.primary + "16" : c.primary,
                          borderColor: interested ? c.primary : c.primary,
                        }]}
                        onPress={() => handleInterest(collab)}
                        activeOpacity={0.85}
                      >
                        <Feather name={interested ? "check" : "send"} size={14} color={interested ? c.primary : "#fff"} />
                        <Text style={[s.interestBtnText, { color: interested ? c.primary : "#fff" }]}>
                          {interested ? "Interested" : "I'm interested"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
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
              <Text style={[s.sheetTitle, { color: c.foreground }]}>Post a collaboration</Text>
              <TouchableOpacity onPress={() => setComposeOpen(false)}>
                <Feather name="x" size={22} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>
              <TextInput
                style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="What are you looking for?"
                placeholderTextColor={c.mutedForeground}
                value={cTitle}
                onChangeText={setCTitle}
                maxLength={90}
              />
              <TextInput
                style={[s.input, s.inputMulti, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Describe the collaboration…"
                placeholderTextColor={c.mutedForeground}
                value={cDesc}
                onChangeText={setCDesc}
                multiline
                maxLength={400}
              />
              <Text style={[s.fieldLabel, { color: c.foreground }]}>Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {COLLAB_TYPES.map((t) => {
                  const sel = cType === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[s.typeChipSel, { backgroundColor: sel ? c.primary + "15" : c.muted, borderColor: sel ? c.primary : c.border }]}
                      onPress={() => { Haptics.selectionAsync(); setCType(t); }}
                    >
                      <Text style={[s.typeChipSelText, { color: sel ? c.primary : c.mutedForeground }]}>{t}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <View style={s.rowGap}>
                <TextInput
                  style={[s.input, { flex: 1, backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                  placeholder="Industry"
                  placeholderTextColor={c.mutedForeground}
                  value={cIndustry}
                  onChangeText={setCIndustry}
                  maxLength={30}
                />
                <TextInput
                  style={[s.input, { flex: 1, backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                  placeholder="Location"
                  placeholderTextColor={c.mutedForeground}
                  value={cLocation}
                  onChangeText={setCLocation}
                  maxLength={30}
                />
              </View>
              <TextInput
                style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Budget (optional, e.g. £300–500)"
                placeholderTextColor={c.mutedForeground}
                value={cBudget}
                onChangeText={setCBudget}
                maxLength={30}
              />
              <TouchableOpacity
                style={[s.submitBtn, { backgroundColor: canSubmit ? c.primary : c.muted }]}
                onPress={handleSubmit}
                disabled={!canSubmit}
              >
                <Text style={[s.submitText, { color: canSubmit ? "#fff" : c.mutedForeground }]}>Post collaboration</Text>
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

  filterWrap: { borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.05)", paddingBottom: 8 },
  filterRow: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  filterText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  subFilterRow: { paddingHorizontal: 20, paddingTop: 8, gap: 7, alignItems: "center" },
  filterIconChip: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#F4F4F7" },
  subFilterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  subFilterText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  empty: { alignItems: "center", gap: 12, paddingVertical: 60 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },

  card: {
    borderRadius: 18, borderWidth: 1, padding: 16, gap: 10,
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  typeTag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  typeTagText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold" },
  cardTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cardTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  cardDesc: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  metaWrap: { gap: 6 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  metaText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  cardFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, paddingTop: 12, marginTop: 2 },
  interestCount: { fontSize: 12.5, fontFamily: "Inter_500Medium" },
  ownBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  ownBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  footActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 11, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  interestBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 11, borderWidth: 1 },
  interestBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: { maxHeight: "88%", borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, paddingHorizontal: 20, paddingBottom: 24 },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.18)", marginTop: 10, marginBottom: 8 },
  sheetHeadRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  sheetTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  input: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  inputMulti: { minHeight: 90, textAlignVertical: "top" },
  rowGap: { flexDirection: "row", gap: 10 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  typeChipSel: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  typeChipSelText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  submitBtn: { paddingVertical: 15, borderRadius: 14, alignItems: "center", marginTop: 4 },
  submitText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
