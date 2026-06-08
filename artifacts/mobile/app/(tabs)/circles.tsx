import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import type { CircleRoom, CircleType, CircleVisibility } from "@/data/circleData";

// ─── Types & data ──────────────────────────────────────────────────────────

const TYPE_META: Record<CircleType, { label: string; icon: string; gradient: [string, string] }> = {
  social:   { label: "Social",   icon: "users",     gradient: ["#6C3BFF", "#4A90E2"] },
  business: { label: "Business", icon: "briefcase", gradient: ["#FF8C42", "#FF3B30"] },
};

// ─── Screen ────────────────────────────────────────────────────────────────

export default function CirclesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 52 : insets.top;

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
      {/* Header */}
      <LinearGradient
        colors={["#1A0840", "#0D0020"]}
        style={[ss.header, { paddingTop: topPad }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      >
        <View style={ss.headerInner}>
          <View>
            <Text style={ss.headerTitle}>Circles</Text>
            <Text style={ss.headerSub}>Your social & business groups</Text>
          </View>
          <TouchableOpacity style={ss.createBtn} onPress={openCreate} activeOpacity={0.85}>
            <LinearGradient
              colors={["#6C3BFF", "#4A90E2"]}
              style={ss.createBtnGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Feather name="plus" size={16} color="#fff" />
              <Text style={ss.createBtnText}>Create</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>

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
                    {socialCircles.map((circle) => (
                      <CircleRow key={circle.id} circle={circle} onPress={() => openCircle(circle.id)} />
                    ))}
                  </View>
                )}
                {businessCircles.length > 0 && (
                  <View style={ss.section}>
                    <SectionHeader type="business" count={businessCircles.length} />
                    {businessCircles.map((circle) => (
                      <CircleRow key={circle.id} circle={circle} onPress={() => openCircle(circle.id)} />
                    ))}
                  </View>
                )}
              </>
            )}

            {suggestedCircles.length > 0 && (
              <View style={ss.section}>
                <View style={ss.suggestedHead}>
                  <Feather name="compass" size={15} color="#9B7BFF" />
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
              placeholderTextColor="rgba(255,255,255,0.3)"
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
                    style={ss.optionBtn}
                    activeOpacity={0.85}
                    onPress={() => { Haptics.selectionAsync(); setType(t); }}
                  >
                    {active ? (
                      <LinearGradient colors={meta.gradient} style={ss.optionInner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                        <Feather name={meta.icon as any} size={18} color="#fff" />
                        <Text style={[ss.optionText, { color: "#fff" }]}>{meta.label}</Text>
                      </LinearGradient>
                    ) : (
                      <View style={[ss.optionInner, ss.optionInactive]}>
                        <Feather name={meta.icon as any} size={18} color="rgba(255,255,255,0.5)" />
                        <Text style={ss.optionText}>{meta.label}</Text>
                      </View>
                    )}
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
                    <Feather name={opt.icon as any} size={16} color={active ? "#9B7BFF" : "rgba(255,255,255,0.5)"} />
                    <Text style={[ss.visLabel, active && { color: "#fff" }]}>{opt.label}</Text>
                    <Text style={ss.visSub}>{opt.sub}</Text>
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
              <LinearGradient
                colors={name.trim() ? ["#6C3BFF", "#4A90E2"] : ["#2A1A55", "#2A1A55"]}
                style={ss.submitGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={[ss.submitText, !name.trim() && { color: "rgba(255,255,255,0.3)" }]}>
                  Create Circle
                </Text>
              </LinearGradient>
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
      <LinearGradient colors={meta.gradient} style={ss.sectionIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <Feather name={meta.icon as any} size={13} color="#fff" />
      </LinearGradient>
      <Text style={ss.sectionTitle}>{meta.label}</Text>
      <View style={[ss.sectionCount, { backgroundColor: meta.gradient[0] + "22" }]}>
        <Text style={[ss.sectionCountText, { color: meta.gradient[0] }]}>{count}</Text>
      </View>
    </View>
  );
}

// ─── Circle row ──────────────────────────────────────────────────────────────

function CircleRow({ circle, onPress }: { circle: CircleRoom; onPress: () => void }) {
  const meta = TYPE_META[circle.type];
  return (
    <TouchableOpacity style={ss.row} onPress={onPress} activeOpacity={0.8}>
      <LinearGradient colors={meta.gradient} style={ss.rowIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <Feather name={meta.icon as any} size={20} color="#fff" />
      </LinearGradient>

      <View style={ss.rowMid}>
        <Text style={ss.rowName} numberOfLines={1}>{circle.name}</Text>
        <View style={ss.rowMeta}>
          <View style={[ss.tag, { backgroundColor: meta.gradient[0] + "20" }]}>
            <Text style={[ss.tagText, { color: meta.gradient[0] }]}>{meta.label}</Text>
          </View>
          <View style={ss.tag}>
            <Feather
              name={circle.visibility === "public" ? "globe" : "lock"}
              size={9}
              color="rgba(255,255,255,0.5)"
            />
            <Text style={ss.tagTextMuted}>
              {circle.visibility === "public" ? "Public" : "Private"}
            </Text>
          </View>
          <Text style={ss.rowMembers}>· {circle.memberCount} member{circle.memberCount !== 1 ? "s" : ""}</Text>
        </View>
      </View>

      <Feather name="chevron-right" size={18} color="rgba(255,255,255,0.2)" />
    </TouchableOpacity>
  );
}

// ─── Suggested row ───────────────────────────────────────────────────────────

function SuggestedRow({ circle, onJoin }: { circle: CircleRoom; onJoin: () => void }) {
  const meta = TYPE_META[circle.type];
  return (
    <View style={ss.suggestRow}>
      <LinearGradient colors={meta.gradient} style={ss.rowIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <Feather name={meta.icon as any} size={20} color="#fff" />
      </LinearGradient>

      <View style={ss.rowMid}>
        <Text style={ss.rowName} numberOfLines={1}>{circle.name}</Text>
        {circle.description ? (
          <Text style={ss.suggestDesc} numberOfLines={2}>{circle.description}</Text>
        ) : null}
        <View style={ss.rowMeta}>
          <View style={[ss.tag, { backgroundColor: meta.gradient[0] + "20" }]}>
            <Text style={[ss.tagText, { color: meta.gradient[0] }]}>{meta.label}</Text>
          </View>
          <Text style={ss.rowMembers}>{circle.memberCount} member{circle.memberCount !== 1 ? "s" : ""}</Text>
        </View>
      </View>

      <TouchableOpacity style={ss.joinBtn} onPress={onJoin} activeOpacity={0.85}>
        <Feather name="plus" size={13} color="#9B7BFF" />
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
          <LinearGradient colors={["#6C3BFF", "#4A90E2"]} style={ss.emptyBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Feather name="plus" size={16} color="#fff" />
            <Text style={ss.emptyBtnText}>Create a circle</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  }
  return (
    <View style={ss.empty}>
      <LinearGradient colors={["#6C3BFF", "#4A90E2"]} style={ss.emptyIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <Feather name="users" size={30} color="#fff" />
      </LinearGradient>
      <Text style={ss.emptyTitle}>No circles yet</Text>
      <Text style={ss.emptySub}>
        Create a social or business circle to start connecting with other couples.
      </Text>
      <TouchableOpacity style={ss.emptyBtn} onPress={onCreate} activeOpacity={0.85}>
        <LinearGradient colors={["#6C3BFF", "#4A90E2"]} style={ss.emptyBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <Feather name="plus" size={16} color="#fff" />
          <Text style={ss.emptyBtnText}>Create your first circle</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const ss = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0D0020" },

  // Header
  header: { paddingHorizontal: 18, paddingBottom: 14 },
  headerInner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 10 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)", marginTop: 2 },
  createBtn: { borderRadius: 20, overflow: "hidden" },
  createBtnGrad: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9 },
  createBtnText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff" },

  scroll: { padding: 16, gap: 22 },

  // Sections
  section: { gap: 10 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
  sectionIcon: { width: 24, height: 24, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.2 },
  sectionCount: { borderRadius: 8, paddingHorizontal: 7, paddingVertical: 1, minWidth: 20, alignItems: "center" },
  sectionCountText: { fontSize: 11, fontFamily: "Inter_700Bold" },

  // Suggested
  suggestedHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  suggestedTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.2 },
  suggestedSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)", marginTop: -4, marginBottom: 2 },
  suggestRow: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "#140830", borderRadius: 18, padding: 14,
    borderWidth: 1, borderColor: "rgba(155,123,255,0.18)",
  },
  suggestDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)", lineHeight: 17 },
  joinBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "rgba(155,123,255,0.14)", borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: "rgba(155,123,255,0.35)",
  },
  joinText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#9B7BFF" },

  // Circle row
  row: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "#140830", borderRadius: 18, padding: 14,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.15)",
  },
  rowIcon: { width: 50, height: 50, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  rowMid: { flex: 1, gap: 6 },
  rowName: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff" },
  rowMeta: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  tagTextMuted: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.5)" },
  rowMembers: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.35)" },

  // Empty state
  empty: { alignItems: "center", gap: 14, paddingHorizontal: 30, paddingTop: 70 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 19, fontFamily: "Inter_700Bold", color: "#fff" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.45)", textAlign: "center", lineHeight: 20 },
  emptyBtn: { borderRadius: 16, overflow: "hidden", marginTop: 6 },
  emptyBtnGrad: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 14 },
  emptyBtnText: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#fff" },

  // Compact empty state (shown above suggestions)
  emptyCompact: {
    backgroundColor: "#140830", borderRadius: 18, padding: 18, gap: 6, alignItems: "center",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.15)",
  },
  emptyCompactTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff", textAlign: "center" },
  emptyCompactSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.45)", textAlign: "center", marginBottom: 4 },

  // Modal
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: {
    backgroundColor: "#160A38", borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 22, paddingTop: 12, gap: 8,
    borderTopWidth: 1, borderColor: "rgba(108,59,255,0.3)",
  },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.2)", alignSelf: "center", marginBottom: 8 },
  sheetTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#fff", marginBottom: 4 },

  fieldLabel: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 1.2, color: "rgba(255,255,255,0.4)", marginTop: 8, marginBottom: 2 },
  input: {
    backgroundColor: "#0D0020", borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, fontFamily: "Inter_500Medium", color: "#fff",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.25)",
  },

  optionRow: { flexDirection: "row", gap: 10 },
  optionBtn: { flex: 1, borderRadius: 14, overflow: "hidden" },
  optionInner: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14 },
  optionInactive: { backgroundColor: "#0D0020", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
  optionText: { fontSize: 14, fontFamily: "Inter_700Bold", color: "rgba(255,255,255,0.6)" },

  visBtn: {
    flex: 1, backgroundColor: "#0D0020", borderRadius: 14, padding: 14, gap: 3,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
  },
  visBtnActive: { borderColor: "#6C3BFF", backgroundColor: "rgba(108,59,255,0.12)" },
  visLabel: { fontSize: 14, fontFamily: "Inter_700Bold", color: "rgba(255,255,255,0.7)", marginTop: 2 },
  visSub: { fontSize: 10, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)" },

  submitBtn: { borderRadius: 16, overflow: "hidden", marginTop: 16 },
  submitBtnDisabled: { opacity: 0.7 },
  submitGrad: { paddingVertical: 16, alignItems: "center", justifyContent: "center" },
  submitText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
});
