import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES, ALL_INTERESTS } from "@/data/mockData";
import { coupleImage, mediaImage } from "@/data/imageAssets";
import { captureMedia, pickMedia } from "@/utils/media";
import { confirmDialog } from "@/utils/dialog";
import MediaLightbox, { type LightboxMedia } from "@/components/MediaLightbox";
import Badge from "@/components/Badge";
import BadgeDetailModal from "@/components/BadgeDetailModal";
import { FollowCounts } from "@/components/FollowButton";
import { BADGES, highestAchievement } from "@/data/badgeData";
import { formatCount } from "@/data/followData";

const SW = Dimensions.get("window").width;
const MEDIA_GAP = 2;
const MEDIA_COLS = 3;
const MEDIA_SIZE = (SW - MEDIA_GAP * (MEDIA_COLS - 1)) / MEDIA_COLS;

// Light theme tokens
const BG = "#FFFFFF";
const SURFACE = "#ECE7F6";
const BORDER = "rgba(108,59,255,0.20)";
const TEXT = "#15101F";
const MUTED = "rgba(0,0,0,0.5)";
const FAINT = "rgba(0,0,0,0.35)";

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

const MATCH_META: Record<string, { icon: string; label: string; color: string }> = {
  "double-date": { icon: "coffee",    label: "Double Dates",  color: "#FF8C42" },
  networking:    { icon: "briefcase", label: "Networking",    color: "#4A90E2" },
  friendship:    { icon: "heart",     label: "Friendship",    color: "#FF3B30" },
  social:        { icon: "star",      label: "Social Fun",    color: "#6C3BFF" },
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
  const {
    profile, matches, photos, photoCaptions, addPhoto, removePhoto, updateProfile,
    isPremium, remaining, promptUpgrade,
    following, followerIds, earnedBadgeIds, earnedBadges, circleRooms,
    bookings, setTravelMode, setMatchingInterests,
  } = useApp();
  const router = useRouter();
  const [mediaLoading, setMediaLoading] = useState(false);
  const [coverLoading, setCoverLoading] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxMedia | null>(null);
  const [vibesVisible, setVibesVisible] = useState(false);
  const [circlesVisible, setCirclesVisible] = useState(false);
  const [badgeModal, setBadgeModal] = useState<string | null>(null);
  const [followersVisible, setFollowersVisible] = useState(false);
  const [travelVisible, setTravelVisible] = useState(false);
  const [travelCountry, setTravelCountry] = useState("");
  const [travelCity, setTravelCity] = useState("");
  const [travelStart, setTravelStart] = useState("");
  const [travelEnd, setTravelEnd] = useState("");
  const [prefsVisible, setPrefsVisible] = useState(false);
  const [prefsLocation, setPrefsLocation] = useState("");
  const [prefsInterests, setPrefsInterests] = useState<string[]>([]);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const coverImg = profile?.coverPhoto ? { uri: profile.coverPhoto } : mediaImage("venue_1")!;
  const placeholderAvatar = coupleImage("couple_1")!;
  const placeholderUploads = ["venue_1", "venue_2", "venue_3", "couple_1", "venue_4", "venue_5"];
  const gridItems =
    photos.length > 0
      ? photos.map((uri) => ({
          key: uri,
          source: { uri },
          video: isVideoUri(uri),
          real: true,
          caption: photoCaptions[uri],
        }))
      : placeholderUploads.map((k) => ({
          key: k,
          source: k.startsWith("couple_") ? coupleImage(k)! : mediaImage(k)!,
          video: false,
          real: false,
          caption: undefined as string | undefined,
        }));

  if (!profile) return null;

  const initials = profile.name1[0].toUpperCase() + profile.name2[0].toUpperCase();
  const postCount = photos.length;
  const vibeCount = matches.length;
  const vibedCouples = matches
    .map((mid) => MOCK_COUPLES.find((c) => c.id === mid))
    .filter((c): c is (typeof MOCK_COUPLES)[number] => Boolean(c));

  // Badges: highest achievement for the header + earned/locked sets for the grid.
  const topBadge = highestAchievement(earnedBadgeIds);
  const lockedBadgeIds = BADGES.map((b) => b.id).filter((id) => !earnedBadgeIds.includes(id));

  // Follower couples (only revealed to Premium; free users see a gated count).
  const followerCouples = followerIds
    .map((fid) => MOCK_COUPLES.find((c) => c.id === fid))
    .filter((c): c is (typeof MOCK_COUPLES)[number] => Boolean(c));

  const openCouple = (cid: string) => {
    setVibesVisible(false);
    setFollowersVisible(false);
    router.push(`/couple/${cid}` as any);
  };

  const openCircle = (cid: string) => {
    setCirclesVisible(false);
    router.push(`/circle/${cid}` as any);
  };

  function handleViewFollowers() {
    Haptics.selectionAsync();
    const n = followerIds.length;
    if (isPremium) {
      setFollowersVisible(true);
      return;
    }
    promptUpgrade({
      title: "See who's interested",
      message: `${n} ${n === 1 ? "duo is" : "duos are"} interested in your profile. Upgrade to DuoDate Premium to see who's following you.`,
    });
  }

  function openTravelModal() {
    Haptics.selectionAsync();
    setTravelCountry(profile?.travel?.country ?? "");
    setTravelCity(profile?.travel?.city ?? "");
    setTravelStart(profile?.travel?.startDate ?? "");
    setTravelEnd(profile?.travel?.endDate ?? "");
    setTravelVisible(true);
  }

  function handleSaveTravel() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTravelMode({
      active: true,
      country: travelCountry.trim() || undefined,
      city: travelCity.trim() || undefined,
      startDate: travelStart.trim() || undefined,
      endDate: travelEnd.trim() || undefined,
    });
    setTravelVisible(false);
  }

  function handleToggleTravel(value: boolean) {
    Haptics.selectionAsync();
    if (value) {
      openTravelModal();
    } else {
      setTravelMode({ active: false });
    }
  }

  function openPrefsModal() {
    Haptics.selectionAsync();
    setPrefsLocation(profile?.location ?? "");
    setPrefsInterests(profile?.matchingInterests ?? []);
    setPrefsVisible(true);
  }

  function togglePrefInterest(interest: string) {
    Haptics.selectionAsync();
    setPrefsInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest],
    );
  }

  function handleSavePrefs() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateProfile({ location: prefsLocation.trim() || undefined });
    setMatchingInterests(prefsInterests);
    setPrefsVisible(false);
  }

  const accountLabel = profile.accountType === "friends" ? "Friends" :
                       profile.accountType === "group"   ? "Group"   : "Couple";

  const memberNames = `${profile.name1} & ${profile.name2}`;
  const hasAccountName = !!profile.accountName?.trim();
  const accountTitle = hasAccountName ? profile.accountName!.trim() : memberNames;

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
    if (!isPremium && remaining.photos <= 0) {
      promptUpgrade({
        title: "Gallery is full",
        message:
          "Free profiles can hold up to 10 photos. Upgrade to DuoDate Premium for unlimited uploads.",
      });
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // On web there's no native camera or action sheet — go straight to the
    // gallery/file picker so the button always opens something.
    if (Platform.OS === "web") {
      addFromSource("library");
      return;
    }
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
    confirmDialog({
      title: "Remove Media",
      message: "Remove this from your profile?",
      confirmText: "Remove",
      destructive: true,
      onConfirm: () => removePhoto(uri),
    });
  }

  async function handleChangeCover() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCoverLoading(true);
    try {
      const media = await pickMedia();
      if (media) {
        updateProfile({ coverPhoto: media.uri });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } finally {
      setCoverLoading(false);
    }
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
        message: `${profile!.name1} & ${profile!.name2} are on DuoDate — the premium app where couples meet other couples for double dates, social experiences and networking. Join us!`,
      });
    } catch (_) {
      // user dismissed the share sheet
    }
  }

  function handleReset() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDialog({
      title: "Reset Profile",
      message: "This will clear all data and restart onboarding.",
      confirmText: "Reset",
      destructive: true,
      onConfirm: async () => {
        await AsyncStorage.clear();
        router.replace("/onboarding");
      },
    });
  }

  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={{ paddingBottom: 130 }}
      showsVerticalScrollIndicator={false}
    >
      {/* ─────────── COVER + TOP BAR ─────────── */}
      <View style={[s.cover, { height: topPad + 150 }]}>
        <TouchableOpacity
          activeOpacity={0.95}
          style={StyleSheet.absoluteFill}
          onPress={() => setLightbox({ source: coverImg, kind: "image" })}
        >
          <Image source={coverImg} style={s.coverImg} resizeMode="cover" />
        </TouchableOpacity>
        <LinearGradient
          colors={["rgba(20,16,31,0.50)", "rgba(20,16,31,0.10)", "rgba(255,255,255,0.85)", BG]}
          locations={[0, 0.45, 0.85, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={[s.topBar, { paddingTop: topPad + 6 }]}>
          <Text style={s.topBrand}>Profile</Text>
          <TouchableOpacity
            style={s.iconBtn}
            onPress={() => handleSetting("Edit Profile")}
            activeOpacity={0.7}
          >
            <Feather name="settings" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={s.coverEditBtn}
          onPress={handleChangeCover}
          activeOpacity={0.85}
          disabled={coverLoading}
        >
          <Feather name={coverLoading ? "loader" : "camera"} size={13} color="#fff" />
          <Text style={s.coverEditText}>{coverLoading ? "Loading…" : "Edit cover"}</Text>
        </TouchableOpacity>
      </View>

      {/* ─────────── IDENTITY ROW (Instagram-style) ─────────── */}
      <View style={s.identityRow}>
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
                <Image source={placeholderAvatar} style={s.avatarPhoto} />
              )}
            </View>
          </LinearGradient>
          <TouchableOpacity style={s.avatarEditBtn} onPress={handleAddMedia} activeOpacity={0.8}>
            <Feather name="camera" size={12} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Stats: Posts · Followers · Vibes · Circles · DuoDates */}
        <View style={s.statsRow}>
          {[
            { value: postCount,          label: "Posts",     onPress: undefined as undefined | (() => void) },
            { value: followerIds.length, label: "Followers", onPress: handleViewFollowers },
            { value: vibeCount,          label: "Vibes",     onPress: () => { Haptics.selectionAsync(); setVibesVisible(true); } },
            { value: circleRooms.length, label: "Circles",   onPress: () => { Haptics.selectionAsync(); setCirclesVisible(true); } },
            { value: bookings.length,    label: "DuoDates",  onPress: () => { Haptics.selectionAsync(); router.push("/bookings"); } },
          ].map((stat) => (
            <TouchableOpacity
              key={stat.label}
              style={s.statCol}
              onPress={stat.onPress}
              disabled={!stat.onPress}
              activeOpacity={0.7}
            >
              <Text style={s.statValue}>{stat.value}</Text>
              <Text style={s.statLabel}>{stat.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ─────────── NAME + META ─────────── */}
      <View style={s.identityMeta}>
        <View style={s.nameRow}>
          <Text style={s.names} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>
            {accountTitle}
          </Text>
          <View style={s.accountPill}>
            <Text style={s.accountPillText}>{accountLabel}</Text>
          </View>
          {topBadge && (
            <Badge id={topBadge} size="md" onPress={() => setBadgeModal(topBadge)} />
          )}
        </View>
        {hasAccountName && (
          <Text style={s.memberNames} numberOfLines={1}>{memberNames}</Text>
        )}
        {profile.vibe ? (
          <View style={s.vibeRow}>
            <Feather name="star" size={12} color="#6C3BFF" />
            <Text style={s.vibeText}>{profile.vibe}</Text>
          </View>
        ) : null}
        {profile.travel?.active && (
          <View style={s.travelBadge}>
            <Text style={s.travelBadgeText}>
              ✈️ Travelling in {profile.travel.city || profile.travel.country || "another city"}
            </Text>
          </View>
        )}
        {profile.location ? (
          <View style={s.vibeRow}>
            <Feather name="map-pin" size={12} color="#4A90E2" />
            <Text style={[s.vibeText, { color: "#4A90E2" }]}>{profile.location}</Text>
          </View>
        ) : null}
      </View>

      {/* ─────────── FOLLOW COUNTS ─────────── */}
      <TouchableOpacity
        style={s.followRow}
        onPress={handleViewFollowers}
        activeOpacity={0.7}
      >
        <FollowCounts
          followers={formatCount(followerIds.length)}
          following={formatCount(following.length)}
        />
        {!isPremium && (
          <View style={s.followHint}>
            <Feather name="lock" size={11} color="#6C3BFF" />
            <Text style={s.followHintText}>Tap to see who's interested</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* ─────────── ACTION BUTTONS ─────────── */}
      <View style={s.actionRow}>
        <TouchableOpacity
          style={s.primaryBtn}
          onPress={() => handleSetting("Edit Profile")}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={["#6C3BFF", "#4A90E2"]}
            style={s.primaryBtnGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Feather name="edit-2" size={14} color="#fff" />
            <Text style={s.primaryBtnText}>Edit Profile</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={s.secondaryBtn} onPress={handleShare} activeOpacity={0.7}>
          <Feather name="share-2" size={15} color={TEXT} />
          <Text style={s.secondaryBtnText}>Share</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.iconActionBtn}
          onPress={() => router.push("/(tabs)/circles" as any)}
          activeOpacity={0.7}
        >
          <Feather name="users" size={16} color={TEXT} />
        </TouchableOpacity>
      </View>

      {/* ─────────── MEDIA GRID (Instagram-style) ─────────── */}
      <View style={s.gridHeader}>
        <View style={s.gridTab}>
          <Feather name="grid" size={16} color="#6C3BFF" />
          <Text style={s.gridTabText}>Posts</Text>
        </View>
        <TouchableOpacity style={s.gridAddBtn} onPress={handleAddMedia} activeOpacity={0.8} disabled={mediaLoading}>
          <Feather name={mediaLoading ? "loader" : "plus"} size={14} color="#6C3BFF" />
          <Text style={s.gridAddText}>{mediaLoading ? "Loading…" : "Add"}</Text>
        </TouchableOpacity>
      </View>

      <View style={s.mediaGrid}>
        {gridItems.map((item, i) => (
          <TouchableOpacity
            key={item.key + i}
            style={s.mediaSlot}
            onPress={() => setLightbox({ source: item.source, kind: item.video ? "video" : "image", caption: item.caption })}
            onLongPress={item.real ? () => handleLongPressMedia(item.key) : undefined}
            delayLongPress={400}
            activeOpacity={0.85}
          >
            <Image source={item.source} style={s.mediaImage} />
            {item.video && (
              <View style={s.videoOverlay}>
                <View style={s.playBtn}><Feather name="play" size={12} color="#fff" /></View>
              </View>
            )}
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={s.mediaSlotAdd} onPress={handleAddMedia} activeOpacity={0.7}>
          <Feather name={mediaLoading ? "loader" : "plus"} size={22} color="#6C3BFF" />
          <Text style={s.mediaAddText}>{mediaLoading ? "Loading…" : "Add"}</Text>
        </TouchableOpacity>
      </View>

      <View style={s.body}>

        {/* ─────────── INTERESTS ─────────── */}
        {profile.interests.length > 0 && (
          <View style={s.card}>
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
        )}

        {/* ─────────── LOOKING FOR ─────────── */}
        {profile.matchTypes.length > 0 && (
          <View style={s.card}>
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
                const m = MATCH_META[type] ?? { icon: "star", label: type, color: "#6C3BFF" };
                return (
                  <View
                    key={type}
                    style={[s.matchCard, { borderColor: m.color + "30", backgroundColor: m.color + "10" }]}
                  >
                    <View style={[s.matchIconWrap, { backgroundColor: m.color + "1F" }]}>
                      <Feather name={m.icon as any} size={20} color={m.color} />
                    </View>
                    <Text style={[s.matchLabel, { color: m.color }]}>{m.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* ─────────── TRAVEL MODE ─────────── */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={s.cardHeaderLeft}>
              <LinearGradient colors={["#4A90E2", "#36D1A0"]} style={s.cardIconGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <Feather name="navigation" size={13} color="#fff" />
              </LinearGradient>
              <Text style={s.cardTitle}>Travel Mode</Text>
            </View>
            <Switch
              value={!!profile.travel?.active}
              onValueChange={handleToggleTravel}
              trackColor={{ false: "rgba(0,0,0,0.12)", true: "#4A90E2" }}
              thumbColor="#fff"
            />
          </View>
          {profile.travel?.active ? (
            <>
              <Text style={s.cardBody}>
                You're visible to duos in{" "}
                {profile.travel.city || profile.travel.country || "your destination"}
                {profile.travel.startDate
                  ? ` · ${profile.travel.startDate}${profile.travel.endDate ? ` – ${profile.travel.endDate}` : ""}`
                  : ""}
                .
              </Text>
              <TouchableOpacity style={s.outlineBtn} onPress={openTravelModal} activeOpacity={0.8}>
                <Feather name="edit-2" size={13} color="#4A90E2" />
                <Text style={[s.outlineBtnText, { color: "#4A90E2" }]}>Edit trip details</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={s.cardBody}>
              Turn on travel mode to let duos know you're visiting another city.
            </Text>
          )}
        </View>

        {/* ─────────── CONNECTION PREFERENCES ─────────── */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={s.cardHeaderLeft}>
              <LinearGradient colors={["#6C3BFF", "#8B5CF6"]} style={s.cardIconGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <Feather name="sliders" size={13} color="#fff" />
              </LinearGradient>
              <Text style={s.cardTitle}>Connection Preferences</Text>
            </View>
            <TouchableOpacity onPress={openPrefsModal} activeOpacity={0.7}>
              <Feather name="edit-2" size={16} color="#6C3BFF" />
            </TouchableOpacity>
          </View>
          <View style={s.prefRow}>
            <Feather name="map-pin" size={13} color={MUTED} />
            <Text style={s.prefLabel}>Area:</Text>
            <Text style={s.prefValue}>{profile.location || "Not set"}</Text>
          </View>
          <View>
            <View style={s.prefRow}>
              <Feather name="users" size={13} color={MUTED} />
              <Text style={s.prefLabel}>Who you want to connect with</Text>
            </View>
            {profile.matchingInterests && profile.matchingInterests.length > 0 ? (
              <View style={[s.chipsWrap, { marginTop: 8 }]}>
                {profile.matchingInterests.map((interest, i) => {
                  const [c1, c2] = INTEREST_PALETTE[i % INTEREST_PALETTE.length];
                  return (
                    <LinearGradient key={interest} colors={[c1, c2]} style={s.chip} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                      <Text style={s.chipText}>{interest}</Text>
                    </LinearGradient>
                  );
                })}
              </View>
            ) : (
              <Text style={[s.cardBody, { marginTop: 6 }]}>
                Add interests to find duos who share your vibe.
              </Text>
            )}
          </View>
        </View>

        {/* ─────────── BUSINESS HUB ENTRY ─────────── */}
        <TouchableOpacity
          style={s.bizHubBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/business-hub" as any); }}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={["#4A90E2", "#6C3BFF"]}
            style={s.bizHubGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={s.bizHubIcon}>
              <Feather name="briefcase" size={20} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.bizHubTitle}>DuoDate Business Hub</Text>
              <Text style={s.bizHubSub}>
                {profile.business?.verified
                  ? "Post updates & connect with verified duos"
                  : "Discover businesses run by duos"}
              </Text>
            </View>
            {profile.business?.verified && (
              <View style={s.bizHubVerified}>
                <Feather name="check" size={11} color="#fff" />
              </View>
            )}
            <Feather name="chevron-right" size={20} color="rgba(255,255,255,0.85)" />
          </LinearGradient>
        </TouchableOpacity>

        {/* ─────────── BADGES & ACHIEVEMENTS ─────────── */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={s.cardHeaderLeft}>
              <LinearGradient colors={["#6C3BFF", "#8B5CF6"]} style={s.cardIconGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <Feather name="award" size={13} color="#fff" />
              </LinearGradient>
              <Text style={s.cardTitle}>Badges</Text>
            </View>
            <View style={s.countPill}>
              <Text style={s.countPillText}>{earnedBadgeIds.length}</Text>
            </View>
          </View>

          {earnedBadgeIds.length > 0 ? (
            <View style={s.badgeGrid}>
              {earnedBadgeIds.map((id) => (
                <View key={id} style={s.badgeChip}>
                  <Badge id={id} size="md" showLabel onPress={() => setBadgeModal(id)} />
                </View>
              ))}
            </View>
          ) : (
            <Text style={s.badgeEmpty}>
              Complete your profile and start connecting to earn your first badges.
            </Text>
          )}

          {lockedBadgeIds.length > 0 && (
            <>
              <Text style={s.lockedHeader}>LOCKED</Text>
              <View style={s.badgeGrid}>
                {lockedBadgeIds.map((id) => (
                  <TouchableOpacity
                    key={id}
                    style={[s.badgeChip, s.badgeChipLocked]}
                    onPress={() => setBadgeModal(id)}
                    activeOpacity={0.8}
                  >
                    <Badge id={id} size="md" showLabel />
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>

        {/* ─────────── AVAILABILITY ─────────── */}
        {profile.availability && profile.availability.length > 0 && (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <LinearGradient colors={["#34C759", "#4ADE80"]} style={s.cardIconGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Feather name="clock" size={13} color="#fff" />
                </LinearGradient>
                <Text style={s.cardTitle}>When We're Free</Text>
              </View>
              <View style={[s.countPill, { backgroundColor: "#34C75918" }]}>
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
        )}

        {/* ─────────── SETTINGS ─────────── */}
        <View style={s.card}>
          <View style={[s.cardHeader, { marginBottom: 4 }]}>
            <View style={s.cardHeaderLeft}>
              <View style={[s.cardIconGrad, { backgroundColor: SURFACE, alignItems: "center", justifyContent: "center" }]}>
                <Feather name="settings" size={13} color={MUTED} />
              </View>
              <Text style={s.cardTitle}>Settings</Text>
            </View>
          </View>
          {SETTINGS_ROWS.map((row, i) => (
            <React.Fragment key={row.label}>
              {i > 0 && <View style={s.divider} />}
              <TouchableOpacity style={s.settingsRow} onPress={() => handleSetting(row.label)} activeOpacity={0.7}>
                <View style={[s.settingsIconWrap, { backgroundColor: row.color + "18" }]}>
                  <Feather name={row.icon as any} size={15} color={row.color} />
                </View>
                <View style={s.settingsText}>
                  <Text style={s.settingsLabel}>{row.label}</Text>
                  <Text style={s.settingsSub}>{row.sub}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={FAINT} />
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>

        {/* ─────────── PREMIUM BANNER ─────────── */}
        <View style={s.premiumWrap}>
          <LinearGradient
            colors={["#2A0E6B", "#5A28D4", "#1E4FA8"]}
            style={s.premiumCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={s.premiumDecor1} />
            <View style={s.premiumDecor2} />

            <View style={s.premiumTop}>
              <View style={s.premiumIconWrap}>
                <LinearGradient colors={["#FF8C42", "#FFB347"]} style={s.premiumIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Feather name="star" size={20} color="#fff" />
                </LinearGradient>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.premiumTitle}>DuoDate Premium</Text>
                <Text style={s.premiumSub}>The full experience, unlocked</Text>
              </View>
            </View>

            <View style={s.premiumFeatures}>
              {[
                { label: "Unlimited likes" },
                { label: "See who liked you" },
                { label: "Priority matching" },
                { label: "Unlimited Circles" },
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
              <LinearGradient colors={["#FF8C42", "#FFB347"]} style={s.premiumBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={s.premiumBtnText}>Unlock Premium</Text>
              </LinearGradient>
            </TouchableOpacity>

            <Text style={s.premiumNote}>Cancel anytime · No commitment</Text>
          </LinearGradient>
        </View>

        {/* Reset */}
        <TouchableOpacity style={s.resetBtn} onPress={handleReset} activeOpacity={0.7}>
          <Feather name="refresh-cw" size={12} color={FAINT} />
          <Text style={s.resetText}>Reset & Restart Onboarding</Text>
        </TouchableOpacity>

        <Text style={s.version}>DuoDate v1.0 · South London Edition</Text>

      </View>
      <MediaLightbox media={lightbox} onClose={() => setLightbox(null)} />

      <Modal
        visible={vibesVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setVibesVisible(false)}
      >
        <View style={s.vibesOverlay}>
          <TouchableOpacity style={s.vibesBackdrop} onPress={() => setVibesVisible(false)} activeOpacity={1} />
          <View style={s.vibesSheet}>
            <View style={s.vibesHandle} />
            <Text style={s.vibesTitle}>Vibed with</Text>
            <Text style={s.vibesSub}>
              {vibedCouples.length === 0
                ? "You haven't vibed with anyone yet."
                : `${vibedCouples.length} ${vibedCouples.length === 1 ? "connection" : "connections"}`}
            </Text>
            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {vibedCouples.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={s.vibesRow}
                  onPress={() => openCouple(c.id)}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={c.gradientColors as [string, string]}
                    style={s.vibesAvatar}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={s.vibesAvatarText}>
                      {c.names[0][0].toUpperCase()}{c.names[1][0].toUpperCase()}
                    </Text>
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={s.vibesName}>{c.names[0]} & {c.names[1]}</Text>
                    <Text style={s.vibesMeta} numberOfLines={1}>{c.vibe}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={FAINT} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Your Circles */}
      <Modal
        visible={circlesVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCirclesVisible(false)}
      >
        <View style={s.vibesOverlay}>
          <TouchableOpacity style={s.vibesBackdrop} onPress={() => setCirclesVisible(false)} activeOpacity={1} />
          <View style={s.vibesSheet}>
            <View style={s.vibesHandle} />
            <Text style={s.vibesTitle}>Your Circles</Text>
            <Text style={s.vibesSub}>
              {circleRooms.length === 0
                ? "You haven't joined any circles yet."
                : `${circleRooms.length} ${circleRooms.length === 1 ? "circle" : "circles"}`}
            </Text>
            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {circleRooms.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={s.vibesRow}
                  onPress={() => openCircle(c.id)}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={c.type === "business" ? ["#4A90E2", "#6C3BFF"] : ["#6C3BFF", "#FF8C42"]}
                    style={s.vibesAvatar}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Feather name={c.type === "business" ? "briefcase" : "users"} size={18} color="#fff" />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={s.vibesName}>{c.name}</Text>
                    <Text style={s.vibesMeta} numberOfLines={1}>
                      {c.memberCount} member{c.memberCount !== 1 ? "s" : ""} · {c.visibility === "private" ? "Private" : "Public"}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={FAINT} />
                </TouchableOpacity>
              ))}
              {circleRooms.length === 0 && (
                <TouchableOpacity
                  style={[s.vibesRow, { justifyContent: "center" }]}
                  onPress={() => { setCirclesVisible(false); router.push("/(tabs)/circles" as any); }}
                  activeOpacity={0.7}
                >
                  <Feather name="compass" size={16} color="#6C3BFF" />
                  <Text style={[s.vibesName, { color: "#6C3BFF" }]}>Discover circles to join</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Followers (Premium-only reveal) */}
      <Modal
        visible={followersVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFollowersVisible(false)}
      >
        <View style={s.vibesOverlay}>
          <TouchableOpacity style={s.vibesBackdrop} onPress={() => setFollowersVisible(false)} activeOpacity={1} />
          <View style={s.vibesSheet}>
            <View style={s.vibesHandle} />
            <Text style={s.vibesTitle}>Followers</Text>
            <Text style={s.vibesSub}>
              {followerCouples.length === 0
                ? "No one is following you yet."
                : `${followerCouples.length} ${followerCouples.length === 1 ? "duo is" : "duos are"} interested in your profile`}
            </Text>
            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {followerCouples.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={s.vibesRow}
                  onPress={() => openCouple(c.id)}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={c.gradientColors as [string, string]}
                    style={s.vibesAvatar}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={s.vibesAvatarText}>
                      {c.names[0][0].toUpperCase()}{c.names[1][0].toUpperCase()}
                    </Text>
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={s.vibesName}>{c.names[0]} & {c.names[1]}</Text>
                    <Text style={s.vibesMeta} numberOfLines={1}>{c.vibe}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={FAINT} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Travel Mode editor */}
      <Modal
        visible={travelVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTravelVisible(false)}
      >
        <View style={s.vibesOverlay}>
          <TouchableOpacity style={s.vibesBackdrop} onPress={() => setTravelVisible(false)} activeOpacity={1} />
          <View style={s.vibesSheet}>
            <View style={s.vibesHandle} />
            <Text style={s.vibesTitle}>I'm travelling ✈️</Text>
            <Text style={s.vibesSub}>Let duos in your destination know you're around.</Text>
            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <Text style={s.inputLabel}>Country</Text>
              <TextInput
                style={s.input}
                value={travelCountry}
                onChangeText={setTravelCountry}
                placeholder="e.g. Spain"
                placeholderTextColor={FAINT}
              />
              <Text style={s.inputLabel}>City</Text>
              <TextInput
                style={s.input}
                value={travelCity}
                onChangeText={setTravelCity}
                placeholder="e.g. Barcelona"
                placeholderTextColor={FAINT}
              />
              <Text style={s.inputLabel}>From (optional)</Text>
              <TextInput
                style={s.input}
                value={travelStart}
                onChangeText={setTravelStart}
                placeholder="e.g. 12 Jun"
                placeholderTextColor={FAINT}
              />
              <Text style={s.inputLabel}>To (optional)</Text>
              <TextInput
                style={s.input}
                value={travelEnd}
                onChangeText={setTravelEnd}
                placeholder="e.g. 18 Jun"
                placeholderTextColor={FAINT}
              />
            </ScrollView>
            <TouchableOpacity style={s.saveBtn} onPress={handleSaveTravel} activeOpacity={0.85}>
              <LinearGradient colors={["#4A90E2", "#6C3BFF"]} style={s.saveBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={s.saveBtnText}>Save trip</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Connection Preferences editor */}
      <Modal
        visible={prefsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPrefsVisible(false)}
      >
        <View style={s.vibesOverlay}>
          <TouchableOpacity style={s.vibesBackdrop} onPress={() => setPrefsVisible(false)} activeOpacity={1} />
          <View style={s.vibesSheet}>
            <View style={s.vibesHandle} />
            <Text style={s.vibesTitle}>Connection Preferences</Text>
            <Text style={s.vibesSub}>Set your area and who you'd like to connect with.</Text>
            <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
              <Text style={s.inputLabel}>Area</Text>
              <TextInput
                style={s.input}
                value={prefsLocation}
                onChangeText={setPrefsLocation}
                placeholder="First part of postcode (e.g. SW19) or area"
                placeholderTextColor={FAINT}
              />
              <Text style={[s.inputLabel, { marginBottom: 8 }]}>Who do you want to connect with?</Text>
              <View style={s.chipsWrap}>
                {ALL_INTERESTS.map((interest) => {
                  const active = prefsInterests.includes(interest);
                  return (
                    <TouchableOpacity
                      key={interest}
                      onPress={() => togglePrefInterest(interest)}
                      activeOpacity={0.8}
                      style={[s.selectChip, active && s.selectChipActive]}
                    >
                      <Text style={[s.selectChipText, active && s.selectChipTextActive]}>{interest}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
            <TouchableOpacity style={s.saveBtn} onPress={handleSavePrefs} activeOpacity={0.85}>
              <LinearGradient colors={["#6C3BFF", "#4A90E2"]} style={s.saveBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={s.saveBtnText}>Save preferences</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <BadgeDetailModal
        badgeId={badgeModal}
        earnedDate={badgeModal ? earnedBadges[badgeModal] ?? null : null}
        onClose={() => setBadgeModal(null)}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  // ── Cover ──
  cover: { width: "100%", position: "relative", overflow: "hidden" },
  coverImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  coverEditBtn: {
    position: "absolute", bottom: 46, right: 14,
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.42)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.25)",
  },
  coverEditText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },

  // ── Top bar ──
  topBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 10,
  },
  topBrand: {
    fontSize: 22, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.4,
    textShadowColor: "rgba(0,0,0,0.35)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.28)",
  },

  // ── Identity row ──
  identityRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 12, marginTop: -38 },
  avatarWrap: { position: "relative" },
  avatarRing: { width: 88, height: 88, borderRadius: 44, padding: 2.5 },
  avatarInner: { flex: 1, borderRadius: 42, overflow: "hidden", backgroundColor: "#fff" },
  avatarPhoto: { width: "100%", height: "100%", resizeMode: "cover" },
  avatarGrad: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarInitials: { fontSize: 30, fontFamily: "Inter_700Bold", color: "#fff" },
  avatarEditBtn: {
    position: "absolute", bottom: -2, right: -2,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: "#6C3BFF", alignItems: "center", justifyContent: "center",
    borderWidth: 2.5, borderColor: BG,
  },

  // Stats
  statsRow: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  statCol: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontSize: 18, fontFamily: "Inter_700Bold", color: TEXT },
  statLabel: { fontSize: 10, fontFamily: "Inter_500Medium", color: MUTED, textAlign: "center" },

  // Follow counts
  followRow: { alignItems: "center", paddingTop: 14, gap: 6 },
  followHint: { flexDirection: "row", alignItems: "center", gap: 5 },
  followHintText: { fontSize: 11.5, fontFamily: "Inter_500Medium", color: "#6C3BFF" },

  // Badges
  badgeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badgeChip: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 7, paddingHorizontal: 10, borderRadius: 14,
    backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER,
  },
  badgeChipLocked: { opacity: 0.45, backgroundColor: "rgba(0,0,0,0.04)", borderColor: "rgba(0,0,0,0.08)" },
  badgeEmpty: { fontSize: 13, fontFamily: "Inter_400Regular", color: MUTED, lineHeight: 19 },
  lockedHeader: { fontSize: 11, letterSpacing: 1, fontFamily: "Inter_700Bold", color: FAINT, marginTop: 4 },
  // Vibes modal
  vibesOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  vibesBackdrop: { ...StyleSheet.absoluteFillObject },
  vibesSheet: { backgroundColor: BG, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32 },
  vibesHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.15)", marginBottom: 14 },
  vibesTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: TEXT },
  vibesSub: { fontSize: 13, fontFamily: "Inter_500Medium", color: MUTED, marginTop: 2, marginBottom: 12 },
  vibesRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: BORDER },
  vibesAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  vibesAvatarText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  vibesName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: TEXT },
  vibesMeta: { fontSize: 12, fontFamily: "Inter_500Medium", color: MUTED, marginTop: 2 },

  // ── Identity meta ──
  identityMeta: { paddingHorizontal: 16, paddingTop: 14, gap: 6 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  names: { flexShrink: 1, fontSize: 19, fontFamily: "Inter_700Bold", color: TEXT, letterSpacing: -0.3 },
  memberNames: { fontSize: 13.5, fontFamily: "Inter_500Medium", color: MUTED, marginTop: -2 },
  accountPill: { backgroundColor: SURFACE, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1.5, borderColor: BORDER },
  accountPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: MUTED },
  vibeRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  vibeText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#6C3BFF" },
  travelBadge: {
    alignSelf: "flex-start", paddingHorizontal: 11, paddingVertical: 5, borderRadius: 14,
    backgroundColor: "rgba(74,144,226,0.12)", borderWidth: 1, borderColor: "rgba(74,144,226,0.3)",
  },
  travelBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#4A90E2" },

  // ── Action buttons ──
  actionRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingTop: 16 },
  primaryBtn: { flex: 1, borderRadius: 12, overflow: "hidden" },
  primaryBtnGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 11 },
  primaryBtnText: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#fff" },
  secondaryBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 11, borderRadius: 12, backgroundColor: SURFACE, borderWidth: 1.5, borderColor: BORDER,
  },
  secondaryBtnText: { fontSize: 14, fontFamily: "Inter_700Bold", color: TEXT },
  iconActionBtn: {
    width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: SURFACE, borderWidth: 1.5, borderColor: BORDER,
  },

  // ── Grid header ──
  gridHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, marginTop: 20, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: BORDER,
  },
  gridTab: { flexDirection: "row", alignItems: "center", gap: 7 },
  gridTabText: { fontSize: 14, fontFamily: "Inter_700Bold", color: TEXT },
  gridAddBtn: { flexDirection: "row", alignItems: "center", gap: 5 },
  gridAddText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#6C3BFF" },

  // ── Media grid (Instagram: edge-to-edge square tiles) ──
  mediaGrid: { flexDirection: "row", flexWrap: "wrap", gap: MEDIA_GAP, paddingTop: 2 },
  mediaSlot: { width: MEDIA_SIZE, height: MEDIA_SIZE, overflow: "hidden", position: "relative", backgroundColor: SURFACE },
  mediaImage: { width: "100%", height: "100%", resizeMode: "cover" },
  videoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.18)", alignItems: "center", justifyContent: "center" },
  playBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  mediaSlotAdd: {
    width: MEDIA_SIZE, height: MEDIA_SIZE,
    backgroundColor: "rgba(108,59,255,0.06)", alignItems: "center", justifyContent: "center", gap: 4,
  },
  mediaAddText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#6C3BFF" },

  // ── Body ──
  body: { paddingHorizontal: 16, paddingTop: 18, gap: 12 },

  // ── Section card ──
  card: { borderRadius: 18, backgroundColor: "#fff", borderWidth: 1.5, borderColor: BORDER, padding: 16, gap: 12, shadowColor: "#2A0E63", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  cardIconGrad: { width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: TEXT },
  countPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, backgroundColor: "rgba(108,59,255,0.12)" },
  countPillText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#6C3BFF" },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: BORDER, marginVertical: 2 },
  cardBody: { fontSize: 13, fontFamily: "Inter_400Regular", color: MUTED, lineHeight: 19 },

  // Travel + preferences
  outlineBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 10, borderRadius: 12, backgroundColor: "rgba(74,144,226,0.10)",
    borderWidth: 1.5, borderColor: "rgba(74,144,226,0.3)",
  },
  outlineBtnText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  prefRow: { flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" },
  prefLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: MUTED },
  prefValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: TEXT },

  // Inputs (modals)
  inputLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: MUTED, marginTop: 12, marginBottom: 5 },
  input: {
    borderWidth: 1.5, borderColor: BORDER, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11,
    fontSize: 14, fontFamily: "Inter_500Medium", color: TEXT, backgroundColor: "#fff",
  },
  saveBtn: { borderRadius: 14, overflow: "hidden", marginTop: 16 },
  saveBtnGrad: { paddingVertical: 14, alignItems: "center", justifyContent: "center" },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff" },
  selectChip: {
    paddingHorizontal: 13, paddingVertical: 8, borderRadius: 20,
    backgroundColor: SURFACE, borderWidth: 1.5, borderColor: BORDER,
  },
  selectChipActive: { backgroundColor: "#6C3BFF", borderColor: "#6C3BFF" },
  selectChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: MUTED },
  selectChipTextActive: { color: "#fff" },

  // Business Hub entry
  bizHubBtn: { borderRadius: 18, overflow: "hidden", shadowColor: "#2A0E63", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 2 },
  bizHubGrad: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  bizHubIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  bizHubTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff" },
  bizHubSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.85)", marginTop: 2 },
  bizHubVerified: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#34C759", alignItems: "center", justifyContent: "center" },

  // Chips
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 20 },
  chipText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },
  availChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20, borderWidth: 1.5, borderColor: "rgba(52,199,89,0.3)", backgroundColor: "rgba(52,199,89,0.08)" },
  availChipText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#1F9E45" },

  // Match grid
  matchGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  matchCard: { flex: 1, minWidth: "44%", borderRadius: 14, borderWidth: 1.5, padding: 14, alignItems: "center", gap: 8 },
  matchIconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  matchLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", textAlign: "center" },

  // Settings
  settingsRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  settingsIconWrap: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  settingsText: { flex: 1, gap: 2 },
  settingsLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: TEXT },
  settingsSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: MUTED },

  // Premium banner
  premiumWrap: { borderRadius: 22, overflow: "hidden" },
  premiumCard: { padding: 22, gap: 16, overflow: "hidden" },
  premiumDecor1: { position: "absolute", width: 200, height: 200, borderRadius: 100, backgroundColor: "rgba(255,255,255,0.08)", top: -80, right: -60 },
  premiumDecor2: { position: "absolute", width: 140, height: 140, borderRadius: 70, backgroundColor: "rgba(255,140,66,0.12)", bottom: -40, left: -40 },
  premiumTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  premiumIconWrap: { borderRadius: 16, overflow: "hidden" },
  premiumIcon: { width: 52, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 16 },
  premiumTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.3 },
  premiumSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)", marginTop: 2 },
  premiumFeatures: { gap: 8 },
  premiumFeatureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  premiumFeatureDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFB347" },
  premiumFeatureText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.9)" },
  premiumBtn: { borderRadius: 14, overflow: "hidden", marginTop: 4 },
  premiumBtnGrad: { paddingVertical: 15, alignItems: "center", justifyContent: "center" },
  premiumBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  premiumNote: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", textAlign: "center" },

  // Footer
  resetBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 14, marginTop: 4 },
  resetText: { fontSize: 12, fontFamily: "Inter_400Regular", color: MUTED },
  version: { fontSize: 11, fontFamily: "Inter_400Regular", color: FAINT, textAlign: "center", paddingBottom: 8 },
});
