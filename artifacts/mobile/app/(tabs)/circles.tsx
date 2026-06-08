import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES } from "@/data/mockData";

// ─── Mock data ───────────────────────────────────────────────────────────────

interface Circle {
  id: string;
  name: string;
  type: "social" | "business" | "networking" | "adventure";
  memberCount: number;
  memberIds: string[];
  activity: string;
  nextEvent?: string;
  gradient: [string, string];
  isAdmin: boolean;
  private: boolean;
}

interface SuggestedCircle {
  id: string;
  name: string;
  type: "social" | "business" | "networking" | "adventure";
  memberCount: number;
  description: string;
  gradient: [string, string];
  matchScore: number;
  joined?: boolean;
}

const MY_CIRCLES: Circle[] = [
  {
    id: "c-s1",
    name: "South London Socialites",
    type: "social",
    memberCount: 6,
    memberIds: ["c1", "c3", "c6"],
    activity: "Games night at Draughts Peckham this Friday! 🎲",
    nextEvent: "Fri 14 Jun",
    gradient: ["#6C3BFF", "#4A90E2"],
    isAdmin: true,
    private: false,
  },
  {
    id: "c-b1",
    name: "Brixton Founders",
    type: "business",
    memberCount: 10,
    memberIds: ["c2", "c4", "c8"],
    activity: "Monthly dinner — June agenda: Fundraising & Growth",
    nextEvent: "Sat 22 Jun",
    gradient: ["#FF8C42", "#FF3B30"],
    isAdmin: false,
    private: true,
  },
  {
    id: "c-a1",
    name: "Weekend Adventurers",
    type: "adventure",
    memberCount: 8,
    memberIds: ["c5", "c7"],
    activity: "Hiking the North Downs Way next Sunday ⛰️",
    nextEvent: "Sun 16 Jun",
    gradient: ["#34C759", "#4A90E2"],
    isAdmin: false,
    private: false,
  },
];

const SUGGESTED: SuggestedCircle[] = [
  {
    id: "s1",
    name: "Foodie Adventures",
    type: "social",
    memberCount: 14,
    description: "Restaurant crawls, cooking classes & food markets across South London",
    gradient: ["#FF8C42", "#FFB347"],
    matchScore: 96,
  },
  {
    id: "s2",
    name: "Creative Professionals",
    type: "business",
    memberCount: 9,
    description: "Designers, musicians & makers growing their creative businesses together",
    gradient: ["#6C3BFF", "#8B5CF6"],
    matchScore: 88,
  },
  {
    id: "s3",
    name: "South London Dog Parents",
    type: "social",
    memberCount: 18,
    description: "Morning walks, dog-friendly brunches & park meetups with your pups",
    gradient: ["#34C759", "#10B981"],
    matchScore: 82,
  },
  {
    id: "s4",
    name: "Tech & Startup Couples",
    type: "networking",
    memberCount: 22,
    description: "Founders, engineers & investors building together",
    gradient: ["#4A90E2", "#0EA5E9"],
    matchScore: 74,
  },
];

