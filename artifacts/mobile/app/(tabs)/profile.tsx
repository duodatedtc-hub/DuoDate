import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useApp } from "@/context/AppContext";
import { useShare } from "@/context/ShareContext";
import { useAuth } from "@/context/AuthContext";
import { MOCK_COUPLES, ALL_INTERESTS } from "@/data/mockData";
import { coupleImage } from "@/data/imageAssets";
import { captureImage, captureMedia, pickImage, pickMediaMulti } from "@/utils/media";
import { confirmDialog, notify } from "@/utils/dialog";
import MediaLightbox, { type LightboxMedia } from "@/components/MediaLightbox";
import CaptionComposer, { type ComposerMedia } from "@/components/CaptionComposer";
import { addStrike, checkUploadAllowed, scanForCopyright } from "@/utils/contentPolicy";
import StoryCoverSheet from "@/components/StoryCoverSheet";
import Badge from "@/components/Badge";
import BadgeDetailModal from "@/components/BadgeDetailModal";
import { FollowCounts } from "@/components/FollowButton";
import { highestAchievement } from "@/data/badgeData";
import { creatorCategoryLabel } from "@/data/creatorData";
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
import MemoryLane, { type MemoryItem } from "@/components/MemoryLane";
import { fitModeFor } from "@/utils/mediaFit";
import { ageFromDob } from "@/utils/age";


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

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const {
    profile, matches, couples, photos, photoCaptions, photoTrims, addPhoto, removePhoto, updatePhotoCaption, updateProfile,
    memories, addMemory, removeMemory, updateMemoryCaption,
    setStoryCover, clearStoryCover,
    userPosts, addUserPost, removeUserPost, updateUserPostCaption,
    isPremium, isFounder, remaining, promptUpgrade,
    following, followerIds, earnedBadgeIds, earnedBadges, circleRooms,
    bookings, setMatchingInterests, businessPosts, profileViews, profileViewHistoryEnabled,
    deleteServerAccount,
  } = useApp();
  const { shareContent } = useShare();
  const router = useRouter();
  const { signOut } = useAuth();
  const [mediaLoading, setMediaLoading] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxMedia | null>(null);
  const [vibesVisible, setVibesVisible] = useState(false);
  const [circlesVisible, setCirclesVisible] = useState(false);
  const [badgeModal, setBadgeModal] = useState<string | null>(null);
  const [followersVisible, setFollowersVisible] = useState(false);
  const [followingVisible, setFollowingVisible] = useState(false);
  const [prefsVisible, setPrefsVisible] = useState(false);
  const [prefsLocation, setPrefsLocation] = useState("");
  const [prefsInterests, setPrefsInterests] = useState<string[]>([]);
  const [storyReminderVisible, setStoryReminderVisible] = useState(false);
  const [coverSheetOpen, setCoverSheetOpen] = useState(false);
  // Instagram-style swipeable sections below the fixed header area. The set of
  // tabs is dynamic — extra tabs appear for business/creator accounts, and a
  // Memory Lane tab shows for everyone. See `sectionTabs` (built after profile
  // is confirmed non-null below).
  type SectionTabKey = "profile" | "posts" | "business" | "creator" | "memories";
  const [sectionTab, setSectionTab] = useState<SectionTabKey>("profile");
  const sectionTabRef = useRef(sectionTab);
  sectionTabRef.current = sectionTab;
  // Ordered list of active tab keys — kept in a ref so the once-created
  // PanResponder callbacks always read the current set.
  const sectionKeysRef = useRef<SectionTabKey[]>(["profile", "posts"]);
  const sectionWidthRef = useRef(Dimensions.get("window").width);
  useEffect(() => {
    const sub = Dimensions.addEventListener("change", ({ window }) => {
      sectionWidthRef.current = window.width;
    });
    return () => sub.remove();
  }, []);
  const slideX = useRef(new Animated.Value(0)).current;
  const sectionAnimating = useRef(false);
  const USE_NATIVE = Platform.OS !== "web";
  // Slide the current section out, swap content, then slide the new one in.
  // `dir` is +1 when moving to a later tab (content enters from the right),
  // -1 when moving to an earlier tab.
  const finishSwipe = (tab: SectionTabKey, dir: 1 | -1) => {
    if (sectionAnimating.current || sectionTabRef.current === tab) return;
    if (!sectionKeysRef.current.includes(tab)) return;
    sectionAnimating.current = true;
    Haptics.selectionAsync();
    const w = sectionWidthRef.current;
    Animated.timing(slideX, {
      toValue: -dir * w,
      duration: 130,
      useNativeDriver: USE_NATIVE,
    }).start(({ finished }) => {
      if (!finished) {
        sectionAnimating.current = false;
        slideX.setValue(0);
        return;
      }
      setSectionTab(tab);
      slideX.setValue(dir * w);
      Animated.spring(slideX, {
        toValue: 0,
        friction: 11,
        tension: 90,
        useNativeDriver: USE_NATIVE,
      }).start(() => {
        sectionAnimating.current = false;
      });
    });
  };
  // Jump to a tab from the tab bar — direction derived from its position.
  const switchSection = (tab: SectionTabKey) => {
    const keys = sectionKeysRef.current;
    const from = keys.indexOf(sectionTabRef.current);
    const to = keys.indexOf(tab);
    if (to === -1 || to === from) return;
    finishSwipe(tab, to > from ? 1 : -1);
  };
  // Only claim clearly-horizontal drags so vertical scrolling and taps keep working.
  const sectionPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) =>
        !sectionAnimating.current &&
        Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_e, g) => {
        // Follow the finger; rubber-band when dragging toward a side with no page.
        const keys = sectionKeysRef.current;
        const idx = keys.indexOf(sectionTabRef.current);
        const noPage = (idx <= 0 && g.dx > 0) || (idx >= keys.length - 1 && g.dx < 0);
        slideX.setValue(noPage ? g.dx / 4 : g.dx);
      },
      onPanResponderRelease: (_e, g) => {
        const keys = sectionKeysRef.current;
        const idx = keys.indexOf(sectionTabRef.current);
        if (g.dx <= -40 && idx < keys.length - 1) finishSwipe(keys[idx + 1], 1);
        else if (g.dx >= 40 && idx > 0) finishSwipe(keys[idx - 1], -1);
        else
          Animated.spring(slideX, {
            toValue: 0,
            friction: 11,
            tension: 90,
            useNativeDriver: USE_NATIVE,
          }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(slideX, {
          toValue: 0,
          friction: 11,
          tension: 90,
          useNativeDriver: USE_NATIVE,
        }).start();
      },
      onPanResponderTerminationRequest: () => true,
    })
  ).current;
  // Caption composer: opened after picking media (add), or from a grid item's
  // long-press menu (edit an existing post/photo caption).
  const [captionTarget, setCaptionTarget] = useState<
    | { mode: "add"; media: ComposerMedia[] }
    | { mode: "add-memory"; media: ComposerMedia[] }
    | { mode: "edit-post"; id: string; media: ComposerMedia[]; initial: string }
    | { mode: "edit-photo"; uri: string; media: ComposerMedia[]; initial: string }
    | { mode: "edit-memory"; id: string; media: ComposerMedia[]; initial: string }
    | null
  >(null);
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
  // Instagram-style grid: feed posts (newest first) sit alongside gallery photos.
  const gridItems = [
    ...userPosts.map((p) => ({
      key: p.id,
      source: { uri: p.media.uri },
      video: p.media.kind === "video",
      real: true,
      caption: p.caption || undefined,
      type: "post" as const,
      removeId: p.id,
      width: p.media.width,
      height: p.media.height,
      trimStart: p.media.trimStart,
      trimEnd: p.media.trimEnd,
    })),
    ...photos.map((p) => ({
      key: p.uri,
      source: { uri: p.uri },
      video: p.kind === "video",
      real: true,
      caption: photoCaptions[p.uri],
      type: "photo" as const,
      removeId: p.uri,
      width: p.width,
      height: p.height,
      trimStart: photoTrims[p.uri]?.start,
      trimEnd: photoTrims[p.uri]?.end,
    })),
  ];

  // Live Story covers are chosen from the user's own profile posts (images only).
  const storyCoverSources = Array.from(
    new Set([
      ...userPosts.flatMap((p) => {
        const items = p.mediaItems?.length ? p.mediaItems : [p.media];
        return items.filter((m) => m.kind === "image").map((m) => m.uri);
      }),
      ...photos.filter((p) => p.kind === "image").map((p) => p.uri),
    ]),
  );

  if (!profile) return null;

  const initials =
    (profile.name1?.[0]?.toUpperCase() ?? "") + (profile.name2?.[0]?.toUpperCase() ?? "");
  const postCount = userPosts.length + photos.length;
  const vibeCount = matches.length;
  const vibedCouples = matches
    .map((mid) => couples.find((c) => c.id === mid))
    .filter((c): c is (typeof couples)[number] => Boolean(c));

  // Badges: highest achievement for the header.
  const topBadge = highestAchievement(earnedBadgeIds.filter((id) => id !== "founding"));

  // Business ads the owner chose to feature in their own profile section.
  const profileAds = businessPosts.filter((p) => p.businessId === "me" && p.onProfile);

  // ── Dynamic section tabs ─────────────────────────────────────────────
  const isBusiness = profile.accountType === "business";
  const isCreator = profile.creator?.status === "approved";
  // Own business posts (for the Business Posts tab).
  const myBusinessPosts = businessPosts.filter((p) => p.businessId === "me");
  // Creator posts live in userPosts — rendered on their own grid tab.
  const creatorGridItems = userPosts.map((p) => ({
    key: p.id,
    source: { uri: p.media.uri },
    video: p.media.kind === "video",
    caption: p.caption || undefined,
    width: p.media.width,
    height: p.media.height,
    trimStart: p.media.trimStart,
    trimEnd: p.media.trimEnd,
    removeId: p.id,
  }));

  // Memory Lane: ONLY media uploaded directly to the scrapbook (MemoryEntry).
  // Regular posts and gallery photos live on their own tabs and must not
  // leak into Memory Lane.
  const memoryItems: MemoryItem[] = memories.map((m) => ({
    key: `memory-${m.id}`,
    uri: m.uri,
    kind: m.kind,
    caption: m.caption,
    trimStart: m.trimStart,
    trimEnd: m.trimEnd,
    memoryId: m.id,
  }));

  const sectionKeys: SectionTabKey[] = [
    "profile",
    "posts",
    ...(isBusiness ? (["business"] as const) : []),
    ...(isCreator ? (["creator"] as const) : []),
    "memories",
  ];
  sectionKeysRef.current = sectionKeys;
  // If the active tab disappeared (e.g. account type changed), fall back to
  // Profile for this render; the ref keeps swipe math consistent.
  const activeTab: SectionTabKey = sectionKeys.includes(sectionTab) ? sectionTab : "profile";
  sectionTabRef.current = activeTab;

  // Follower couples (only revealed to Premium; free users see a gated count).
  const followerCouples = followerIds
    .map((fid) => couples.find((c) => c.id === fid))
    .filter((c): c is (typeof couples)[number] => Boolean(c));

  // Duos this account follows (shown to the owner, never premium-gated).
  const followingCouples = following
    .map((fid) => couples.find((c) => c.id === fid))
    .filter((c): c is (typeof couples)[number] => Boolean(c));

  const openCouple = (cid: string) => {
    setVibesVisible(false);
    setFollowersVisible(false);
    setFollowingVisible(false);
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

  function handleViewFollowing() {
    Haptics.selectionAsync();
    setFollowingVisible(true);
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
  const profileAges = [
    profile.age1 ?? ageFromDob(profile.dob1),
    profile.age2 ?? ageFromDob(profile.dob2),
  ].filter((age) => age > 0);
  const ageLabel =
    profileAges.length > 1
      ? `Ages ${profileAges.join(" & ")}`
      : profileAges.length === 1
        ? `Age ${profileAges[0]}`
        : "Ages not provided";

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
          // Collect a caption before publishing to the grid.
          setCaptionTarget({
            mode: "add",
            media: items.map((m) => ({ uri: m.uri, kind: m.kind, width: m.width, height: m.height })),
          });
        }
        return;
      }
      const media = await captureMedia();
      if (media) {
        setCaptionTarget({ mode: "add", media: [{ uri: media.uri, kind: media.kind, width: media.width, height: media.height }] });
      }
    } finally {
      setMediaLoading(false);
    }
  }

  // Pick media to upload straight into Memory Lane (scrapbook only, not the
  // Posts grid). Caption + ownership confirmation are collected in the
  // composer before publishing.
  async function startMemoryUpload() {
    setMediaLoading(true);
    try {
      const items = await pickMediaMulti();
      if (items.length) {
        setCaptionTarget({
          mode: "add-memory",
          media: items.map((m) => ({ uri: m.uri, kind: m.kind, width: m.width, height: m.height })),
        });
      }
    } finally {
      setMediaLoading(false);
    }
  }

  // Publish picked media into Memory Lane, behind the same policy guard as
  // every other upload route.
  async function publishMemories(caption: string, items: ComposerMedia[], shareToFeed = false) {
    if (captionTarget?.mode !== "add-memory") return;
    const guard = await checkUploadAllowed();
    if (!guard.allowed) {
      notify("Upload restricted", guard.reason);
      return;
    }
    const cap = caption.trim();
    const scan = scanForCopyright(cap);
    if (scan.flagged) {
      addStrike(`Memory Lane upload flagged for copyright ("${scan.term}")`);
      notify(
        "Upload blocked",
        "This looks like copyrighted media you may not have rights to share. A strike has been recorded — see the Moderation Centre in Settings.",
      );
      return;
    }
    items.forEach((m) =>
      addMemory({
        uri: m.uri,
        kind: m.kind,
        width: m.width,
        height: m.height,
        caption: cap || undefined,
        trimStart: m.trimStart,
        trimEnd: m.trimEnd,
      }),
    );
    shareItemsToFeed(cap, items, shareToFeed);
    setCaptionTarget(null);
    if (items.length) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  // Mirror an upload onto the community feed (default behaviour — the
  // composer's "Also share to feed" toggle opts out).
  function shareItemsToFeed(caption: string, items: ComposerMedia[], shareToFeed: boolean) {
    if (!shareToFeed || items.length === 0) return;
    // Respect the Community Feed cap — same rule as the main composer.
    if (!isPremium && remaining.posts <= 0) {
      notify(
        "Saved, but not shared to feed",
        "You've reached this week's feed post limit on the free plan, so this upload was kept off the feed. Upgrade to Premium for unlimited posts.",
      );
      return;
    }
    const mediaItems = items.map((m) => ({
      uri: m.uri,
      kind: m.kind,
      width: m.width,
      height: m.height,
      trimStart: m.trimStart,
      trimEnd: m.trimEnd,
    }));
    addUserPost({ caption, media: mediaItems[0], mediaItems, mentions: [] });
  }

  // Publish the picked media (with an optional caption) to the profile grid.
  async function publishPickedMedia(caption: string, items: ComposerMedia[], shareToFeed = false) {
    if (captionTarget?.mode !== "add") return;
    // Central strike-ladder guard (see Moderation Centre).
    const guard = await checkUploadAllowed();
    if (!guard.allowed) {
      notify("Upload restricted", guard.reason);
      return;
    }
    const cap = caption.trim();
    // Simulated copyright scan on the caption (see Content Policy).
    const scan = scanForCopyright(cap);
    if (scan.flagged) {
      addStrike(`Profile upload flagged for copyright ("${scan.term}")`);
      notify(
        "Upload blocked",
        "This looks like copyrighted media you may not have rights to share. A strike has been recorded — see the Moderation Centre in Settings.",
      );
      return;
    }
    items.forEach((m) =>
      addPhoto(
        { uri: m.uri, kind: m.kind, width: m.width, height: m.height },
        cap || undefined,
        m.trimStart != null || m.trimEnd != null
          ? { start: m.trimStart, end: m.trimEnd }
          : undefined,
      ),
    );
    shareItemsToFeed(cap, items, shareToFeed);
    setCaptionTarget(null);
    if (items.length) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function openEditCaption(item: {
    type: "post" | "photo";
    removeId: string;
    source: { uri: string };
    video: boolean;
    caption?: string;
  }) {
    const media: ComposerMedia[] = [
      { uri: item.source.uri, kind: item.video ? "video" : "image" },
    ];
    if (item.type === "post") {
      setCaptionTarget({ mode: "edit-post", id: item.removeId, media, initial: item.caption ?? "" });
    } else {
      setCaptionTarget({ mode: "edit-photo", uri: item.removeId, media, initial: item.caption ?? "" });
    }
  }

  function saveCaptionEdit(caption: string) {
    if (captionTarget?.mode === "edit-post") {
      updateUserPostCaption(captionTarget.id, caption);
    } else if (captionTarget?.mode === "edit-photo") {
      updatePhotoCaption(captionTarget.uri, caption);
    } else if (captionTarget?.mode === "edit-memory") {
      updateMemoryCaption(captionTarget.id, caption);
    }
    setCaptionTarget(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  // Long-press actions on direct Memory Lane tiles (post/photo-derived tiles
  // are managed from their own surfaces).
  function handleEditMemory(item: MemoryItem) {
    if (!item.memoryId) return;
    setCaptionTarget({
      mode: "edit-memory",
      id: item.memoryId,
      media: [{ uri: item.uri, kind: item.kind }],
      initial: item.caption ?? "",
    });
  }

  function handleRemoveMemory(item: MemoryItem) {
    if (!item.memoryId) return;
    const id = item.memoryId;
    confirmDialog({
      title: "Remove from Memory Lane?",
      message: "This memory will be removed from your scrapbook. This can't be undone.",
      confirmText: "Remove",
      destructive: true,
      onConfirm: () => {
        removeMemory(id);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      },
    });
  }

  async function changeProfilePhotoFrom(source: "camera" | "library") {
    setMediaLoading(true);
    try {
      const uri = source === "camera" ? await captureImage() : await pickImage();
      if (uri) {
        updateProfile({ profilePhoto: uri });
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
      const uri = source === "camera" ? await captureImage() : await pickImage();
      if (uri) {
        const base = profile?.business ?? {
          name: profile?.accountName ?? "",
          description: "",
          industry: "",
          verified: false,
        };
        updateProfile({ business: { ...base, logo: uri } });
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

  function handleUseAsCover(uri: string) {
    const covers = profile?.storyCovers ?? [];
    const emptySlot = !covers[0] ? 0 : !covers[1] ? 1 : -1;
    if (emptySlot === -1) {
      // Both circles are taken — open the manager so they choose which to replace.
      setCoverSheetOpen(true);
      return;
    }
    setStoryCover(emptySlot, uri);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    notify(
      "Added to your Live Story",
      emptySlot === 0 ? "Set as the left circle." : "Set as the right circle.",
    );
  }

  function handleLongPressGridItem(item: {
    type: "post" | "photo";
    removeId: string;
    source: { uri: string };
    video: boolean;
    caption?: string;
  }) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const isPost = item.type === "post";
    const doDelete = () => (isPost ? removeUserPost(item.removeId) : removePhoto(item.removeId));
    const hasCaption = !!item.caption?.trim();
    const captionLabel = hasCaption ? "Edit Caption" : "Add Caption";

    // Web has no native action sheet, so step through explicit yes/no prompts
    // (each cancellable). Caption first, then cover (images only), then delete.
    if (Platform.OS === "web") {
      if (typeof window === "undefined") return;
      if (window.confirm(`${captionLabel}?`)) {
        openEditCaption(item);
        return;
      }
      if (!item.video && window.confirm("Use this photo as a Live Story cover?")) {
        handleUseAsCover(item.source.uri);
        return;
      }
      confirmDialog({
        title: isPost ? "Delete Post?" : "Remove Media?",
        message: isPost
          ? "Remove this post from your feed and profile? This can't be undone."
          : "Remove this from your profile?",
        confirmText: isPost ? "Delete" : "Remove",
        destructive: true,
        onConfirm: doDelete,
      });
      return;
    }

    // Native action sheet. Videos can't be Live Story covers, so that option is
    // only offered for images.
    const buttons: NonNullable<Parameters<typeof Alert.alert>[2]> = [
      { text: captionLabel, onPress: () => openEditCaption(item) },
    ];
    if (!item.video) {
      buttons.push({ text: "Use as Live Story Cover", onPress: () => handleUseAsCover(item.source.uri) });
    }
    buttons.push(
      { text: isPost ? "Delete Post" : "Remove", style: "destructive", onPress: doDelete },
      { text: "Cancel", style: "cancel" },
    );
    Alert.alert(isPost ? "Post options" : "Photo options", undefined, buttons);
  }

  function handleSetting(label: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    switch (label) {
      case "Edit Profile":    router.push("/settings/edit-profile"); return;
      case "Duo Connect":     router.push("/duo-connect" as any); return;
      case "Preview Profile": router.push("/couple/me" as any); return;
      case "Visibility":      router.push("/settings/visibility" as any); return;
      case "Activity":        router.push("/activity" as any); return;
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

  function handleShare() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const creator = profile!.name2
      ? `${profile!.name1} & ${profile!.name2}`
      : profile!.name1;
    shareContent({
      type: "profile",
      title: `${creator} on DuoDate`,
      body: "Meet other couples for double dates, social experiences and networking.",
      creator,
      imageSource: profile!.profilePhoto ? { uri: profile!.profilePhoto } : null,
    });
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
        // Delete the server-side account FIRST. If that fails, stop and tell
        // the user — wiping local state anyway would fake a completed
        // deletion while the server account (and its data) lives on.
        try {
          await deleteServerAccount();
        } catch (_) {
          Alert.alert(
            "Couldn't Delete Account",
            "We couldn't reach the server to delete your account. Check your connection and try again — nothing has been deleted yet.",
          );
          return;
        }
        // Server deletion succeeded (or app is in offline/local mode): wipe
        // every locally-stored byte. Even if the clear partially fails we
        // still tear down the session in `finally` so the user is never left
        // signed in with half-deleted data.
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
        <View style={s.topBarActions}>
          <TouchableOpacity
            style={s.iconBtn}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/(tabs)/messages" as any); }}
            activeOpacity={0.7}
            accessibilityLabel="Messages"
          >
            <Feather name="message-circle" size={20} color={activeColors().text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={s.iconBtn}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/settings" as any); }}
            activeOpacity={0.7}
            accessibilityLabel="Settings"
          >
            <Feather name="settings" size={20} color={activeColors().text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ─────────── IDENTITY ROW (avatar + name/meta) ─────────── */}
        <View style={[s.identityRow, profile.accountType === "business" && s.identityRowCenter]}>
          <View style={profile.accountType === "business" ? s.avatarGroupCenter : undefined}>
          <View style={s.avatarWrap}>
            {isFounder && (
              <View
                style={s.founderAvatarMark}
                accessible
                accessibilityLabel="Founding Duo"
              >
                <Badge id="founding" size="sm" />
              </View>
            )}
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
              <View style={[s.accountPill, { backgroundColor: accountPillColor, borderColor: activeColors().border}]}>
                <Text style={[s.accountPillText, { color: "#FFFFFF" }]}>{accountLabel}</Text>
              </View>
              {isPremium && (
                <View style={s.premiumPill}>
                  <Feather name="star" size={10} color={activeColors().text} />
                  <Text style={s.premiumPillText}>Premium</Text>
                </View>
              )}
              {profile.relationshipStatus ? (
                <View style={s.relationshipPill}>
                  <Text style={s.relationshipPillText} numberOfLines={1}>
                    {profile.relationshipStatus}
                  </Text>
                </View>
              ) : null}
              {topBadge && (
                <Badge id={topBadge} size="md" onPress={() => setBadgeModal(topBadge)} />
              )}
              {profile.creator?.status === "approved" && (
                <Badge id="creator" size="md" onPress={() => setBadgeModal("creator")} />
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
            <View style={[s.vibeRow, profile.accountType === "business" && s.rowCenter]}>
              <Feather name="users" size={12} color="#B3622E" />
              <Text style={[s.vibeText, !profileAges.length && s.ageMissingText]}>{ageLabel}</Text>
            </View>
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
                <Text style={[s.vibeText, { color: activeColors().text }]}>{profile.location}</Text>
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

        {profile.creator?.status === "approved" && (
          <TouchableOpacity
            style={[s.bizHubMini, s.creatorHubMini, profile.accountType === "business" && s.stackedHubBtn]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/creator-hub" as any); }}
            activeOpacity={0.85}
          >
            <View style={s.bizHubMiniGrad}>
              <Feather name="plus-circle" size={14} color="#fff" />
              <Text style={s.bizHubMiniText}>Create</Text>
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
            { value: circleRooms.length, label: "Circles",   onPress: () => { Haptics.selectionAsync(); router.push("/circles" as any); } },
            { value: bookings.length,    label: "DuoDates",  onPress: () => { Haptics.selectionAsync(); router.push("/passport" as any); } },
          ].map((stat) => (
            <TouchableOpacity
              key={stat.label}
              style={s.statCol}
              onPress={stat.onPress}
              disabled={!stat.onPress}
              activeOpacity={0.7}
            >
              <Text style={[s.statValue, { color: activeColors().text }]} numberOfLines={1}>{stat.value}</Text>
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
      <View style={s.followRow}>
        <FollowCounts
          followers={formatCount(followerIds.length)}
          following={formatCount(following.length)}
          onFollowers={handleViewFollowers}
          onFollowing={handleViewFollowing}
        />
        {profileViewHistoryEnabled && (
          <View style={s.metaLinks}>
            <TouchableOpacity
              style={s.metaLink}
              onPress={() => {
                Haptics.selectionAsync();
                router.push("/profile-views" as any);
              }}
              activeOpacity={0.7}
            >
              {!isPremium && <Feather name="lock" size={10} color="#4C29B3" />}
              <Text style={s.metaLinkText}>Who viewed your profile</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* ─────────── SECTION TABS (Instagram-style, swipeable) ─────────── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.sectionTabs}
        contentContainerStyle={sectionKeys.length <= 3 ? s.sectionTabsFill : s.sectionTabsScroll}
      >
        {sectionKeys.map((key) => {
          const meta: Record<SectionTabKey, { icon: any; label: string }> = {
            profile: { icon: "user", label: "Profile" },
            posts: { icon: "grid", label: "Posts" },
            business: { icon: "briefcase", label: "Business Posts" },
            creator: { icon: "video", label: "Creator Posts" },
            memories: { icon: "book-open", label: "Memory Lane" },
          };
          const on = activeTab === key;
          return (
            <TouchableOpacity
              key={key}
              style={[
                sectionKeys.length <= 3 ? s.sectionTab : s.sectionTabScroll,
                on && s.sectionTabActive,
              ]}
              onPress={() => switchSection(key)}
              activeOpacity={0.7}
            >
              <Feather name={meta[key].icon} size={16} color={on ? "#4C29B3" : activeColors().mutedForeground} />
              <Text style={[s.sectionTabText, on && s.sectionTabTextActive]}>{meta[key].label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Animated.View {...sectionPan.panHandlers} style={{ transform: [{ translateX: slideX }] }}>
      {activeTab === "profile" ? (
      <>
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
          <Feather name="share-2" size={15} color={activeColors().text} />
          <Text style={s.secondaryBtnText}>Share</Text>
        </TouchableOpacity>
      </View>

      <View style={s.bodyTop}>

        {/* ─────────── FEATURED ADVERTISEMENTS ─────────── */}
        {profileAds.length > 0 && (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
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

        {/* ─────────── CREATOR ─────────── */}
        {profile.creator?.status === "approved" && (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                  <Feather name="video" size={13} color="#B3622E" />
                </View>
                <Text style={s.cardTitle}>Creator</Text>
              </View>
            </View>
            {profile.creator.categories.length > 0 && (
              <View style={s.chipsWrap}>
                {profile.creator.categories.map((cid) => (
                  <View key={cid} style={s.chip}>
                    <Text style={s.chipText}>{creatorCategoryLabel(cid)}</Text>
                  </View>
                ))}
              </View>
            )}
            {profile.creator.description ? (
              <Text style={[s.cardBody, { marginTop: 12 }]}>{profile.creator.description}</Text>
            ) : null}
          </View>
        )}

        {/* ─────────── INTERESTS ─────────── */}
        {profile.interests.length > 0 && (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <View style={s.cardHeaderLeft}>
                <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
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
                  <View key={interest} style={[s.chip, { backgroundColor: activeColors().card, borderColor: activeColors().border}]}>
                    <Text style={[s.chipText, { color: activeColors().text }]}>{interest}</Text>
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
                <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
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
                  <View key={`${career}-${i}`} style={[s.chip, { backgroundColor: activeColors().card, borderColor: activeColors().border}]}>
                    <Text style={[s.chipText, { color: activeColors().text }]}>{career}</Text>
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
          rows.push({ label: togetherLabel, value: togetherValue ?? "Not set" });
          if (profile.kids) rows.push({ label: "Children", value: profile.kids });
          if (profile.faith) rows.push({ label: "Faith", value: profile.faith });
          if (rows.length === 0) return null;
          return (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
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
                <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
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
                <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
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
                    style={[s.matchCard, { borderColor: activeColors().border, backgroundColor: activeColors().card }]}
                  >
                    <View style={[s.matchIconWrap, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                      <Feather name={m.icon as any} size={17} color={acc.solid} />
                    </View>
                    <Text style={[s.matchLabel, { color: activeColors().text }]}>{m.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}


        {/* ─────────── CONNECTION PREFERENCES ─────────── */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={s.cardHeaderLeft}>
              <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                <Feather name="sliders" size={13} color={PINK.solid} />
              </View>
              <Text style={s.cardTitle}>Connection Preferences</Text>
            </View>
            <TouchableOpacity onPress={openPrefsModal} activeOpacity={0.7}>
              <Feather name="edit-2" size={16} color="#4C29B3" />
            </TouchableOpacity>
          </View>
          <View style={s.prefRow}>
            <Feather name="map-pin" size={13} color={activeColors().mutedForeground} />
            <Text style={s.prefLabel}>Area:</Text>
            <Text style={s.prefValue}>{profile.location || "Not set"}</Text>
          </View>
          <View>
            <View style={s.prefRow}>
              <Feather name="users" size={13} color={activeColors().mutedForeground} />
              <Text style={s.prefLabel}>Who you want to connect with</Text>
            </View>
            {profile.matchingInterests && profile.matchingInterests.length > 0 ? (
              <View style={[s.chipsWrap, { marginTop: 8 }]}>
                {profile.matchingInterests.map((interest, i) => {
                  const acc = accentAt(i);
                  return (
                    <View key={interest} style={[s.chip, { backgroundColor: activeColors().card, borderColor: activeColors().border}]}>
                      <Text style={[s.chipText, { color: activeColors().text }]}>{interest}</Text>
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
                <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                  <Feather name="clock" size={13} color={BLUE.solid} />
                </View>
                <Text style={s.cardTitle}>When We're Free</Text>
              </View>
              <View style={[s.countPill, { backgroundColor: activeColors().card }]}>
                <Text style={[s.countPillText, { color: activeColors().text }]}>{profile.availability.length}</Text>
              </View>
            </View>
            <View style={s.chipsWrap}>
              {profile.availability.map((slot, i) => (
                <View key={slot} style={[s.availChip, { backgroundColor: activeColors().card, borderColor: activeColors().border}]}>
                  <Feather name="calendar" size={10} color={accentAt(i).solid} />
                  <Text style={s.availChipText}>{slot}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

      </View>
      </>
      ) : activeTab === "posts" ? (
      <>
      {/* ─────────── MEDIA GRID (Instagram-style) ─────────── */}
      <View style={s.gridHeader}>
        <View />
        <View style={s.gridHeaderActions}>
          <TouchableOpacity
            style={s.gridAddBtn}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setCoverSheetOpen(true); }}
            activeOpacity={0.8}
          >
            <Feather name="aperture" size={14} color="#4C29B3" />
            <Text style={s.gridAddText}>Live Story cover</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.gridAddBtn} onPress={handleAddMedia} activeOpacity={0.8} disabled={mediaLoading}>
            <Feather name={mediaLoading ? "loader" : "plus"} size={14} color="#4C29B3" />
            <Text style={s.gridAddText}>{mediaLoading ? "Loading…" : "Add"}</Text>
          </TouchableOpacity>
        </View>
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
              onPress={() => setLightbox({ source: item.source, kind: item.video ? "video" : "image", caption: item.caption, width: item.width, height: item.height, trimStart: item.trimStart, trimEnd: item.trimEnd })}
              onLongPress={item.real ? () => handleLongPressGridItem(item) : undefined}
              delayLongPress={400}
              activeOpacity={0.85}
            >
              <Image source={item.source} style={s.mediaImage} resizeMode={fitModeFor(item)} />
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
      </>
      ) : activeTab === "business" ? (
      <>
      {/* ─────────── BUSINESS POSTS ─────────── */}
      {myBusinessPosts.length === 0 ? (
        <TouchableOpacity
          style={s.mediaEmpty}
          onPress={() => { Haptics.selectionAsync(); router.push("/business-hub" as any); }}
          activeOpacity={0.85}
        >
          <View style={s.mediaEmptyIcon}>
            <Feather name="briefcase" size={26} color="#4C29B3" />
          </View>
          <Text style={s.mediaEmptyTitle}>No business posts yet</Text>
          <Text style={s.mediaEmptySub}>Create posts, offers and showcases from your Business Hub.</Text>
        </TouchableOpacity>
      ) : (
        <View style={s.bizPostList}>
          {myBusinessPosts.map((post) => {
            const cover = post.image ?? post.mediaItems?.find((m) => m.kind === "image")?.uri;
            return (
              <TouchableOpacity
                key={post.id}
                style={s.bizPostCard}
                activeOpacity={0.85}
                onPress={() => { Haptics.selectionAsync(); router.push("/business/feed" as any); }}
              >
                {cover ? (
                  <Image source={{ uri: cover }} style={s.bizPostImage} />
                ) : (
                  <View style={[s.bizPostImage, s.bizPostImageEmpty]}>
                    <Feather name="briefcase" size={20} color="#4C29B3" />
                  </View>
                )}
                <View style={s.bizPostBody}>
                  <Text style={s.bizPostType}>{post.type.toUpperCase()}</Text>
                  <Text style={s.bizPostTitle} numberOfLines={1}>{post.title}</Text>
                  <Text style={s.bizPostText} numberOfLines={2}>{post.body}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      </>
      ) : activeTab === "creator" ? (
      <>
      {/* ─────────── CREATOR POSTS (grid, userPosts only) ─────────── */}
      {creatorGridItems.length === 0 ? (
        <TouchableOpacity
          style={s.mediaEmpty}
          onPress={() => { Haptics.selectionAsync(); router.push("/creator-hub" as any); }}
          activeOpacity={0.85}
        >
          <View style={s.mediaEmptyIcon}>
            <Feather name="video" size={26} color="#4C29B3" />
          </View>
          <Text style={s.mediaEmptyTitle}>No creator posts yet</Text>
          <Text style={s.mediaEmptySub}>Share content from your Creator Hub to build your grid.</Text>
        </TouchableOpacity>
      ) : (
        <View style={s.mediaGrid}>
          {creatorGridItems.map((item, i) => (
            <TouchableOpacity
              key={item.key + i}
              style={s.mediaSlot}
              onPress={() => setLightbox({ source: item.source, kind: item.video ? "video" : "image", caption: item.caption, width: item.width, height: item.height, trimStart: item.trimStart, trimEnd: item.trimEnd })}
              onLongPress={() => handleLongPressGridItem({ type: "post", removeId: item.removeId, source: item.source, video: item.video, caption: item.caption })}
              delayLongPress={400}
              activeOpacity={0.85}
            >
              <Image source={item.source} style={s.mediaImage} resizeMode={fitModeFor(item)} />
              {item.video && (
                <View style={s.videoOverlay}>
                  <View style={s.playBtn}><Feather name="play" size={12} color="#fff" /></View>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}
      </>
      ) : (
      <>
      {/* ─────────── MEMORY LANE (scrapbook collage + gallery) ─────────── */}
      <MemoryLane
        items={memoryItems}
        onUpload={startMemoryUpload}
        onEditMemory={handleEditMemory}
        onRemoveMemory={handleRemoveMemory}
      />
      </>
      )}
      </Animated.View>

      <View style={s.body}>

        {/* ─────────── PREMIUM BANNER (hidden once premium is redeemed) ─────────── */}
        {!isPremium && (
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
        )}

        {/* Sign out */}
        <TouchableOpacity style={s.resetBtn} onPress={handleSignOut} activeOpacity={0.7}>
          <Feather name="log-out" size={12} color={activeColors().mutedForeground} />
          <Text style={s.resetText}>Sign Out</Text>
        </TouchableOpacity>

        {/* Reset */}
        <TouchableOpacity style={s.resetBtn} onPress={handleReset} activeOpacity={0.7}>
          <Feather name="refresh-cw" size={12} color={activeColors().mutedForeground} />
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

      <CaptionComposer
        visible={!!captionTarget}
        media={captionTarget?.media ?? []}
        initialCaption={
          captionTarget && captionTarget.mode !== "add" && captionTarget.mode !== "add-memory"
            ? captionTarget.initial
            : ""
        }
        title={
          captionTarget?.mode === "add-memory"
            ? "Add to Memory Lane"
            : captionTarget?.mode === "add"
            ? "Add a caption"
            : "Edit caption"
        }
        saveLabel={captionTarget?.mode === "add" || captionTarget?.mode === "add-memory" ? "Publish" : "Save"}
        onSave={(cap, items, opts) =>
          captionTarget?.mode === "add"
            ? publishPickedMedia(cap, items, opts?.shareToFeed ?? false)
            : captionTarget?.mode === "add-memory"
            ? publishMemories(cap, items, opts?.shareToFeed ?? false)
            : saveCaptionEdit(cap)
        }
        onCancel={() => setCaptionTarget(null)}
        allowTrim={captionTarget?.mode === "add" || captionTarget?.mode === "add-memory"}
        requireOwnership={captionTarget?.mode === "add" || captionTarget?.mode === "add-memory"}
        feedShareOption={captionTarget?.mode === "add" || captionTarget?.mode === "add-memory"}
      />

      <StoryCoverSheet
        visible={coverSheetOpen}
        onClose={() => setCoverSheetOpen(false)}
        covers={profile?.storyCovers ?? []}
        sources={storyCoverSources}
        onSetCover={setStoryCover}
        onClearCover={clearStoryCover}
      />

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
                    style={[s.vibesAvatar, { backgroundColor: activeColors().card }]}
                  >
                    <Text style={s.vibesAvatarText}>
                      {c.names[0][0].toUpperCase()}{c.names[1][0].toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.vibesName}>{c.names[0]} & {c.names[1]}</Text>
                    <Text style={s.vibesMeta} numberOfLines={1}>{c.vibe}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={activeColors().mutedForeground} />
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
                    style={[s.vibesAvatar, { backgroundColor: activeColors().card }]}
                  >
                    <Feather name={c.type === "business" ? "briefcase" : "users"} size={18} color={activeColors().text} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.vibesName}>{c.name}</Text>
                    <Text style={s.vibesMeta} numberOfLines={1}>
                      {c.memberCount} member{c.memberCount !== 1 ? "s" : ""} · {c.visibility === "private" ? "Private" : "Public"}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={activeColors().mutedForeground} />
                </TouchableOpacity>
              ))}
              {circleRooms.length === 0 && (
                <TouchableOpacity
                  style={[s.vibesRow, { justifyContent: "center" }]}
                  onPress={() => { setCirclesVisible(false); router.push("/circles" as any); }}
                  activeOpacity={0.7}
                >
                  <Feather name="compass" size={16} color="#4C29B3" />
                  <Text style={[s.vibesName, { color: activeColors().text }]}>Discover circles to join</Text>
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
                    style={[s.vibesAvatar, { backgroundColor: activeColors().card }]}
                  >
                    <Text style={s.vibesAvatarText}>
                      {c.names[0][0].toUpperCase()}{c.names[1][0].toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.vibesName}>{c.names[0]} & {c.names[1]}</Text>
                    <Text style={s.vibesMeta} numberOfLines={1}>{c.vibe}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={activeColors().mutedForeground} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Following (your own follows — always visible to the owner) */}
      <Modal
        visible={followingVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFollowingVisible(false)}
      >
        <View style={s.vibesOverlay}>
          <TouchableOpacity style={s.vibesBackdrop} onPress={() => setFollowingVisible(false)} activeOpacity={1} />
          <View style={s.vibesSheet}>
            <View style={s.vibesHandle} />
            <Text style={s.vibesTitle}>Following</Text>
            <Text style={s.vibesSub}>
              {followingCouples.length === 0
                ? "You're not following any duos yet."
                : `You're following ${followingCouples.length} ${followingCouples.length === 1 ? "duo" : "duos"}`}
            </Text>
            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {followingCouples.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={s.vibesRow}
                  onPress={() => openCouple(c.id)}
                  activeOpacity={0.7}
                >
                  <View style={[s.vibesAvatar, { backgroundColor: activeColors().card }]}>
                    <Text style={s.vibesAvatarText}>
                      {c.names[0][0].toUpperCase()}{c.names[1][0].toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.vibesName}>{c.names[0]} & {c.names[1]}</Text>
                    <Text style={s.vibesMeta} numberOfLines={1}>{c.vibe}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={activeColors().mutedForeground} />
                </TouchableOpacity>
              ))}
            </ScrollView>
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
                placeholderTextColor={activeColors().mutedForeground}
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

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: activeColors().card },

  // ── Top bar ──
  topBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 10,
  },
  topBrand: {
    fontSize: 22, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.4,
  },
  topBarActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.06)",
  },

  // ── Identity row ──
  identityRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 14, marginTop: 4 },
  avatarWrap: { position: "relative" },
  founderAvatarMark: {
    position: "absolute",
    top: -13,
    alignSelf: "center",
    zIndex: 3,
    elevation: 3,
    padding: 2,
    borderRadius: 13,
    backgroundColor: c.card,
  },
  avatarRing: { width: 82, height: 82, borderRadius: 41, padding: 2, backgroundColor: c.card, borderWidth: 2, borderColor: c.border},
  avatarInner: { flex: 1, borderRadius: 42, overflow: "hidden", backgroundColor: c.card },
  avatarPhoto: { width: "100%", height: "100%", resizeMode: "cover" },
  avatarGrad: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarInitials: { fontSize: 30, fontFamily: "Inter_600SemiBold", color: "#fff" },
  avatarEditBtn: {
    position: "absolute", top: 64, left: 23,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: c.border,
  },

  // Stats
  statsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, marginTop: 16 },
  statCol: { flex: 1, alignItems: "center", gap: 2, paddingHorizontal: 2 },
  statValue: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: activeColors().mutedForeground, textAlign: "center", letterSpacing: -0.2, alignSelf: "stretch" },

  // Follow counts
  followRow: { alignItems: "center", paddingTop: 14, gap: 6 },
  metaLinks: { flexDirection: "row", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 8, marginTop: 8 },
  metaLink: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaLinkText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: c.primary },
  metaDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: "rgba(0,0,0,0.3)" },

  // Badges
  badgeLine: { marginTop: 12 },
  badgeLineContent: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 2 },
  // Vibes modal
  vibesOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  vibesBackdrop: { ...StyleSheet.absoluteFillObject },
  vibesSheet: { backgroundColor: activeColors().card, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32 },
  vibesHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.15)", marginBottom: 14 },
  vibesTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  vibesSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: activeColors().mutedForeground, marginTop: 2, marginBottom: 12 },
  vibesRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.border},
  vibesAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  vibesAvatarText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text },
  vibesName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  vibesMeta: { fontSize: 12, fontFamily: "Inter_400Regular", color: activeColors().mutedForeground, marginTop: 2 },

  // ── Identity meta ──
  identityMeta: { flex: 1, gap: 6 },
  identityMetaCenter: { alignItems: "center", flexGrow: 0, alignSelf: "stretch", marginTop: 4 },
  identityRowCenter: { flexDirection: "column" },
  avatarGroupCenter: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 14 },
  rowCenter: { justifyContent: "center" },
  textCenter: { textAlign: "center" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  names: { flexShrink: 1, fontSize: 19, fontFamily: "Inter_600SemiBold", color: activeColors().text, letterSpacing: -0.3 },
  memberNames: { fontSize: 13, fontFamily: "Inter_700Bold", color: activeColors().text, marginTop: -2 },
  accountPill: { backgroundColor: c.card, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1, borderColor: c.border},
  accountPillText: { fontSize: 11, fontFamily: "Inter_500Medium", color: activeColors().mutedForeground },
  relationshipPill: { backgroundColor: "rgba(76,41,179,0.08)", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1, borderColor: c.border },
  relationshipPillText: { fontSize: 11, fontFamily: "Inter_500Medium", color: c.primary },
  premiumPill: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "#E5E4E2", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1, borderColor: c.border },
  premiumPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: c.text },
  vibeRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  vibeText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
  ageMissingText: { color: c.mutedForeground },
  travelBadge: {
    alignSelf: "flex-start", paddingHorizontal: 11, paddingVertical: 5, borderRadius: 10,
    backgroundColor: c.card, borderWidth: 1, borderColor: c.border,
  },
  travelBadgeText: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.text },

  // ── Action buttons ──
  actionRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 20, paddingTop: 16 },
  primaryBtn: { width: 150, borderRadius: 14, overflow: "hidden", backgroundColor: c.primary, borderWidth: 1, borderColor: c.primary },
  primaryBtnGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12 },
  primaryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  secondaryBtn: {
    width: 150, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 12, borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.border,
  },
  secondaryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: activeColors().text },

  // ── Section tabs (Instagram-style, dynamic; scrolls when >3 tabs) ──
  sectionTabs: {
    marginTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    flexGrow: 0,
  },
  sectionTabsFill: { flexDirection: "row", flexGrow: 1 },
  sectionTabsScroll: { flexDirection: "row", paddingHorizontal: 8 },
  sectionTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
    marginBottom: -1,
  },
  sectionTabScroll: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
    marginBottom: -1,
  },
  sectionTabActive: { borderBottomColor: "#4C29B3" },
  sectionTabText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().mutedForeground },
  sectionTabTextActive: { color: "#4C29B3" },

  // ── Grid header ──
  gridHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, marginTop: 24, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: c.border,
  },
  gridTab: { flexDirection: "row", alignItems: "center", gap: 7 },
  gridTabText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  gridHeaderActions: { flexDirection: "row", alignItems: "center", gap: 16 },
  gridAddBtn: { flexDirection: "row", alignItems: "center", gap: 5 },
  gridAddText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },

  // ── Media grid (Instagram: edge-to-edge square tiles) ──
  mediaGrid: { flexDirection: "row", flexWrap: "wrap", gap: MEDIA_GAP, paddingTop: 2 },
  mediaSlot: { width: MEDIA_SIZE, height: MEDIA_SIZE, overflow: "hidden", position: "relative", backgroundColor: activeColors().muted },
  mediaImage: { width: "100%", height: "100%", resizeMode: "cover" },
  videoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.18)", alignItems: "center", justifyContent: "center" },
  playBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  mediaSlotAdd: {
    width: MEDIA_SIZE, height: MEDIA_SIZE,
    backgroundColor: c.card, alignItems: "center", justifyContent: "center", gap: 4,
  },
  mediaAddText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: c.text },

  // ── Business posts list ──
  bizPostList: { paddingHorizontal: 16, paddingTop: 14, gap: 12 },
  bizPostCard: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    backgroundColor: c.card,
    overflow: "hidden",
  },
  bizPostImage: { width: 92, height: 92, resizeMode: "cover", backgroundColor: c.muted },
  bizPostImageEmpty: { alignItems: "center", justifyContent: "center", backgroundColor: "rgba(76,41,179,0.08)" },
  bizPostBody: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, justifyContent: "center", gap: 3 },
  bizPostType: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#4C29B3", letterSpacing: 0.5 },
  bizPostTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  bizPostText: { fontSize: 12, lineHeight: 17, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  mediaEmpty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 34,
    paddingHorizontal: 32,
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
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
    color: c.text,
    marginBottom: 4,
  },
  mediaEmptySub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
    textAlign: "center",
    lineHeight: 18,
  },

  // ── Body ──
  bodyTop: { paddingHorizontal: 20, paddingTop: 16, gap: 10 },
  adItem: { borderWidth: 1, borderColor: c.border, borderRadius: 14, overflow: "hidden", backgroundColor: c.card },
  adImage: { width: "100%", height: 150 },
  adBody: { padding: 12, gap: 3 },
  adType: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, color: c.primary },
  adTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  adText: { fontSize: 13, fontFamily: "Inter_400Regular", color: activeColors().mutedForeground, lineHeight: 19 },
  body: { paddingHorizontal: 20, paddingTop: 16, gap: 12 },

  // ── Section card ──
  card: { borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, padding: 13, gap: 9 },
  verifyBizBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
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
  verifyBizTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  verifyBizSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  cardCompact: { padding: 10, gap: 6 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 9, flex: 1 },
  cardIconGrad: { width: 26, height: 26, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  countPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.border},
  budgetValue: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  budgetNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  detailLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  detailValue: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().text, flexShrink: 1, textAlign: "right" },
  countPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: c.text },
  divider: { height: 1, backgroundColor: "rgba(76,41,179,0.34)", marginVertical: 2 },
  cardBody: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 21 },

  // Our Story reminder popup
  reminderOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  reminderCard: { width: "100%", backgroundColor: c.card, borderRadius: 20, padding: 24, alignItems: "center", gap: 8 },
  reminderIcon: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: c.card, borderWidth: 1, borderColor: c.border, marginBottom: 4 },
  reminderTitle: { fontSize: 19, fontFamily: "Inter_600SemiBold", color: activeColors().text, textAlign: "center" },
  reminderBody: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 21, textAlign: "center", marginBottom: 8 },
  reminderPrimary: { width: "100%", backgroundColor: c.primary, borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  reminderPrimaryText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  reminderSecondary: { width: "100%", paddingVertical: 11, alignItems: "center" },
  reminderSecondaryText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },

  // Travel + preferences
  outlineBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 10, borderRadius: 12, backgroundColor: c.card,
    borderWidth: 1, borderColor: c.border,
  },
  outlineBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  prefRow: { flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" },
  prefLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: activeColors().mutedForeground },
  prefValue: { fontSize: 13, fontFamily: "Inter_500Medium", color: activeColors().text },

  // Inputs (modals)
  inputLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: activeColors().mutedForeground, marginTop: 12, marginBottom: 5 },
  input: {
    borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14,
    fontSize: 14, fontFamily: "Inter_400Regular", color: activeColors().text, backgroundColor: c.card,
  },
  saveBtn: { borderRadius: 14, overflow: "hidden", marginTop: 16, backgroundColor: c.primary },
  saveBtnGrad: { paddingVertical: 14, alignItems: "center", justifyContent: "center" },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  selectChip: {
    paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10,
    backgroundColor: c.card, borderWidth: 1, borderColor: c.border,
  },
  selectChipActive: { backgroundColor: "rgba(76,41,179,0.1)", borderColor: c.border},
  selectChipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: activeColors().mutedForeground },
  selectChipTextActive: { color: c.text },

  // Business logo (mirrored avatar on the right of the identity row)
  bizLogoEmojiWrap: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.card },
  bizLogoThumbEmoji: { fontSize: 34 },
  avatarEditBtnRight: {
    position: "absolute", top: 64, right: 23,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: c.border,
  },
  bizHubMini: { borderRadius: 12, overflow: "hidden", backgroundColor: "#1D4ED8", borderWidth: 1, borderColor: c.border, marginHorizontal: 16, marginTop: 14 },
  bizHubMiniGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 11 },
  bizHubMiniText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },
  creatorHubMini: { backgroundColor: "#4C29B3" },
  stackedHubBtn: { marginTop: 8 },
  bizLinksWrap: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginHorizontal: 16, marginTop: 10 },
  bizLinkPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
    backgroundColor: "#F3EEFF", borderWidth: 1, borderColor: "rgba(76,41,179,0.18)",
  },
  bizLinkPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.primary },

  // Chips
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.border},
  chipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  availChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 9, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  availChipText: { fontSize: 11, fontFamily: "Inter_500Medium", color: c.mutedForeground },

  // Match grid
  matchGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  matchCard: { flex: 1, minWidth: "44%", borderRadius: 12, borderWidth: 1, padding: 7, alignItems: "center", gap: 4 },
  matchIconWrap: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  matchLabel: { fontSize: 11.5, fontFamily: "Inter_500Medium", textAlign: "center" },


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
  premiumFeatureDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.card },
  premiumFeatureText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)" },
  premiumBtn: { borderRadius: 14, overflow: "hidden", marginTop: 4, backgroundColor: c.primary },
  premiumBtnGrad: { paddingVertical: 14, alignItems: "center", justifyContent: "center" },
  premiumBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  premiumNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.85)", textAlign: "center" },

  // Footer
  resetBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 14, marginTop: 4 },
  resetText: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  version: { fontSize: 11, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", paddingBottom: 8 },
}));
