import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Image,
  type ImageSourcePropType,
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
import { useApp, type MyProfile, type HideScope } from "@/context/AppContext";
import { useShare } from "@/context/ShareContext";
import type { Couple } from "@/data/mockData";
import { confirmDialog } from "@/utils/dialog";
import { getActiveMember, recordAttribution } from "@/utils/memberPrivacy";
import MediaLightbox, { type LightboxMedia } from "@/components/MediaLightbox";
import { fitModeFor } from "@/utils/mediaFit";
import MemoryLane, { type MemoryItem } from "@/components/MemoryLane";
import VibePickerSheet from "@/components/VibePickerSheet";
import FollowButton, { FollowCounts } from "@/components/FollowButton";
import Badge from "@/components/Badge";
import BadgeDetailModal from "@/components/BadgeDetailModal";
import { coupleImage, mediaImage } from "@/data/imageAssets";
import { coupleSocial, formatCount } from "@/data/followData";
import { CARD_STATUS_BADGES } from "@/data/badgeData";
import { creatorCategoryLabel } from "@/data/creatorData";
import { PURPLE, BLUE, ORANGE, PINK, accentAt } from "@/constants/accents";
import { accountColor } from "@/constants/accountColors";
import {
  togetherDurationLabel,
  togetherMonthYearLabel,
} from "@/constants/profileDetails";
import DuoStoryCard from "@/components/DuoStoryCard";
import { linkMeta } from "@/constants/businessLinks";
import {
  buildInsights,
  calcCompatibility,
  compatTier,
} from "@/hooks/useCompatibility";

function isImageUri(value?: string): boolean {
  return !!value && /^(file|https?|data|content|assets-library|ph):/.test(value);
}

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

const SW = Dimensions.get("window").width;
const MEDIA_GAP = 2;
const MEDIA_COLS = 3;
const MEDIA_SIZE = (SW - MEDIA_GAP * (MEDIA_COLS - 1)) / MEDIA_COLS;

// Light theme tokens (mirrors the own-profile screen)

const MATCH_META: Record<string, { icon: string; label: string; color: string }> = {
  "double-date": { icon: "coffee",    label: "Double Dates",  color: "#B3622E" },
  networking:    { icon: "briefcase", label: "Networking",    color: "#34659E" },
  friendship:    { icon: "heart",     label: "Friendship",    color: "#B32922" },
  social:        { icon: "star",      label: "Social Fun",    color: "#4C29B3" },
};

function ageFromDob(dob?: string): number {
  if (!dob) return 0;
  const m = dob.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return 0;
  const birth = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  if (isNaN(birth.getTime())) return 0;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const md = now.getMonth() - birth.getMonth();
  if (md < 0 || (md === 0 && now.getDate() < birth.getDate())) age--;
  return age > 0 ? age : 0;
}

/** A URI the OS can load directly (uploaded photo/video), vs. a static asset key. */
function isMediaUri(value?: string): boolean {
  return !!value && /^(file|https?|data|content|assets-library|ph):/.test(value);
}

function isVideoUri(uri: string): boolean {
  const lower = uri.toLowerCase();
  return lower.includes(".mp4") || lower.includes(".mov") || lower.includes(".m4v") || lower.includes("video");
}

type GalleryItem = {
  key: string;
  source: ImageSourcePropType | undefined;
  video: boolean;
  caption?: string;
  /** Intrinsic dims from the central auto-fit system (own uploads only). */
  width?: number;
  height?: number;
};

// Build a public-profile Couple from the current user's own profile so the
// owner can preview exactly what visitors see. Private onboarding data
// (emails, passwords, business registration number) is intentionally excluded.
function buildSelfCouple(p: MyProfile): Couple {
  return {
    id: "me",
    names: [p.name1, p.name2 || ""],
    ages: [ageFromDob(p.dob1), ageFromDob(p.dob2)],
    location: p.location ?? "",
    distance: "Nearby",
    bio: p.about ?? "",
    interests: p.interests ?? [],
    vibe: p.vibe ?? "",
    verified: p.business?.verified ?? false,
    coupleLevel: p.coupleLevel ?? 1,
    gradientColors: ["#4C29B3", "#34659E"],
    matchTypes: (p.matchTypes ?? []) as Couple["matchTypes"],
    streakDays: 0,
    lat: 0,
    lng: 0,
    photoUrl: p.profilePhoto,
    storyCovers: p.storyCovers,
    duoName: p.accountName,
    accountType: p.accountType,
    careers: p.careers,
    dateBudget: p.showDateBudget ? p.dateBudget : undefined,
    relationshipStatus: p.relationshipStatus,
    togetherSince: p.togetherSince,
    kids: p.kids,
    faith: p.faith,
    duoAnswers: p.duoAnswers,
    groupMembers: p.groupMembers,
    matchingInterests: p.matchingInterests,
    availability: p.availability,
    business: p.business
      ? {
          name: p.business.name,
          industry: p.business.industry,
          description: p.business.description,
          links: p.business.links,
          logo: p.business.logo,
          email: p.business.email,
          phone: p.business.phone,
        }
      : undefined,
    creator:
      p.creator?.status === "approved"
        ? {
            categories: p.creator.categories,
            description: p.creator.description,
            links: p.creator.links,
          }
        : undefined,
  };
}