const TYPE_META: Record<string, { label: string; icon: string; color: string }> = {
  social:     { label: "Social",     icon: "users",     color: "#6C3BFF" },
  business:   { label: "Business",   icon: "briefcase", color: "#FF8C42" },
  networking: { label: "Networking", icon: "link",      color: "#4A90E2" },
  adventure:  { label: "Adventure",  icon: "compass",   color: "#34C759" },
};

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function CirclesScreen() {
  const insets = useSafeAreaInsets();
  const { matches } = useApp();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 52 : insets.top;
  const [joined, setJoined] = useState<Set<string>>(new Set());

  function handleCreate() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      "Create a Circle",
      "Choose the type of circle you want to create:",
      [
        { text: "🎉 Social Circle",     onPress: () => confirmCreate("Social") },
        { text: "💼 Business Circle",   onPress: () => confirmCreate("Business") },
        { text: "⛰️  Adventure Circle",  onPress: () => confirmCreate("Adventure") },
        { text: "Cancel", style: "cancel" },
      ]
    );
  }

  function confirmCreate(type: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Circle Created! ✦", `Your new ${type} Circle is live. Invite your matches to join.`);
  }

  function handleJoin(id: string, name: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setJoined((prev) => new Set([...prev, id]));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Joined! ✦", `You've joined ${name}. Say hello to the group.`);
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
          <TouchableOpacity style={ss.createBtn} onPress={handleCreate} activeOpacity={0.8}>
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

        {/* ── My Circles ── */}
        <View style={ss.section}>
          <View style={ss.sectionHead}>
            <Text style={ss.sectionTitle}>My Circles</Text>
            <View style={ss.countBadge}>
              <Text style={ss.countBadgeText}>{MY_CIRCLES.length}</Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={ss.circleScroll}
          >
            {MY_CIRCLES.map((circle) => (
              <CircleCard key={circle.id} circle={circle} />
            ))}

            {/* Add circle card */}
            <TouchableOpacity style={ss.addCircleCard} onPress={handleCreate} activeOpacity={0.8}>
              <LinearGradient
                colors={["rgba(108,59,255,0.15)", "rgba(74,144,226,0.1)"]}
                style={ss.addCircleGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={ss.addCircleIcon}>
                  <Feather name="plus" size={22} color="#6C3BFF" />
                </View>
                <Text style={ss.addCircleText}>Start a{"\n"}new circle</Text>
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* ── Invite matches ── */}
        {matches.length > 0 && (
          <View style={ss.inviteSection}>
            <LinearGradient
              colors={["rgba(108,59,255,0.12)", "rgba(74,144,226,0.08)"]}
              style={ss.inviteCard}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={ss.inviteLeft}>
                <View style={ss.inviteAvatars}>
                  {MOCK_COUPLES.filter((c) => matches.includes(c.id)).slice(0, 3).map((c, i) => (
                    <View
                      key={c.id}
                      style={[ss.inviteAvatar, { marginLeft: i > 0 ? -10 : 0, zIndex: 3 - i }]}
                    >
                      {c.photoUrl ? (
                        <Image source={{ uri: c.photoUrl }} style={ss.inviteAvatarImg} />
                      ) : (
                        <LinearGradient
                          colors={c.gradientColors as [string, string]}
                          style={ss.inviteAvatarGrad}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                        >
                          <Text style={ss.inviteAvatarInitials}>
                            {c.names[0][0]}{c.names[1][0]}
                          </Text>
                        </LinearGradient>
                      )}
                    </View>
                  ))}
                </View>
                <View>
                  <Text style={ss.inviteTitle}>Invite your matches</Text>
                  <Text style={ss.inviteSub}>{matches.length} couple{matches.length !== 1 ? "s" : ""} ready to join</Text>
                </View>
              </View>
              <TouchableOpacity
                style={ss.inviteBtn}
                onPress={() => router.push("/(tabs)/messages" as any)}
                activeOpacity={0.8}
              >
                <Text style={ss.inviteBtnText}>Invite</Text>
                <Feather name="arrow-right" size={14} color="#9B7BFF" />
              </TouchableOpacity>
            </LinearGradient>
          </View>
        )}

        {/* ── Suggested for You ── */}
        <View style={ss.section}>
          <View style={ss.sectionHead}>
            <Text style={ss.sectionTitle}>Suggested for You</Text>
            <Text style={ss.sectionSub}>Based on your interests</Text>
          </View>

          <View style={ss.suggestedList}>
            {SUGGESTED.map((circ) => {
              const meta = TYPE_META[circ.type];
              const isJoined = joined.has(circ.id);
              return (
                <View key={circ.id} style={ss.suggestedCard}>
                  <LinearGradient
                    colors={[circ.gradient[0] + "30", circ.gradient[1] + "18"]}
                    style={ss.suggestedLeft}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Feather name={meta.icon as any} size={20} color={circ.gradient[0]} />
                  </LinearGradient>

                  <View style={ss.suggestedMid}>
                    <View style={ss.suggestedTitleRow}>
                      <Text style={ss.suggestedName} numberOfLines={1}>{circ.name}</Text>
                      <View style={[ss.matchScorePill, { backgroundColor: circ.gradient[0] + "25" }]}>
                        <Text style={[ss.matchScoreText, { color: circ.gradient[0] }]}>
                          {circ.matchScore}% match
                        </Text>
                      </View>
                    </View>
                    <Text style={ss.suggestedDesc} numberOfLines={2}>{circ.description}</Text>
                    <View style={ss.suggestedMeta}>
                      <View style={[ss.typePill, { backgroundColor: meta.color + "18" }]}>
                        <Feather name={meta.icon as any} size={9} color={meta.color} />
                        <Text style={[ss.typePillText, { color: meta.color }]}>{meta.label}</Text>
                      </View>
                      <Feather name="users" size={11} color="rgba(255,255,255,0.35)" />
                      <Text style={ss.memberCountText}>{circ.memberCount} couples</Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[ss.joinBtn, isJoined && ss.joinBtnDone]}
                    onPress={() => !isJoined && handleJoin(circ.id, circ.name)}
                    activeOpacity={isJoined ? 1 : 0.8}
                  >
                    {isJoined ? (
                      <Feather name="check" size={16} color="#34C759" />
                    ) : (
                      <LinearGradient
                        colors={circ.gradient}
                        style={ss.joinBtnGrad}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <Text style={ss.joinBtnText}>Join</Text>
                      </LinearGradient>
                    )}
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </View>

        {/* ── What are Circles? ── */}
        <View style={ss.explainerCard}>
          <LinearGradient
            colors={["#1C0A45", "#0D0020"]}
            style={ss.explainerGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={ss.explainerDecor1} />
            <View style={ss.explainerDecor2} />
            <Text style={ss.explainerEmoji}>✦</Text>
            <Text style={ss.explainerTitle}>What are Circles?</Text>
            <Text style={ss.explainerBody}>
              Circles are private groups of 2–20 couples who share interests and organise social events together.
              Create a Social Circle for casual hangouts, or a Business Circle to build your professional network.
            </Text>
            <View style={ss.explainerPills}>
              {["Games Nights", "Restaurant Crawls", "Networking Dinners", "Adventures"].map((label) => (
                <View key={label} style={ss.explainerPill}>
                  <Text style={ss.explainerPillText}>{label}</Text>
                </View>
              ))}
            </View>
          </LinearGradient>
        </View>

      </ScrollView>
    </View>
  );
}

// ─── Circle card (horizontal scroll) ─────────────────────────────────────────

function CircleCard({ circle }: { circle: Circle }) {
  const meta = TYPE_META[circle.type];
  const members = MOCK_COUPLES.filter((c) => circle.memberIds.includes(c.id));

  return (
    <TouchableOpacity
      style={ss.circleCard}
      activeOpacity={0.88}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Alert.alert(circle.name, circle.activity + (circle.nextEvent ? `\n\nNext event: ${circle.nextEvent}` : ""));
      }}
    >
      {/* Gradient header */}
      <LinearGradient
        colors={circle.gradient}
        style={ss.circleTop}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={ss.circleTopRow}>
          <View style={[ss.circleTypePill, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
            <Feather name={meta.icon as any} size={10} color="#fff" />
            <Text style={ss.circleTypePillText}>{meta.label}</Text>
          </View>
          {circle.isAdmin && (
            <View style={ss.adminBadge}>
              <Feather name="shield" size={9} color="#FFD700" />
              <Text style={ss.adminBadgeText}>Admin</Text>
            </View>
          )}
        </View>
        <Text style={ss.circleName} numberOfLines={2}>{circle.name}</Text>
        <View style={ss.circleAvatarRow}>
          {members.slice(0, 3).map((m, i) => (
            <View key={m.id} style={[ss.circleAvatar, { marginLeft: i > 0 ? -8 : 0 }]}>
              {m.photoUrl ? (
                <Image source={{ uri: m.photoUrl }} style={ss.circleAvatarImg} />
              ) : (
                <LinearGradient
                  colors={m.gradientColors as [string, string]}
                  style={ss.circleAvatarGrad}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                />
              )}
            </View>
          ))}
          <Text style={ss.circleMemberCount}>{circle.memberCount} members</Text>
        </View>
      </LinearGradient>

      {/* Bottom info */}
      <View style={ss.circleBottom}>
        <Text style={ss.circleActivity} numberOfLines={2}>{circle.activity}</Text>
        {circle.nextEvent && (
          <View style={ss.nextEventRow}>
            <Feather name="calendar" size={10} color="#9B7BFF" />
            <Text style={ss.nextEventText}>{circle.nextEvent}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const ss = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0D0020" },

  // Header
  header: { paddingHorizontal: 18, paddingBottom: 12 },
  headerInner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 10 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)", marginTop: 2 },
  createBtn: { borderRadius: 20, overflow: "hidden" },
  createBtnGrad: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9 },
  createBtnText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff" },

  scroll: { paddingTop: 8, gap: 0 },

  // Section
  section: { marginBottom: 8 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 18, paddingVertical: 12 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#fff" },
  sectionSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)", marginLeft: "auto" },
  countBadge: {
    backgroundColor: "rgba(108,59,255,0.3)", borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.4)",
  },
  countBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#9B7BFF" },

  // Horizontal circle scroll
  circleScroll: { paddingHorizontal: 18, gap: 12 },

  // Circle card
  circleCard: {
    width: 190, borderRadius: 20, overflow: "hidden",
    backgroundColor: "#140830",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.2)",
    shadowColor: "#6C3BFF", shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2, shadowRadius: 14, elevation: 6,
  },
  circleTop: { padding: 14, gap: 8 },
  circleTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  circleTypePill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  circleTypePillText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#fff" },
  adminBadge: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(255,215,0,0.2)", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  adminBadgeText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#FFD700" },
  circleName: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff", lineHeight: 20 },
  circleAvatarRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  circleAvatar: { width: 26, height: 26, borderRadius: 13, overflow: "hidden", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.3)" },
  circleAvatarImg: { width: "100%", height: "100%", resizeMode: "cover" },
  circleAvatarGrad: { width: "100%", height: "100%" },
  circleMemberCount: { fontSize: 10, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.7)", marginLeft: 4 },
  circleBottom: { padding: 12, gap: 6 },
  circleActivity: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.65)", lineHeight: 16 },
  nextEventRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  nextEventText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#9B7BFF" },

  // Add circle card
  addCircleCard: { width: 120, borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: "rgba(108,59,255,0.25)" },
  addCircleGrad: { flex: 1, alignItems: "center", justifyContent: "center", padding: 14, gap: 10, minHeight: 160 },
  addCircleIcon: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "rgba(108,59,255,0.2)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.4)",
  },
  addCircleText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.5)", textAlign: "center", lineHeight: 17 },

  // Invite matches
  inviteSection: { paddingHorizontal: 18, marginBottom: 8 },
  inviteCard: { borderRadius: 18, padding: 16, flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: "rgba(108,59,255,0.2)" },
  inviteLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  inviteAvatars: { flexDirection: "row" },
  inviteAvatar: { width: 32, height: 32, borderRadius: 16, overflow: "hidden", borderWidth: 1.5, borderColor: "#0D0020" },
  inviteAvatarImg: { width: "100%", height: "100%", resizeMode: "cover" },
  inviteAvatarGrad: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  inviteAvatarInitials: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#fff" },
  inviteTitle: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff" },
  inviteSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.45)", marginTop: 1 },
  inviteBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: "rgba(108,59,255,0.35)", backgroundColor: "rgba(108,59,255,0.1)" },
  inviteBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#9B7BFF" },

  // Suggested list
  suggestedList: { paddingHorizontal: 18, gap: 10 },
  suggestedCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#140830", borderRadius: 18, padding: 14,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.15)",
  },
  suggestedLeft: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  suggestedMid: { flex: 1, gap: 4 },
  suggestedTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  suggestedName: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#fff", flex: 1 },
  matchScorePill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  matchScoreText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  suggestedDesc: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)", lineHeight: 16 },
  suggestedMeta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  typePill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  typePillText: { fontSize: 9, fontFamily: "Inter_700Bold" },
  memberCountText: { fontSize: 10, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.35)" },
  joinBtn: { width: 48, height: 48, borderRadius: 14, overflow: "hidden", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(52,199,89,0)", backgroundColor: "transparent" },
  joinBtnDone: { borderColor: "rgba(52,199,89,0.3)", backgroundColor: "rgba(52,199,89,0.1)" },
  joinBtnGrad: { flex: 1, width: "100%", alignItems: "center", justifyContent: "center", borderRadius: 14 },
  joinBtnText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff" },

  // Explainer
  explainerCard: { marginHorizontal: 18, marginTop: 8, borderRadius: 22, overflow: "hidden", borderWidth: 1, borderColor: "rgba(108,59,255,0.25)" },
  explainerGrad: { padding: 22, gap: 8 },
  explainerDecor1: { position: "absolute", width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(108,59,255,0.08)", top: -60, right: -50 },
  explainerDecor2: { position: "absolute", width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(74,144,226,0.06)", bottom: -30, left: -30 },
  explainerEmoji: { fontSize: 20, color: "#9B7BFF" },
  explainerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#fff" },
  explainerBody: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.55)", lineHeight: 21 },
  explainerPills: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 4 },
  explainerPill: { backgroundColor: "rgba(108,59,255,0.2)", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: "rgba(108,59,255,0.35)" },
  explainerPillText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#9B7BFF" },
});
