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
import {
  BUSINESS_INDUSTRIES,
  COLLAB_TYPES,
  getBusiness,
  type Collab,
} from "@/data/businessData";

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

interface CollabBusinessInfo {
  name: string;
  owners?: string;
  logoEmoji: string;
  logoImage?: string;
  gradient: [string, string];
  verified: boolean;
}

export default function CollaborationsScreen() {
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
  const {
    profile,
    businessCollabs,
    interestedCollabs,
    postCollab,
    toggleCollabInterest,
  } = useApp();

  const isBusiness = profile?.accountType === "business";

  const [composeOpen, setComposeOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [collabType, setCollabType] = useState<string>(COLLAB_TYPES[0]);
  const [industry, setIndustry] = useState<string>(BUSINESS_INDUSTRIES[0]);
  const [location, setLocation] = useState("");

  const [industryFilter, setIndustryFilter] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  function resolveCollabBusiness(collab: Collab): CollabBusinessInfo {
    if (collab.businessId === "me") {
      const biz = profile?.business;
      const logoIsImage = isImageUri(biz?.logo);
      return {
        name: biz?.name ?? profile?.accountName ?? "Your Business",
        owners: [profile?.name1, profile?.name2].filter(Boolean).join(" & ") || undefined,
        logoEmoji: logoIsImage ? "💼" : (biz?.logo ?? "💼"),
        logoImage: logoIsImage ? biz?.logo : undefined,
        gradient: ["#6C3BFF", "#4A90E2"],
        verified: !!biz?.verified,
      };
    }
    const biz = getBusiness(collab.businessId);
    return {
      name: biz?.name ?? "Business",
      owners: biz?.owners,
      logoEmoji: biz?.logoEmoji ?? "💼",
      gradient: biz?.gradient ?? ["#6C3BFF", "#4A90E2"],
      verified: !!biz?.verified,
    };
  }

  const filteredCollabs = useMemo(() => {
    return [...businessCollabs]
      .filter((co) => (industryFilter ? co.industry === industryFilter : true))
      .filter((co) => (typeFilter ? co.collabType === typeFilter : true))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [businessCollabs, industryFilter, typeFilter]);

  function handleStartPost() {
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
    setCollabType(COLLAB_TYPES[0]);
    setIndustry(BUSINESS_INDUSTRIES[0]);
    setLocation("");
  }

  function handleSubmit() {
    if (!title.trim() || !description.trim()) return;
    if (!isBusiness) {
      Alert.alert(
        "Business accounts only",
        "Switch to a Business account in your profile to use this.",
      );
      return;
    }
    postCollab({
      title: title.trim(),
      description: description.trim(),
      collabType,
      industry,
      location: location.trim(),
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeCompose();
  }

  function handleInterest(collab: Collab) {
    Haptics.selectionAsync();
    if (!isBusiness) {
      Alert.alert(
        "Business accounts only",
        "Switch to a Business account in your profile to use this.",
      );
      return;
    }
    toggleCollabInterest(collab.id);
  }

  function handleMessage(collab: Collab) {
    Haptics.selectionAsync();
    const target = collab.businessId === "me"
      ? collab.businessId
      : (getBusiness(collab.businessId)?.coupleId ?? collab.businessId);
    router.push(`/chat/${target}` as any);
  }

  const canSubmit = !!title.trim() && !!description.trim();

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#000000" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Collaborations</Text>
          <Text style={s.headerSub} numberOfLines={1}>Find partners and propose ideas</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Post a collaboration CTA ─────────────────────────────── */}
        <View style={s.section}>
          <TouchableOpacity
            style={[s.composeCta, { borderColor: c.border }]}
            activeOpacity={0.85}
            onPress={handleStartPost}
          >
            <View style={[s.composeIcon, { backgroundColor: c.primary }]}>
              <Feather name={isBusiness ? "plus" : "lock"} size={18} color="#fff" />
            </View>
            <Text style={[s.composeCtaText, { color: c.mutedForeground }]}>
              Post a collaboration…
            </Text>
            {!isBusiness && (
              <View style={[s.premiumPill, { backgroundColor: c.primary + "15", borderColor: c.primary + "40" }]}>
                <Feather name="briefcase" size={11} color={c.primary} />
                <Text style={[s.premiumPillText, { color: c.primary }]}>Business</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* ── Filters ──────────────────────────────────────────────── */}
        <View style={s.filterBlock}>
          <Text style={[s.filterLabel, { color: c.foreground }]}>Industry</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
            <FilterChip
              label="All"
              active={industryFilter === null}
              onPress={() => { Haptics.selectionAsync(); setIndustryFilter(null); }}
              c={c}
            />
            {BUSINESS_INDUSTRIES.map((ind) => (
              <FilterChip
                key={ind}
                label={ind}
                active={industryFilter === ind}
                onPress={() => { Haptics.selectionAsync(); setIndustryFilter(industryFilter === ind ? null : ind); }}
                c={c}
              />
            ))}
          </ScrollView>

          <Text style={[s.filterLabel, { color: c.foreground, marginTop: 14 }]}>Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
            <FilterChip
              label="All"
              active={typeFilter === null}
              onPress={() => { Haptics.selectionAsync(); setTypeFilter(null); }}
              c={c}
            />
            {COLLAB_TYPES.map((t) => (
              <FilterChip
                key={t}
                label={t}
                active={typeFilter === t}
                onPress={() => { Haptics.selectionAsync(); setTypeFilter(typeFilter === t ? null : t); }}
                c={c}
              />
            ))}
          </ScrollView>
        </View>

        {/* ── Collab list ──────────────────────────────────────────── */}
        <View style={s.feed}>
          {filteredCollabs.length === 0 ? (
            <View style={[s.emptyState, { borderColor: c.border, backgroundColor: c.card }]}>
              <View style={[s.emptyIcon, { backgroundColor: c.primary + "12" }]}>
                <Feather name="users" size={22} color={c.primary} />
              </View>
              <Text style={[s.emptyTitle, { color: c.foreground }]}>No collaborations yet</Text>
              <Text style={[s.emptyText, { color: c.mutedForeground }]}>
                {industryFilter || typeFilter
                  ? "Try clearing the filters to see more opportunities."
                  : "Be the first to post a collaboration and find a partner duo."}
              </Text>
            </View>
          ) : (
            filteredCollabs.map((collab) => {
              const biz = resolveCollabBusiness(collab);
              const interested = interestedCollabs.includes(collab.id);
              const interestCount = collab.interested + (interested ? 1 : 0);
              return (
                <View key={collab.id} style={[s.collabCard, { backgroundColor: c.card, borderColor: c.border }]}>
                  {/* poster */}
                  <View style={s.bizRow}>
                    <View style={[s.bizLogo, { backgroundColor: biz.gradient[0] + "18" }]}>
                      {biz.logoImage ? (
                        <Image source={{ uri: biz.logoImage }} style={s.bizLogoImg} />
                      ) : (
                        <Text style={s.bizLogoEmoji}>{biz.logoEmoji}</Text>
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={s.bizNameRow}>
                        <Text style={[s.bizName, { color: c.foreground }]} numberOfLines={1}>{biz.name}</Text>
                        {biz.verified ? (
                          <Feather name="check-circle" size={13} color="#4A90E2" />
                        ) : null}
                      </View>
                      {biz.owners ? (
                        <Text style={[s.bizMeta, { color: c.mutedForeground }]} numberOfLines={1}>{biz.owners}</Text>
                      ) : null}
                    </View>
                    <Text style={[s.postTime, { color: c.mutedForeground }]}>{timeAgo(collab.timestamp)}</Text>
                  </View>

                  <Text style={[s.collabTitle, { color: c.foreground }]}>{collab.title}</Text>

                  <View style={s.chipsRow}>
                    <View style={[s.tagChip, { backgroundColor: c.primary + "12", borderColor: c.primary + "33" }]}>
                      <Feather name="git-merge" size={11} color={c.primary} />
                      <Text style={[s.tagChipText, { color: c.primary }]}>{collab.collabType}</Text>
                    </View>
                    <View style={[s.tagChip, { backgroundColor: c.muted, borderColor: c.border }]}>
                      <Feather name="briefcase" size={11} color={c.mutedForeground} />
                      <Text style={[s.tagChipText, { color: c.mutedForeground }]}>{collab.industry}</Text>
                    </View>
                    {collab.location ? (
                      <View style={[s.tagChip, { backgroundColor: c.muted, borderColor: c.border }]}>
                        <Feather name="map-pin" size={11} color={c.mutedForeground} />
                        <Text style={[s.tagChipText, { color: c.mutedForeground }]}>{collab.location}</Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={[s.collabBody, { color: c.foreground }]}>{collab.description}</Text>

                  <View style={s.interestCountRow}>
                    <Feather name="zap" size={13} color={c.mutedForeground} />
                    <Text style={[s.interestCountText, { color: c.mutedForeground }]}>
                      {interestCount} interested
                    </Text>
                  </View>

                  <View style={[s.actionRow, { borderTopColor: c.border }]}>
                    <TouchableOpacity
                      style={[
                        s.interestBtn,
                        interested
                          ? { backgroundColor: c.primary, borderColor: c.primary }
                          : { backgroundColor: c.card, borderColor: c.border },
                      ]}
                      onPress={() => handleInterest(collab)}
                      activeOpacity={0.85}
                    >
                      <Feather
                        name={interested ? "check" : "zap"}
                        size={15}
                        color={interested ? "#fff" : c.primary}
                      />
                      <Text style={[s.interestBtnText, { color: interested ? "#fff" : c.primary }]}>
                        {interested ? "Interested" : "I'm interested"}
                      </Text>
                    </TouchableOpacity>
                    {collab.businessId !== "me" && (
                      <TouchableOpacity
                        style={[s.messageBtn, { borderColor: c.border }]}
                        onPress={() => handleMessage(collab)}
                        activeOpacity={0.85}
                      >
                        <Feather name="message-circle" size={15} color={c.foreground} />
                        <Text style={[s.messageBtnText, { color: c.foreground }]}>Message</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* ── Compose Modal ──────────────────────────────────────────── */}
      <Modal visible={composeOpen} animationType="slide" transparent onRequestClose={closeCompose}>
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <TouchableOpacity style={s.modalBackdrop} activeOpacity={1} onPress={closeCompose} />
          <View style={[s.modalSheet, { backgroundColor: c.card, borderColor: c.border, paddingBottom: insets.bottom + 20 }]}>
            <View style={s.modalHandle} />
            <View style={s.modalHeaderRow}>
              <Text style={[s.modalTitle, { color: c.foreground }]}>Post a collaboration</Text>
              <TouchableOpacity onPress={closeCompose} activeOpacity={0.8}>
                <Feather name="x" size={22} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 8 }}>
              <TextInput
                style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Title"
                placeholderTextColor={c.mutedForeground}
                value={title}
                onChangeText={setTitle}
                maxLength={90}
              />
              <TextInput
                style={[s.input, s.inputMulti, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="Describe the collaboration you're looking for…"
                placeholderTextColor={c.mutedForeground}
                value={description}
                onChangeText={setDescription}
                multiline
                maxLength={500}
              />

              <Text style={[s.composeLabel, { color: c.foreground }]}>Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.pickerRow}>
                {COLLAB_TYPES.map((t) => {
                  const sel = collabType === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[s.pickerChip, {
                        backgroundColor: sel ? c.primary + "15" : c.muted,
                        borderColor: sel ? c.primary : c.border,
                      }]}
                      onPress={() => { Haptics.selectionAsync(); setCollabType(t); }}
                    >
                      <Text style={[s.pickerChipText, { color: sel ? c.primary : c.mutedForeground }]}>{t}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={[s.composeLabel, { color: c.foreground }]}>Industry</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.pickerRow}>
                {BUSINESS_INDUSTRIES.map((ind) => {
                  const sel = industry === ind;
                  return (
                    <TouchableOpacity
                      key={ind}
                      style={[s.pickerChip, {
                        backgroundColor: sel ? c.primary + "15" : c.muted,
                        borderColor: sel ? c.primary : c.border,
                      }]}
                      onPress={() => { Haptics.selectionAsync(); setIndustry(ind); }}
                    >
                      <Text style={[s.pickerChipText, { color: sel ? c.primary : c.mutedForeground }]}>{ind}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={[s.composeLabel, { color: c.foreground }]}>Location</Text>
              <TextInput
                style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                placeholder="e.g. Clapham, SW4"
                placeholderTextColor={c.mutedForeground}
                value={location}
                onChangeText={setLocation}
                maxLength={60}
              />

              <View style={s.composeActions}>
                <TouchableOpacity style={[s.cancelBtn, { borderColor: c.border }]} onPress={closeCompose}>
                  <Text style={[s.cancelBtnText, { color: c.mutedForeground }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.postBtn, { backgroundColor: canSubmit ? c.primary : c.muted }]}
                  onPress={handleSubmit}
                  disabled={!canSubmit}
                >
                  <Text style={[s.postBtnText, { color: canSubmit ? "#fff" : c.mutedForeground }]}>Post</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function FilterChip({
  label,
  active,
  onPress,
  c,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  c: { primary: string; muted: string; border: string; mutedForeground: string };
}) {
  return (
    <TouchableOpacity
      style={[s.filterChip, {
        backgroundColor: active ? c.primary + "15" : c.muted,
        borderColor: active ? c.primary : c.border,
      }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <Text style={[s.filterChipText, { color: active ? c.primary : c.mutedForeground }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.07)",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F4F4F7",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.07)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.55)", marginTop: 1 },

  section: { paddingHorizontal: 20, paddingTop: 18 },
  composeCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: "#FFFFFF",
    shadowColor: "#15101F",
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  composeIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  composeCtaText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  premiumPill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, borderWidth: 1,
  },
  premiumPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  filterBlock: { paddingTop: 20, paddingLeft: 20 },
  filterLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 10 },
  filterRow: { gap: 8, paddingRight: 20 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  filterChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  feed: { paddingHorizontal: 20, paddingTop: 20, gap: 16 },
  collabCard: {
    borderRadius: 20, borderWidth: 1, padding: 18, gap: 12,
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 3,
  },
  bizRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  bizLogo: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  bizLogoEmoji: { fontSize: 20 },
  bizLogoImg: { width: 40, height: 40, borderRadius: 12 },
  bizNameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  bizName: { flexShrink: 1, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  bizMeta: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 1 },
  postTime: { fontSize: 12, fontFamily: "Inter_400Regular" },

  collabTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tagChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1,
  },
  tagChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  collabBody: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  interestCountRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  interestCountText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  actionRow: { flexDirection: "row", alignItems: "center", gap: 12, borderTopWidth: 1, paddingTop: 14, marginTop: 2 },
  interestBtn: {
    flex: 2, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 12, borderRadius: 12, borderWidth: 1,
  },
  interestBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  messageBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 12, borderRadius: 12, borderWidth: 1,
  },
  messageBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  emptyState: {
    alignItems: "center", gap: 10, padding: 28, borderRadius: 20, borderWidth: 1,
  },
  emptyIcon: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },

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
  modalHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  modalTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  input: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  inputMulti: { minHeight: 100, textAlignVertical: "top" },
  composeLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  pickerRow: { gap: 8, paddingVertical: 2 },
  pickerChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  pickerChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  composeActions: { flexDirection: "row", gap: 12, marginTop: 8 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, borderWidth: 1, alignItems: "center" },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  postBtn: { flex: 2, paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  postBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
