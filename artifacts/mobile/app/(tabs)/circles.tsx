import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import BackgroundDecor from "@/components/BackgroundDecor";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import type { CircleRoom, CircleType, CircleVisibility } from "@/data/circleData";

// ─── Types & data ──────────────────────────────────────────────────────────

const TYPE_META: Record<CircleType, { label: string; icon: string; gradient: [string, string] }> = {
  social:   { label: "Social",   icon: "users",     gradient: ["#6C3BFF", "#4A90E2"] },
  business: { label: "Business", icon: "briefcase", gradient: ["#4A90E2", "#34C759"] },
};

// Map circle IDs to some fallback images
const CIRCLE_IMAGES: Record<string, any> = {
  c1: require("@/assets/images/venue_1.jpg"),
  c2: require("@/assets/images/venue_2.jpg"),
  s1: require("@/assets/images/venue_3.jpg"),
  s2: require("@/assets/images/venue_4.jpg"),
  s3: require("@/assets/images/venue_5.jpg"),
  s4: require("@/assets/images/venue_1.jpg"),
  s5: require("@/assets/images/venue_2.jpg"),
};

// ─── Screen ────────────────────────────────────────────────────────────────

export default function CirclesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 18 : insets.top;

  const { circleRooms, suggestedCircles, createCircleRoom, joinCircle } = useApp();
  const [showCreate, setShowCreate] = useState(false);

  // Group the couple's own circles by type so Social vs Business read clearly.
  const socialCircles = circleRooms.filter((c) => c.type === "social");
  const businessCircles = circleRooms.filter((c) => c.type === "business");

  // create-form state
  const [name, setName] = useState("");
  const [type, setType] = useState<CircleType>("social");
  const [visibility, setVisibility] = useState<CircleVisibility>("public");

  function openCreate() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setName("");
    setType("social");
    setVisibility("public");
    setShowCreate(true);
  }

  function handleCreate() {
    if (!name.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const id = createCircleRoom({ name: name.trim(), type, visibility });
    setShowCreate(false);
    router.push(`/circle/${id}`);
  }

  function openCircle(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/circle/${id}`);
  }

  function handleJoin(id: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    joinCircle(id);
  }

  return (
    <View style={ss.screen}>
      <BackgroundDecor variant="default" />
      {/* Header */}
      <View style={[ss.header, { paddingTop: topPad }]}>
        <View style={ss.headerInner}>
          <View>
            <Text style={ss.headerTitle}>Circles</Text>
            <Text style={ss.headerSub}>Your social & business groups</Text>
          </View>
          <TouchableOpacity style={ss.createBtn} onPress={openCreate} activeOpacity={0.85}>
            <View style={ss.createBtnContent}>
              <Feather name="plus" size={16} color="#fff" />
              <Text style={ss.createBtnText}>Create</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[ss.scroll, { paddingBottom: insets.bottom + 110 }]}
      >
        {circleRooms.length === 0 && suggestedCircles.length === 0 ? (
          <EmptyState onCreate={openCreate} />
        ) : (
          <>
            {circleRooms.length === 0 ? (
              <EmptyState onCreate={openCreate} compact />
            ) : (
              <>
                {socialCircles.length > 0 && (
                  <View style={ss.section}>
                    <SectionHeader type="social" count={socialCircles.length} />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ss.hScroll}>
                      {socialCircles.map((circle) => (
                        <CircleAvatar key={circle.id} circle={circle} onPress={() => openCircle(circle.id)} />
                      ))}
                    </ScrollView>
                  </View>
                )}
                {socialCircles.length > 0 && businessCircles.length > 0 && (
                  <View style={ss.divider} />
                )}
                {businessCircles.length > 0 && (
                  <View style={ss.section}>
                    <SectionHeader type="business" count={businessCircles.length} />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ss.hScroll}>
                      {businessCircles.map((circle) => (
                        <CircleAvatar key={circle.id} circle={circle} onPress={() => openCircle(circle.id)} />
                      ))}
                    </ScrollView>
                  </View>
                )}
              </>
            )}

            {circleRooms.length > 0 && suggestedCircles.length > 0 && (
              <View style={ss.divider} />
            )}
            {suggestedCircles.length > 0 && (
              <View style={ss.section}>
                <View style={ss.suggestedHead}>
                  <View style={ss.suggestedIcon}>
                    <Feather name="compass" size={13} color="#FF8C42" />
                  </View>
                  <Text style={ss.suggestedTitle}>Suggested Circles</Text>
                </View>
                <Text style={ss.suggestedSub}>Public circles you can join right now</Text>
                {suggestedCircles.map((circle) => (
                  <SuggestedRow key={circle.id} circle={circle} onJoin={() => handleJoin(circle.id)} />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* ── Create modal ── */}
      <Modal visible={showCreate} transparent animationType="slide" onRequestClose={() => setShowCreate(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={ss.modalRoot}
        >
          <TouchableOpacity style={ss.modalBackdrop} activeOpacity={1} onPress={() => setShowCreate(false)} />

          <View style={[ss.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={ss.sheetHandle} />
            <Text style={ss.sheetTitle}>Create a Circle</Text>

            {/* Name */}
            <Text style={ss.fieldLabel}>NAME</Text>
            <TextInput
              style={ss.input}
              placeholder="e.g. South London Socialites"
              placeholderTextColor="rgba(0,0,0,0.3)"
              value={name}
              onChangeText={setName}
              maxLength={40}
              autoFocus
            />

            {/* Type */}
            <Text style={ss.fieldLabel}>TYPE</Text>
            <View style={ss.optionRow}>
              {(["social", "business"] as CircleType[]).map((t) => {
                const meta = TYPE_META[t];
                const active = type === t;
                return (
                  <TouchableOpacity
                    key={t}
                    style={[ss.optionBtn, active && ss.optionBtnActive]}
                    activeOpacity={0.85}
                    onPress={() => { Haptics.selectionAsync(); setType(t); }}
                  >
                    <View style={ss.optionInner}>
                      <Feather name={meta.icon as any} size={18} color={active ? "#6C3BFF" : "rgba(0,0,0,0.5)"} />
                      <Text style={[ss.optionText, active && { color: "#000000" }]}>{meta.label}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Visibility */}
            <Text style={ss.fieldLabel}>VISIBILITY</Text>
            <View style={ss.optionRow}>
              {([
                { v: "public" as CircleVisibility,  icon: "globe", label: "Public",  sub: "Anyone can find & join" },
                { v: "private" as CircleVisibility, icon: "lock",  label: "Private", sub: "Invite only" },
              ]).map((opt) => {
                const active = visibility === opt.v;
                return (
                  <TouchableOpacity
                    key={opt.v}
                    style={[ss.visBtn, active && ss.visBtnActive]}
                    activeOpacity={0.85}
                    onPress={() => { Haptics.selectionAsync(); setVisibility(opt.v); }}
                  >
                    <Feather name={opt.icon as any} size={16} color={active ? "#6C3BFF" : "rgba(0,0,0,0.5)"} />
                    <Text style={[ss.visLabel, active && { color: "#000000" }]}>{opt.label}</Text>
                    <Text style={[ss.visSub, active && { color: "rgba(0,0,0,0.7)" }]}>{opt.sub}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Submit */}
            <TouchableOpacity
              style={[ss.submitBtn, !name.trim() && ss.submitBtnDisabled]}
              activeOpacity={name.trim() ? 0.85 : 1}
              onPress={handleCreate}
              disabled={!name.trim()}
            >
              <View style={[ss.submitContent, !name.trim() && { backgroundColor: "#D3C4F2" }]}>
                <Text style={[ss.submitText, !name.trim() && { color: "rgba(0,0,0,0.3)" }]}>
                  Create Circle
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// ─── Section header ──────────────────────────────────────────────────────────

function SectionHeader({ type, count }: { type: CircleType; count: number }) {
  const meta = TYPE_META[type];
  return (
    <View style={ss.sectionHead}>
      <View style={[ss.sectionIcon, { backgroundColor: meta.gradient[0] + "1A" }]}>
        <Feather name={meta.icon as any} size={13} color={meta.gradient[0]} />
      </View>
      <Text style={ss.sectionTitle}>{meta.label}</Text>
      <View style={[ss.sectionCount, { backgroundColor: "#D3C4F2" }]}>
        <Text style={ss.sectionCountText}>{count}</Text>
      </View>
    </View>
  );
}

// ─── Circle Avatar ───────────────────────────────────────────────────────────

function CircleAvatar({ circle, onPress }: { circle: CircleRoom; onPress: () => void }) {
  const meta = TYPE_META[circle.type];
  const imageSource = CIRCLE_IMAGES[circle.id];
  const initials = circle.name.substring(0, 2).toUpperCase();

  return (
    <TouchableOpacity style={ss.avatarCol} onPress={onPress} activeOpacity={0.8}>
      <View style={ss.avatarWrap}>
        {imageSource ? (
          <Image source={imageSource} style={ss.avatarImage} />
        ) : (
          <View style={[ss.avatarImage, { backgroundColor: "#D3C4F2", borderWidth: 1, borderColor: "rgba(108,59,255,0.34)" }]}>
            <Text style={ss.avatarInitials}>{initials}</Text>
          </View>
        )}
        <View style={[ss.avatarBadge, { backgroundColor: meta.gradient[0] }]}>
          <Feather name={meta.icon as any} size={10} color="#fff" />
        </View>
      </View>
      <Text style={ss.avatarName} numberOfLines={2}>{circle.name}</Text>
      <Text style={ss.avatarMembers}>{circle.memberCount} members</Text>
    </TouchableOpacity>
  );
}

// ─── Suggested row ───────────────────────────────────────────────────────────

function SuggestedRow({ circle, onJoin }: { circle: CircleRoom; onJoin: () => void }) {
  const meta = TYPE_META[circle.type];
  const imageSource = CIRCLE_IMAGES[circle.id];
  const initials = circle.name.substring(0, 2).toUpperCase();

  return (
    <View style={ss.suggestRow}>
      {imageSource ? (
        <Image source={imageSource} style={ss.rowIcon} />
      ) : (
        <View style={[ss.rowIcon, { backgroundColor: "#D3C4F2", borderWidth: 1, borderColor: "rgba(108,59,255,0.34)" }]}>
          <Text style={ss.avatarInitials}>{initials}</Text>
        </View>
      )}

      <View style={ss.rowMid}>
        <Text style={ss.rowName} numberOfLines={1}>{circle.name}</Text>
        {circle.description ? (
          <Text style={ss.suggestDesc} numberOfLines={2}>{circle.description}</Text>
        ) : null}
        <View style={ss.rowMeta}>
          <View style={[ss.tag, { backgroundColor: meta.gradient[0] + "14", borderColor: meta.gradient[0] + "55" }]}>
            <Text style={[ss.tagText, { color: meta.gradient[0] }]}>{meta.label}</Text>
          </View>
          <Text style={ss.rowMembers}>{circle.memberCount} member{circle.memberCount !== 1 ? "s" : ""}</Text>
        </View>
      </View>

      <TouchableOpacity style={ss.joinBtn} onPress={onJoin} activeOpacity={0.85}>
        <Feather name="plus" size={13} color="#4A90E2" />
        <Text style={ss.joinText}>Join</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────

function EmptyState({ onCreate, compact }: { onCreate: () => void; compact?: boolean }) {
  if (compact) {
    return (
      <View style={ss.emptyCompact}>
        <Text style={ss.emptyCompactTitle}>You haven't joined any circles yet</Text>
        <Text style={ss.emptyCompactSub}>Create one below, or join a suggested circle.</Text>
        <TouchableOpacity style={ss.emptyBtn} onPress={onCreate} activeOpacity={0.85}>
          <View style={ss.emptyBtnContent}>
            <Feather name="plus" size={16} color="#fff" />
            <Text style={ss.emptyBtnText}>Create a circle</Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  }
  return (
    <View style={ss.empty}>
      <View style={ss.emptyIcon}>
        <Feather name="users" size={30} color="#000000" />
      </View>
      <Text style={ss.emptyTitle}>No circles yet</Text>
      <Text style={ss.emptySub}>
        Create a social or business circle to start connecting with other couples.
      </Text>
      <TouchableOpacity style={ss.emptyBtn} onPress={onCreate} activeOpacity={0.85}>
        <View style={ss.emptyBtnContent}>
          <Feather name="plus" size={16} color="#fff" />
          <Text style={ss.emptyBtnText}>Create your first circle</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const ss = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFFFFF" },

  // Header
  header: { paddingHorizontal: 20, paddingBottom: 7, backgroundColor: "#FFFFFF" },
  headerInner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 2 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.5 },
  headerSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", marginTop: 2 },
  createBtn: { borderRadius: 14, overflow: "hidden" },
  createBtnContent: { backgroundColor: "#6C3BFF", flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14 },
  createBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },

  scroll: { padding: 20, gap: 24 },

  // Sections
  section: { gap: 12 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  sectionIcon: { width: 24, height: 24, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.2 },
  sectionCount: { borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2, minWidth: 20, alignItems: "center", borderWidth: 1, borderColor: "rgba(108,59,255,0.34)" },
  sectionCountText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  hScroll: { gap: 16, paddingRight: 16 },

  // Circle Avatar
  avatarCol: { width: 80, alignItems: "center", gap: 6 },
  avatarWrap: { position: "relative" },
  avatarImage: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  avatarInitials: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#000000" },
  avatarBadge: { position: "absolute", bottom: 0, right: 0, width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#FFFFFF" },
  avatarName: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#000000", textAlign: "center", lineHeight: 16 },
  avatarMembers: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", textAlign: "center" },

  // Divider / separators
  divider: { height: 1, backgroundColor: "rgba(108,59,255,0.18)", borderRadius: 1 },

  // Suggested
  suggestedHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  suggestedIcon: { width: 24, height: 24, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,140,66,0.16)" },
  suggestedTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.2 },
  suggestedSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", marginTop: -4, marginBottom: 8 },
  suggestRow: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "#DDD0F7", borderRadius: 18, padding: 14,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  suggestDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", lineHeight: 18 },
  joinBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "rgba(74,144,226,0.14)", borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: "rgba(74,144,226,0.4)",
  },
  joinText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#000000" },

  rowIcon: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  rowMid: { flex: 1, gap: 6 },
  rowName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000000" },
  rowMeta: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FFFFFF", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: "rgba(108,59,255,0.34)" },
  tagText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  rowMembers: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)" },

  // Empty state
  empty: { alignItems: "center", gap: 14, paddingHorizontal: 30, paddingTop: 70 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", backgroundColor: "#D3C4F2", borderWidth: 1, borderColor: "rgba(108,59,255,0.34)" },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#000000" },
  emptySub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", textAlign: "center", lineHeight: 22 },
  emptyBtn: { borderRadius: 14, overflow: "hidden", marginTop: 8 },
  emptyBtnContent: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 14, backgroundColor: "#6C3BFF" },
  emptyBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },

  // Compact empty state
  emptyCompact: {
    backgroundColor: "#DDD0F7", borderRadius: 18, padding: 20, gap: 8, alignItems: "center",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  emptyCompactTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000000", textAlign: "center" },
  emptyCompactSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", textAlign: "center", marginBottom: 6 },

  // Modal
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    backgroundColor: "#FFFFFF", borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 22, paddingTop: 12, gap: 8,
    shadowColor: "#6C3BFF", shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.14, shadowRadius: 10, elevation: 10,
  },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(108,59,255,0.28)", alignSelf: "center", marginBottom: 12 },
  sheetTitle: { fontSize: 22, fontFamily: "Inter_600SemiBold", color: "#000000", marginBottom: 8 },

  fieldLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1.2, color: "rgba(0,0,0,0.5)", marginTop: 12, marginBottom: 4 },
  input: {
    backgroundColor: "#D3C4F2", borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, fontFamily: "Inter_500Medium", color: "#000000",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },

  optionRow: { flexDirection: "row", gap: 10 },
  optionBtn: { flex: 1, borderRadius: 14, backgroundColor: "#D3C4F2", borderWidth: 1, borderColor: "rgba(108,59,255,0.34)" },
  optionBtnActive: { borderColor: "#6C3BFF", backgroundColor: "rgba(108,59,255,0.05)" },
  optionInner: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14 },
  optionText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "rgba(0,0,0,0.6)" },

  visBtn: {
    flex: 1, backgroundColor: "#D3C4F2", borderRadius: 14, padding: 14, gap: 4,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  visBtnActive: { borderColor: "#6C3BFF", backgroundColor: "rgba(108,59,255,0.05)" },
  visLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "rgba(0,0,0,0.6)", marginTop: 2 },
  visSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.4)" },

  submitBtn: { borderRadius: 14, overflow: "hidden", marginTop: 24 },
  submitBtnDisabled: { opacity: 0.7 },
  submitContent: { paddingVertical: 14, alignItems: "center", justifyContent: "center", backgroundColor: "#6C3BFF" },
  submitText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
