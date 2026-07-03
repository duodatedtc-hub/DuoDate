import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Linking,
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
import { useAuth } from "@/context/LocalAuthContext";
import { MOCK_COUPLES, ALL_INTERESTS } from "@/data/mockData";
import { coupleImage } from "@/data/imageAssets";
import { captureMedia, pickMedia, pickMediaMulti } from "@/utils/media";
import { confirmDialog } from "@/utils/dialog";
import MediaLightbox, { type LightboxMedia } from "@/components/MediaLightbox";
import Badge from "@/components/Badge";
import BadgeDetailModal from "@/components/BadgeDetailModal";
import { FollowCounts } from "@/components/FollowButton";
import { highestAchievement } from "@/data/badgeData";
import { formatCount } from "@/data/followData";
import { ACCENTS, PURPLE, BLUE, ORANGE, GREEN, PINK, accentAt } from "@/constants/accents";
import { accountColor } from "@/constants/accountColors";
import { linkMeta } from "@/constants/businessLinks";
import {
  hasNoDuoAnswers,
  togetherDurationLabel,
  togetherMonthYearLabel,
} from "@/constants/profileDetails";
import DuoStoryCard from "@/components/DuoStoryCard";


async function openLink(raw?: string) {
  if (!raw) return;
  const url = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
  try {
    const ok = await Linking.canOpenURL(url);
    if (ok) await Linking.openURL(url);
    else Alert.alert("Can't open link", url);
  } catch {
    Alert.alert("Can't open link", url);
  }
}

function isImageUri(value?: string): boolean {
  return !!value && /^(file|https?|data|content|assets-library|ph):/.test(value);
}

const SW = Dimensions.get("window").width;
const MEDIA_GAP = 2;
const MEDIA_COLS = 3;
const MEDIA_SIZE = (SW - MEDIA_GAP * (MEDIA_COLS - 1)) / MEDIA_COLS;

// Light theme tokens
const BG = "#FFFFFF";
const SURFACE = "#ECE7F6";
const BORDER = "rgba(76,41,179,0.20)";
const TEXT = "#000000";
const MUTED = "rgba(0,0,0,0.5)";
const FAINT = "rgba(0,0,0,0.35)";

function isVideoUri(uri: string) {
  const lower = uri.toLowerCase();
  return lower.includes(".mp4") || lower.includes(".mov") || lower.includes(".m4v") || lower.includes("video");
}

const INTEREST_PALETTE: [string, string][] = [
  ["#4C29B3", "#8B5CF6"],
  ["#34659E", "#60A5FA"],
  ["#B3622E", "#FB923C"],
  ["#248B3E", "#4ADE80"],
  ["#B32922", "#F87171"],
  ["#007AFF", "#38BDF8"],
  ["#FF2D55", "#FB7185"],
  ["#5856D6", "#818CF8"],
  ["#FF9500", "#FBBF24"],
  ["#30B0C7", "#22D3EE"],
];

const MATCH_META: Record<string, { icon: string; label: string; color: string }> = {
  "double-date": { icon: "coffee",    label: "Double Dates",  color: "#B3622E" },
  networking:    { icon: "briefcase", label: "Networking",    color: "#34659E" },
  friendship:    { icon: "heart",     label: "Friendship",    color: "#B32922" },
  social:        { icon: "star",      label: "Social Fun",    color: "#4C29B3" },
};

