import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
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

// ─── Types & data ──────────────────────────────────────────────────────────

type CircleType = "social" | "business";
type Visibility = "public" | "private";

interface Circle {
  id: string;
  name: string;
  type: CircleType;
  visibility: Visibility;
  memberCount: number;
}

const TYPE_META: Record<CircleType, { label: string; icon: string; gradient: [string, string] }> = {
  social:   { label: "Social",   icon: "users",     gradient: ["#6C3BFF", "#4A90E2"] },
  business: { label: "Business", icon: "briefcase", gradient: ["#FF8C42", "#FF3B30"] },
};

const INITIAL_CIRCLES: Circle[] = [
  { id: "c1", name: "South London Socialites", type: "social",   visibility: "public",  memberCount: 6 },
  { id: "c2", name: "Brixton Founders",        type: "business", visibility: "private", memberCount: 10 },
];

// ─── Screen ────────────────────────────────────────────────────────────────

export default function CirclesScreen() {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 52 : insets.top;

  const [circles, setCircles] = useState<Circle[]>(INITIAL_CIRCLES);
  const [showCreate, setShowCreate] = useState(false);

  // create-form state
  const [name, setName] = useState("");
  const [type, setType] = useState<CircleType>("social");
  const [visibility, setVisibility] = useState<Visibility>("public");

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
    setCircles((prev) => [
      {
        id: Date.now().toString() + Math.random(),
        name: name.trim(),
        type,
        visibility,
        memberCount: 1,
      },
      ...prev,
    ]);
    setShowCreate(false);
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
        {circles.length === 0 ? (
          <EmptyState onCreate={openCreate} />
        ) : (
          circles.map((circle) => <CircleRow key={circle.id} circle={circle} />)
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
                { v: "public" as Visibility,  icon: "globe", label: "Public",  sub: "Anyone can find & join" },
                { v: "private" as Visibility, icon: "lock",  label: "Private", sub: "Invite only" },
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

// ─── Circle row ──────────────────────────────────────────────────────────────

function CircleRow({ circle }: { circle: Circle }) {
  const meta = TYPE_META[circle.type];
  return (
    <View style={ss.row}>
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
    </View>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────

function EmptyState({ onCreate }: { onCreate: () => void }) {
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

  scroll: { padding: 16, gap: 10 },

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
