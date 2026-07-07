import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { LINK_PLATFORMS, type BusinessLinkType } from "@/constants/businessLinks";
import {
  CREATOR_CATEGORIES,
  CREATOR_FEATURES,
  CREATOR_GUIDELINES,
  CREATOR_PREMIUM_FEATURES,
  creatorCategoryLabel,
} from "@/data/creatorData";
import type { BusinessLink } from "@/constants/businessLinks";

const MAX_DESC = 220;

export default function CreatorScreen() {
  const router = useRouter();
  const { profile, applyCreator, updateCreatorProfile, removeCreator, isPremium, promptUpgrade } =
    useApp();

  const creator = profile?.creator;
  const status = creator?.status ?? "none";

  // ── Form state (used for both Apply and Edit) ──
  const [editing, setEditing] = useState(status === "none");
  const [categories, setCategories] = useState<string[]>(creator?.categories ?? []);
  const [description, setDescription] = useState(creator?.description ?? "");
  const [links, setLinks] = useState<BusinessLink[]>(creator?.links ?? []);
  const [linkType, setLinkType] = useState<BusinessLinkType>("instagram");
  const [linkUrl, setLinkUrl] = useState("");
  const [agreed, setAgreed] = useState(status !== "none");

  function toggleCategory(id: string) {
    Haptics.selectionAsync();
    setCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  }

  function addLink() {
    const url = linkUrl.trim();
    if (!url) return;
    Haptics.selectionAsync();
    setLinks((prev) => [...prev, { type: linkType, url }]);
    setLinkUrl("");
  }

  function removeLink(idx: number) {
    Haptics.selectionAsync();
    setLinks((prev) => prev.filter((_, i) => i !== idx));
  }

  function validate(): boolean {
    if (categories.length === 0) {
      Alert.alert("Pick a category", "Choose at least one content category for your creator profile.");
      return false;
    }
    if (description.trim().length < 10) {
      Alert.alert(
        "Tell us about your content",
        "Add a short description (at least 10 characters) of the content you plan to create.",
      );
      return false;
    }
    if (!agreed) {
      Alert.alert("Creator Guidelines", "Please agree to the DuoDate Creator Guidelines to continue.");
      return false;
    }
    return true;
  }

  function activateCreator() {
    if (!validate()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    applyCreator({ categories, description, links: links.length ? links : undefined });
    setEditing(false);
  }

  function saveEdits() {
    if (categories.length === 0) {
      Alert.alert("Pick a category", "Choose at least one content category for your creator profile.");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateCreatorProfile({
      categories,
      description: description.trim(),
      links: links.length ? links : undefined,
    });
    setEditing(false);
  }

  function confirmRemove() {
    Alert.alert(
      "Remove Creator status?",
      "Your Creator Badge and public creator profile will be removed. You can switch it back on any time.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            removeCreator();
            router.back();
          },
        },
      ],
    );
  }

  const linkTypeMeta = useMemo(
    () => LINK_PLATFORMS.find((t) => t.type === linkType),
    [linkType],
  );

  // ─────────────────────────────────────────────────────────────
  // FORM (apply or edit)
  // ─────────────────────────────────────────────────────────────
  function renderForm(mode: "apply" | "edit") {
    return (
      <>
        {mode === "apply" && (
          <>
            <View style={s.heroCard}>
              <View style={s.heroIcon}>
                <Text style={{ fontSize: 26 }}>🎬</Text>
              </View>
              <Text style={s.heroTitle}>Become a Creator</Text>
              <Text style={s.heroSub}>
                For Couples, Duos and Groups making public content on DuoDate —
                influencers, educators, entertainers, travel, fitness, lifestyle
                and community creators. No application or review — just switch it
                on. It's free.
              </Text>
              <View style={s.freePill}>
                <Feather name="gift" size={12} color="#248B3E" />
                <Text style={s.freePillText}>Free — switch on instantly</Text>
              </View>
            </View>
          </>
        )}

        <Text style={s.sectionTitle}>Content categories</Text>
        <Text style={s.sectionSub}>Pick one or more that match your content.</Text>
        <View style={s.chipsWrap}>
          {CREATOR_CATEGORIES.map((c) => {
            const on = categories.includes(c.id);
            return (
              <TouchableOpacity
                key={c.id}
                style={[s.chip, on && s.chipOn]}
                onPress={() => toggleCategory(c.id)}
                activeOpacity={0.85}
              >
                <Text style={[s.chipText, on && s.chipTextOn]}>
                  {c.emoji}  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={s.sectionTitle}>About your content</Text>
        <Text style={s.sectionSub}>What do you create and share?</Text>
        <TextInput
          style={s.textArea}
          value={description}
          onChangeText={(t) => setDescription(t.slice(0, MAX_DESC))}
          placeholder="e.g. We share date-night ideas and hidden gems across South London."
          placeholderTextColor={activeColors().mutedForeground}
          multiline
        />
        <Text style={s.counter}>{description.length}/{MAX_DESC}</Text>

        <Text style={s.sectionTitle}>Social links (optional)</Text>
        <Text style={s.sectionSub}>Link your existing accounts or website.</Text>
        {links.length > 0 && (
          <View style={s.linkList}>
            {links.map((l, i) => {
              const meta = LINK_PLATFORMS.find((t) => t.type === l.type);
              return (
                <View key={`${l.type}-${i}`} style={s.linkRow}>
                  <Feather name={(meta?.icon as any) ?? "link"} size={14} color={activeColors().accent} />
                  <Text style={s.linkRowText} numberOfLines={1}>
                    {l.url}
                  </Text>
                  <TouchableOpacity onPress={() => removeLink(i)} hitSlop={8}>
                    <Feather name="x" size={16} color={activeColors().mutedForeground} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
        <View style={s.linkAddRow}>
          <View style={s.linkTypeScroll}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {LINK_PLATFORMS.map((t) => {
                const on = t.type === linkType;
                return (
                  <TouchableOpacity
                    key={t.type}
                    style={[s.linkTypePill, on && s.linkTypePillOn]}
                    onPress={() => { Haptics.selectionAsync(); setLinkType(t.type); }}
                    activeOpacity={0.85}
                  >
                    <Feather name={t.icon as any} size={13} color={on ? "#fff" : "#000"} />
                    <Text style={[s.linkTypePillText, on && { color: "#fff" }]}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
        <View style={s.linkInputRow}>
          <TextInput
            style={s.linkInput}
            value={linkUrl}
            onChangeText={setLinkUrl}
            placeholder={`${linkTypeMeta?.label ?? "Link"} URL or handle`}
            placeholderTextColor={activeColors().mutedForeground}
            autoCapitalize="none"
          />
          <TouchableOpacity style={s.linkAddBtn} onPress={addLink} activeOpacity={0.85}>
            <Feather name="plus" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        {mode === "apply" && (
          <>
            <Text style={s.sectionTitle}>Creator Guidelines</Text>
            <View style={s.guidelinesCard}>
              {CREATOR_GUIDELINES.map((g) => (
                <View key={g} style={s.guidelineRow}>
                  <Feather name="check" size={14} color="#248B3E" />
                  <Text style={s.guidelineText}>{g}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity
              style={s.agreeRow}
              onPress={() => { Haptics.selectionAsync(); setAgreed((a) => !a); }}
              activeOpacity={0.8}
            >
              <View style={[s.checkbox, agreed && s.checkboxOn]}>
                {agreed && <Feather name="check" size={13} color="#fff" />}
              </View>
              <Text style={s.agreeText}>
                I agree to the DuoDate Creator Guidelines, and understand that
                breaching them may result in my Creator status being removed.
              </Text>
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity
          style={s.primaryBtn}
          onPress={mode === "apply" ? activateCreator : saveEdits}
          activeOpacity={0.85}
        >
          <Text style={s.primaryBtnText}>
            {mode === "apply" ? "Become a Creator" : "Save changes"}
          </Text>
        </TouchableOpacity>
        {mode === "edit" && (
          <TouchableOpacity
            style={s.secondaryBtn}
            onPress={() => { setEditing(false); }}
            activeOpacity={0.8}
          >
            <Text style={s.secondaryBtnText}>Cancel</Text>
          </TouchableOpacity>
        )}
      </>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // STATUS (creator active)
  // ─────────────────────────────────────────────────────────────
  function renderStatus() {
    return (
      <>
        <View style={[s.statusCard, s.statusApproved]}>
          <View style={[s.statusIcon, { backgroundColor: "#248B3E" }]}>
            <Feather name="check-circle" size={20} color="#fff" />
          </View>
          <Text style={s.statusTitle}>You're a Creator</Text>
          <Text style={s.statusSub}>
            Your Creator Badge now appears on your profile and public content.
          </Text>
          <TouchableOpacity
            style={s.previewBtn}
            onPress={() => router.push("/couple/me")}
            activeOpacity={0.85}
          >
            <Feather name="eye" size={14} color="#fff" />
            <Text style={s.previewBtnText}>Preview my profile</Text>
          </TouchableOpacity>
        </View>

        <Text style={s.sectionTitle}>Your creator profile</Text>
        <View style={s.card}>
          <Text style={s.cardLabel}>Categories</Text>
          <View style={s.chipsWrap}>
            {(creator?.categories ?? []).map((id) => (
              <View key={id} style={[s.chip, s.chipOn]}>
                <Text style={[s.chipText, s.chipTextOn]}>{creatorCategoryLabel(id)}</Text>
              </View>
            ))}
          </View>
          <View style={s.cardDivider} />
          <Text style={s.cardLabel}>About</Text>
          <Text style={s.cardValue}>{creator?.description || "—"}</Text>
          {creator?.links && creator.links.length > 0 && (
            <>
              <View style={s.cardDivider} />
              <Text style={s.cardLabel}>Links</Text>
              {creator.links.map((l, i) => {
                const meta = LINK_PLATFORMS.find((t) => t.type === l.type);
                return (
                  <View key={`${l.type}-${i}`} style={s.linkRow}>
                    <Feather name={(meta?.icon as any) ?? "link"} size={14} color={activeColors().accent} />
                    <Text style={s.linkRowText} numberOfLines={1}>{l.url}</Text>
                  </View>
                );
              })}
            </>
          )}
        </View>
        <TouchableOpacity style={s.editBtn} onPress={() => setEditing(true)} activeOpacity={0.8}>
          <Feather name="edit-2" size={14} color={activeColors().text} />
          <Text style={s.editBtnText}>Edit creator profile</Text>
        </TouchableOpacity>

        <Text style={s.sectionTitle}>Creator features</Text>
        <View style={s.card}>
          {CREATOR_FEATURES.map((f) => (
            <View key={f} style={s.featureRow}>
              <Feather name="check-circle" size={15} color="#248B3E" />
              <Text style={s.featureText}>{f}</Text>
            </View>
          ))}
        </View>

        <View style={s.premiumHeader}>
          <Text style={s.sectionTitle}>Premium creator tools</Text>
          {!isPremium && (
            <View style={s.premiumPill}>
              <Feather name="star" size={9} color="#4C29B3" />
              <Text style={s.premiumPillText}>Premium</Text>
            </View>
          )}
        </View>
        <Text style={s.sectionSub}>
          Verification stays free — these advanced tools are included with DuoDate Premium.
        </Text>
        <View style={s.card}>
          {CREATOR_PREMIUM_FEATURES.map((f) => (
            <View key={f} style={s.featureRow}>
              <Feather
                name={isPremium ? "check-circle" : "lock"}
                size={15}
                color={isPremium ? "#248B3E" : activeColors().mutedForeground}
              />
              <Text style={[s.featureText, !isPremium && { color: "rgba(0,0,0,0.5)" }]}>{f}</Text>
            </View>
          ))}
        </View>
        {!isPremium && (
          <TouchableOpacity
            style={s.upgradeBtn}
            activeOpacity={0.85}
            onPress={() =>
              promptUpgrade({
                title: "Unlock creator tools ✦",
                message:
                  "Upgrade to DuoDate Premium for advanced analytics, growth tools, priority placement and more.",
              })
            }
          >
            <Feather name="star" size={15} color="#fff" />
            <Text style={s.upgradeBtnText}>Unlock with Premium</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={s.removeBtn} onPress={confirmRemove} activeOpacity={0.8}>
          <Feather name="trash-2" size={14} color="#B32922" />
          <Text style={s.removeBtnText}>Remove Creator status</Text>
        </TouchableOpacity>
      </>
    );
  }

  return (
    <View style={s.container}>
      <PageHeader title="Creator Verification" subtitle="Get your free Creator Badge" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {status === "none"
          ? renderForm("apply")
          : editing
            ? renderForm("edit")
            : renderStatus()}
      </ScrollView>
    </View>
  );
}

const ACCENT_SOFT = "rgba(179,98,46,0.10)";

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  content: { padding: 16, paddingBottom: 64, gap: 10 },

  // Hero
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    padding: 18,
    alignItems: "center",
    gap: 8,
  },
  heroIcon: {
    width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center",
    backgroundColor: ACCENT_SOFT, borderWidth: 1, borderColor: c.border,
  },
  heroTitle: { fontSize: 19, fontFamily: "Inter_700Bold", color: c.text, textAlign: "center" },
  heroSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", lineHeight: 19 },
  freePill: {
    flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(36,139,62,0.10)",
    borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 2,
  },
  freePillText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.success },

  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: c.text, marginTop: 8, paddingHorizontal: 2 },
  sectionSub: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, paddingHorizontal: 2, marginBottom: 2 },

  // Chips
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1, borderColor: c.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: c.card,
  },
  chipOn: { backgroundColor: activeColors().accent, borderColor: activeColors().accent },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
  chipTextOn: { color: "#fff", fontFamily: "Inter_600SemiBold" },

  // Text area
  textArea: {
    borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 14, minHeight: 96,
    fontSize: 14, fontFamily: "Inter_400Regular", color: c.text, textAlignVertical: "top", backgroundColor: c.card,
  },
  counter: { fontSize: 11, fontFamily: "Inter_400Regular", color: activeColors().mutedForeground, alignSelf: "flex-end", marginTop: -4 },

  // Links
  linkList: { gap: 8, marginBottom: 4 },
  linkRow: {
    flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: c.border,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: c.card,
  },
  linkRowText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: c.text },
  linkAddRow: { marginBottom: 2 },
  linkTypeScroll: {},
  linkTypePill: {
    flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderColor: c.border,
    borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, marginRight: 8, backgroundColor: c.card,
  },
  linkTypePillOn: { backgroundColor: "#000000" },
  linkTypePillText: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: c.text },
  linkInputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  linkInput: {
    flex: 1, borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, fontFamily: "Inter_400Regular", color: c.text, backgroundColor: c.card,
  },
  linkAddBtn: {
    width: 44, height: 44, borderRadius: 12, backgroundColor: activeColors().accent, alignItems: "center", justifyContent: "center",
  },

  // Guidelines
  guidelinesCard: {
    borderWidth: 1, borderColor: c.border, borderRadius: 16, padding: 14, gap: 10, backgroundColor: c.card,
  },
  guidelineRow: { flexDirection: "row", alignItems: "flex-start", gap: 9 },
  guidelineText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 18 },
  agreeRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 2, marginTop: 4 },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center",
    backgroundColor: c.card,
  },
  checkboxOn: { backgroundColor: activeColors().accent, borderColor: activeColors().accent },
  agreeText: { flex: 1, fontSize: 13.5, fontFamily: "Inter_500Medium", color: c.text },

  // Buttons
  primaryBtn: { backgroundColor: activeColors().accent, borderRadius: 14, paddingVertical: 15, alignItems: "center", marginTop: 14 },
  primaryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  secondaryBtn: { paddingVertical: 12, alignItems: "center" },
  secondaryBtnText: { fontSize: 14, fontFamily: "Inter_500Medium", color: c.mutedForeground },

  // Status
  statusCard: {
    borderRadius: 20, borderWidth: 1, borderColor: c.border, padding: 18, alignItems: "center", gap: 8,
  },
  statusApproved: { backgroundColor: "rgba(36,139,62,0.07)" },
  previewBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
    backgroundColor: "#000000", borderRadius: 12, paddingVertical: 11, paddingHorizontal: 18, marginTop: 6,
  },
  previewBtnText: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
  statusIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  statusTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: c.text, textAlign: "center" },
  statusSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", lineHeight: 19 },

  card: { borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 14, backgroundColor: c.card, gap: 8 },
  cardLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
  cardValue: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 20 },
  cardDivider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(0,0,0,0.15)", marginVertical: 4 },

  editBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
    borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingVertical: 12, backgroundColor: c.card,
  },
  editBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },

  featureRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  featureText: { flex: 1, fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.text },

  premiumHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 },
  premiumPill: {
    flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(76,41,179,0.10)",
    borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2,
  },
  premiumPillText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: c.primary },
  upgradeBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: c.primary, borderRadius: 14, paddingVertical: 14,
  },
  upgradeBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },

  removeBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 14, marginTop: 6,
  },
  removeBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.destructive },
}));