export default function CoupleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile, matches, liked, passCouple, unmatch, couples,
    photos, photoCaptions, userPosts, memories, businessPosts,
    isPremium, remaining, promptUpgrade,
    isFollowing, followCouple, unfollowCouple, sendVibe, blockCouple, reportCouple,
    hasVibed, removeVibe, hiddenFrom, hideCoupleFrom, unhideCoupleFrom,
  } = useApp();
  const { shareContent } = useShare();
  const [vibeSheetVisible, setVibeSheetVisible] = useState(false);
  const [badgeModalId, setBadgeModalId] = useState<string | null>(null);
  const [reportVisible, setReportVisible] = useState(false);
  const [hideVisible, setHideVisible] = useState(false);
  const [reportReason, setReportReason] = useState<string | null>(null);
  const [reportDescription, setReportDescription] = useState("");
  const [reportDone, setReportDone] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxMedia | null>(null);
  const reportTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (reportTimer.current) clearTimeout(reportTimer.current); }, []);

  // Instagram-style swipeable sections (kept in sync with own-profile tab design).
  // Visitors see every content tab the account has: Posts, Business posts,
  // Creator posts and Memory Lane.
  type SectionKey = "profile" | "posts" | "business" | "creator" | "memories";
  const [sectionTab, setSectionTab] = useState<SectionKey>("profile");
  const sectionTabRef = useRef(sectionTab);
  sectionTabRef.current = sectionTab;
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
  const finishSwipe = (tab: SectionKey, dir: 1 | -1) => {
    if (sectionAnimating.current || sectionTabRef.current === tab) return;
    if (!sectionOrderRef.current.includes(tab)) return;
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
  // Ordered tab list lives in a ref so the pan responder (created once)
  // always sees the current order.
  const sectionOrderRef = useRef<SectionKey[]>(["profile", "posts", "memories"]);
  const switchSection = (tab: SectionKey) => {
    const order = sectionOrderRef.current;
    const dir = order.indexOf(tab) > order.indexOf(sectionTabRef.current) ? 1 : -1;
    finishSwipe(tab, dir as 1 | -1);
  };
  const sectionPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) =>
        !sectionAnimating.current &&
        Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_e, g) => {
        const order = sectionOrderRef.current;
        const i = order.indexOf(sectionTabRef.current);
        const noPage = (i === 0 && g.dx > 0) || (i === order.length - 1 && g.dx < 0);
        slideX.setValue(noPage ? g.dx / 4 : g.dx);
      },
      onPanResponderRelease: (_e, g) => {
        const order = sectionOrderRef.current;
        const i = order.indexOf(sectionTabRef.current);
        if (g.dx <= -40 && i < order.length - 1) finishSwipe(order[i + 1], 1);
        else if (g.dx >= 40 && i > 0) finishSwipe(order[i - 1], -1);
        else
          Animated.spring(slideX, { toValue: 0, friction: 11, tension: 90, useNativeDriver: USE_NATIVE }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(slideX, { toValue: 0, friction: 11, tension: 90, useNativeDriver: USE_NATIVE }).start();
      },
      onPanResponderTerminationRequest: () => true,
    })
  ).current;

  const REPORT_REASONS = [
    "Inappropriate Content (Sexual)",
    "Harassment or Bullying",
    "Violent Behaviour",
    "Copyright Infringement",
    "Stolen Content",
    "Impersonation",
    "Fake Account",
    "Spam",
    "Scam or Fraud",
    "Hate Speech",
    "Underage Account",
    "Dangerous Behaviour",
    "Other",
  ];

  const isSelf = id === "me";
  const couple = isSelf
    ? (profile ? buildSelfCouple(profile) : undefined)
    : couples.find((c) => c.id === id);
  const isMatch = !isSelf && matches.includes(id ?? "");
  const isLiked = !isSelf && liked.includes(id ?? "");

  const compatScore = !isSelf && profile && couple ? calcCompatibility(profile, couple) : null;
  const tier = compatScore != null ? compatTier(compatScore) : null;
  const insights = !isSelf && profile && couple ? buildInsights(profile, couple) : [];

  const resolveMedia = React.useCallback(
    (k: string): ImageSourcePropType | undefined =>
      isMediaUri(k)
        ? { uri: k }
        : k.startsWith("couple_")
          ? coupleImage(k)
          : mediaImage(k),
    [],
  );
  const galleryItems = React.useMemo<GalleryItem[]>(() => {
    if (!couple) return [];
    // Self-preview mirrors the owner's real uploaded media so the preview is
    // accurate, rather than showing stock placeholder photos.
    if (isSelf) {
      // Feed posts (newest first) sit alongside gallery photos, mirroring the
      // Instagram-style grid on the owner's own profile tab.
      return [
        ...userPosts.map((p) => ({
          key: p.id,
          source: { uri: p.media.uri },
          video: p.media.kind === "video",
          caption: p.caption || undefined,
          width: p.media.width,
          height: p.media.height,
        })),
        ...photos.map((p) => ({
          key: p.uri,
          source: { uri: p.uri },
          video: p.kind === "video",
          caption: photoCaptions[p.uri],
          width: p.width,
          height: p.height,
        })),
      ];
    }
    // Other duos: deterministic mock venue gallery seeded by their cover photo.
    const venues = ["venue_1", "venue_2", "venue_3", "venue_4", "venue_5"];
    const idx = couples.findIndex((c) => c.id === couple.id);
    const start = (idx >= 0 ? idx : 0) % venues.length;
    const rotated = [...venues.slice(start), ...venues.slice(0, start)];
    const keys = [couple.photoUrl, ...rotated].filter(Boolean) as string[];
    return keys.map((k) => ({ key: k, source: resolveMedia(k), video: false }));
  }, [couple, isSelf, photos, photoCaptions, userPosts, couples, resolveMedia]);

  // ── Extra visitor-visible content tabs: Business / Creator / Memories ──
  const isBusinessAccount = !!couple?.business;
  const isCreatorAccount = !!couple?.creator;

  const businessItems = React.useMemo<GalleryItem[]>(() => {
    if (!couple || !isBusinessAccount) return [];
    // Own business posts when previewing self; otherwise this business's
    // posts from the hub feed (matched by owning business id).
    const ownerId = isSelf ? "me" : couple.id;
    const items = businessPosts
      .filter((p) => p.businessId === ownerId)
      .flatMap((p) => {
        const media = p.mediaItems?.length
          ? p.mediaItems
          : p.video
            ? [{ uri: p.video, kind: "video" as const }]
            : p.image
              ? [{ uri: p.image, kind: "image" as const }]
              : [];
        return media.map((m, mi) => ({
          key: `${p.id}-${mi}`,
          source: resolveMedia(m.uri),
          video: m.kind === "video",
          caption: p.title || undefined,
        }));
      });
    if (items.length > 0 || isSelf) return items;
    // Mock businesses without hub posts: show their logo/cover as a teaser
    // so the tab isn't blank.
    const k = couple.business?.logo || couple.photoUrl;
    return k ? [{ key: `biz-${k}`, source: resolveMedia(k), video: false }] : [];
  }, [couple, isBusinessAccount, isSelf, businessPosts, resolveMedia]);

  const creatorItems = React.useMemo<GalleryItem[]>(() => {
    if (!couple || !isCreatorAccount) return [];
    if (isSelf) {
      // Creator posts mirror the owner's post collection (as on own profile).
      return userPosts.map((p) => ({
        key: `cr-${p.id}`,
        source: { uri: p.media.uri },
        video: p.media.kind === "video",
        caption: p.caption || undefined,
      }));
    }
    // Other creators: their showcased media reel (falls back to cover photo).
    const media = couple.media?.length
      ? couple.media
      : couple.photoUrl
        ? [{ key: couple.photoUrl, kind: "image" as const }]
        : [];
    return media.map((m, mi) => ({
      key: `cr-${m.key}-${mi}`,
      source: resolveMedia(m.key),
      video: m.kind === "video",
    }));
  }, [couple, isCreatorAccount, isSelf, userPosts, resolveMedia]);

  // Memory Lane items — rendered with the same scrapbook collage component as
  // the own-profile tab so visitors see the identical design.
  const memoryLaneItems = React.useMemo<MemoryItem[]>(() => {
    if (!couple) return [];
    if (isSelf) {
      // Only direct Memory Lane uploads — never regular posts or gallery photos.
      return memories.map((m) => ({
        key: `mem-${m.id}`,
        uri: m.uri,
        kind: m.kind === "video" ? ("video" as const) : ("image" as const),
        caption: m.caption,
        trimStart: m.trimStart,
        trimEnd: m.trimEnd,
      }));
    }
    // Other duos: deterministic mock scrapbook (distinct rotation from Posts).
    const venues = ["venue_5", "venue_3", "venue_1", "venue_4", "venue_2"];
    const idx = couples.findIndex((c) => c.id === couple.id);
    const start = (idx >= 0 ? idx : 0) % venues.length;
    const rotated = [...venues.slice(start), ...venues.slice(0, start)].slice(0, 3);
    return rotated.map((k) => ({
      key: `mem-${k}`,
      uri: k,
      kind: "image" as const,
      source: resolveMedia(k),
    }));
  }, [couple, isSelf, memories, couples, resolveMedia]);

  const sectionOrder: SectionKey[] = [
    "profile",
    "posts",
    ...(isBusinessAccount ? (["business"] as const) : []),
    ...(isCreatorAccount ? (["creator"] as const) : []),
    "memories",
  ];
  sectionOrderRef.current = sectionOrder;
  // Validated active tab: navigating from a business/creator profile with
  // that tab open to a profile lacking it must fall back to Profile.
  const effectiveTab: SectionKey = sectionOrder.includes(sectionTab) ? sectionTab : "profile";
  sectionTabRef.current = effectiveTab;
  // Reset to Profile when moving between accounts.
  useEffect(() => {
    setSectionTab("profile");
    slideX.setValue(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const gridItemsFor: Record<Exclude<SectionKey, "profile" | "memories">, GalleryItem[]> = {
    posts: galleryItems,
    business: businessItems,
    creator: creatorItems,
  };
  const activeGridItems =
    effectiveTab === "profile" || effectiveTab === "memories" ? [] : gridItemsFor[effectiveTab];

  // Deterministic, per-couple status badges (other duos — never "earned" dates).
  const coupleBadges = React.useMemo(() => {
    if (!couple) return [] as string[];
    const idx = couples.findIndex((c) => c.id === couple.id);
    const i = idx >= 0 ? idx : 0;
    const ids: string[] = [];
    if (couple.verified) ids.push("trusted");
    if (couple.creator) ids.push("creator");
    ids.push(CARD_STATUS_BADGES[i % CARD_STATUS_BADGES.length]);
    if (i % 2 === 0) ids.push(CARD_STATUS_BADGES[(i + 1) % CARD_STATUS_BADGES.length]);
    return Array.from(new Set(ids));
  }, [couple]);

  const social = couple
    ? coupleSocial(couple.id)
    : { followers: 0, following: 0, vibes: 0, circles: 0, duodates: 0 };
  const followingThem = isFollowing(id ?? "");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (!couple) {
    return (
      <View style={[s.container, { padding: 24 }]}>
        <Text style={{ color: activeColors().text }}>Couple not found.</Text>
      </View>
    );
  }

  // Entire profile restricted — do not render their profile to this user.
  if (!isSelf && hiddenFrom.profile.includes(id ?? "")) {
    return (
      <View style={[s.container, { padding: 24, alignItems: "center", justifyContent: "center", gap: 12 }]}>
        <Feather name="user-x" size={30} color={activeColors().mutedForeground} />
        <Text style={{ color: activeColors().text, fontFamily: "Inter_600SemiBold", fontSize: 16 }}>
          Profile restricted
        </Text>
        <Text style={{ color: activeColors().mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13, textAlign: "center", lineHeight: 19 }}>
          You've restricted this account's entire profile. Manage restricted accounts in Settings → Visibility.
        </Text>
        <TouchableOpacity
          onPress={() => { Haptics.selectionAsync(); unhideCoupleFrom(id ?? "", "profile"); }}
          activeOpacity={0.8}
          style={{ marginTop: 6, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: "#4C29B3" }}
        >
          <Text style={{ color: "#4C29B3", fontFamily: "Inter_600SemiBold", fontSize: 14 }}>Unrestrict</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const initials =
    (couple.names[0]?.[0]?.toUpperCase() ?? "") +
    (couple.names[1]?.[0]?.toUpperCase() ?? "");
  const accountLabel =
    couple.accountType === "friends" ? "Friends"
    : couple.accountType === "group" ? "Group"
    : couple.accountType === "business" ? "Business"
    : "Couple";
  const accountPillColor =
    couple.accountType === "business" ? "#1D4ED8" : accountColor(couple.accountType);
  const allMemberNames = [
    couple.names[0],
    couple.names[1],
    ...(couple.groupMembers ?? []),
  ].map((n) => n?.trim()).filter(Boolean) as string[];
  const memberNames =
    allMemberNames.length === 0
      ? ""
      : allMemberNames.length === 1
      ? allMemberNames[0]
      : couple.accountType === "group" && allMemberNames.length > 2
      ? allMemberNames.slice(0, -1).join(", ") + " & " + allMemberNames[allMemberNames.length - 1]
      : allMemberNames.join(" & ");
  const hasAccountName = !!couple.duoName?.trim();
  // Business accounts show the business name as the title; the individual
  // owners' names still appear beneath it (see showMemberNames).
  const accountTitle =
    couple.accountType === "business" && couple.business?.name?.trim()
      ? couple.business.name!.trim()
      : hasAccountName
      ? couple.duoName!.trim()
      : memberNames;
  const showMemberNames = !!memberNames && memberNames !== accountTitle;
  const coverSrc = (couple.photoUrl ? resolveMedia(couple.photoUrl) : undefined)
    ?? (isSelf ? coupleImage("couple_1") : mediaImage("venue_1"));
  const isBusiness = couple.accountType === "business";
  const topBadge = coupleBadges[0];

  const compatColor =
    compatScore == null ? "#4C29B3"
    : tier === "high" ? "#4C29B3"
    : tier === "mid" ? "#248B3E"
    : "#B3622E";

  function handleOpenChat() {
    if (!isPremium) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      promptUpgrade({
        title: "Open chat ✦",
        message:
          "Messaging a duo directly is a DuoDate Premium feature. Upgrade to open a chat with any duo without matching first.",
      });
      return;
    }
    Haptics.selectionAsync();
    router.push(`/chat/${id}`);
  }

  function handlePass() {
    if (!isPremium && remaining.swipes <= 0) {
      promptUpgrade({
        title: "That's all for today",
        message:
          "You've reached your 25 daily Discover swipes. Upgrade to DuoDate Premium for unlimited swiping — or check back tomorrow.",
      });
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    passCouple(id ?? "");
    router.back();
  }

  function handleUnmatch() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDialog({
      title: "Unmatch",
      message: `Unmatch with ${couple!.names[0]} & ${couple!.names[1]}?`,
      confirmText: "Unmatch",
      destructive: true,
      onConfirm: () => { unmatch(id ?? ""); router.back(); },
    });
  }

  function handleReport() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setReportReason(null);
    setReportDone(false);
    setReportVisible(true);
  }

  async function submitReport() {
    if (!reportReason) return;
    // Reporting logs a moderation report, then blocks the duo so they no longer surface.
    const result = await reportCouple(id ?? "", reportReason, reportDescription);
    if (!result.reported) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        "Report not sent",
        "We couldn't send this report. Check your connection and try again.",
      );
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (!result.blocked) {
      Alert.alert(
        "Report sent",
        "Your report was sent, but we couldn't block this account. You can try blocking them again from their profile.",
      );
    }
    attributePrivacyAction();
    setReportDone(true);
    reportTimer.current = setTimeout(() => {
      setReportVisible(false);
      setReportDone(false);
      setReportReason(null);
      setReportDescription("");
      router.back();
    }, 1600);
  }

  // Attribute privacy actions (block/restrict/report) to the acting member of
  // this shared account — see Settings → Visibility → "Who's managing privacy?".
  function attributePrivacyAction() {
    const fallback = profile?.name1?.trim() || "";
    getActiveMember(fallback).then((member) => {
      if (member && id) recordAttribution(id, member);
    });
  }

  function handleBlock() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDialog({
      title: "Block",
      message: `Block ${couple!.names[0]} & ${couple!.names[1]}? They won't be able to reach you and you'll stop seeing them.`,
      confirmText: "Block",
      destructive: true,
      onConfirm: async () => {
        const saved = await blockCouple(id ?? "");
        if (!saved) {
          Alert.alert(
            "Account not blocked",
            "We couldn't block this account. Check your connection and try again.",
          );
          return;
        }
        attributePrivacyAction();
        router.back();
      },
    });
  }

  function handleToggleFollow() {
    if (followingThem) unfollowCouple(id ?? "");
    else followCouple(id ?? "");
  }

  function handleShareProfile() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    shareContent({
      type: "profile",
      title: `${accountTitle} on DuoDate`,
      body:
        couple!.bio?.trim() ||
        `${accountLabel} in ${couple!.location ?? "South London"} — connect with us on DuoDate.`,
      creator: showMemberNames ? memberNames : accountTitle,
      imageSource: coverSrc,
    });
  }

  function handleVibeSend(vibeId: string) {
    sendVibe(id ?? "", vibeId);
    setVibeSheetVisible(false);
  }

  const vibed = hasVibed(id ?? "");

  function handleVibePress() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (vibed) {
      confirmDialog({
        title: "Remove Vibe",
        message: `Take back your vibe to ${couple!.names[0]} & ${couple!.names[1]}?`,
        confirmText: "Remove",
        destructive: true,
        onConfirm: () => removeVibe(id ?? ""),
      });
    } else {
      setVibeSheetVisible(true);
    }
  }

  const stats: { value: string; label: string; onPress?: () => void }[] = [
    { value: String(galleryItems.length), label: "Posts" },
    { value: String(social.vibes),        label: "Vibes" },
    { value: String(social.circles),      label: "Circles" },
    {
      value: String(social.duodates),
      label: "DuoDates",
      onPress: () => {
        Haptics.selectionAsync();
        router.push({
          pathname: "/passport",
          params: {
            coupleId: id ?? "",
            name: couple ? `${couple.names[0]} & ${couple.names[1]}` : "",
            count: String(social.duodates),
          },
        } as any);
      },
    },
    ...(isSelf ? [] : [{ value: compatScore != null ? `${compatScore}%` : "—", label: "Match" }]),
  ];

  return (
    <View style={s.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ─────────── TOP BAR ─────────── */}
        <View style={[s.topBar, { paddingTop: topPad + 6 }]}>
          <TouchableOpacity style={s.iconBtn} onPress={() => router.back()} activeOpacity={0.7}>
            <Feather name="arrow-left" size={20} color={activeColors().text} />
          </TouchableOpacity>
          <View style={s.topActions}>
            <TouchableOpacity style={s.iconBtn} onPress={handleShareProfile} activeOpacity={0.7}>
              <Feather name="share-2" size={18} color={activeColors().text} />
            </TouchableOpacity>
            {isMatch && (
              <TouchableOpacity style={s.iconBtn} onPress={handleUnmatch} activeOpacity={0.7}>
                <Feather name="user-x" size={18} color={activeColors().text} />
              </TouchableOpacity>
            )}
            {!isSelf && (
              <>
                <TouchableOpacity
                  style={s.iconBtn}
                  onPress={() => { Haptics.selectionAsync(); setHideVisible(true); }}
                  activeOpacity={0.7}
                >
                  <Feather name="eye-off" size={18} color={activeColors().text} />
                </TouchableOpacity>
                <TouchableOpacity style={s.iconBtn} onPress={handleReport} activeOpacity={0.7}>
                  <Feather name="flag" size={18} color={activeColors().text} />
                </TouchableOpacity>
                <TouchableOpacity style={s.iconBtn} onPress={handleBlock} activeOpacity={0.7}>
                  <Feather name="slash" size={18} color={activeColors().text} />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {isSelf ? (
          <View style={s.previewBanner}>
            <Feather name="eye" size={13} color="#4C29B3" />
            <Text style={s.previewBannerText}>Preview — this is how visitors see your profile</Text>
          </View>
        ) : null}

        {/* ─────────── IDENTITY ROW (avatar + name/meta) ─────────── */}
        {/* Business profiles mirror the owner's view: two side-by-side avatars
            (duo photo + business logo), centered. */}
        <View style={[s.identityRow, isBusiness && s.identityRowCenter]}>
          <View style={isBusiness ? s.avatarGroupCenter : undefined}>
            <View style={s.avatarWrap}>
              <View style={s.avatarRing}>
                <View style={s.avatarInner}>
                  {coverSrc ? (
                    <Image source={coverSrc} style={s.avatarPhoto} />
                  ) : (
                    <LinearGradient
                      colors={[couple.gradientColors[0], couple.gradientColors[1]]}
                      style={s.avatarGrad}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Text style={s.avatarInitials}>{initials}</Text>
                    </LinearGradient>
                  )}
                </View>
              </View>
            </View>
            {isBusiness && (
              <View style={s.avatarWrap}>
                <View style={s.avatarRing}>
                  <View style={s.avatarInner}>
                    {couple.business?.logo && isImageUri(couple.business.logo) ? (
                      <Image source={{ uri: couple.business.logo }} style={s.avatarPhoto} />
                    ) : (
                      <View style={s.bizLogoEmojiWrap}>
                        <Text style={s.bizLogoThumbEmoji}>{couple.business?.logo ?? "💼"}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* NAME + META beside (or below, for business) the avatar */}
          <View style={[s.identityMeta, isBusiness && s.identityMetaCenter]}>
            <View style={[s.nameRow, isBusiness && s.rowCenter]}>
              <Text
                style={[s.names, isBusiness && s.textCenter]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {accountTitle}
              </Text>
              <View style={[s.accountPill, { backgroundColor: accountPillColor, borderColor: activeColors().border}]}>
                <Text style={[s.accountPillText, { color: "#FFFFFF" }]}>{accountLabel}</Text>
              </View>
              {isSelf && isPremium && (
                <View style={s.premiumPill}>
                  <Feather name="star" size={10} color="#4C29B3" />
                  <Text style={s.premiumPillText}>Premium</Text>
                </View>
              )}
              {couple.relationshipStatus ? (
                <View style={s.relationshipPill}>
                  <Text style={s.relationshipPillText} numberOfLines={1}>
                    {couple.relationshipStatus}
                  </Text>
                </View>
              ) : null}
              {topBadge && (
                <Badge id={topBadge} size="md" onPress={() => setBadgeModalId(topBadge)} />
              )}
            </View>
            {showMemberNames && (
              <Text
                style={[s.memberNames, isBusiness && s.textCenter]}
                numberOfLines={couple.accountType === "group" ? 2 : 1}
              >
                {memberNames}
              </Text>
            )}
            {couple.vibe ? (
              <View style={[s.vibeRow, isBusiness && s.rowCenter]}>
                <Feather name="star" size={12} color="#4C29B3" />
                <Text style={s.vibeText}>{couple.vibe}</Text>
              </View>
            ) : null}
            {couple.location ? (
              <View style={[s.vibeRow, isBusiness && s.rowCenter]}>
                <Feather name="map-pin" size={12} color="#34659E" />
                <Text style={[s.vibeText, { color: activeColors().text }]}>{couple.location} · {couple.distance}</Text>
              </View>
            ) : null}
            {couple.ages[0] > 0 ? (
              <View style={[s.vibeRow, isBusiness && s.rowCenter]}>
                <Feather name="users" size={12} color="#B3622E" />
                <Text style={[s.vibeText, { color: activeColors().text }]}>
                  {couple.ages[1] > 0 ? `${couple.ages[0]} & ${couple.ages[1]}` : `${couple.ages[0]}`}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* ─────────── BUSINESS LINKS ─────────── */}
        {couple.accountType === "business" && couple.business?.links && couple.business.links.length > 0 && (
          <View style={s.bizLinksWrap}>
            {couple.business.links.map((l, i) => {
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

        {/* ─────────── STATS: Posts · Vibes · Circles · DuoDates · Match ─────────── */}
        <View style={s.statsRow}>
          {stats.map((stat) => (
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
        {!isSelf && (
          <View style={s.followRow}>
            <FollowCounts
              followers={formatCount(social.followers)}
              following={formatCount(social.following)}
            />
            <FollowButton
              following={followingThem}
              onToggle={handleToggleFollow}
              size="sm"
            />
          </View>
        )}

        {/* ─────────── SECTION TABS (Instagram-style, swipeable) ─────────── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={s.sectionTabs}
          contentContainerStyle={sectionOrder.length <= 3 ? s.sectionTabsFill : s.sectionTabsScroll}
        >
          {sectionOrder.map((key) => {
            const meta: Record<SectionKey, { icon: React.ComponentProps<typeof Feather>["name"]; label: string }> = {
              profile: { icon: "user", label: "Profile" },
              posts: { icon: "grid", label: "Posts" },
              business: { icon: "briefcase", label: "Business Posts" },
              creator: { icon: "video", label: "Creator Posts" },
              memories: { icon: "book-open", label: "Memory Lane" },
            };
            const active = effectiveTab === key;
            return (
              <TouchableOpacity
                key={key}
                style={[
                  sectionOrder.length <= 3 ? s.sectionTab : s.sectionTabScroll,
                  active && s.sectionTabActive,
                ]}
                onPress={() => switchSection(key)}
                activeOpacity={0.7}
              >
                <Feather name={meta[key].icon} size={16} color={active ? "#4C29B3" : activeColors().mutedForeground} />
                <Text style={[s.sectionTabText, active && s.sectionTabTextActive]} numberOfLines={1}>
                  {meta[key].label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Animated.View {...sectionPan.panHandlers} style={{ transform: [{ translateX: slideX }] }}>
        {effectiveTab === "profile" ? (
        <>
        {/* ─────────── BADGES LINE ─────────── */}
        {coupleBadges.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={s.badgeLine}
            contentContainerStyle={s.badgeLineContent}
          >
            {coupleBadges.map((bid) => (
              <Badge key={bid} id={bid} size="sm" showLabel onPress={() => setBadgeModalId(bid)} />
            ))}
          </ScrollView>
        )}

        {/* ─────────── ACTION BUTTONS ─────────── */}
        {!isSelf && (isMatch ? (
          <View style={s.actionRow}>
            <TouchableOpacity
              style={s.primaryBtn}
              onPress={() => router.push(`/chat/${id}`)}
              activeOpacity={0.85}
            >
              <View style={s.primaryBtnGrad}>
                <Feather name="message-circle" size={15} color="#fff" />
                <Text style={s.primaryBtnText}>Message</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={s.secondaryBtn} onPress={handleVibePress} activeOpacity={0.7}>
              <Feather name={vibed ? "check" : "zap"} size={15} color={activeColors().text} />
              <Text style={s.secondaryBtnText}>{vibed ? "Vibed" : "Send Vibe"}</Text>
            </TouchableOpacity>
          </View>
        ) : isLiked ? (
          <View style={s.actionRow}>
            <View style={[s.primaryBtn, { backgroundColor: "rgba(76,41,179,0.12)" }]}>
              <View style={s.primaryBtnGrad}>
                <Feather name="heart" size={15} color="#4C29B3" />
                <Text style={[s.primaryBtnText, { color: "#4C29B3" }]}>Liked · Waiting</Text>
              </View>
            </View>
            <TouchableOpacity style={s.secondaryBtn} onPress={handleVibePress} activeOpacity={0.7}>
              <Feather name={vibed ? "check" : "zap"} size={15} color={activeColors().text} />
              <Text style={s.secondaryBtnText}>{vibed ? "Vibed" : "Send Vibe"}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.actionRow}>
            <TouchableOpacity style={s.primaryBtn} onPress={handleOpenChat} activeOpacity={0.85}>
              <View style={s.primaryBtnGrad}>
                <Feather name="message-circle" size={15} color="#fff" />
                <Text style={s.primaryBtnText}>Open chat</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={s.secondaryBtn} onPress={handleVibePress} activeOpacity={0.7}>
              <Feather name={vibed ? "check" : "zap"} size={15} color={activeColors().text} />
              <Text style={s.secondaryBtnText}>{vibed ? "Vibed" : "Send Vibe"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.iconActionBtn} onPress={handlePass} activeOpacity={0.7}>
              <Feather name="x" size={18} color={activeColors().text} />
            </TouchableOpacity>
          </View>
        ))}

        <View style={s.body}>

          {/* ─────────── ABOUT ─────────── */}
          {couple.bio ? (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                    <Feather name="align-left" size={13} color={BLUE.solid} />
                  </View>
                  <Text style={s.cardTitle}>About</Text>
                </View>
              </View>
              <Text style={s.cardBody}>{couple.bio}</Text>
            </View>
          ) : null}

          {/* ─────────── CREATOR ─────────── */}
          {couple.creator ? (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                    <Feather name="video" size={13} color="#B3622E" />
                  </View>
                  <Text style={s.cardTitle}>Creator</Text>
                </View>
              </View>
              {couple.creator.categories.length > 0 ? (
                <View style={s.chipsWrap}>
                  {couple.creator.categories.map((cid) => (
                    <View key={cid} style={s.chip}>
                      <Text style={s.chipText}>{creatorCategoryLabel(cid)}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              {couple.creator.description ? (
                <Text style={[s.cardBody, { marginTop: 12 }]}>{couple.creator.description}</Text>
              ) : null}
            </View>
          ) : null}

          {/* ─────────── BUSINESS DETAILS ─────────── */}
          {couple.accountType === "business" &&
          (couple.business?.name || couple.business?.industry || couple.business?.description) ? (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                    <Feather name="briefcase" size={13} color={BLUE.solid} />
                  </View>
                  <Text style={s.cardTitle}>Business</Text>
                </View>
              </View>
              <View style={{ gap: 12 }}>
                {couple.business?.name ? (
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>Name</Text>
                    <Text style={s.detailValue}>{couple.business.name}</Text>
                  </View>
                ) : null}
                {couple.business?.industry ? (
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>Industry</Text>
                    <Text style={s.detailValue}>{couple.business.industry}</Text>
                  </View>
                ) : null}
                {couple.business?.email ? (
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>Email</Text>
                    <Text style={s.detailValue}>{couple.business.email}</Text>
                  </View>
                ) : null}
                {couple.business?.phone ? (
                  <View style={s.detailRow}>
                    <Text style={s.detailLabel}>Phone</Text>
                    <Text style={s.detailValue}>{couple.business.phone}</Text>
                  </View>
                ) : null}
              </View>
              {couple.business?.description ? (
                <Text style={[s.cardBody, { marginTop: 12 }]}>{couple.business.description}</Text>
              ) : null}
            </View>
          ) : null}

          {/* ─────────── INTERESTS ─────────── */}
          {couple.interests.length > 0 && (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                    <Feather name="tag" size={13} color={BLUE.solid} />
                  </View>
                  <Text style={s.cardTitle}>Our Interests</Text>
                </View>
                <View style={s.countPill}>
                  <Text style={s.countPillText}>{couple.interests.length}</Text>
                </View>
              </View>
              <View style={s.chipsWrap}>
                {couple.interests.map((interest, i) => {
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
          {couple.careers && couple.careers.length > 0 && (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                    <Feather name="briefcase" size={13} color={BLUE.solid} />
                  </View>
                  <Text style={s.cardTitle}>Careers</Text>
                </View>
                <View style={s.countPill}>
                  <Text style={s.countPillText}>{couple.careers.length}</Text>
                </View>
              </View>
              <View style={s.chipsWrap}>
                {couple.careers.map((career, i) => {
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

          {/* ─────────── RELATIONSHIP & FAMILY ─────────── */}
          {(() => {
            const showRelationship =
              couple.accountType === "couple" ||
              couple.accountType === "friends" ||
              couple.accountType === "business";
            if (!showRelationship) return null;
            const my = togetherMonthYearLabel(couple.togetherSince);
            const dur = togetherDurationLabel(couple.togetherSince);
            const togetherValue = my ? (dur ? `${my} · ${dur}` : my) : null;
            const togetherLabel =
              couple.accountType === "friends" ? "Duos" : "Together";
            const rows: Array<{ label: string; value: string }> = [];
            if (couple.relationshipStatus)
              rows.push({ label: "Relationship", value: couple.relationshipStatus });
            rows.push({ label: togetherLabel, value: togetherValue ?? "Not set" });
            if (couple.kids) rows.push({ label: "Children", value: couple.kids });
            if (couple.faith) rows.push({ label: "Faith", value: couple.faith });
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
          <DuoStoryCard answers={couple.duoAnswers} accountType={couple.accountType} />

          {/* ─────────── DATE BUDGET ─────────── */}
          {couple.dateBudget ? (
            <View style={[s.card, s.cardCompact]}>
              <View style={[s.cardHeader, { marginBottom: 2 }]}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                    <Feather name="credit-card" size={13} color={ORANGE.solid} />
                  </View>
                  <Text style={s.cardTitle}>Date Budget</Text>
                </View>
              </View>
              <Text style={s.budgetValue}>{couple.dateBudget}</Text>
            </View>
          ) : null}

          {/* ─────────── LOOKING FOR ─────────── */}
          {couple.matchTypes.length > 0 && (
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
                {couple.matchTypes.map((type: string, i: number) => {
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

          {/* ─────────── WHY YOU'D GET ALONG (visitor-only) ─────────── */}
          {insights.length > 0 && (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                    <Feather name="zap" size={13} color={PURPLE.solid} />
                  </View>
                  <Text style={s.cardTitle}>Why You'd Get Along</Text>
                </View>
              </View>
              <View style={s.insightsList}>
                {insights.map((insight, i) => (
                  <View key={i} style={s.insightRow}>
                    <View style={[s.insightIcon, { backgroundColor: insight.highlight ? compatColor + "18" : "rgba(76,41,179,0.10)" }]}>
                      <Feather
                        name={insight.icon as any}
                        size={13}
                        color={insight.highlight ? compatColor : "rgba(0,0,0,0.35)"}
                      />
                    </View>
                    <Text style={[s.insightText, { color: insight.highlight ? "#000000" : "rgba(0,0,0,0.56)", fontFamily: insight.highlight ? "Inter_500Medium" : "Inter_400Regular" }]}>
                      {insight.text}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ─────────── CONNECTION PREFERENCES ─────────── */}
          {couple.location || (couple.matchingInterests && couple.matchingInterests.length > 0) ? (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                    <Feather name="sliders" size={13} color={PINK.solid} />
                  </View>
                  <Text style={s.cardTitle}>Connection Preferences</Text>
                </View>
              </View>
              {couple.location ? (
                <View style={s.prefRow}>
                  <Feather name="map-pin" size={13} color={activeColors().mutedForeground} />
                  <Text style={s.prefLabel}>Area:</Text>
                  <Text style={s.prefValue}>{couple.location}</Text>
                </View>
              ) : null}
              {couple.matchingInterests && couple.matchingInterests.length > 0 ? (
                <View>
                  <View style={s.prefRow}>
                    <Feather name="users" size={13} color={activeColors().mutedForeground} />
                    <Text style={s.prefLabel}>Who they want to connect with</Text>
                  </View>
                  <View style={[s.chipsWrap, { marginTop: 8 }]}>
                    {couple.matchingInterests.map((interest, i) => {
                      const acc = accentAt(i);
                      return (
                        <View key={`mi-${interest}-${i}`} style={[s.chip, { backgroundColor: activeColors().card, borderColor: activeColors().border}]}>
                          <Text style={[s.chipText, { color: activeColors().text }]}>{interest}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* ─────────── AVAILABILITY ─────────── */}
          {couple.availability && couple.availability.length > 0 ? (
            <View style={[s.card, s.cardCompact]}>
              <View style={s.cardHeader}>
                <View style={s.cardHeaderLeft}>
                  <View style={[s.cardIconGrad, { backgroundColor: activeColors().card, borderWidth: 1, borderColor: activeColors().border}]}>
                    <Feather name="clock" size={13} color={BLUE.solid} />
                  </View>
                  <Text style={s.cardTitle}>When We're Free</Text>
                </View>
                <View style={[s.countPill, { backgroundColor: activeColors().card }]}>
                  <Text style={[s.countPillText, { color: activeColors().text }]}>{couple.availability.length}</Text>
                </View>
              </View>
              <View style={s.chipsWrap}>
                {couple.availability.map((slot, i) => (
                  <View key={`av-${slot}-${i}`} style={[s.availChip, { backgroundColor: activeColors().card, borderColor: activeColors().border}]}>
                    <Feather name="calendar" size={10} color={accentAt(i).solid} />
                    <Text style={s.availChipText}>{slot}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

        </View>
        </>
        ) : effectiveTab === "memories" ? (
        <>
        {/* ─────────── MEMORY LANE (same scrapbook collage as own profile) ─────────── */}
        <MemoryLane items={memoryLaneItems} />
        </>
        ) : (
        <>
        {/* ─────────── MEDIA GRID (Instagram-style, per content tab) ─────────── */}
        <View style={s.gridHeader}>
          <View />
          <View style={s.countPill}>
            <Text style={s.countPillText}>{activeGridItems.length}</Text>
          </View>
        </View>

        {activeGridItems.length === 0 ? (
          <View style={s.mediaEmpty}>
            <View style={s.mediaEmptyIcon}>
              <Feather
                name={effectiveTab === "business" ? "briefcase" : "image"}
                size={26}
                color="#4C29B3"
              />
            </View>
            <Text style={s.mediaEmptyTitle}>
              {effectiveTab === "business"
                ? "No business posts yet"
                : effectiveTab === "creator"
                  ? "No creator posts yet"
                  : "No posts yet"}
            </Text>
            <Text style={s.mediaEmptySub}>
              {isSelf
                ? "Photos and videos you add will appear here."
                : "Nothing here yet — check back soon."}
            </Text>
          </View>
        ) : (
          <View style={s.mediaGrid}>
            {activeGridItems.map((item, i) => {
              if (!item.source) return null;
              return (
                <TouchableOpacity
                  key={item.key + i}
                  style={s.mediaSlot}
                  onPress={() =>
                    setLightbox({
                      source: item.source!,
                      kind: item.video ? "video" : "image",
                      caption: item.caption,
                      width: item.width,
                      height: item.height,
                    })
                  }
                  activeOpacity={0.85}
                >
                  <Image source={item.source} style={s.mediaImage} resizeMode={item.width && item.height ? fitModeFor(item) : "cover"} />
                  {item.video && (
                    <View style={s.videoOverlay}>
                      <View style={s.playBtn}>
                        <Feather name="play" size={12} color="#fff" />
                      </View>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        </>
        )}
        </Animated.View>
      </ScrollView>

      {/* ── SEND A VIBE SHEET ── */}
      <VibePickerSheet
        visible={vibeSheetVisible}
        coupleName={`${couple.names[0]} & ${couple.names[1]}`}
        onClose={() => setVibeSheetVisible(false)}
        onSend={handleVibeSend}
      />

      {/* ── BADGE DETAIL ── */}
      <BadgeDetailModal
        badgeId={badgeModalId}
        earnedDate={null}
        onClose={() => setBadgeModalId(null)}
      />

      {/* ── Report modal ── */}
      <Modal visible={reportVisible} transparent animationType="slide">
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior="padding"
        >
          <TouchableOpacity style={s.modalBackdrop} onPress={() => setReportVisible(false)} />
          <View style={[s.reportSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={s.sheetHandle} />

            {reportDone ? (
              <View style={s.sentConfirmation}>
                <Feather name="shield" size={36} color="#4C29B3" />
                <Text style={s.sentTitle}>Report submitted. Thanks for keeping DuoDate safe.</Text>
              </View>
            ) : (
              <>
                <Text style={s.sheetTitle}>Report {couple.names[0]} & {couple.names[1]}</Text>
                <Text style={s.sheetSub}>
                  Reports are confidential. Our moderation team reviews every report within 24 hours.
                </Text>

                <View style={s.reasonList}>
                  {REPORT_REASONS.map((reason) => (
                    <TouchableOpacity
                      key={reason}
                      style={[s.reasonOption, reportReason === reason && s.reasonOptionSelected]}
                      onPress={() => { Haptics.selectionAsync(); setReportReason(reason); }}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.reasonText, reportReason === reason && s.reasonTextSelected]}>
                        {reason}
                      </Text>
                      {reportReason === reason && (
                        <View style={s.reasonCheck}>
                          <Feather name="check" size={13} color="#fff" />
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={s.reportInputLabel}>Add a description (optional)</Text>
                <TextInput
                  style={s.reportInput}
                  value={reportDescription}
                  onChangeText={setReportDescription}
                  placeholder="Tell us what happened so we can review it faster…"
                  placeholderTextColor={activeColors().mutedForeground}
                  multiline
                  maxLength={500}
                />

                <TouchableOpacity
                  style={[s.reportSubmitBtn, !reportReason && { opacity: 0.4 }]}
                  onPress={submitReport}
                  disabled={!reportReason}
                  activeOpacity={0.85}
                >
                  <Feather name="flag" size={16} color="#fff" />
                  <Text style={s.reportSubmitText}>Submit Report</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Restrict modal ── */}
      <Modal visible={hideVisible} transparent animationType="slide">
        <View style={s.modalOverlay}>
          <TouchableOpacity style={s.modalBackdrop} onPress={() => setHideVisible(false)} />
          <View style={[s.reportSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={s.sheetHandle} />
            <Text style={s.sheetTitle}>Restrict {couple.names[0]} & {couple.names[1]}</Text>
            <Text style={s.sheetSub}>
              Choose what you'd rather not see from them. They won't be notified, and you
              can undo this any time in Settings → Visibility.
            </Text>

            <View style={s.hideList}>
              {(
                [
                  { scope: "story" as HideScope, icon: "radio", label: "Restrict their story", sub: "Their story ring disappears from your feed" },
                  { scope: "post" as HideScope, icon: "grid", label: "Restrict their posts", sub: "Their posts stop appearing in your feed" },
                  { scope: "feed" as HideScope, icon: "list", label: "Restrict from your feed", sub: "All their feed content is hidden" },
                  { scope: "discover" as HideScope, icon: "compass", label: "Restrict from Discover", sub: "They no longer appear in your Discover deck" },
                  { scope: "profile" as HideScope, icon: "user-x", label: "Restrict their entire profile", sub: "Their profile is hidden from you everywhere" },
                ]
              ).map((opt) => {
                const on = hiddenFrom[opt.scope].includes(id ?? "");
                return (
                  <TouchableOpacity
                    key={opt.scope}
                    style={s.hideRow}
                    onPress={() => {
                      Haptics.selectionAsync();
                      if (on) unhideCoupleFrom(id ?? "", opt.scope);
                      else { hideCoupleFrom(id ?? "", opt.scope); attributePrivacyAction(); }
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={[s.hideIcon, on && s.hideIconOn]}>
                      <Feather name={opt.icon as any} size={15} color={on ? "#fff" : "#4C29B3"} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.hideLabel}>{opt.label}</Text>
                      <Text style={s.hideSub}>{opt.sub}</Text>
                    </View>
                    <View style={[s.hideCheck, on && s.hideCheckOn]}>
                      {on && <Feather name="check" size={13} color="#fff" />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {(["story", "post", "feed", "discover", "profile"] as HideScope[]).every((sc) => hiddenFrom[sc].includes(id ?? "")) ? (
              <TouchableOpacity
                style={s.hideAllBtnOutline}
                onPress={() => { Haptics.selectionAsync(); unhideCoupleFrom(id ?? "", "all"); }}
                activeOpacity={0.85}
              >
                <Feather name="eye" size={16} color="#4C29B3" />
                <Text style={s.hideAllBtnOutlineText}>Unrestrict everywhere</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={s.hideAllBtn}
                onPress={() => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  hideCoupleFrom(id ?? "", "all");
                  attributePrivacyAction();
                }}
                activeOpacity={0.85}
              >
                <Feather name="eye-off" size={16} color="#fff" />
                <Text style={s.hideAllBtnText}>Restrict from all</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      <MediaLightbox media={lightbox} onClose={() => setLightbox(null)} />
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: activeColors().card },

  // ── Top bar ──
  topBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 10,
  },
  topActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.06)",
  },

  // ── Identity row ──
  identityRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 14, marginTop: 4 },
  avatarWrap: { position: "relative" },
  avatarRing: { width: 82, height: 82, borderRadius: 41, padding: 2, backgroundColor: c.card, borderWidth: 2, borderColor: c.border},
  avatarInner: { flex: 1, borderRadius: 42, overflow: "hidden", backgroundColor: c.card },
  avatarPhoto: { width: "100%", height: "100%", resizeMode: "cover" },
  avatarGrad: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarInitials: { fontSize: 30, fontFamily: "Inter_600SemiBold", color: "#fff" },
  previewBanner: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 16, marginBottom: 4, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: "rgba(76,41,179,0.08)", borderWidth: 1, borderColor: c.border},
  previewBannerText: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: c.primary },

  identityMeta: { flex: 1, gap: 6 },
  identityMetaCenter: { alignItems: "center", flexGrow: 0, alignSelf: "stretch", marginTop: 4 },
  identityRowCenter: { flexDirection: "column" },
  avatarGroupCenter: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 14 },
  rowCenter: { justifyContent: "center" },
  textCenter: { textAlign: "center" },
  bizLogoEmojiWrap: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.card },
  bizLogoThumbEmoji: { fontSize: 34 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  names: { flexShrink: 1, fontSize: 19, fontFamily: "Inter_600SemiBold", color: activeColors().text, letterSpacing: -0.3 },
  memberNames: { fontSize: 13, fontFamily: "Inter_700Bold", color: activeColors().text, marginTop: -2 },
  accountPill: { backgroundColor: c.card, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1, borderColor: c.border},
  accountPillText: { fontSize: 11, fontFamily: "Inter_500Medium", color: activeColors().mutedForeground },
  relationshipPill: { backgroundColor: "rgba(76,41,179,0.08)", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1, borderColor: c.border },
  relationshipPillText: { fontSize: 11, fontFamily: "Inter_500Medium", color: c.primary },
  premiumPill: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(76,41,179,0.08)", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1, borderColor: c.border },
  premiumPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: c.primary },
  vibeRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  vibeText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },

  // ── Stats ──
  statsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, marginTop: 16 },
  statCol: { flex: 1, alignItems: "center", gap: 2, paddingHorizontal: 2 },
  statValue: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: activeColors().mutedForeground, textAlign: "center", letterSpacing: -0.2, alignSelf: "stretch" },

  // ── Follow counts ──
  followRow: { alignItems: "center", paddingTop: 14, gap: 10 },

  // ── Action buttons ──
  actionRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingTop: 16 },
  primaryBtn: { flex: 1, borderRadius: 14, overflow: "hidden", backgroundColor: c.primary },
  primaryBtnGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 14 },
  primaryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  secondaryBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 14, borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.border,
  },
  secondaryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  iconActionBtn: {
    width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center",
    backgroundColor: c.card, borderWidth: 1, borderColor: c.border,
  },

  // ── Grid header ──
  // ── Hide sheet ──
  hideList: { marginTop: 16, gap: 10 },
  hideRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderColor: c.border, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  hideIcon: {
    width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(76,41,179,0.10)",
  },
  hideIconOn: { backgroundColor: "#4C29B3" },
  hideLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  hideSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: activeColors().mutedForeground, marginTop: 1 },
  hideCheck: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: c.border,
    alignItems: "center", justifyContent: "center",
  },
  hideCheckOn: { backgroundColor: "#4C29B3", borderColor: "#4C29B3" },
  hideAllBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "#4C29B3", borderRadius: 14, paddingVertical: 14, marginTop: 16,
  },
  hideAllBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  hideAllBtnOutline: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    borderWidth: 1, borderColor: "#4C29B3", borderRadius: 14, paddingVertical: 14, marginTop: 16,
  },
  hideAllBtnOutlineText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },

  // ── Section tabs (Instagram-style Profile | Posts) ──
  sectionTabs: {
    marginTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    flexGrow: 0,
  },
  sectionTabsFill: { flexDirection: "row", flexGrow: 1 },
  sectionTabsScroll: { flexDirection: "row", paddingHorizontal: 8 },
  sectionTabScroll: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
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
  sectionTabActive: { borderBottomColor: "#4C29B3" },
  sectionTabText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().mutedForeground },
  sectionTabTextActive: { color: "#4C29B3" },

  gridHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, marginTop: 24, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: c.border,
  },
  gridTab: { flexDirection: "row", alignItems: "center", gap: 7 },
  gridTabText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().text },

  // ── Media grid ──
  mediaGrid: { flexDirection: "row", flexWrap: "wrap", gap: MEDIA_GAP, paddingTop: 2 },
  mediaSlot: { width: MEDIA_SIZE, height: MEDIA_SIZE, overflow: "hidden", position: "relative", backgroundColor: activeColors().muted },
  mediaImage: { width: "100%", height: "100%", resizeMode: "cover" },
  videoOverlay: { position: "absolute", top: 6, right: 6 },
  playBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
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
  mediaEmptyTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text, marginBottom: 4 },
  mediaEmptySub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
    textAlign: "center",
    lineHeight: 18,
  },

  // ── Body ──
  body: { paddingHorizontal: 20, paddingTop: 16, gap: 10 },

  // ── Section card ──
  card: { borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, padding: 13, gap: 9 },
  cardCompact: { padding: 10, gap: 6 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 9, flex: 1 },
  cardIconGrad: { width: 26, height: 26, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  countPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.border},
  budgetValue: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: activeColors().text },
  detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  detailLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  detailValue: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().text, flexShrink: 1, textAlign: "right" },
  countPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: c.text },
  cardBody: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 21 },

  // ── Insights ──
  insightsList: { gap: 7 },
  insightRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  insightIcon: {
    width: 24, height: 24, borderRadius: 12,
    alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1,
  },
  insightText: { fontSize: 13, lineHeight: 18, flex: 1 },

  // ── Chips ──
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.border},
  chipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  prefRow: { flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" },
  prefLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: activeColors().mutedForeground },
  prefValue: { fontSize: 13, fontFamily: "Inter_500Medium", color: activeColors().text },
  availChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 9, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  availChipText: { fontSize: 11, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  bizLinksWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  bizLinkPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
    backgroundColor: "#F3EEFF", borderWidth: 1, borderColor: "rgba(76,41,179,0.18)",
  },
  bizLinkPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.primary },

  // ── Match grid ──
  matchGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  matchCard: { flex: 1, minWidth: "44%", borderRadius: 12, borderWidth: 1, padding: 7, alignItems: "center", gap: 4 },
  matchIconWrap: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  matchLabel: { fontSize: 11.5, fontFamily: "Inter_500Medium", textAlign: "center" },

  // ── Badges ──
  badgeLine: { marginTop: 12 },
  badgeLineContent: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20 },

  // ── Report modal ──
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  reportSheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 20,
    borderTopWidth: 1, borderColor: c.border,
    gap: 16,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: "rgba(76,41,179,0.28)",
    alignSelf: "center", marginBottom: 4,
  },
  sheetTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: c.text },
  sheetSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: -8 },
  reasonList: { gap: 0, marginBottom: 8 },
  reasonOption: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 14, paddingHorizontal: 16,
    borderRadius: 14, borderWidth: 1, borderColor: c.border,
    backgroundColor: "#F4F0FC", marginBottom: 8,
  },
  reasonOptionSelected: { borderColor: c.border, backgroundColor: "rgba(76,41,179,0.08)" },
  reasonText: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", color: "#2A2540" },
  reasonTextSelected: { color: c.text, fontFamily: "Inter_600SemiBold" },
  reasonCheck: {
    width: 22, height: 22, borderRadius: 11, backgroundColor: c.primary,
    alignItems: "center", justifyContent: "center", marginLeft: 8,
  },
  reportInputLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#2A2540", marginBottom: 8 },
  reportInput: {
    minHeight: 84, borderRadius: 14, borderWidth: 1, borderColor: c.border,
    backgroundColor: "#F4F0FC", padding: 14, fontSize: 14, fontFamily: "Inter_400Regular",
    color: "#2A2540", textAlignVertical: "top", marginBottom: 14,
  },
  reportSubmitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: c.destructive, borderRadius: 14, paddingVertical: 15, marginTop: 8,
  },
  reportSubmitText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  sentConfirmation: { alignItems: "center", gap: 12, paddingVertical: 24 },
  sentTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text },
}));
