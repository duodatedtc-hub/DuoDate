import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useApp } from "@/context/AppContext";
import { ACHIEVEMENTS } from "@/data/mockData";
import { captureMedia, pickMedia } from "@/utils/media";

const SW = Dimensions.get("window").width;
const MEDIA_GAP = 4;
const MEDIA_COLS = 3;
const MEDIA_SIZE = Math.floor((SW - 32 - MEDIA_GAP * (MEDIA_COLS - 1)) / MEDIA_COLS);

function isVideoUri(uri: string) {
  const lower = uri.toLowerCase();
  return lower.includes(".mp4") || lower.includes(".mov") || lower.includes(".m4v") || lower.includes("video");
}

const INTEREST_PALETTE: [string, string][] = [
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

const MATCH_META: Record<string, { icon: string; label: string; color: string; bg: string }> = {
  "double-date": { icon: "coffee",    label: "Double Dates",  color: "#FF8C42", bg: "#FF8C4218" },
  networking:    { icon: "briefcase", label: "Networking",    color: "#4A90E2", bg: "#4A90E218" },
  friendship:    { icon: "heart",     label: "Friendship",    color: "#FF3B30", bg: "#FF3B3018" },
  social:        { icon: "star",      label: "Social Fun",    color: "#6C3BFF", bg: "#6C3BFF18" },
};

const SETTINGS_ROWS = [
  { icon: "edit-2",      label: "Edit Profile",    sub: "Update names, interests & vibe",  color: "#6C3BFF" },
  { icon: "calendar",    label: "My Bookings",      sub: "View your experience bookings",   color: "#4A90E2" },
  { icon: "bell",        label: "Notifications",    sub: "Alerts, reminders & updates",     color: "#FF8C42" },
  { icon: "shield",      label: "Privacy & Safety", sub: "Block list, data & visibility",   color: "#34C759" },
  { icon: "help-circle", label: "Help & Support",   sub: "FAQ, contact us & feedback",      color: "#FF3B30" },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { profile, matches, liked, streakDays, photos, addPhoto, removePhoto } = useApp();
  const router = useRouter();
  const [mediaLoading, setMediaLoading] = useState(false);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (!profile) return null;

  const coupleLevel = profile.coupleLevel + Math.floor(matches.length / 2);
  const xpProgress  = (matches.length % 5) / 5;
  const xpToNext    = 5 - (matches.length % 5);
  const initials    = profile.name1[0].toUpperCase() + profile.name2[0].toUpperCase();
  const earnedCount = ACHIEVEMENTS.filter((a) => a.earned).length;

  const accountLabel = profile.accountType === "friends" ? "Friends" :
                       profile.accountType === "group"   ? "Group"   : "Couple";
  const accountEmoji = profile.accountType === "friends" ? "👯" :
                       profile.accountType === "group"   ? "🎉"   : "💑";

  async function addFromSource(source: "camera" | "library") {
    setMediaLoading(true);
    try {
      const media = source === "camera" ? await captureMedia() : await pickMedia();
      if (media) {
        addPhoto(media.uri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } finally {
      setMediaLoading(false);
    }
  }

  function handleAddMedia() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      "Add to your profile",
      "Take a new photo or video with your camera, or choose one from your library.",
      [
        { text: "Take Photo / Video", onPress: () => addFromSource("camera") },
        { text: "Choose from Library", onPress: () => addFromSource("library") },
        { text: "Cancel", style: "cancel" },
      ],
    );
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
    switch (label) {
      case "Edit Profile":    router.push("/settings/edit-profile"); return;
      case "My Bookings":     router.push("/bookings"); return;
      case "Notifications":   router.push("/settings/notifications"); return;
      case "Privacy & Safety":router.push("/legal/safety"); return;
      case "Help & Support":  router.push("/help"); return;
      default:                router.push("/help");
    }
  }

  async function handleShare() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Share.share({
        message: `${profile!.name1} & ${profile!.name2} are on DuoDate — the premium app where couples meet other couples for double dates, social experiences and networking. Join us! ✦`,
      });
    } catch (_) {
      // user dismissed the share sheet
    }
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
      style={s.container}
      contentContainerStyle={{ paddingBottom: 130 }}
      showsVerticalScrollIndicator={false}
    >

      {/* ─────────── HERO ─────────── */}
      <LinearGradient
        colors={["#2A0E6B", "#5A28D4", "#1E4FA8"]}
        style={[s.hero, { paddingTop: topPad + 8 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Decorative circles */}
        <View style={s.decor1} />
        <View style={s.decor2} />
        <View style={s.decor3} />

        {/* Level + settings */}
        <View style={s.heroTopRow}>
          <LinearGradient colors={["rgba(255,255,255,0.25)", "rgba(255,255,255,0.1)"]} style={s.levelBadge} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Feather name="zap" size={11} color="#FFD700" />
            <Text style={s.levelBadgeText}>Level {coupleLevel}</Text>
          </LinearGradient>
          <TouchableOpacity style={s.settingsBtn} onPress={() => handleSetting("Edit Profile")} activeOpacity={0.8}>
            <Feather name="settings" size={18} color="rgba(255,255,255,0.85)" />
          </TouchableOpacity>
        </View>

        {/* Avatar with glow ring */}
        <View style={s.avatarWrap}>
          <LinearGradient
            colors={["#6C3BFF", "#4A90E2", "#FF8C42"]}
            style={s.avatarRing}
            start={{ x: 0, y: 1 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={s.avatarInner}>
              {profile.profilePhoto ? (
                <Image source={{ uri: profile.profilePhoto }} style={s.avatarPhoto} />
              ) : (
                <LinearGradient colors={["rgba(255,255,255,0.2)", "rgba(255,255,255,0.06)"]} style={s.avatarGrad}>
                  <Text style={s.avatarInitials}>{initials}</Text>
                </LinearGradient>
              )}
            </View>
          </LinearGradient>
          <TouchableOpacity style={s.avatarEditBtn} onPress={handleAddMedia} activeOpacity={0.8}>
            <Feather name="camera" size={12} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Name */}
        <Text style={s.heroNames}>{profile.name1} & {profile.name2}</Text>

        {/* Pills */}
        <View style={s.pillRow}>
          <View style={s.pill}>
            <Text style={s.pillText}>{accountEmoji} {accountLabel}</Text>
          </View>
          {profile.vibe ? (
            <LinearGradient colors={["rgba(108,59,255,0.5)", "rgba(74,144,226,0.5)"]} style={s.vibePill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={s.vibePillText}>✦ {profile.vibe}</Text>
            </LinearGradient>
          ) : null}
        </View>

        {/* Stats — four individual glowing tiles */}
        <View style={s.statsRow}>
          {[
            { value: matches.length, label: "Matches",  color: "#6C3BFF", icon: "heart" },
            { value: liked.length,   label: "Liked",    color: "#4A90E2", icon: "thumbs-up" },
            { value: streakDays,     label: "Streak 🔥", color: "#FF8C42", icon: "zap" },
            { value: earnedCount,    label: "Awards",   color: "#FFD700", icon: "award" },
          ].map((stat) => (
            <View key={stat.label} style={[s.statTile, { borderColor: stat.color + "40", backgroundColor: stat.color + "18" }]}>
              <Text style={[s.statValue, { color: "#fff" }]}>{stat.value}</Text>
              <Text style={s.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* XP bar */}
        <View style={s.xpRow}>
          <Text style={s.xpText}>Lv.{coupleLevel}</Text>
          <View style={s.xpTrack}>
            <LinearGradient
              colors={["#6C3BFF", "#4A90E2"]}
              style={[s.xpFill, { width: `${Math.max(xpProgress * 100, 3)}%` as any }]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            />
          </View>
          <Text style={s.xpText}>{xpToNext} XP to next level</Text>
        </View>
      </LinearGradient>

      {/* ─────────── QUICK ACTIONS ─────────── */}
      <View style={s.quickActions}>
        {[
          { icon: "edit-2",  label: "Edit",    gradient: ["#6C3BFF", "#8B5CF6"] as [string,string], onPress: () => handleSetting("Edit Profile") },
          { icon: "share-2", label: "Share",   gradient: ["#4A90E2", "#60A5FA"] as [string,string], onPress: handleShare },
          { icon: "star",    label: "Premium", gradient: ["#FF8C42", "#FFB347"] as [string,string], onPress: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/premium"); } },
          { icon: "users",   label: "Circles", gradient: ["#34C759", "#4ADE80"] as [string,string], onPress: () => router.push("/(tabs)/circles" as any) },
        ].map((action) => (
          <TouchableOpacity key={action.label} style={s.quickAction} onPress={action.onPress} activeOpacity={0.7}>
            <LinearGradient colors={action.gradient} style={s.quickActionIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <Feather name={action.icon as any} size={17} color="#fff" />
            </LinearGradient>
            <Text style={s.quickActionLabel}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={s.body}>

        {/* ─────────── MEDIA ─────────── */}
        <View style={s.card}>
          <View style={s.accentBar} />
          <View style={s.cardInner}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <LinearGradient colors={["#6C3BFF", "#4A90E2"]} style={s.cardIconGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Feather name="image" size={13} color="#fff" />
                </LinearGradient>
                <View>
                  <Text style={s.cardTitle}>Photos & Videos</Text>
                  <Text style={s.cardSub}>
                    {photos.length === 0 ? "No media yet · Tap + to add" : `${photos.length} uploaded · Hold to remove`}
                  </Text>
                </View>
              </View>
              <TouchableOpacity style={s.addBtn} onPress={handleAddMedia} activeOpacity={0.8} disabled={mediaLoading}>
                <LinearGradient colors={["#6C3BFF", "#4A90E2"]} style={s.addBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Feather name="plus" size={15} color="#fff" />
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={s.mediaGrid}>
              {photos.map((uri, i) => (
                <TouchableOpacity
                  key={uri + i}
                  style={s.mediaSlot}
                  onLongPress={() => handleLongPressMedia(uri)}
                  delayLongPress={400}
                  activeOpacity={0.85}
                >
                  <Image source={{ uri }} style={s.mediaImage} />
                  {isVideoUri(uri) && (
                    <View style={s.videoOverlay}>
                      <View style={s.playBtn}><Feather name="play" size={13} color="#fff" /></View>
                    </View>
                  )}
                  <View style={s.mediaIndexBadge}><Text style={s.mediaIndexText}>{i + 1}</Text></View>
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={s.mediaSlotAdd} onPress={handleAddMedia} activeOpacity={0.7}>
                <Feather name={mediaLoading ? "loader" : "plus"} size={22} color="rgba(255,255,255,0.3)" />
                <Text style={s.mediaAddText}>{mediaLoading ? "Loading…" : "Add"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ─────────── INTERESTS ─────────── */}
        {profile.interests.length > 0 && (
          <View style={s.card}>
            <View style={[s.accentBar, { backgroundColor: "#FF8C42" }]} />
            <View style={s.cardInner}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <LinearGradient colors={["#FF8C42", "#FFB347"]} style={s.cardIconGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Feather name="tag" size={13} color="#fff" />
                  </LinearGradient>
                  <Text style={s.cardTitle}>Our Interests</Text>
                </View>
                <View style={s.countPill}>
                  <Text style={s.countPillText}>{profile.interests.length}</Text>
                </View>
              </View>
              <View style={s.chipsWrap}>
                {profile.interests.map((interest, i) => {
                  const [c1, c2] = INTEREST_PALETTE[i % INTEREST_PALETTE.length];
                  return (
                    <LinearGradient key={interest} colors={[c1, c2]} style={s.chip} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                      <Text style={s.chipText}>{interest}</Text>
                    </LinearGradient>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {/* ─────────── LOOKING FOR ─────────── */}
        {profile.matchTypes.length > 0 && (
          <View style={s.card}>
            <View style={[s.accentBar, { backgroundColor: "#4A90E2" }]} />
            <View style={s.cardInner}>
              <View style={[s.cardHeader, { marginBottom: 2 }]}>
                <View style={s.cardHeaderLeft}>
                  <LinearGradient colors={["#4A90E2", "#60A5FA"]} style={s.cardIconGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Feather name="search" size={13} color="#fff" />
                  </LinearGradient>
                  <Text style={s.cardTitle}>Looking For</Text>
                </View>
              </View>
              <View style={s.matchGrid}>
                {profile.matchTypes.map((type) => {
                  const m = MATCH_META[type] ?? { icon: "star", label: type, color: "#6C3BFF", bg: "#6C3BFF18" };
                  return (
                    <LinearGradient
                      key={type}
                      colors={[m.color + "25", m.color + "10"]}
                      style={[s.matchCard, { borderColor: m.color + "35" }]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <View style={[s.matchIconWrap, { backgroundColor: m.color + "30" }]}>
                        <Feather name={m.icon as any} size={20} color={m.color} />
                      </View>
                      <Text style={[s.matchLabel, { color: m.color }]}>{m.label}</Text>
                    </LinearGradient>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {/* ─────────── AVAILABILITY ─────────── */}
        {profile.availability && profile.availability.length > 0 && (
          <View style={s.card}>
            <View style={[s.accentBar, { backgroundColor: "#34C759" }]} />
            <View style={s.cardInner}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <LinearGradient colors={["#34C759", "#4ADE80"]} style={s.cardIconGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Feather name="clock" size={13} color="#fff" />
                  </LinearGradient>
                  <Text style={s.cardTitle}>When We're Free</Text>
                </View>
                <View style={[s.countPill, { backgroundColor: "#34C75920" }]}>
                  <Text style={[s.countPillText, { color: "#34C759" }]}>{profile.availability.length}</Text>
                </View>
              </View>
              <View style={s.chipsWrap}>
                {profile.availability.map((slot) => (
                  <View key={slot} style={s.availChip}>
                    <Feather name="calendar" size={10} color="#34C759" />
                    <Text style={s.availChipText}>{slot}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* ─────────── STREAK ─────────── */}
        <LinearGradient colors={["#C73A00", "#FF6B1A", "#FF9A42"]} style={s.streakCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <View style={s.streakDecor} />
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

        {/* ─────────── ACHIEVEMENTS ─────────── */}
        <View style={s.card}>
          <View style={[s.accentBar, { backgroundColor: "#FFD700" }]} />
          <View style={s.cardInner}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <LinearGradient colors={["#FFD700", "#FFA500"]} style={s.cardIconGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Feather name="award" size={13} color="#fff" />
                </LinearGradient>
                <View>
                  <Text style={s.cardTitle}>Achievements</Text>
                  <Text style={s.cardSub}>{earnedCount}/{ACHIEVEMENTS.length} unlocked</Text>
                </View>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.hScroll}>
              {ACHIEVEMENTS.map((ach) => (
                <View key={ach.id} style={s.achCard}>
                  {ach.earned ? (
                    <LinearGradient colors={["#6C3BFF", "#4A90E2"]} style={s.achGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                      <View style={s.achIconWrap}><Feather name="award" size={20} color="#fff" /></View>
                      <Text style={[s.achTitle, { color: "#fff" }]} numberOfLines={2}>{ach.title}</Text>
                      <Text style={[s.achDesc, { color: "rgba(255,255,255,0.7)" }]} numberOfLines={2}>{ach.description}</Text>
                      <View style={s.achEarnedBadge}><Text style={s.achEarnedText}>✓ Earned</Text></View>
                    </LinearGradient>
                  ) : (
                    <View style={[s.achGrad, s.achLocked]}>
                      <View style={s.achIconWrapLocked}><Feather name="lock" size={20} color="rgba(255,255,255,0.25)" /></View>
                      <Text style={[s.achTitle, { color: "rgba(255,255,255,0.4)" }]} numberOfLines={2}>{ach.title}</Text>
                      <Text style={[s.achDesc, { color: "rgba(255,255,255,0.25)" }]} numberOfLines={2}>{ach.description}</Text>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>

        {/* ─────────── SETTINGS ─────────── */}
        <View style={s.card}>
          <View style={[s.accentBar, { backgroundColor: "rgba(255,255,255,0.25)" }]} />
          <View style={s.cardInner}>
            <View style={[s.cardHeader, { marginBottom: 4 }]}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIconGrad, { backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" }]}>
                  <Feather name="settings" size={13} color="rgba(255,255,255,0.5)" />
                </View>
                <Text style={s.cardTitle}>Settings</Text>
              </View>
            </View>
            {SETTINGS_ROWS.map((row, i) => (
              <React.Fragment key={row.label}>
                {i > 0 && <View style={s.divider} />}
                <TouchableOpacity style={s.settingsRow} onPress={() => handleSetting(row.label)} activeOpacity={0.7}>
                  <View style={[s.settingsIconWrap, { backgroundColor: row.color + "20" }]}>
                    <Feather name={row.icon as any} size={15} color={row.color} />
                  </View>
                  <View style={s.settingsText}>
                    <Text style={s.settingsLabel}>{row.label}</Text>
                    <Text style={s.settingsSub}>{row.sub}</Text>
                  </View>
                  <Feather name="chevron-right" size={16} color="rgba(255,255,255,0.2)" />
                </TouchableOpacity>
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* ─────────── PREMIUM BANNER ─────────── */}
        <View style={s.premiumWrap}>
          <LinearGradient
            colors={["#1C0845", "#3A1B82", "#1E3A80"]}
            style={s.premiumCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={s.premiumDecor1} />
            <View style={s.premiumDecor2} />
            <View style={s.premiumDecor3} />

            <View style={s.premiumTop}>
              <View style={s.premiumIconWrap}>
                <LinearGradient colors={["#FFD700", "#FFA500"]} style={s.premiumIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Text style={{ fontSize: 20 }}>✦</Text>
                </LinearGradient>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.premiumTitle}>DuoDate Premium</Text>
                <Text style={s.premiumSub}>The full experience, unlocked</Text>
              </View>
            </View>

            <View style={s.premiumFeatures}>
              {[
                { icon: "heart",      label: "Unlimited likes" },
                { icon: "eye",        label: "See who liked you" },
                { icon: "zap",        label: "Priority matching" },
                { icon: "users",      label: "Unlimited Circles" },
              ].map((f) => (
                <View key={f.label} style={s.premiumFeatureRow}>
                  <View style={s.premiumFeatureDot} />
                  <Text style={s.premiumFeatureText}>{f.label}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={s.premiumBtn}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/premium"); }}
              activeOpacity={0.85}
            >
              <LinearGradient colors={["#FFD700", "#FF8C42"]} style={s.premiumBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={s.premiumBtnText}>Unlock Premium ✦</Text>
              </LinearGradient>
            </TouchableOpacity>

            <Text style={s.premiumNote}>Cancel anytime · No commitment</Text>
          </LinearGradient>
        </View>

        {/* Reset */}
        <TouchableOpacity style={s.resetBtn} onPress={handleReset} activeOpacity={0.7}>
          <Feather name="refresh-cw" size={12} color="rgba(255,255,255,0.2)" />
          <Text style={s.resetText}>Reset & Restart Onboarding</Text>
        </TouchableOpacity>

        <Text style={s.version}>DuoDate v1.0 · South London Edition</Text>

      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0D0020" },

  // ── Hero ──────────────────────────────────────────────────────────────────
  hero: { paddingHorizontal: 20, paddingBottom: 24, alignItems: "center", gap: 10, overflow: "hidden" },
  decor1: { position: "absolute", width: 260, height: 260, borderRadius: 130, backgroundColor: "rgba(108,59,255,0.12)", top: -80, right: -80 },
  decor2: { position: "absolute", width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(74,144,226,0.08)", bottom: -60, left: -60 },
  decor3: { position: "absolute", width: 100, height: 100, borderRadius: 50, backgroundColor: "rgba(255,140,66,0.06)", top: 60, left: -20 },
  heroTopRow: { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  levelBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 13, paddingVertical: 6, borderRadius: 20 },
  levelBadgeText: { fontSize: 12, fontFamily: "Inter_700Bold", color: "#FFD700" },
  settingsBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.12)" },

  // Avatar
  avatarWrap: { position: "relative", marginTop: 4 },
  avatarRing: { width: 122, height: 122, borderRadius: 61, padding: 3 },
  avatarInner: { flex: 1, borderRadius: 58, overflow: "hidden" },
  avatarPhoto: { width: "100%", height: "100%", resizeMode: "cover" },
  avatarGrad: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarInitials: { fontSize: 40, fontFamily: "Inter_700Bold", color: "#fff" },
  avatarEditBtn: {
    position: "absolute", bottom: 2, right: 2,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: "#6C3BFF", alignItems: "center", justifyContent: "center",
    borderWidth: 2.5, borderColor: "#0D0020",
  },

  // Hero text
  heroNames: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#fff", textAlign: "center", letterSpacing: -0.3 },
  pillRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" },
  pill: { backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 20, paddingHorizontal: 13, paddingVertical: 6, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  pillText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },
  vibePill: { borderRadius: 20, paddingHorizontal: 13, paddingVertical: 6, borderWidth: 1, borderColor: "rgba(108,59,255,0.5)" },
  vibePillText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },

  // Stats tiles
  statsRow: { width: "100%", flexDirection: "row", gap: 8, marginTop: 4 },
  statTile: { flex: 1, alignItems: "center", gap: 3, borderRadius: 14, paddingVertical: 10, borderWidth: 1 },
  statValue: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#fff" },
  statLabel: { fontSize: 9, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.55)", textAlign: "center" },

  // XP
  xpRow: { width: "100%", flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  xpText: { fontSize: 10, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.5)" },
  xpTrack: { flex: 1, height: 4, backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 2, overflow: "hidden" },
  xpFill: { height: "100%", borderRadius: 2 },

  // ── Quick Actions ─────────────────────────────────────────────────────────
  quickActions: {
    flexDirection: "row",
    paddingVertical: 16, paddingHorizontal: 20,
    backgroundColor: "#140830",
    borderBottomWidth: 1, borderBottomColor: "rgba(108,59,255,0.15)",
  },
  quickAction: { flex: 1, alignItems: "center", gap: 7 },
  quickActionIcon: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  quickActionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.8)" },

  // ── Body ─────────────────────────────────────────────────────────────────
  body: { paddingHorizontal: 16, paddingTop: 18, gap: 12 },

  // ── Section card ─────────────────────────────────────────────────────────
  card: { borderRadius: 20, overflow: "hidden", backgroundColor: "#140830", borderWidth: 1, borderColor: "rgba(108,59,255,0.15)" },
  accentBar: { height: 3, width: "100%", backgroundColor: "#6C3BFF" },
  cardInner: { padding: 16, gap: 12 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  cardIconGrad: { width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff" },
  cardSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)", marginTop: 1 },
  countPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, backgroundColor: "rgba(108,59,255,0.25)" },
  countPillText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#9B7BFF" },
  addBtn: { width: 30, height: 30, borderRadius: 15, overflow: "hidden" },
  addBtnGrad: { flex: 1, alignItems: "center", justifyContent: "center" },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(255,255,255,0.07)", marginVertical: 2 },

  // Media grid
  mediaGrid: { flexDirection: "row", flexWrap: "wrap", gap: MEDIA_GAP },
  mediaSlot: { width: MEDIA_SIZE, height: MEDIA_SIZE, borderRadius: 10, overflow: "hidden", position: "relative" },
  mediaImage: { width: "100%", height: "100%", resizeMode: "cover" },
  videoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.3)", alignItems: "center", justifyContent: "center" },
  playBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.85)", alignItems: "center", justifyContent: "center" },
  mediaIndexBadge: { position: "absolute", bottom: 3, right: 3, width: 16, height: 16, borderRadius: 8, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  mediaIndexText: { fontSize: 8, fontFamily: "Inter_700Bold", color: "#fff" },
  mediaSlotAdd: { width: MEDIA_SIZE, height: MEDIA_SIZE, borderRadius: 10, borderWidth: 1.5, borderStyle: "dashed", borderColor: "rgba(108,59,255,0.3)", backgroundColor: "rgba(108,59,255,0.05)", alignItems: "center", justifyContent: "center", gap: 4 },
  mediaAddText: { fontSize: 10, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.25)" },

  // Chips
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 20 },
  chipText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },
  availChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: "rgba(52,199,89,0.3)", backgroundColor: "rgba(52,199,89,0.1)" },
  availChipText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#34C759" },

  // Match grid
  matchGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  matchCard: { flex: 1, minWidth: "44%", borderRadius: 14, borderWidth: 1, padding: 14, alignItems: "center", gap: 8 },
  matchIconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  matchLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", textAlign: "center" },

  // Streak
  streakCard: { borderRadius: 20, padding: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between", overflow: "hidden" },
  streakDecor: { position: "absolute", width: 160, height: 160, borderRadius: 80, backgroundColor: "rgba(255,255,255,0.06)", right: -40, top: -50 },
  streakLeft: { flexDirection: "row", alignItems: "center", gap: 14, flex: 1 },
  streakEmoji: { fontSize: 28 },
  streakTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#fff" },
  streakSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)", marginTop: 2 },
  streakFlame: { fontSize: 32 },

  // Achievements
  hScroll: { paddingBottom: 4, gap: 10 },
  achCard: { width: 140, borderRadius: 16, overflow: "hidden" },
  achGrad: { padding: 16, gap: 8, minHeight: 150, justifyContent: "flex-end" },
  achLocked: { backgroundColor: "#1A0840", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" },
  achIconWrap: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  achIconWrapLocked: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center" },
  achTitle: { fontSize: 13, fontFamily: "Inter_700Bold", lineHeight: 18 },
  achDesc: { fontSize: 10, fontFamily: "Inter_400Regular", lineHeight: 15 },
  achEarnedBadge: { backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: "flex-start" },
  achEarnedText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#fff" },

  // Settings
  settingsRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  settingsIconWrap: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  settingsText: { flex: 1, gap: 2 },
  settingsLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },
  settingsSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)" },

  // Premium banner
  premiumWrap: { borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: "rgba(108,59,255,0.4)" },
  premiumCard: { padding: 22, gap: 16, overflow: "hidden" },
  premiumDecor1: { position: "absolute", width: 200, height: 200, borderRadius: 100, backgroundColor: "rgba(108,59,255,0.15)", top: -80, right: -60 },
  premiumDecor2: { position: "absolute", width: 140, height: 140, borderRadius: 70, backgroundColor: "rgba(74,144,226,0.1)", bottom: -40, left: -40 },
  premiumDecor3: { position: "absolute", width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(255,215,0,0.06)", top: 20, right: 20 },
  premiumTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  premiumIconWrap: { borderRadius: 18, overflow: "hidden" },
  premiumIcon: { width: 52, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 16 },
  premiumTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.3 },
  premiumSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.5)", marginTop: 2 },
  premiumFeatures: { gap: 8 },
  premiumFeatureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  premiumFeatureDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#9B7BFF" },
  premiumFeatureText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)" },
  premiumBtn: { borderRadius: 16, overflow: "hidden", marginTop: 4 },
  premiumBtnGrad: { paddingVertical: 16, alignItems: "center", justifyContent: "center" },
  premiumBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#1C0845" },
  premiumNote: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.25)", textAlign: "center" },

  // Footer
  resetBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 14, marginTop: 4 },
  resetText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.2)" },
  version: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.12)", textAlign: "center", paddingBottom: 8 },
});
