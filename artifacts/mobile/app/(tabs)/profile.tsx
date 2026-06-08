import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useApp } from "@/context/AppContext";
import { ACHIEVEMENTS } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";

const SW = Dimensions.get("window").width;
const MEDIA_GAP = 4;
const MEDIA_COLS = 3;
const MEDIA_SIZE = Math.floor((SW - 32 - MEDIA_GAP * (MEDIA_COLS - 1)) / MEDIA_COLS);

function isVideoUri(uri: string) {
  const lower = uri.toLowerCase();
  return lower.includes(".mp4") || lower.includes(".mov") || lower.includes(".m4v") || lower.includes("video");
}

const INTEREST_PALETTE = [
  ["#6C3BFF", "#8B5CF6"],
  ["#4A90E2", "#60A5FA"],
  ["#FF8C42", "#FB923C"],
  ["#34C759", "#4ADE80"],
  ["#FF3B30", "#F87171"],
  ["#007AFF", "#38BDF8"],
  ["#FF2D55", "#FB7185"],
  ["#5856D6", "#818CF8"],
  ["#FF9500", "#FBBF24"],
  ["#30B0C7", "#22D3EE"],
];

const MATCH_META: Record<string, { icon: string; label: string; color: string }> = {
  "double-date": { icon: "coffee",    label: "Double Dates",  color: "#FF8C42" },
  networking:    { icon: "briefcase", label: "Networking",    color: "#4A90E2" },
  friendship:    { icon: "heart",     label: "Friendship",    color: "#FF3B30" },
  social:        { icon: "star",      label: "Social Fun",    color: "#6C3BFF" },
};

