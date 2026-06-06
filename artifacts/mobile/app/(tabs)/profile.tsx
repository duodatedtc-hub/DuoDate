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

const SCREEN_WIDTH = Dimensions.get("window").width;
const PHOTO_COLS = 3;
const PHOTO_GAP = 6;
const PHOTO_SIZE = Math.floor((SCREEN_WIDTH - 32 - PHOTO_GAP * (PHOTO_COLS - 1)) / PHOTO_COLS);
const FREE_LIMIT = 5;
const PREMIUM_LIMIT = 15;

interface PassportStamp {
  id: string;
  emoji: string;
  title: string;
  desc: string;
  earned: boolean;
}

function buildPassportStamps(
  matches: string[],
  liked: string[],
  streakDays: number,
  matchTypes: string[],
  availability: string[],
): PassportStamp[] {
  return [
    { id: "explorer",   emoji: "🗺️", title: "South London Explorer",  desc: "Joined the DuoDate community",         earned: true },
    { id: "first",      emoji: "❤️", title: "First Connection",        desc: "Made your very first match",           earned: matches.length >= 1 },
    { id: "butterfly",  emoji: "🦋", title: "Social Butterfly",        desc: "Matched with 3+ couples",              earned: matches.length >= 3 },
    { id: "weekender",  emoji: "🌅", title: "Weekend Socialite",       desc: "Kept a 3-day login streak",            earned: streakDays >= 3 },
    { id: "networking", emoji: "🤝", title: "Networking Pro",          desc: "Set networking as a goal",             earned: matchTypes.includes("networking") },
    { id: "pioneer",    emoji: "⭐", title: "Duo Pioneer",             desc: "Liked 5+ couples",                     earned: liked.length >= 5 },
    { id: "available",  emoji: "📅", title: "Always Available",        desc: "Set 5+ availability windows",          earned: availability.length >= 5 },
    { id: "foodie",     emoji: "🍽️", title: "Foodie Favourite",        desc: "Book 3 food experiences",              earned: false },
    { id: "host",       emoji: "🏠", title: "Verified Host",           desc: "Host your first DuoDate event",        earned: false },
    { id: "globetrotter",emoji: "✈️","title": "Globe Trotter",         desc: "Plan a trip through DuoDate",          earned: false },
  ];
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

const MATCH_TYPE_META: Record<string, { icon: string; label: string; color: string }> = {
  "double-date": { icon: "coffee", label: "Double Dates", color: "#FF8C42" },
  networking:    { icon: "briefcase", label: "Networking", color: "#4A90E2" },
  friendship:    { icon: "heart", label: "Friendship", color: "#FF3B30" },
  social:        { icon: "star", label: "Social Fun", color: "#6C3BFF" },
};

const SETTINGS_ROWS = [
  { icon: "calendar",   label: "My Bookings",         sub: "View and manage your experience bookings" },
  { icon: "edit-2",     label: "Edit Profile",        sub: "Update names, interests and vibe" },
  { icon: "bell",       label: "Notifications",       sub: "Manage your alerts and reminders" },
  { icon: "shield",     label: "Privacy & Safety",    sub: "Block list, data, and visibility" },
  { icon: "help-circle",label: "Help & Support",      sub: "FAQ, contact us, and feedback" },
];

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, matches, liked, streakDays, circles, photos, addPhoto, removePhoto, isPremium } = useApp();
  const router = useRouter();
  const [photoLoading, setPhotoLoading] = useState(false);

  const photoLimit = isPremium ? PREMIUM_LIMIT : FREE_LIMIT;

  async function handleAddPhoto(slotIndex: number) {
    if (slotIndex >= photoLimit) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      Alert.alert(
        "✦ DuoDate Premium",
        `Premium members can upload up to ${PREMIUM_LIMIT} photos. Free accounts include ${FREE_LIMIT} photos.`,
        [
          { text: "Maybe Later", style: "cancel" },
          { text: "Upgrade", onPress: () => Alert.alert("Coming Soon", "Premium subscriptions launching soon!") },
        ]
      );
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow photo library access to upload photos.");
      return;
    }

    setPhotoLoading(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        addPhoto(result.assets[0].uri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } finally {
      setPhotoLoading(false);
    }
  }

  function handleLongPressPhoto(uri: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Remove Photo", "Remove this photo from your profile?", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removePhoto(uri) },
    ]);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (!profile) return null;

  const coupleLevel = profile.coupleLevel + Math.floor(matches.length / 2);
  const xpProgress = (matches.length % 5) / 5;
  const xpToNext = 5 - (matches.length % 5);
  const initials = profile.name1[0].toUpperCase() + profile.name2[0].toUpperCase();
  const earnedCount = ACHIEVEMENTS.filter((a) => a.earned).length;
  const passportStamps = buildPassportStamps(
    matches, liked, streakDays,
    profile.matchTypes,
    profile.availability ?? [],
  );
  const passportEarned = passportStamps.filter((s) => s.earned).length;
  const totalCircleConnections = (circles.social.length + circles.business.length + circles.activity.length);
  const accountTypeLabel = profile.accountType === "friends" ? "Friends Account" : "Couple Account";
  const accountTypeEmoji = profile.accountType === "friends" ? "👯" : "💑";

  function handleReset() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Reset Profile", "This will clear all your data and restart onboarding.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.clear();
          router.replace("/onboarding");
        },
      },
    ]);
  }

  function handleSetting(label: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (label === "My Bookings") {
      router.push("/bookings");
      return;
    }
    Alert.alert(label, "This feature is coming in the next update.");
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      {/* ─── HERO ─── */}
      <LinearGradient
        colors={["#4A1FBF", "#6C3BFF", "#4A90E2"]}
        style={[styles.hero, { paddingTop: topPad + 16 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Decorative circles */}
        <View style={[styles.decorCircle, styles.decorCircle1]} />
        <View style={[styles.decorCircle, styles.decorCircle2]} />

        {/* Avatar */}
        <View style={styles.avatarWrapper}>
          <View style={styles.avatarRing}>
            <View style={styles.avatarInner}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
          <View style={[styles.levelPill, { backgroundColor: colors.accent }]}>
            <Feather name="zap" size={10} color="#fff" />
            <Text style={styles.levelPillText}>Lv.{coupleLevel}</Text>
          </View>
        </View>

        <Text style={styles.heroNames}>{profile.name1} & {profile.name2}</Text>
        <View style={styles.heroTagRow}>
          <View style={styles.accountTypePill}>
            <Text style={styles.accountTypePillText}>{accountTypeEmoji} {accountTypeLabel}</Text>
          </View>
          {totalCircleConnections > 0 && (
            <View style={styles.circlesPill}>
              <Feather name="users" size={11} color="rgba(255,255,255,0.85)" />
              <Text style={styles.circlesPillText}>{totalCircleConnections} Circle{totalCircleConnections !== 1 ? "s" : ""}</Text>
            </View>
          )}
        </View>
        <Text style={styles.heroVibe}>✦ {profile.vibe} ✦</Text>

        {/* Stats row */}
        <View style={styles.statsRow}>
          {[
            { value: matches.length, label: "Matches", icon: "heart" },
            { value: liked.length,   label: "Liked",   icon: "thumbs-up" },
            { value: streakDays,     label: "Streak",  icon: "zap" },
            { value: earnedCount,    label: "Awards",  icon: "award" },
          ].map((stat, i) => (
            <React.Fragment key={stat.label}>
              {i > 0 && <View style={styles.statDivider} />}
              <View style={styles.stat}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            </React.Fragment>
          ))}
        </View>

        {/* XP bar */}
        <View style={styles.xpRow}>
          <Text style={styles.xpLabel}>Level {coupleLevel}</Text>
          <View style={styles.xpTrack}>
            <View style={[styles.xpFill, { width: `${xpProgress * 100}%` }]} />
          </View>
          <Text style={styles.xpLabel}>+{xpToNext} to Lv.{coupleLevel + 1}</Text>
        </View>
      </LinearGradient>

      <View style={styles.body}>

        {/* ─── STREAK CARD ─── */}
        <LinearGradient
          colors={["#FF6B1A", "#FF8C42", "#FFB347"]}
          style={styles.streakCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={styles.streakInner}>
            <View style={styles.streakLeft}>
              <Text style={styles.streakEmoji}>⚡</Text>
              <View>
                <Text style={styles.streakDays}>{streakDays === 0 ? "Start your streak!" : `${streakDays}-Day Streak`}</Text>
                <Text style={styles.streakSub}>
                  {streakDays === 0 ? "Open DuoDate daily to build it up" : "Keep exploring together every day"}
                </Text>
              </View>
            </View>
            <View style={styles.streakFlameBadge}>
              <Text style={styles.streakFlameBadgeText}>🔥</Text>
            </View>
          </View>
        </LinearGradient>

        {/* ─── PHOTO GRID ─── */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <View style={{ gap: 2 }}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Our Photos</Text>
              <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
                {photos.length}/{photoLimit} uploaded
                {!isPremium && ` · ${FREE_LIMIT} free`}
              </Text>
            </View>
            {!isPremium && (
              <TouchableOpacity
                style={styles.photoPremiumBadge}
                onPress={() => Alert.alert("DuoDate Premium", "Upgrade to upload up to 15 photos and unlock exclusive features!")}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={["#6C3BFF", "#4A90E2"]}
                  style={styles.photoPremiumGrad}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Text style={styles.photoPremiumText}>✦ 15 with Premium</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>

          {/* Grid */}
          <View style={styles.photoGrid}>
            {Array.from({ length: PREMIUM_LIMIT }).map((_, i) => {
              const photo = photos[i];
              const isLocked = i >= photoLimit;
              const isEmpty = !photo;

              if (isLocked) {
                return (
                  <TouchableOpacity
                    key={i}
                    style={[styles.photoSlot, styles.photoSlotLocked]}
                    onPress={() => handleAddPhoto(i)}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={["rgba(108,59,255,0.08)", "rgba(74,144,226,0.08)"]}
                      style={styles.photoSlotGrad}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Feather name="lock" size={18} color={colors.primary} />
                      <Text style={[styles.photoSlotLockedText, { color: colors.primary }]}>Premium</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                );
              }

              if (isEmpty) {
                return (
                  <TouchableOpacity
                    key={i}
                    style={[styles.photoSlot, styles.photoSlotEmpty, { borderColor: colors.border, backgroundColor: colors.muted }]}
                    onPress={() => handleAddPhoto(i)}
                    activeOpacity={0.7}
                  >
                    <Feather name="plus" size={22} color={colors.mutedForeground} />
                    <Text style={[styles.photoSlotAddText, { color: colors.mutedForeground }]}>Add</Text>
                  </TouchableOpacity>
                );
              }

              return (
                <TouchableOpacity
                  key={i}
                  style={styles.photoSlot}
                  onLongPress={() => handleLongPressPhoto(photo)}
                  delayLongPress={400}
                  activeOpacity={0.9}
                >
                  <Image source={{ uri: photo }} style={styles.photoImage} />
                  {/* Remove badge on long-press hint */}
                  <View style={styles.photoIndexBadge}>
                    <Text style={styles.photoIndexText}>{i + 1}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {photos.length === 0 && (
            <Text style={[styles.photoHint, { color: colors.mutedForeground }]}>
              Tap a slot to upload a photo. Hold to remove.
            </Text>
          )}
        </View>

        {/* ─── INTERESTS ─── */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Our Interests</Text>
            <View style={[styles.countBadge, { backgroundColor: colors.primary + "18" }]}>
              <Text style={[styles.countBadgeText, { color: colors.primary }]}>
                {profile.interests.length}
              </Text>
            </View>
          </View>
          <View style={styles.interestsWrap}>
            {profile.interests.map((interest, i) => {
              const [start, end] = INTEREST_PALETTE[i % INTEREST_PALETTE.length];
              return (
                <LinearGradient
                  key={interest}
                  colors={[start + "E6", end + "E6"]}
                  style={styles.interestChip}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={styles.interestChipText}>{interest}</Text>
                </LinearGradient>
              );
            })}
          </View>
        </View>

        {/* ─── LOOKING FOR ─── */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Looking For</Text>
          <View style={styles.matchTypesGrid}>
            {profile.matchTypes.map((type) => {
              const meta = MATCH_TYPE_META[type] ?? { icon: "star", label: type, color: "#6C3BFF" };
              return (
                <View
                  key={type}
                  style={[
                    styles.matchTypeCard,
                    { backgroundColor: meta.color + "12", borderColor: meta.color + "30" },
                  ]}
                >
                  <Feather name={meta.icon as any} size={20} color={meta.color} />
                  <Text style={[styles.matchTypeLabel, { color: meta.color }]}>{meta.label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* ─── ACHIEVEMENTS ─── */}
        <View style={styles.sectionOuter}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Achievements</Text>
            <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
              {earnedCount}/{ACHIEVEMENTS.length} unlocked
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.achievementsRow}
          >
            {ACHIEVEMENTS.map((ach) => (
              <View
                key={ach.id}
                style={[
                  styles.achievementCard,
                  {
                    backgroundColor: ach.earned ? colors.primary : colors.card,
                    borderColor: ach.earned ? colors.primary : colors.border,
                    opacity: ach.earned ? 1 : 0.55,
                  },
                ]}
              >
                <View
                  style={[
                    styles.achIconWrap,
                    { backgroundColor: ach.earned ? "rgba(255,255,255,0.2)" : colors.muted },
                  ]}
                >
                  <Feather
                    name={ach.earned ? "award" : "lock"}
                    size={20}
                    color={ach.earned ? "#fff" : colors.mutedForeground}
                  />
                </View>
                <Text
                  style={[styles.achTitle, { color: ach.earned ? "#fff" : colors.foreground }]}
                  numberOfLines={2}
                >
                  {ach.title}
                </Text>
                <Text
                  style={[
                    styles.achDesc,
                    { color: ach.earned ? "rgba(255,255,255,0.7)" : colors.mutedForeground },
                  ]}
                  numberOfLines={2}
                >
                  {ach.description}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* ─── PASSPORT ─── */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <View style={{ gap: 2 }}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>DuoDate Passport</Text>
              <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
                {passportEarned}/{passportStamps.length} stamps collected
              </Text>
            </View>
            <View style={[styles.passportProgress, { backgroundColor: colors.muted }]}>
              <View style={[styles.passportProgressFill, { width: `${(passportEarned / passportStamps.length) * 100}%`, backgroundColor: colors.primary }]} />
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.passportRow}>
            {passportStamps.map((stamp) => (
              <View
                key={stamp.id}
                style={[
                  styles.stampCard,
                  {
                    backgroundColor: stamp.earned ? colors.primary + "12" : colors.muted,
                    borderColor: stamp.earned ? colors.primary + "40" : colors.border,
                    opacity: stamp.earned ? 1 : 0.55,
                  },
                ]}
              >
                <Text style={[styles.stampEmoji, { opacity: stamp.earned ? 1 : 0.4 }]}>{stamp.emoji}</Text>
                <Text style={[styles.stampTitle, { color: stamp.earned ? colors.primary : colors.mutedForeground }]} numberOfLines={2}>
                  {stamp.title}
                </Text>
                <Text style={[styles.stampDesc, { color: colors.mutedForeground }]} numberOfLines={2}>
                  {stamp.desc}
                </Text>
                {stamp.earned && (
                  <View style={[styles.stampEarned, { backgroundColor: colors.primary }]}>
                    <Feather name="check" size={10} color="#fff" />
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
        </View>

        {/* ─── AVAILABILITY ─── */}
        {profile.availability && profile.availability.length > 0 && (
          <View style={[styles.section, { backgroundColor: colors.card }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>When We're Free</Text>
              <View style={[styles.countBadge, { backgroundColor: colors.primary + "18" }]}>
                <Text style={[styles.countBadgeText, { color: colors.primary }]}>{profile.availability.length}</Text>
              </View>
            </View>
            <View style={styles.availabilityWrap}>
              {profile.availability.map((slot) => (
                <View key={slot} style={[styles.availSlot, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "25" }]}>
                  <Feather name="clock" size={11} color={colors.primary} />
                  <Text style={[styles.availSlotText, { color: colors.primary }]}>{slot}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ─── SETTINGS ─── */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Settings</Text>
          <View style={styles.settingsList}>
            {SETTINGS_ROWS.map((row, i) => (
              <React.Fragment key={row.label}>
                {i > 0 && <View style={[styles.settingsDivider, { backgroundColor: colors.border }]} />}
                <TouchableOpacity
                  style={styles.settingsRow}
                  onPress={() => handleSetting(row.label)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.settingsIconWrap, { backgroundColor: colors.primary + "12" }]}>
                    <Feather name={row.icon as any} size={16} color={colors.primary} />
                  </View>
                  <View style={styles.settingsText}>
                    <Text style={[styles.settingsLabel, { color: colors.foreground }]}>{row.label}</Text>
                    <Text style={[styles.settingsSub, { color: colors.mutedForeground }]}>{row.sub}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
                </TouchableOpacity>
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* ─── PREMIUM TEASER ─── */}
        <LinearGradient
          colors={["#1C0A45", "#2D1B7A", "#1E3A6E"]}
          style={styles.premiumCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.premiumContent}>
            <View>
              <Text style={styles.premiumTitle}>DuoDate Premium</Text>
              <Text style={styles.premiumSub}>
                Unlimited likes · See who liked you · Priority matching
              </Text>
            </View>
            <TouchableOpacity
              style={styles.premiumBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                Alert.alert("DuoDate Premium", "Premium subscriptions are coming soon. You'll be first to know!");
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.premiumBtnText}>Upgrade</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.premiumDecor}>
            <Text style={styles.premiumDecorText}>✦</Text>
          </View>
        </LinearGradient>

        {/* Reset */}
        <TouchableOpacity style={styles.resetBtn} onPress={handleReset} activeOpacity={0.7}>
          <Feather name="refresh-cw" size={13} color={colors.mutedForeground} />
          <Text style={[styles.resetText, { color: colors.mutedForeground }]}>Reset & Restart Onboarding</Text>
        </TouchableOpacity>

        <Text style={[styles.versionText, { color: colors.mutedForeground + "80" }]}>
          DuoDate v1.0 · South London Edition
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Hero
  hero: {
    paddingBottom: 28,
    paddingHorizontal: 24,
    alignItems: "center",
    gap: 10,
    overflow: "hidden",
  },
  decorCircle: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  decorCircle1: { width: 200, height: 200, top: -60, right: -60 },
  decorCircle2: { width: 140, height: 140, bottom: -30, left: -40 },
  avatarWrapper: { position: "relative", marginBottom: 4 },
  avatarRing: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: "rgba(255,255,255,0.45)",
  },
  avatarInner: {
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 38, fontFamily: "Inter_700Bold", color: "#fff" },
  levelPill: {
    position: "absolute",
    bottom: 2,
    right: -2,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#fff",
  },
  levelPillText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },
  heroNames: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    textAlign: "center",
  },
  heroTagRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  accountTypePill: {
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  accountTypePillText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#ffffff",
  },
  circlesPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  circlesPillText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.85)",
  },
  heroVibe: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
    letterSpacing: 0.5,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 12,
    width: "100%",
    marginTop: 4,
  },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#fff" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.65)" },
  statDivider: { width: 1, height: 32, backgroundColor: "rgba(255,255,255,0.2)" },
  xpRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: "100%",
    marginTop: 2,
  },
  xpLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.6)" },
  xpTrack: {
    flex: 1,
    height: 5,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 3,
    overflow: "hidden",
  },
  xpFill: { height: "100%", backgroundColor: "#fff", borderRadius: 3 },

  body: { paddingHorizontal: 16, paddingTop: 20, gap: 14 },

  // Streak card
  streakCard: { borderRadius: 20, overflow: "hidden" },
  streakInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 18,
  },
  streakLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  streakEmoji: { fontSize: 28 },
  streakDays: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#fff" },
  streakSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", marginTop: 2 },
  streakFlameBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  streakFlameBadgeText: { fontSize: 22 },

  // Section
  section: {
    borderRadius: 20,
    padding: 18,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionOuter: { gap: 12 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  sectionSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  countBadgeText: { fontSize: 12, fontFamily: "Inter_700Bold" },

  // Interests
  interestsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  interestChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  interestChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },

  // Match types
  matchTypesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  matchTypeCard: {
    flex: 1,
    minWidth: "44%",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: "center",
    gap: 6,
  },
  matchTypeLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", textAlign: "center" },

  // Achievements
  achievementsRow: { gap: 10, paddingBottom: 4 },
  achievementCard: {
    width: 150,
    borderRadius: 16,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  achIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  achTitle: { fontSize: 13, fontFamily: "Inter_700Bold", lineHeight: 18 },
  achDesc: { fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 15 },

  // Passport
  passportProgress: {
    height: 6,
    width: 80,
    borderRadius: 3,
    overflow: "hidden",
    alignSelf: "center",
  },
  passportProgressFill: {
    height: "100%",
    borderRadius: 3,
  },
  passportRow: { gap: 10, paddingBottom: 4, paddingTop: 2 },
  stampCard: {
    width: 130,
    borderRadius: 16,
    padding: 12,
    gap: 6,
    borderWidth: 1,
    position: "relative",
  },
  stampEmoji: { fontSize: 26, lineHeight: 34 },
  stampTitle: { fontSize: 12, fontFamily: "Inter_700Bold", lineHeight: 16 },
  stampDesc: { fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 14 },
  stampEarned: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },

  // Photo grid
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: PHOTO_GAP,
  },
  photoSlot: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
  },
  photoSlotEmpty: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  photoSlotLocked: {},
  photoSlotGrad: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: "rgba(108,59,255,0.2)",
    borderRadius: 14,
  },
  photoSlotLockedText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  photoSlotAddText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  photoImage: { width: "100%", height: "100%", resizeMode: "cover" },
  photoIndexBadge: {
    position: "absolute",
    bottom: 5,
    right: 5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  photoIndexText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#fff" },
  photoHint: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 4 },
  photoPremiumBadge: { borderRadius: 14, overflow: "hidden" },
  photoPremiumGrad: { paddingHorizontal: 10, paddingVertical: 6 },
  photoPremiumText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },

  // Availability
  availabilityWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  availSlot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  availSlotText: { fontSize: 12, fontFamily: "Inter_500Medium" },

  // Settings
  settingsList: { gap: 0 },
  settingsDivider: { height: 1, marginVertical: 2 },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  settingsIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  settingsText: { flex: 1, gap: 2 },
  settingsLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  settingsSub: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Premium
  premiumCard: {
    borderRadius: 20,
    overflow: "hidden",
    padding: 20,
  },
  premiumContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  premiumTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#fff", marginBottom: 4 },
  premiumSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.65)", lineHeight: 17 },
  premiumBtn: {
    backgroundColor: "#fff",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    flexShrink: 0,
  },
  premiumBtnText: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#2D1B7A" },
  premiumDecor: {
    position: "absolute",
    right: 16,
    top: -10,
    opacity: 0.1,
  },
  premiumDecorText: { fontSize: 120, color: "#fff" },

  // Reset
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
  },
  resetText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  versionText: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", paddingBottom: 8 },
});