const SETTINGS_ROWS = [
  { icon: "edit-2",      label: "Edit Profile",    sub: "Update names, interests & vibe",  color: "#4C29B3" },
  { icon: "message-circle", label: "Account Chat", sub: "Private chat for your account holders", color: "#E85D9E" },
  { icon: "heart",       label: "Duo Connect",     sub: "Private questions & games for your account", color: "#4C29B3" },
  { icon: "eye",         label: "Preview Profile",  sub: "See how visitors view your profile", color: "#4C29B3" },
  { icon: "layers",      label: "Discovery Display", sub: "Pick what shows on your discovery card", color: "#B3622E" },
  { icon: "check-square", label: "Bucket List",     sub: "Shared goals & adventures to tick off", color: "#4C29B3" },
  { icon: "award",       label: "Passport",         sub: "Collect a stamp for every experience", color: "#B3622E" },
  { icon: "flag",        label: "Weekly Challenge", sub: "A fresh dare for you both each week", color: "#4C29B3" },
  { icon: "map-pin",     label: "Nearby Activity",  sub: "See what duos around you are up to", color: "#E85D9E" },
  { icon: "calendar",    label: "Who's Free",       sub: "Find duos free this weekend",     color: "#248B3E" },
  { icon: "star",        label: "Recommendations",  sub: "Local spots loved by the community", color: "#B3622E" },
  { icon: "calendar",    label: "My Bookings",      sub: "View your experience bookings",   color: "#34659E" },
  { icon: "bell",        label: "Notifications",    sub: "Alerts, reminders & updates",     color: "#B3622E" },
  { icon: "shield",      label: "Privacy & Safety", sub: "Block list, data & visibility",   color: "#248B3E" },
  { icon: "help-circle", label: "Help & Support",   sub: "FAQ, contact us & feedback",      color: "#B32922" },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const {
    profile, matches, couples, photos, photoCaptions, addPhoto, removePhoto, updateProfile,
    isPremium, remaining, promptUpgrade,
    following, followerIds, earnedBadgeIds, earnedBadges, circleRooms,
    bookings, setTravelMode, setMatchingInterests, businessPosts,
  } = useApp();
  const router = useRouter();
  const { signOut } = useAuth();
  const [mediaLoading, setMediaLoading] = useState(false);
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
  const [storyReminderVisible, setStoryReminderVisible] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bizVerifyVisible, setBizVerifyVisible] = useState(false);
  const [bizRegInput, setBizRegInput] = useState("");
  const storyReminderChecked = useRef(false);

  // Remind new accounts (business excluded) to fill in their Our Story section
  // the first time they open the profile page, if they haven't answered any.
  // Depends on `profile` so it runs once the profile has hydrated; a ref keeps
  // it firing only once. The "seen" flag is cleared on sign-out (storage wipe),
  // so a freshly created account sees it again.
  useEffect(() => {
    if (!profile) return;
    if (storyReminderChecked.current) return;
    if (profile.accountType === "business") return;
    if (!hasNoDuoAnswers(profile.duoAnswers)) return;
    storyReminderChecked.current = true;
    let cancelled = false;
    (async () => {
      try {
        const seen = await AsyncStorage.getItem("duoStoryReminderSeen");
        if (!cancelled && !seen) {
          setStoryReminderVisible(true);
          await AsyncStorage.setItem("duoStoryReminderSeen", "1");
        }
      } catch {
        // ignore storage errors — reminder is non-critical
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const placeholderAvatar = coupleImage("couple_1")!;
  const gridItems = photos.map((uri) => ({
    key: uri,
    source: { uri },
    video: isVideoUri(uri),
    real: true,
    caption: photoCaptions[uri],
  }));

  if (!profile) return null;

  const initials =
    (profile.name1?.[0]?.toUpperCase() ?? "") + (profile.name2?.[0]?.toUpperCase() ?? "");
  const postCount = photos.length;
  const vibeCount = matches.length;
  const vibedCouples = matches
    .map((mid) => couples.find((c) => c.id === mid))
    .filter((c): c is (typeof couples)[number] => Boolean(c));

  // Badges: highest achievement for the header.
  const topBadge = highestAchievement(earnedBadgeIds);

  // Business ads the owner chose to feature in their own profile section.
  const profileAds = businessPosts.filter((p) => p.businessId === "me" && p.onProfile);

  // Follower couples (only revealed to Premium; free users see a gated count).
  const followerCouples = followerIds
    .map((fid) => couples.find((c) => c.id === fid))
    .filter((c): c is (typeof couples)[number] => Boolean(c));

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

  const accountLabel = profile.accountType === "friends"  ? "Friends"  :
                       profile.accountType === "group"    ? "Group"    :
                       profile.accountType === "business" ? "Business" : "Couple";

  const accountPillColor =
    profile.accountType === "business" ? "#1D4ED8" : accountColor(profile.accountType);

  const allMemberNames = [
    profile.name1,
    profile.name2,
    ...(profile.groupMembers ?? []),
  ].map((n) => n?.trim()).filter(Boolean) as string[];
  const memberNames =
    allMemberNames.length === 0
      ? ""
      : allMemberNames.length === 1
      ? allMemberNames[0]
      : profile.accountType === "group" && allMemberNames.length > 2
      ? allMemberNames.slice(0, -1).join(", ") + " & " + allMemberNames[allMemberNames.length - 1]
      : allMemberNames.join(" & ");
  const hasAccountName = !!profile.accountName?.trim();
  // Business accounts show the business name as the title; the individual
  // owners' names still appear beneath it (see showMemberNames).
  const accountTitle =
    profile.accountType === "business" && profile.business?.name?.trim()
      ? profile.business.name!.trim()
      : hasAccountName
      ? profile.accountName!.trim()
      : memberNames;
  // Show the couple/owner names beneath the title whenever they differ from it
  // (e.g. a business account whose title is the business name).
  const showMemberNames = !!memberNames && memberNames !== accountTitle;

  async function addFromSource(source: "camera" | "library") {
    setMediaLoading(true);
    try {
      if (source === "library") {
        let items = await pickMediaMulti();
        if (items.length) {
          if (!isPremium && items.length > remaining.photos) {
            items = items.slice(0, remaining.photos);
            Alert.alert(
              "Gallery is full",
              `Only ${remaining.photos} more ${remaining.photos === 1 ? "photo" : "photos"} fit on the free plan. The rest weren't added.`,
            );
          }
          items.forEach((m) => addPhoto(m.uri));
          if (items.length) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        return;
      }
      const media = await captureMedia();
      if (media) {
        addPhoto(media.uri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } finally {
      setMediaLoading(false);
    }
  }

  async function changeProfilePhotoFrom(source: "camera" | "library") {
    setMediaLoading(true);
    try {
      const media = source === "camera" ? await captureMedia() : await pickMedia();
      if (media) {
        updateProfile({ profilePhoto: media.uri });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } finally {
      setMediaLoading(false);
    }
  }

  function handleChangeProfilePhoto() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (Platform.OS === "web") {
      changeProfilePhotoFrom("library");
      return;
    }
    Alert.alert(
      "Update profile picture",
      "Take a new photo with your camera, or choose one from your library.",
      [
        { text: "Take Photo", onPress: () => changeProfilePhotoFrom("camera") },
        { text: "Choose from Library", onPress: () => changeProfilePhotoFrom("library") },
        { text: "Cancel", style: "cancel" },
      ],
    );
  }

  async function changeBusinessLogoFrom(source: "camera" | "library") {
    setMediaLoading(true);
    try {
      const media = source === "camera" ? await captureMedia() : await pickMedia();
      if (media) {
        const base = profile?.business ?? {
          name: profile?.accountName ?? "",
          description: "",
          industry: "",
          verified: false,
        };
        updateProfile({ business: { ...base, logo: media.uri } });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } finally {
      setMediaLoading(false);
    }
  }

  function handleChangeBusinessLogo() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (Platform.OS === "web") {
      changeBusinessLogoFrom("library");
      return;
    }
    Alert.alert(
      "Update business logo",
      "Take a new photo with your camera, or choose one from your library.",
      [
        { text: "Take Photo", onPress: () => changeBusinessLogoFrom("camera") },
        { text: "Choose from Library", onPress: () => changeBusinessLogoFrom("library") },
        { text: "Cancel", style: "cancel" },
      ],
    );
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

  function handleSetting(label: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    switch (label) {
      case "Edit Profile":    router.push("/settings/edit-profile"); return;
      case "Account Chat":    router.push("/house-chat" as any); return;
      case "Duo Connect":     router.push("/duo-connect" as any); return;
      case "Preview Profile": router.push("/couple/me" as any); return;
      case "Discovery Display": router.push("/settings/discovery-display" as any); return;
      case "Bucket List":     router.push("/bucket-list" as any); return;
      case "Passport":        router.push("/passport" as any); return;
      case "Weekly Challenge": router.push("/challenges" as any); return;
      case "Nearby Activity": router.push("/nearby" as any); return;
      case "Who's Free":      router.push("/weekend" as any); return;
      case "Recommendations": router.push("/recommendations" as any); return;
      case "My Bookings":     router.push("/bookings"); return;
      case "Notifications":   router.push("/settings/notifications"); return;
      case "Privacy & Safety":router.push("/legal/safety"); return;
      case "Help & Support":  router.push("/help"); return;
      default:                router.push("/help");
    }
  }

  function handleVerifyBusiness() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setBizRegInput(profile?.business?.registrationNumber ?? "");
    setBizVerifyVisible(true);
  }

  function submitBusinessVerify() {
    if (!/^\d{8}$/.test(bizRegInput.trim())) {
      Alert.alert(
        "Registration number required",
        "Please enter your 8-digit company registration number so we can verify your business.",
      );
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const fallbackName = `${profile?.name1 ?? ""}${profile?.name2 ? ` & ${profile.name2}` : ""}`.trim();
    const name = profile?.business?.name || profile?.accountName || fallbackName || "My Business";
    updateProfile({
      accountType: "business",
      business: {
        name,
        description: profile?.business?.description ?? "",
        industry: profile?.business?.industry ?? "",
        links: profile?.business?.links,
        logo: profile?.business?.logo,
        registrationNumber: bizRegInput.trim(),
        verified: true,
      },
    });
    setBizVerifyVisible(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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

  function handleSignOut() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDialog({
      title: "Sign Out",
      message: "You'll need to sign back in to access your account.",
      confirmText: "Sign Out",
      destructive: true,
      onConfirm: async () => {
        // Clearing the auth session flips isSignedIn → false; the root layout
        // guard then redirects to the sign-in screen. Local profile/data stay
        // in AsyncStorage so signing back in restores the account.
        await signOut();
      },
    });
  }

  function handleDeleteAccount() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    confirmDialog({
      title: "Delete Account",
      message:
        "This permanently erases your account and all of your data on this device — profile, photos, matches, messages and activity. This cannot be undone.",
      confirmText: "Delete Everything",
      destructive: true,
      onConfirm: async () => {
        // Wipe every locally-stored byte first. Even if the clear partially
        // fails we still tear down the session in `finally` so the user is
        // never left signed in with half-deleted data.
        try {
          await AsyncStorage.clear();
        } catch (_) {
          // best-effort wipe; the sign-out below is the hard guarantee
        } finally {
          // Signing out flips isSignedIn → false: AppContext resets the core
          // in-memory state and the root guard routes to the sign-in screen.
          await signOut();
        }
      },
    });
  }

  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={{ paddingBottom: 130 }}
      showsVerticalScrollIndicator={false}
    >
      {/* ─────────── TOP BAR ─────────── */}
      <View style={[s.topBar, { paddingTop: topPad + 6 }]}>
        <Text style={s.topBrand}>Profile</Text>
        <TouchableOpacity
          style={s.iconBtn}
          onPress={() => handleSetting("Edit Profile")}
          activeOpacity={0.7}
        >
          <Feather name="settings" size={20} color="#000" />
        </TouchableOpacity>
      </View>

      {/* ─────────── IDENTITY ROW (avatar + name/meta) ─────────── */}
        <View style={[s.identityRow, profile.accountType === "business" && s.identityRowCenter]}>
          <View style={profile.accountType === "business" ? s.avatarGroupCenter : undefined}>
          <View style={s.avatarWrap}>
            <TouchableOpacity style={s.avatarRing} onPress={handleChangeProfilePhoto} activeOpacity={0.85}>
              <View style={s.avatarInner}>
                {profile.profilePhoto ? (
                  <Image source={{ uri: profile.profilePhoto }} style={s.avatarPhoto} />
                ) : (
                  <Image source={placeholderAvatar} style={s.avatarPhoto} />
                )}
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={s.avatarEditBtn} onPress={handleChangeProfilePhoto} activeOpacity={0.8}>
              <Feather name="camera" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
            {profile.accountType === "business" && (
              <View style={s.avatarWrap}>
                <TouchableOpacity style={s.avatarRing} onPress={handleChangeBusinessLogo} activeOpacity={0.85}>
                  <View style={s.avatarInner}>
                    {profile.business?.logo && isImageUri(profile.business.logo) ? (
                      <Image source={{ uri: profile.business.logo }} style={s.avatarPhoto} />
                    ) : (
                      <View style={s.bizLogoEmojiWrap}>
                        <Text style={s.bizLogoThumbEmoji}>{profile.business?.logo ?? "💼"}</Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
                <TouchableOpacity style={s.avatarEditBtnRight} onPress={handleChangeBusinessLogo} activeOpacity={0.8}>
                  <Feather name="camera" size={18} color="#fff" />
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* NAME + META */}
          <View style={[s.identityMeta, profile.accountType === "business" && s.identityMetaCenter]}>
            <View style={[s.nameRow, profile.accountType === "business" && s.rowCenter]}>
              <Text
                style={[s.names, profile.accountType === "business" && s.textCenter]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {accountTitle}
              </Text>
              <View style={[s.accountPill, { backgroundColor: accountPillColor, borderColor: "#000000"}]}>
                <Text style={[s.accountPillText, { color: "#FFFFFF" }]}>{accountLabel}</Text>
              </View>
              {topBadge && (
                <Badge id={topBadge} size="md" onPress={() => setBadgeModal(topBadge)} />
              )}
            </View>
            {showMemberNames && (
              <Text
                style={[s.memberNames, profile.accountType === "business" && s.textCenter]}
                numberOfLines={profile.accountType === "group" ? 2 : 1}
              >
                {memberNames}
              </Text>
            )}
            {profile.vibe ? (
              <View style={[s.vibeRow, profile.accountType === "business" && s.rowCenter]}>
                <Feather name="star" size={12} color="#4C29B3" />
                <Text style={s.vibeText}>{profile.vibe}</Text>
              </View>
            ) : null}
            {profile.travel?.active && (
              <View style={s.travelBadge}>
                <Text style={s.travelBadgeText}>
                  Travelling in {profile.travel.city || profile.travel.country || "another city"}
                </Text>
              </View>
            )}
            {profile.location ? (
              <View style={[s.vibeRow, profile.accountType === "business" && s.rowCenter]}>
                <Feather name="map-pin" size={12} color="#34659E" />
                <Text style={[s.vibeText, { color: "#000000" }]}>{profile.location}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {profile.accountType === "business" && (
          <TouchableOpacity
            style={s.bizHubMini}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/business-hub" as any); }}
            activeOpacity={0.85}
          >
            <View style={s.bizHubMiniGrad}>
              <Feather name="briefcase" size={14} color="#fff" />
              <Text style={s.bizHubMiniText}>Business Hub</Text>
              {profile.business?.verified && (
                <Feather name="check-circle" size={13} color="#fff" />
              )}
            </View>
          </TouchableOpacity>
        )}

        {profile.accountType === "business" && profile.business?.links && profile.business.links.length > 0 && (
          <View style={s.bizLinksWrap}>
            {profile.business.links.map((l, i) => {
              const meta = linkMeta(l.type);
              return (
                <TouchableOpacity
                  key={`${l.type}-${i}`}
                  style={s.bizLinkPill}
                  onPress={() => { Haptics.selectionAsync(); openLink(l.url); }}
                  activeOpacity={0.85}
                >
                  <Feather name={meta.icon as any} size={13} color="#4C29B3" />
                  <Text style={s.bizLinkPillText} numberOfLines={1}>{meta.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

      {/* ─────────── STATS: Posts · Vibes · Circles · DuoDates ─────────── */}
        <View style={s.statsRow}>
          {[
            { value: postCount,          label: "Posts",     onPress: undefined as undefined | (() => void) },
            { value: vibeCount,          label: "Vibes",     onPress: () => { Haptics.selectionAsync(); setVibesVisible(true); } },
            { value: circleRooms.length, label: "Circles",   onPress: () => { Haptics.selectionAsync(); setCirclesVisible(true); } },
            { value: bookings.length,    label: "DuoDates",  onPress: undefined as undefined | (() => void) },
          ].map((stat) => (
            <TouchableOpacity
              key={stat.label}
              style={s.statCol}
              onPress={stat.onPress}
              disabled={!stat.onPress}
              activeOpacity={0.7}
            >
              <Text style={[s.statValue, { color: "#000000" }]} numberOfLines={1}>{stat.value}</Text>
              <Text
                style={s.statLabel}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {stat.label}
              </Text>
            </TouchableOpacity>
          ))}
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
            <Feather name="lock" size={11} color="#4C29B3" />
            <Text style={s.followHintText}>Tap to see who's interested</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* ─────────── BADGES LINE ─────────── */}
      {earnedBadgeIds.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={s.badgeLine}
          contentContainerStyle={s.badgeLineContent}
        >
          {earnedBadgeIds.map((id) => (
            <Badge key={id} id={id} size="sm" showLabel onPress={() => setBadgeModal(id)} />
          ))}
        </ScrollView>
      )}

      {/* ─────────── ACTION BUTTONS ─────────── */}
      <View style={s.actionRow}>
        <TouchableOpacity
          style={s.primaryBtn}
          onPress={() => handleSetting("Edit Profile")}
          activeOpacity={0.85}
        >
          <View style={s.primaryBtnGrad}>
            <Feather name="edit-2" size={14} color="#fff" />
            <Text style={s.primaryBtnText}>Edit Profile</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={s.secondaryBtn} onPress={handleShare} activeOpacity={0.7}>
          <Feather name="share-2" size={15} color={TEXT} />
          <Text style={s.secondaryBtnText}>Share</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.iconActionBtn}
          onPress={() => handleSetting("Account Chat")}
          activeOpacity={0.7}
        >
          <Feather name="message-circle" size={16} color={TEXT} />
        </TouchableOpacity>
      </View>

      <View style={s.bodyTop}>

        {/* ─────────── FEATURED ADVERTISEMENTS ─────────── */}
        {profileAds.length > 0 && (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIconGrad, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
                  <Feather name="zap" size={13} color="#4C29B3" />
                </View>
                <Text style={s.cardTitle}>Featured</Text>
              </View>
              <View style={s.countPill}>
                <Text style={s.countPillText}>{profileAds.length}</Text>
              </View>
            </View>
            <View style={{ gap: 12 }}>
              {profileAds.map((ad) => (
                <TouchableOpacity
                  key={ad.id}
                  style={s.adItem}
                  activeOpacity={0.85}
                  onPress={() => { Haptics.selectionAsync(); router.push("/business-hub" as any); }}
                >
                  {ad.image ? <Image source={{ uri: ad.image }} style={s.adImage} /> : null}
                  <View style={s.adBody}>
                    <Text style={s.adType}>{ad.type.toUpperCase()}</Text>
                    <Text style={s.adTitle} numberOfLines={1}>{ad.title}</Text>
                    <Text style={s.adText} numberOfLines={2}>{ad.body}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* ─────────── INTERESTS ─────────── */}
        {profile.interests.length > 0 && (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIconGrad, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
                  <Feather name="tag" size={13} color={BLUE.solid} />
                </View>
                <Text style={s.cardTitle}>Our Interests</Text>
              </View>
              <View style={s.countPill}>
                <Text style={s.countPillText}>{profile.interests.length}</Text>
              </View>
            </View>
            <View style={s.chipsWrap}>
              {profile.interests.map((interest, i) => {
                const acc = accentAt(i);
                return (
                  <View key={interest} style={[s.chip, { backgroundColor: "#fff", borderColor: "#000000"}]}>
                    <Text style={[s.chipText, { color: "#000000" }]}>{interest}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* ─────────── CAREERS ─────────── */}
        {profile.careers && profile.careers.length > 0 && (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIconGrad, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
                  <Feather name="briefcase" size={13} color={BLUE.solid} />
                </View>
                <Text style={s.cardTitle}>Careers</Text>
              </View>
              <View style={s.countPill}>
                <Text style={s.countPillText}>{profile.careers.length}</Text>
              </View>
            </View>
            <View style={s.chipsWrap}>
              {profile.careers.map((career, i) => {
                const acc = accentAt(i);
                return (
                  <View key={`${career}-${i}`} style={[s.chip, { backgroundColor: "#fff", borderColor: "#000000"}]}>
                    <Text style={[s.chipText, { color: "#000000" }]}>{career}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {(() => {
          const showRelationship =
            profile.accountType === "couple" ||
            profile.accountType === "friends" ||
            profile.accountType === "business";
          if (!showRelationship) return null;
          const my = togetherMonthYearLabel(profile.togetherSince);
          const dur = togetherDurationLabel(profile.togetherSince);
          const togetherValue = my ? (dur ? `${my} · ${dur}` : my) : null;
          const togetherLabel =
            profile.accountType === "friends" ? "Duos" : "Together";
          const rows: Array<{ label: string; value: string }> = [];
          if (profile.relationshipStatus)
            rows.push({ label: "Relationship", value: profile.relationshipStatus });
          if (togetherValue) rows.push({ label: togetherLabel, value: togetherValue });
          if (profile.kids) rows.push({ label: "Children", value: profile.kids });
          if (profile.faith) rows.push({ label: "Faith", value: profile.faith });
          if (rows.length === 0) return null;
          return (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
                    <Feather name="heart" size={13} color={PURPLE.solid} />
                  </View>
                  <Text style={s.cardTitle}>Relationship & Family</Text>
                </View>
              </View>
              <View style={{ gap: 12 }}>
                {rows.map((r) => (
                  <View key={r.label} style={s.detailRow}>
                    <Text style={s.detailLabel}>{r.label}</Text>
                    <Text style={s.detailValue}>{r.value}</Text>
                  </View>
                ))}
              </View>
            </View>
          );
        })()}

        {/* ─────────── OUR STORY ─────────── */}
        <DuoStoryCard answers={profile.duoAnswers} accountType={profile.accountType} />

        {profile.dateBudget ? (
          <View style={[s.card, s.cardCompact]}>
            <View style={[s.cardHeader, { marginBottom: 2 }]}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIconGrad, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
                  <Feather name="credit-card" size={13} color={ORANGE.solid} />
                </View>
                <Text style={s.cardTitle}>Date Budget</Text>
              </View>
              <View style={[s.countPill, !profile.showDateBudget && { backgroundColor: "rgba(0,0,0,0.06)" }]}>
                <Feather
                  name={profile.showDateBudget ? "eye" : "eye-off"}
                  size={12}
                  color={profile.showDateBudget ? "#4C29B3" : "rgba(0,0,0,0.4)"}
                />
              </View>
            </View>
            <Text style={s.budgetValue}>{profile.dateBudget}</Text>
            <Text style={s.budgetNote}>
              {profile.showDateBudget
                ? "Visible to people who find you."
                : "Hidden — only you can see this."}
            </Text>
          </View>
        ) : null}

        {/* ─────────── LOOKING FOR ─────────── */}
        {profile.matchTypes.length > 0 && (
          <View style={[s.card, s.cardCompact]}>
            <View style={[s.cardHeader, { marginBottom: 2 }]}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIconGrad, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
                  <Feather name="search" size={13} color={ORANGE.solid} />
                </View>
                <Text style={s.cardTitle}>Looking For</Text>
              </View>
            </View>
            <View style={s.matchGrid}>
              {profile.matchTypes.map((type, i) => {
                const m = MATCH_META[type] ?? { icon: "star", label: type, color: "#4C29B3" };
                const acc = accentAt(i);
                return (
                  <View
                    key={type}
                    style={[s.matchCard, { borderColor: "#000000", backgroundColor: "#fff" }]}
                  >
                    <View style={[s.matchIconWrap, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
                      <Feather name={m.icon as any} size={17} color={acc.solid} />
                    </View>
                    <Text style={[s.matchLabel, { color: "#000000" }]}>{m.label}</Text>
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
              <View style={[s.cardIconGrad, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
                <Feather name="navigation" size={13} color={GREEN.solid} />
              </View>
              <Text style={s.cardTitle}>Travel Mode</Text>
            </View>
            <Switch
              value={!!profile.travel?.active}
              onValueChange={handleToggleTravel}
              trackColor={{ false: "rgba(76,41,179,0.22)", true: "#4C29B3" }}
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
                <Feather name="edit-2" size={13} color="#000000" />
                <Text style={[s.outlineBtnText, { color: "#000000" }]}>Edit trip details</Text>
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
              <View style={[s.cardIconGrad, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
                <Feather name="sliders" size={13} color={PINK.solid} />
              </View>
              <Text style={s.cardTitle}>Connection Preferences</Text>
            </View>
            <TouchableOpacity onPress={openPrefsModal} activeOpacity={0.7}>
              <Feather name="edit-2" size={16} color="#4C29B3" />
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
                  const acc = accentAt(i);
                  return (
                    <View key={interest} style={[s.chip, { backgroundColor: "#fff", borderColor: "#000000"}]}>
                      <Text style={[s.chipText, { color: "#000000" }]}>{interest}</Text>
                    </View>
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

        {/* ─────────── AVAILABILITY ─────────── */}
        {profile.availability && profile.availability.length > 0 && (
          <View style={[s.card, s.cardCompact]}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIconGrad, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
                  <Feather name="clock" size={13} color={BLUE.solid} />
                </View>
                <Text style={s.cardTitle}>When We're Free</Text>
              </View>
              <View style={[s.countPill, { backgroundColor: "#fff" }]}>
                <Text style={[s.countPillText, { color: "#000000" }]}>{profile.availability.length}</Text>
              </View>
            </View>
            <View style={s.chipsWrap}>
              {profile.availability.map((slot, i) => (
                <View key={slot} style={[s.availChip, { backgroundColor: "#fff", borderColor: "#000000"}]}>
                  <Feather name="calendar" size={10} color={accentAt(i).solid} />
                  <Text style={s.availChipText}>{slot}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

      </View>

      {/* ─────────── MEDIA GRID (Instagram-style) ─────────── */}
      <View style={s.gridHeader}>
        <View style={s.gridTab}>
          <Feather name="grid" size={16} color="#4C29B3" />
          <Text style={s.gridTabText}>Posts</Text>
        </View>
        <TouchableOpacity style={s.gridAddBtn} onPress={handleAddMedia} activeOpacity={0.8} disabled={mediaLoading}>
          <Feather name={mediaLoading ? "loader" : "plus"} size={14} color="#4C29B3" />
          <Text style={s.gridAddText}>{mediaLoading ? "Loading…" : "Add"}</Text>
        </TouchableOpacity>
      </View>

      {gridItems.length === 0 ? (
        <TouchableOpacity
          style={s.mediaEmpty}
          onPress={handleAddMedia}
          activeOpacity={0.85}
          disabled={mediaLoading}
        >
          <View style={s.mediaEmptyIcon}>
            <Feather name={mediaLoading ? "loader" : "image"} size={26} color="#4C29B3" />
          </View>
          <Text style={s.mediaEmptyTitle}>No posts yet</Text>
          <Text style={s.mediaEmptySub}>
            {mediaLoading ? "Loading…" : "Share your first photo or video to start your grid."}
          </Text>
        </TouchableOpacity>
      ) : (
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
            <Feather name={mediaLoading ? "loader" : "plus"} size={22} color="#4C29B3" />
            <Text style={s.mediaAddText}>{mediaLoading ? "Loading…" : "Add"}</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={s.body}>

        {/* ─────────── SETTINGS ─────────── */}
        <View style={s.card}>
          <TouchableOpacity
            style={[s.cardHeader, { marginBottom: settingsOpen ? 4 : 0 }]}
            activeOpacity={0.7}
            onPress={() => { Haptics.selectionAsync(); setSettingsOpen((v) => !v); }}
          >
            <View style={s.cardHeaderLeft}>
              <View style={[s.cardIconGrad, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000", alignItems: "center", justifyContent: "center" }]}>
                <Feather name="settings" size={13} color={ORANGE.solid} />
              </View>
              <Text style={s.cardTitle}>Settings</Text>
            </View>
            <Feather name={settingsOpen ? "chevron-up" : "chevron-down"} size={18} color={FAINT} />
          </TouchableOpacity>
          {settingsOpen && SETTINGS_ROWS.map((row, i) => (
            <React.Fragment key={row.label}>
              {i > 0 && <View style={s.divider} />}
              <TouchableOpacity style={s.settingsRow} onPress={() => handleSetting(row.label)} activeOpacity={0.7}>
                <View style={[s.settingsIconWrap, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"}]}>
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

        {/* ─────────── UPGRADE TO GROUP (duo accounts only) ─────────── */}
        {profile.accountType === "friends" && (
          <TouchableOpacity
            style={s.verifyBizBtn}
            activeOpacity={0.85}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/settings/upgrade-to-group" as any); }}
          >
            <View style={[s.verifyBizIcon, { backgroundColor: "#4C29B3" }]}>
              <Feather name="users" size={15} color="#fff" />
            </View>
            <View style={s.verifyBizText}>
              <Text style={s.verifyBizTitle}>Upgrade to Group</Text>
              <Text style={s.verifyBizSub}>Add members and turn your duo into a group</Text>
            </View>
            <Feather name="chevron-right" size={16} color={FAINT} />
          </TouchableOpacity>
        )}

        {/* ─────────── VERIFY BUSINESS (non-business accounts) ─────────── */}
        {profile.accountType !== "business" && (
          <TouchableOpacity
            style={s.verifyBizBtn}
            activeOpacity={0.85}
            onPress={handleVerifyBusiness}
          >
            <View style={s.verifyBizIcon}>
              <Feather name="briefcase" size={15} color="#fff" />
            </View>
            <View style={s.verifyBizText}>
              <Text style={s.verifyBizTitle}>Verify Business</Text>
              <Text style={s.verifyBizSub}>Turn your profile into a business account</Text>
            </View>
            <Feather name="chevron-right" size={16} color={FAINT} />
          </TouchableOpacity>
        )}

        {/* ─────────── PREMIUM BANNER ─────────── */}
        <View style={s.premiumWrap}>
          <View style={s.premiumCard}>
            <View style={s.premiumDecor1} />
            <View style={s.premiumDecor2} />

            <View style={s.premiumTop}>
              <View style={s.premiumIconWrap}>
                <View style={[s.premiumIcon, { backgroundColor: "rgba(255,255,255,0.22)" }]}>
                  <Feather name="star" size={20} color="#fff" />
                </View>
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
              <View style={s.premiumBtnGrad}>
                <Text style={s.premiumBtnText}>Unlock Premium</Text>
              </View>
            </TouchableOpacity>

            <Text style={s.premiumNote}>Cancel anytime · No commitment</Text>
          </View>
        </View>

        {/* Sign out */}
        <TouchableOpacity style={s.resetBtn} onPress={handleSignOut} activeOpacity={0.7}>
          <Feather name="log-out" size={12} color={FAINT} />
          <Text style={s.resetText}>Sign Out</Text>
        </TouchableOpacity>

        {/* Reset */}
        <TouchableOpacity style={s.resetBtn} onPress={handleReset} activeOpacity={0.7}>
          <Feather name="refresh-cw" size={12} color={FAINT} />
          <Text style={s.resetText}>Reset & Restart Onboarding</Text>
        </TouchableOpacity>

        {/* Delete account (GDPR) */}
        <TouchableOpacity style={s.resetBtn} onPress={handleDeleteAccount} activeOpacity={0.7}>
          <Feather name="trash-2" size={12} color="#B32922" />
          <Text style={[s.resetText, { color: "#B32922" }]}>Delete Account & Data</Text>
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
                  <View
                    style={[s.vibesAvatar, { backgroundColor: "#fff" }]}
                  >
                    <Text style={s.vibesAvatarText}>
                      {c.names[0][0].toUpperCase()}{c.names[1][0].toUpperCase()}
                    </Text>
                  </View>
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
                  <View
                    style={[s.vibesAvatar, { backgroundColor: "#fff" }]}
                  >
                    <Feather name={c.type === "business" ? "briefcase" : "users"} size={18} color="#000000" />
                  </View>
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
                  <Feather name="compass" size={16} color="#4C29B3" />
                  <Text style={[s.vibesName, { color: "#000000" }]}>Discover circles to join</Text>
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
                  <View
                    style={[s.vibesAvatar, { backgroundColor: "#fff" }]}
                  >
                    <Text style={s.vibesAvatarText}>
                      {c.names[0][0].toUpperCase()}{c.names[1][0].toUpperCase()}
                    </Text>
                  </View>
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

      {/* Business verification — collects the company registration number */}
      <Modal
        visible={bizVerifyVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBizVerifyVisible(false)}
      >
        <KeyboardAvoidingView
          style={s.vibesOverlay}
          behavior="padding"
        >
          <TouchableOpacity style={s.vibesBackdrop} onPress={() => setBizVerifyVisible(false)} activeOpacity={1} />
          <View style={s.vibesSheet}>
            <View style={s.vibesHandle} />
            <Text style={s.vibesTitle}>Verify your business</Text>
            <Text style={s.vibesSub}>Business accounts unlock the Business Hub, networking, matching and a verified badge. A one-time £25 verification fee applies.</Text>
            <Text style={s.inputLabel}>Company registration number</Text>
            <TextInput
              style={s.input}
              value={bizRegInput}
              onChangeText={(t) => setBizRegInput(t.replace(/[^0-9]/g, "").slice(0, 8))}
              placeholder="e.g. 12345678"
              placeholderTextColor={FAINT}
              keyboardType="number-pad"
              maxLength={8}
            />
            <TouchableOpacity style={s.saveBtn} onPress={submitBusinessVerify} activeOpacity={0.85}>
              <View style={s.saveBtnGrad}>
                <Text style={s.saveBtnText}>Verify — £25</Text>
              </View>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Travel Mode editor */}
      <Modal
        visible={travelVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTravelVisible(false)}
      >
        <KeyboardAvoidingView
          style={s.vibesOverlay}
          behavior="padding"
        >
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
              <View style={s.saveBtnGrad}>
                <Text style={s.saveBtnText}>Save trip</Text>
              </View>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Connection Preferences editor */}
      <Modal
        visible={prefsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPrefsVisible(false)}
      >
        <KeyboardAvoidingView
          style={s.vibesOverlay}
          behavior="padding"
        >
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
              <View style={s.saveBtnGrad}>
                <Text style={s.saveBtnText}>Save preferences</Text>
              </View>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={storyReminderVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setStoryReminderVisible(false)}
      >
        <View style={s.reminderOverlay}>
          <View style={s.reminderCard}>
            <View style={s.reminderIcon}>
              <Feather name="book-open" size={22} color={PURPLE.solid} />
            </View>
            <Text style={s.reminderTitle}>Tell your story</Text>
            <Text style={s.reminderBody}>
              Add a few words about{" "}
              {profile.accountType === "group" ? "your group" : "your duo"} in the Our Story section.
              It helps others get to know you when they find your profile.
            </Text>
            <TouchableOpacity
              style={s.reminderPrimary}
              activeOpacity={0.85}
              onPress={() => {
                Haptics.selectionAsync();
                setStoryReminderVisible(false);
                router.push("/settings/edit-profile" as any);
              }}
            >
              <Text style={s.reminderPrimaryText}>Fill it in</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.reminderSecondary}
              activeOpacity={0.7}
              onPress={() => setStoryReminderVisible(false)}
            >
              <Text style={s.reminderSecondaryText}>Maybe later</Text>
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

  // ── Top bar ──
  topBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 10,
  },
  topBrand: {
    fontSize: 22, fontFamily: "Inter_600SemiBold", color: "#000", letterSpacing: -0.4,
  },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.06)",
  },

  // ── Identity row ──
  identityRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 14, marginTop: 4 },
  avatarWrap: { position: "relative" },
  avatarRing: { width: 82, height: 82, borderRadius: 41, padding: 2, backgroundColor: "#fff", borderWidth: 2, borderColor: "#000000"},
  avatarInner: { flex: 1, borderRadius: 42, overflow: "hidden", backgroundColor: "#fff" },
  avatarPhoto: { width: "100%", height: "100%", resizeMode: "cover" },
  avatarGrad: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarInitials: { fontSize: 30, fontFamily: "Inter_600SemiBold", color: "#fff" },
  avatarEditBtn: {
    position: "absolute", top: 64, left: 23,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "#000000",
  },

  // Stats
  statsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, marginTop: 16 },
  statCol: { flex: 1, alignItems: "center", gap: 2, paddingHorizontal: 2 },
  statValue: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: TEXT },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: MUTED, textAlign: "center", letterSpacing: -0.2, alignSelf: "stretch" },

  // Follow counts
  followRow: { alignItems: "center", paddingTop: 14, gap: 6 },
  followHint: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#4C29B314", borderWidth: 1, borderColor: "#000000", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, alignSelf: "center" },
  followHintText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },

  // Badges
  badgeLine: { marginTop: 12 },
  badgeLineContent: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 2 },
  // Vibes modal
  vibesOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  vibesBackdrop: { ...StyleSheet.absoluteFillObject },
  vibesSheet: { backgroundColor: BG, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32 },
  vibesHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.15)", marginBottom: 14 },
  vibesTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: TEXT },
  vibesSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: MUTED, marginTop: 2, marginBottom: 12 },
  vibesRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#000000"},
  vibesAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  vibesAvatarText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000000" },
  vibesName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: TEXT },
  vibesMeta: { fontSize: 12, fontFamily: "Inter_400Regular", color: MUTED, marginTop: 2 },

  // ── Identity meta ──
  identityMeta: { flex: 1, gap: 6 },
  identityMetaCenter: { alignItems: "center", flexGrow: 0, alignSelf: "stretch", marginTop: 4 },
  identityRowCenter: { flexDirection: "column" },
  avatarGroupCenter: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 14 },
  rowCenter: { justifyContent: "center" },
  textCenter: { textAlign: "center" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  names: { flexShrink: 1, fontSize: 19, fontFamily: "Inter_600SemiBold", color: TEXT, letterSpacing: -0.3 },
  memberNames: { fontSize: 13, fontFamily: "Inter_700Bold", color: TEXT, marginTop: -2 },
  accountPill: { backgroundColor: "#fff", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1, borderColor: "#000000"},
  accountPillText: { fontSize: 11, fontFamily: "Inter_500Medium", color: MUTED },
  vibeRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  vibeText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000000" },
  travelBadge: {
    alignSelf: "flex-start", paddingHorizontal: 11, paddingVertical: 5, borderRadius: 10,
    backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000",
  },
  travelBadgeText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#000000" },

  // ── Action buttons ──
  actionRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingTop: 16 },
  primaryBtn: { flex: 1, borderRadius: 14, overflow: "hidden", backgroundColor: "#4C29B3" },
  primaryBtnGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 14 },
  primaryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  secondaryBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 14, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#000000",
  },
  secondaryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: TEXT },
  iconActionBtn: {
    width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#000000",
  },

  // ── Grid header ──
  gridHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, marginTop: 24, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: "#000000",
  },
  gridTab: { flexDirection: "row", alignItems: "center", gap: 7 },
  gridTabText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: TEXT },
  gridAddBtn: { flexDirection: "row", alignItems: "center", gap: 5 },
  gridAddText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000000" },

  // ── Media grid (Instagram: edge-to-edge square tiles) ──
  mediaGrid: { flexDirection: "row", flexWrap: "wrap", gap: MEDIA_GAP, paddingTop: 2 },
  mediaSlot: { width: MEDIA_SIZE, height: MEDIA_SIZE, overflow: "hidden", position: "relative", backgroundColor: SURFACE },
  mediaImage: { width: "100%", height: "100%", resizeMode: "cover" },
  videoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.18)", alignItems: "center", justifyContent: "center" },
  playBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  mediaSlotAdd: {
    width: MEDIA_SIZE, height: MEDIA_SIZE,
    backgroundColor: "#fff", alignItems: "center", justifyContent: "center", gap: 4,
  },
  mediaAddText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#000000" },
  mediaEmpty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 34,
    paddingHorizontal: 32,
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.08)",
    backgroundColor: "#FAF8FF",
  },
  mediaEmptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(76,41,179,0.1)",
    marginBottom: 12,
  },
  mediaEmptyTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#000000",
    marginBottom: 4,
  },
  mediaEmptySub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(0,0,0,0.5)",
    textAlign: "center",
    lineHeight: 18,
  },

  // ── Body ──
  bodyTop: { paddingHorizontal: 20, paddingTop: 16, gap: 10 },
  adItem: { borderWidth: 1, borderColor: "#000000", borderRadius: 14, overflow: "hidden", backgroundColor: "#fff" },
  adImage: { width: "100%", height: 150 },
  adBody: { padding: 12, gap: 3 },
  adType: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, color: "#4C29B3" },
  adTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: TEXT },
  adText: { fontSize: 13, fontFamily: "Inter_400Regular", color: MUTED, lineHeight: 19 },
  body: { paddingHorizontal: 20, paddingTop: 16, gap: 12 },

  // ── Section card ──
  card: { borderRadius: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000", padding: 13, gap: 9 },
  verifyBizBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#000000",
    padding: 13,
    marginTop: 14,
  },
  verifyBizIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1D4ED8",
  },
  verifyBizText: { flex: 1 },
  verifyBizTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: TEXT },
  verifyBizSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)" },
  cardCompact: { padding: 10, gap: 6 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 9, flex: 1 },
  cardIconGrad: { width: 26, height: 26, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: TEXT },
  countPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"},
  budgetValue: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: TEXT },
  budgetNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.45)", marginTop: 2 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  detailLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.5)" },
  detailValue: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: TEXT, flexShrink: 1, textAlign: "right" },
  countPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#000000" },
  divider: { height: 1, backgroundColor: "rgba(76,41,179,0.34)", marginVertical: 2 },
  cardBody: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)", lineHeight: 21 },

  // Our Story reminder popup
  reminderOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  reminderCard: { width: "100%", backgroundColor: "#fff", borderRadius: 20, padding: 24, alignItems: "center", gap: 8 },
  reminderIcon: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000", marginBottom: 4 },
  reminderTitle: { fontSize: 19, fontFamily: "Inter_600SemiBold", color: TEXT, textAlign: "center" },
  reminderBody: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)", lineHeight: 21, textAlign: "center", marginBottom: 8 },
  reminderPrimary: { width: "100%", backgroundColor: "#4C29B3", borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  reminderPrimaryText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  reminderSecondary: { width: "100%", paddingVertical: 11, alignItems: "center" },
  reminderSecondaryText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "rgba(0,0,0,0.5)" },

  // Travel + preferences
  outlineBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 10, borderRadius: 12, backgroundColor: "#fff",
    borderWidth: 1, borderColor: "#000000",
  },
  outlineBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  prefRow: { flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" },
  prefLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: MUTED },
  prefValue: { fontSize: 13, fontFamily: "Inter_500Medium", color: TEXT },

  // Inputs (modals)
  inputLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: MUTED, marginTop: 12, marginBottom: 5 },
  input: {
    borderWidth: 1, borderColor: "#000000", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14,
    fontSize: 14, fontFamily: "Inter_400Regular", color: TEXT, backgroundColor: "#fff",
  },
  saveBtn: { borderRadius: 14, overflow: "hidden", marginTop: 16, backgroundColor: "#4C29B3" },
  saveBtnGrad: { paddingVertical: 14, alignItems: "center", justifyContent: "center" },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  selectChip: {
    paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10,
    backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000",
  },
  selectChipActive: { backgroundColor: "rgba(76,41,179,0.1)", borderColor: "#000000"},
  selectChipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: MUTED },
  selectChipTextActive: { color: "#000000" },

  // Business logo (mirrored avatar on the right of the identity row)
  bizLogoEmojiWrap: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  bizLogoThumbEmoji: { fontSize: 34 },
  avatarEditBtnRight: {
    position: "absolute", top: 64, right: 23,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "#000000",
  },
  bizHubMini: { borderRadius: 12, overflow: "hidden", backgroundColor: "#1D4ED8", borderWidth: 1, borderColor: "#000000", marginHorizontal: 16, marginTop: 14 },
  bizHubMiniGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 11 },
  bizHubMiniText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },
  bizLinksWrap: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginHorizontal: 16, marginTop: 10 },
  bizLinkPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
    backgroundColor: "#F3EEFF", borderWidth: 1, borderColor: "rgba(76,41,179,0.18)",
  },
  bizLinkPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },

  // Chips
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000"},
  chipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.56)" },
  availChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 9, borderWidth: 1, borderColor: "#000000", backgroundColor: "#fff" },
  availChipText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.56)" },

  // Match grid
  matchGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  matchCard: { flex: 1, minWidth: "44%", borderRadius: 12, borderWidth: 1, padding: 7, alignItems: "center", gap: 4 },
  matchIconWrap: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  matchLabel: { fontSize: 11.5, fontFamily: "Inter_500Medium", textAlign: "center" },

  // Settings
  settingsRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  settingsIconWrap: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  settingsText: { flex: 1, gap: 2 },
  settingsLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: TEXT },
  settingsSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)" },

  // Premium banner
  premiumWrap: { borderRadius: 20, overflow: "hidden" },
  premiumCard: { padding: 22, gap: 16, overflow: "hidden", backgroundColor: "#FF8C1F" },
  premiumDecor1: { position: "absolute", width: 200, height: 200, borderRadius: 100, backgroundColor: "rgba(255,255,255,0.04)", top: -80, right: -60 },
  premiumDecor2: { position: "absolute", width: 140, height: 140, borderRadius: 70, backgroundColor: "rgba(255,255,255,0.02)", bottom: -40, left: -40 },
  premiumTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  premiumIconWrap: { borderRadius: 16, overflow: "hidden" },
  premiumIcon: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 16 },
  premiumTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#fff", letterSpacing: -0.3 },
  premiumSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.85)", marginTop: 2 },
  premiumFeatures: { gap: 8 },
  premiumFeatureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  premiumFeatureDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#fff" },
  premiumFeatureText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)" },
  premiumBtn: { borderRadius: 14, overflow: "hidden", marginTop: 4, backgroundColor: "#4C29B3" },
  premiumBtnGrad: { paddingVertical: 14, alignItems: "center", justifyContent: "center" },
  premiumBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  premiumNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.85)", textAlign: "center" },

  // Footer
  resetBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 14, marginTop: 4 },
  resetText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.56)" },
  version: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.4)", textAlign: "center", paddingBottom: 8 },
});