const SETTINGS_ROWS = [
  { icon: "edit-2",      label: "Edit Profile",     sub: "Update names, interests & vibe",      section: "account" },
  { icon: "calendar",    label: "My Bookings",       sub: "View your experience bookings",       section: "account" },
  { icon: "bell",        label: "Notifications",     sub: "Alerts, reminders & updates",         section: "account" },
  { icon: "shield",      label: "Privacy & Safety",  sub: "Block list, data & visibility",       section: "support" },
  { icon: "help-circle", label: "Help & Support",    sub: "FAQ, contact us & feedback",          section: "support" },
];

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, matches, liked, streakDays, photos, addPhoto, removePhoto } = useApp();
  const router = useRouter();
  const [mediaLoading, setMediaLoading] = useState(false);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (!profile) return null;

  const coupleLevel   = profile.coupleLevel + Math.floor(matches.length / 2);
  const xpProgress    = (matches.length % 5) / 5;
  const xpToNext      = 5 - (matches.length % 5);
  const initials      = profile.name1[0].toUpperCase() + profile.name2[0].toUpperCase();
  const earnedCount   = ACHIEVEMENTS.filter((a) => a.earned).length;

  const accountLabel = profile.accountType === "friends" ? "Friends" :
                       profile.accountType === "group"   ? "Group"   : "Couple";
  const accountEmoji = profile.accountType === "friends" ? "👯" :
                       profile.accountType === "group"   ? "🎉"    : "💑";

  async function handleAddMedia() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow photo/video library access.");
      return;
    }
    setMediaLoading(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsEditing: false,
        quality: 0.85,
      });
      if (!result.canceled && result.assets[0]) {
        addPhoto(result.assets[0].uri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } finally {
      setMediaLoading(false);
    }
  }

  function handleLongPressMedia(uri: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Remove Media", "Remove this from your profile?", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removePhoto(uri) },
    ]);
  }

  function handleSetting(label: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (label === "My Bookings") { router.push("/bookings"); return; }
    Alert.alert(label, "This feature is coming in the next update.");
  }

  function handleReset() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Reset Profile", "This will clear all data and restart onboarding.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: async () => {
        await AsyncStorage.clear();
        router.replace("/onboarding");
      }},
    ]);
  }

  return (
    <ScrollView
      style={[s.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >

      {/* ─── HERO ─── */}
      <LinearGradient
        colors={["#3A1590", "#6C3BFF", "#4A90E2"]}
        style={[s.hero, { paddingTop: topPad + 12 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={s.heroDecor1} />
        <View style={s.heroDecor2} />

        {/* Top row: level + settings */}
        <View style={s.heroTopRow}>
          <View style={s.levelBadge}>
            <Feather name="zap" size={11} color="#fff" />
            <Text style={s.levelBadgeText}>Level {coupleLevel}</Text>
          </View>
          <TouchableOpacity
            style={s.settingsBtn}
            onPress={() => handleSetting("Edit Profile")}
            activeOpacity={0.8}
          >
            <Feather name="settings" size={18} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
        </View>

        {/* Avatar */}
        <View style={s.avatarWrap}>
          {profile.profilePhoto ? (
            <Image source={{ uri: profile.profilePhoto }} style={s.avatarPhoto} />
          ) : (
            <LinearGradient
              colors={["rgba(255,255,255,0.3)", "rgba(255,255,255,0.1)"]}
              style={s.avatarGrad}
            >
              <Text style={s.avatarInitials}>{initials}</Text>
            </LinearGradient>
          )}
          <TouchableOpacity style={s.avatarEditBtn} onPress={handleAddMedia} activeOpacity={0.8}>
            <Feather name="camera" size={13} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Names */}
        <Text style={s.heroNames}>{profile.name1} & {profile.name2}</Text>

        {/* Pills */}
        <View style={s.pillRow}>
          <View style={s.pill}>
            <Text style={s.pillText}>{accountEmoji} {accountLabel}</Text>
          </View>
          {profile.vibe ? (
            <View style={s.pill}>
              <Text style={s.pillText}>✦ {profile.vibe}</Text>
            </View>
          ) : null}
        </View>

        {/* Stats */}
        <View style={s.statsCard}>
          {[
            { value: matches.length, label: "Matches",  icon: "heart" },
            { value: liked.length,   label: "Liked",    icon: "thumbs-up" },
            { value: streakDays,     label: "Streak 🔥", icon: "zap" },
            { value: earnedCount,    label: "Awards",   icon: "award" },
          ].map((stat, i) => (
            <React.Fragment key={stat.label}>
              {i > 0 && <View style={s.statDivider} />}
              <View style={s.stat}>
                <Text style={s.statValue}>{stat.value}</Text>
                <Text style={s.statLabel}>{stat.label}</Text>
              </View>
            </React.Fragment>
          ))}
        </View>

        {/* XP bar */}
        <View style={s.xpRow}>
          <Text style={s.xpText}>Lv.{coupleLevel}</Text>
          <View style={s.xpTrack}>
            <View style={[s.xpFill, { width: `${xpProgress * 100}%` as any }]} />
          </View>
          <Text style={s.xpText}>{xpToNext} XP to Lv.{coupleLevel + 1}</Text>
        </View>
      </LinearGradient>

      {/* ─── QUICK ACTIONS ─── */}
      <View style={[s.quickActions, { backgroundColor: colors.card }]}>
        {[
          { icon: "edit-2",     label: "Edit Profile", onPress: () => handleSetting("Edit Profile") },
          { icon: "share-2",    label: "Share",        onPress: () => Alert.alert("Share Profile", "Coming soon!") },
          { icon: "star",       label: "Premium",      onPress: () => Alert.alert("DuoDate Premium", "Premium subscriptions launching soon — you'll be first to know!") },
        ].map((action) => (
          <TouchableOpacity
            key={action.label}
            style={s.quickAction}
            onPress={action.onPress}
            activeOpacity={0.7}
          >
            <View style={[s.quickActionIcon, { backgroundColor: colors.muted }]}>
              <Feather name={action.icon as any} size={18} color={colors.primary} />
            </View>
            <Text style={[s.quickActionLabel, { color: colors.foreground }]}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={s.body}>

        {/* ─── MEDIA ─── */}
        <View style={[s.card, { backgroundColor: colors.card }]}>
          <View style={s.cardHeader}>
            <View style={s.cardHeaderLeft}>
              <View style={[s.cardIcon, { backgroundColor: colors.primary + "20" }]}>
                <Feather name="image" size={14} color={colors.primary} />
              </View>
              <View>
                <Text style={[s.cardTitle, { color: colors.foreground }]}>Photos & Videos</Text>
                <Text style={[s.cardSub, { color: colors.mutedForeground }]}>
                  {photos.length === 0 ? "No media yet · Tap + to add" : `${photos.length} uploaded · Hold to remove`}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={[s.addBtn, { backgroundColor: colors.primary }]}
              onPress={handleAddMedia}
              activeOpacity={0.8}
              disabled={mediaLoading}
            >
              <Feather name="plus" size={16} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={s.mediaGrid}>
            {photos.map((uri, i) => {
              const isVideo = isVideoUri(uri);
              return (
                <TouchableOpacity
                  key={uri + i}
                  style={s.mediaSlot}
                  onLongPress={() => handleLongPressMedia(uri)}
                  delayLongPress={400}
                  activeOpacity={0.85}
                >
                  <Image source={{ uri }} style={s.mediaImage} />
                  {isVideo && (
                    <View style={s.videoOverlay}>
                      <View style={s.playBtn}>
                        <Feather name="play" size={14} color="#fff" />
                      </View>
                    </View>
                  )}
                  <View style={s.mediaIndexBadge}>
                    <Text style={s.mediaIndexText}>{i + 1}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            {/* Add slot */}
            <TouchableOpacity
              style={[s.mediaSlotAdd, { backgroundColor: colors.muted, borderColor: colors.border }]}
              onPress={handleAddMedia}
              activeOpacity={0.7}
            >
              <Feather name={mediaLoading ? "loader" : "plus"} size={24} color={colors.mutedForeground} />
              <Text style={[s.mediaAddText, { color: colors.mutedForeground }]}>
                {mediaLoading ? "Loading…" : "Add"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ─── INTERESTS ─── */}
        {profile.interests.length > 0 && (
          <View style={[s.card, { backgroundColor: colors.card }]}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIcon, { backgroundColor: "#FF8C4220" }]}>
                  <Feather name="tag" size={14} color="#FF8C42" />
                </View>
                <Text style={[s.cardTitle, { color: colors.foreground }]}>Our Interests</Text>
              </View>
              <View style={[s.countPill, { backgroundColor: colors.primary + "20" }]}>
                <Text style={[s.countPillText, { color: colors.primary }]}>{profile.interests.length}</Text>
              </View>
            </View>
            <View style={s.chipsWrap}>
              {profile.interests.map((interest, i) => {
                const [c1, c2] = INTEREST_PALETTE[i % INTEREST_PALETTE.length];
                return (
                  <LinearGradient key={interest} colors={[c1 + "E0", c2 + "E0"]} style={s.chip} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Text style={s.chipText}>{interest}</Text>
                  </LinearGradient>
                );
              })}
            </View>
          </View>
        )}

        {/* ─── LOOKING FOR ─── */}
        {profile.matchTypes.length > 0 && (
          <View style={[s.card, { backgroundColor: colors.card }]}>
            <View style={[s.cardHeader, { marginBottom: 4 }]}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIcon, { backgroundColor: "#4A90E220" }]}>
                  <Feather name="search" size={14} color="#4A90E2" />
                </View>
                <Text style={[s.cardTitle, { color: colors.foreground }]}>Looking For</Text>
              </View>
            </View>
            <View style={s.matchGrid}>
              {profile.matchTypes.map((type) => {
                const m = MATCH_META[type] ?? { icon: "star", label: type, color: "#6C3BFF" };
                return (
                  <View key={type} style={[s.matchCard, { backgroundColor: m.color + "12", borderColor: m.color + "30" }]}>
                    <Feather name={m.icon as any} size={22} color={m.color} />
                    <Text style={[s.matchLabel, { color: m.color }]}>{m.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* ─── AVAILABILITY ─── */}
        {profile.availability && profile.availability.length > 0 && (
          <View style={[s.card, { backgroundColor: colors.card }]}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIcon, { backgroundColor: "#34C75920" }]}>
                  <Feather name="clock" size={14} color="#34C759" />
                </View>
                <Text style={[s.cardTitle, { color: colors.foreground }]}>When We're Free</Text>
              </View>
              <View style={[s.countPill, { backgroundColor: "#34C75920" }]}>
                <Text style={[s.countPillText, { color: "#34C759" }]}>{profile.availability.length}</Text>
              </View>
            </View>
            <View style={s.chipsWrap}>
              {profile.availability.map((slot) => (
                <View key={slot} style={[s.availChip, { backgroundColor: "#34C75912", borderColor: "#34C75930" }]}>
                  <Feather name="calendar" size={11} color="#34C759" />
                  <Text style={[s.availChipText, { color: "#34C759" }]}>{slot}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ─── STREAK CARD ─── */}
        <LinearGradient
          colors={["#FF5500", "#FF8C42", "#FFB347"]}
          style={s.streakCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={s.streakLeft}>
            <Text style={s.streakEmoji}>⚡</Text>
            <View>
              <Text style={s.streakTitle}>
                {streakDays === 0 ? "Start Your Streak!" : `${streakDays}-Day Streak`}
              </Text>
              <Text style={s.streakSub}>
                {streakDays === 0 ? "Open DuoDate every day to build it up" : "Keep exploring together every day"}
              </Text>
            </View>
          </View>
          <Text style={s.streakFlame}>🔥</Text>
        </LinearGradient>

        {/* ─── ACHIEVEMENTS ─── */}
        <View style={s.sectionGroup}>
          <View style={s.sectionGroupHeader}>
            <View style={s.cardHeaderLeft}>
              <View style={[s.cardIcon, { backgroundColor: "#FFD70020" }]}>
                <Feather name="award" size={14} color="#FFD700" />
              </View>
              <View>
                <Text style={[s.cardTitle, { color: colors.foreground }]}>Achievements</Text>
                <Text style={[s.cardSub, { color: colors.mutedForeground }]}>
                  {earnedCount}/{ACHIEVEMENTS.length} unlocked
                </Text>
              </View>
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.hScroll}>
            {ACHIEVEMENTS.map((ach) => (
              <View
                key={ach.id}
                style={[
                  s.achCard,
                  { backgroundColor: ach.earned ? colors.primary : colors.card, borderColor: ach.earned ? colors.primary : colors.border, opacity: ach.earned ? 1 : 0.5 },
                ]}
              >
                <View style={[s.achIconWrap, { backgroundColor: ach.earned ? "rgba(255,255,255,0.2)" : colors.muted }]}>
                  <Feather name={ach.earned ? "award" : "lock"} size={20} color={ach.earned ? "#fff" : colors.mutedForeground} />
                </View>
                <Text style={[s.achTitle, { color: ach.earned ? "#fff" : colors.foreground }]} numberOfLines={2}>{ach.title}</Text>
                <Text style={[s.achDesc, { color: ach.earned ? "rgba(255,255,255,0.7)" : colors.mutedForeground }]} numberOfLines={2}>{ach.description}</Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* ─── SETTINGS ─── */}
        <View style={[s.card, { backgroundColor: colors.card }]}>
          <View style={[s.cardHeader, { marginBottom: 4 }]}>
            <View style={s.cardHeaderLeft}>
              <View style={[s.cardIcon, { backgroundColor: colors.muted }]}>
                <Feather name="settings" size={14} color={colors.mutedForeground} />
              </View>
              <Text style={[s.cardTitle, { color: colors.foreground }]}>Settings</Text>
            </View>
          </View>
          {SETTINGS_ROWS.map((row, i) => (
            <React.Fragment key={row.label}>
              {i > 0 && <View style={[s.divider, { backgroundColor: colors.border }]} />}
              <TouchableOpacity style={s.settingsRow} onPress={() => handleSetting(row.label)} activeOpacity={0.7}>
                <View style={[s.settingsIconWrap, { backgroundColor: colors.primary + "15" }]}>
                  <Feather name={row.icon as any} size={16} color={colors.primary} />
                </View>
                <View style={s.settingsText}>
                  <Text style={[s.settingsLabel, { color: colors.foreground }]}>{row.label}</Text>
                  <Text style={[s.settingsSub, { color: colors.mutedForeground }]}>{row.sub}</Text>
                </View>
                <Feather name="chevron-right" size={17} color={colors.mutedForeground} />
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>

        {/* ─── PREMIUM BANNER ─── */}
        <LinearGradient
          colors={["#1C0A45", "#2D1B7A", "#1E3A6E"]}
          style={s.premiumBanner}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={s.premiumLeft}>
            <Text style={s.premiumTitle}>DuoDate Premium ✦</Text>
            <Text style={s.premiumSub}>Unlimited likes · See who liked you · Priority matching</Text>
          </View>
          <TouchableOpacity
            style={s.premiumBtn}
            onPress={() => Alert.alert("DuoDate Premium", "Premium subscriptions are launching soon. You'll be first to know!")}
            activeOpacity={0.85}
          >
            <Text style={s.premiumBtnText}>Upgrade</Text>
          </TouchableOpacity>
        </LinearGradient>

        {/* ─── RESET ─── */}
        <TouchableOpacity style={s.resetBtn} onPress={handleReset} activeOpacity={0.7}>
          <Feather name="refresh-cw" size={13} color={colors.mutedForeground} />
          <Text style={[s.resetText, { color: colors.mutedForeground }]}>Reset & Restart Onboarding</Text>
        </TouchableOpacity>

        <Text style={[s.version, { color: colors.mutedForeground }]}>
          DuoDate v1.0 · South London Edition
        </Text>

      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },

  // Hero
  hero: {
    paddingBottom: 28,
    paddingHorizontal: 20,
    alignItems: "center",
    gap: 12,
    overflow: "hidden",
  },
  heroDecor1: {
    position: "absolute", width: 220, height: 220,
    borderRadius: 110, backgroundColor: "rgba(255,255,255,0.06)",
    top: -60, right: -60,
  },
  heroDecor2: {
    position: "absolute", width: 160, height: 160,
    borderRadius: 80, backgroundColor: "rgba(255,255,255,0.04)",
    bottom: -40, left: -50,
  },
  heroTopRow: {
    width: "100%", flexDirection: "row",
    alignItems: "center", justifyContent: "space-between",
    marginBottom: 4,
  },
  levelBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20,
  },
  levelBadgeText: { fontSize: 12, fontFamily: "Inter_700Bold", color: "#fff" },
  settingsBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
  },

  // Avatar
  avatarWrap: { position: "relative" },
  avatarPhoto: {
    width: 110, height: 110, borderRadius: 55,
    borderWidth: 3, borderColor: "rgba(255,255,255,0.4)",
  },
  avatarGrad: {
    width: 110, height: 110, borderRadius: 55,
    alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: "rgba(255,255,255,0.35)",
  },
  avatarInitials: { fontSize: 40, fontFamily: "Inter_700Bold", color: "#fff" },
  avatarEditBtn: {
    position: "absolute", bottom: 2, right: 2,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: "#6C3BFF",
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#0D0020",
  },

  // Hero text
  heroNames: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#fff", textAlign: "center" },
  pillRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" },
  pill: {
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
  },
  pillText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },

  // Stats
  statsCard: {
    width: "100%", flexDirection: "row", alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 20, paddingVertical: 16, paddingHorizontal: 8,
    marginTop: 4,
  },
  stat: { flex: 1, alignItems: "center", gap: 3 },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#fff" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", textAlign: "center" },
  statDivider: { width: 1, height: 30, backgroundColor: "rgba(255,255,255,0.2)" },

  // XP
  xpRow: { width: "100%", flexDirection: "row", alignItems: "center", gap: 8 },
  xpText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.6)" },
  xpTrack: { flex: 1, height: 5, backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 3, overflow: "hidden" },
  xpFill: { height: "100%", backgroundColor: "#fff", borderRadius: 3 },

  // Quick actions
  quickActions: {
    flexDirection: "row",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(108,59,255,0.15)",
  },
  quickAction: { flex: 1, alignItems: "center", gap: 8 },
  quickActionIcon: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: "center", justifyContent: "center",
  },
  quickActionLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  // Body
  body: { paddingHorizontal: 16, paddingTop: 20, gap: 14 },

  // Card
  card: { borderRadius: 20, padding: 18, gap: 14 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  cardIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  cardSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  countPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12 },
  countPillText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  addBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  divider: { height: 1, marginVertical: 2 },

  // Media grid
  mediaGrid: { flexDirection: "row", flexWrap: "wrap", gap: MEDIA_GAP },
  mediaSlot: {
    width: MEDIA_SIZE, height: MEDIA_SIZE,
    borderRadius: 12, overflow: "hidden", position: "relative",
  },
  mediaImage: { width: "100%", height: "100%", resizeMode: "cover" },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    alignItems: "center", justifyContent: "center",
  },
  playBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.85)",
    alignItems: "center", justifyContent: "center",
  },
  mediaIndexBadge: {
    position: "absolute", bottom: 4, right: 4,
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center", justifyContent: "center",
  },
  mediaIndexText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#fff" },
  mediaSlotAdd: {
    width: MEDIA_SIZE, height: MEDIA_SIZE, borderRadius: 12,
    borderWidth: 1.5, borderStyle: "dashed",
    alignItems: "center", justifyContent: "center", gap: 4,
  },
  mediaAddText: { fontSize: 11, fontFamily: "Inter_500Medium" },

  // Chips
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  chipText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },
  availChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1,
  },
  availChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },

  // Match grid
  matchGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  matchCard: {
    flex: 1, minWidth: "44%", borderRadius: 14, borderWidth: 1,
    padding: 14, alignItems: "center", gap: 6,
  },
  matchLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", textAlign: "center" },

  // Streak
  streakCard: { borderRadius: 20, padding: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  streakLeft: { flexDirection: "row", alignItems: "center", gap: 14, flex: 1 },
  streakEmoji: { fontSize: 30 },
  streakTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#fff" },
  streakSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", marginTop: 2 },
  streakFlame: { fontSize: 32 },

  // Section group (for horizontal-scroll sections)
  sectionGroup: { gap: 14 },
  sectionGroupHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 2 },
  hScroll: { gap: 10, paddingBottom: 2 },
  achCard: {
    width: 148, borderRadius: 16, padding: 14, gap: 8, borderWidth: 1,
  },
  achIconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  achTitle: { fontSize: 13, fontFamily: "Inter_700Bold", lineHeight: 18 },
  achDesc: { fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 15 },

  // Settings
  settingsRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 },
  settingsIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  settingsText: { flex: 1, gap: 2 },
  settingsLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  settingsSub: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Premium banner
  premiumBanner: { borderRadius: 20, padding: 20, flexDirection: "row", alignItems: "center", gap: 14 },
  premiumLeft: { flex: 1 },
  premiumTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff", marginBottom: 4 },
  premiumSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.65)", lineHeight: 17 },
  premiumBtn: { backgroundColor: "#fff", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, flexShrink: 0 },
  premiumBtnText: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#2D1B7A" },

  // Reset
  resetBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 14 },
  resetText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  version: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", paddingBottom: 8 },
});
