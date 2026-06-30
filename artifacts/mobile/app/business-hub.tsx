import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { persistMedia } from "@/utils/media";
import {
  MOCK_BUSINESSES,
  POST_TYPE_LABEL,
  getBusiness,
  type BusinessPost,
  type BusinessPostType,
} from "@/data/businessData";

function isImageUri(value?: string): boolean {
  return !!value && /^(file|https?|data|content|assets-library|ph):/.test(value);
}

async function openWebsite(raw?: string) {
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

const POST_TYPES: BusinessPostType[] = [
  "update",
  "product",
  "service",
  "offer",
  "collab",
  "story",
];

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

interface PostBusinessInfo {
  name: string;
  owners?: string;
  industry?: string;
  location?: string;
  logoEmoji: string;
  logoImage?: string;
  website?: string;
  gradient: [string, string];
  verified: boolean;
}

export default function BusinessHubScreen() {
  const colors = useColors();
  const c = {
    ...colors,
    background: "#FFFFFF",
    card: "#FFFFFF",
    foreground: "#15101F",
    mutedForeground: "rgba(21,16,31,0.55)",
    muted: "#F4F4F7",
    border: "rgba(0,0,0,0.07)",
    primary: "#6C3BFF",
  };
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile,
    businessPosts,
    addBusinessPost,
    addUserPost,
    addStorySegment,
    likedBusinessPosts,
    toggleBusinessLike,
    savedBusinessPosts,
    toggleBusinessSave,
    businessConnections,
    requestBusinessConnection,
    businessComments,
    addBusinessComment,
    isPremium,
    promptUpgrade,
  } = useApp();

  const isBusiness = profile?.accountType === "business";
  const canPost = isBusiness && isPremium;

  function handleStartPost() {
    Haptics.selectionAsync();
    if (!isPremium) {
      promptUpgrade({
        title: "Premium feature ✦",
        message: "Posting ads & updates on the Business Hub is a Premium feature. Upgrade to share offers, collaborations and updates with the DuoDate community.",
      });
      return;
    }
    setComposeOpen(true);
  }

  const [composeOpen, setComposeOpen] = useState(false);
  const [postType, setPostType] = useState<BusinessPostType>("update");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [destinations, setDestinations] = useState<{ profile: boolean; feed: boolean; story: boolean }>({
    profile: false,
    feed: false,
    story: false,
  });
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");

  const sortedPosts = useMemo(
    () =>
      [...businessPosts].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      ),
    [businessPosts],
  );

  const businessName = profile?.business?.name || profile?.accountName || "";

  const dashboard = useMemo(() => {
    const myPosts = businessPosts.filter((p) => p.businessId === "me");
    const connections = Object.values(businessConnections).filter((v) => v === "connected").length;
    const pending = Object.values(businessConnections).filter((v) => v === "pending").length;
    const engagement = myPosts.reduce(
      (sum, p) =>
        sum +
        p.likes +
        (likedBusinessPosts.includes(p.id) ? 1 : 0) +
        p.comments +
        (businessComments[p.id]?.length ?? 0),
      0,
    );
    return {
      activeAds: myPosts.length,
      connections,
      pending,
      engagement,
      saved: savedBusinessPosts.length,
      businesses: MOCK_BUSINESSES.length,
      updates: businessPosts.length,
      verified: MOCK_BUSINESSES.filter((b) => b.verified).length,
    };
  }, [businessPosts, businessConnections, likedBusinessPosts, businessComments, savedBusinessPosts]);

  const ACCENT = { purple: "#6C3BFF", blue: "#4A90E2", orange: "#FF8C42", green: "#2BB673" };
  const metricTiles: { icon: keyof typeof Feather.glyphMap; label: string; value: number; color: string }[] =
    isBusiness
      ? [
          { icon: "trending-up", label: "Engagement", value: dashboard.engagement, color: ACCENT.purple },
          { icon: "users", label: "Connections", value: dashboard.connections, color: ACCENT.blue },
          { icon: "send", label: "Active ads", value: dashboard.activeAds, color: ACCENT.orange },
          { icon: "bookmark", label: "Saved", value: dashboard.saved, color: ACCENT.green },
        ]
      : [
          { icon: "briefcase", label: "Businesses", value: dashboard.businesses, color: ACCENT.purple },
          { icon: "activity", label: "Updates", value: dashboard.updates, color: ACCENT.blue },
          { icon: "shield", label: "Verified", value: dashboard.verified, color: ACCENT.green },
          { icon: "bookmark", label: "Saved", value: dashboard.saved, color: ACCENT.orange },
        ];

  function resolvePostBusiness(post: BusinessPost): PostBusinessInfo {
    if (post.businessId === "me") {
      const biz = profile?.business;
      const logoIsImage = isImageUri(biz?.logo);
      return {
        name: biz?.name ?? profile?.accountName ?? "Your Business",
        owners: [profile?.name1, profile?.name2].filter(Boolean).join(" & ") || undefined,
        industry: biz?.industry,
        location: biz?.location,
        logoEmoji: logoIsImage ? "💼" : (biz?.logo ?? "💼"),
        logoImage: logoIsImage ? biz?.logo : undefined,
        website: biz?.website,
        gradient: post.gradient,
        verified: !!biz?.verified,
      };
    }
    const biz = getBusiness(post.businessId);
    return {
      name: biz?.name ?? "Business",
      owners: biz?.owners,
      industry: biz?.industry,
      location: biz?.location,
      logoEmoji: biz?.logoEmoji ?? "💼",
      website: biz?.website,
      gradient: biz?.gradient ?? post.gradient,
      verified: !!biz?.verified,
    };
  }

  function openBusiness(businessId: string) {
    Haptics.selectionAsync();
    if (businessId === "me") {
      router.push("/(tabs)/profile" as any);
      return;
    }
    const coupleId = getBusiness(businessId)?.coupleId;
    if (coupleId) {
      router.push(`/couple/${coupleId}` as any);
    }
  }

  function handleSubmitPost() {
    if (!title.trim() || !body.trim()) return;
    if (!canPost) {
      promptUpgrade({
        title: "Premium feature ✦",
        message: "Posting ads & updates on the Business Hub is a Premium feature. Upgrade to share offers, collaborations and updates with the DuoDate community.",
      });
      return;
    }
    if ((destinations.feed || destinations.story) && !image) {
      Alert.alert(
        "Add a photo",
        "Sharing this ad to your Community Feed or Live Story needs a photo. Add one, or turn those options off.",
      );
      return;
    }
    // The ad always lives in the Business Hub feed; profile/feed/story are extra surfaces.
    addBusinessPost({
      type: postType,
      title: title.trim(),
      body: body.trim(),
      image: image ?? undefined,
      onProfile: destinations.profile,
    });
    if (destinations.feed && image) {
      addUserPost({
        caption: [title.trim(), body.trim()].filter(Boolean).join("\n\n"),
        media: { uri: image, kind: "image" },
      });
    }
    if (destinations.story && image) {
      addStorySegment({ uri: image, kind: "image" });
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTitle("");
    setBody("");
    setImage(null);
    setPostType("update");
    setDestinations({ profile: false, feed: false, story: false });
    setComposeOpen(false);
  }

  function closeCompose() {
    setComposeOpen(false);
    setTitle("");
    setBody("");
    setImage(null);
    setDestinations({ profile: false, feed: false, story: false });
  }

  async function pickPostImageFrom(source: "camera" | "library") {
    try {
      if (source === "camera") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert("Camera access needed", "Enable camera access for DuoDate in your device settings to take a photo.");
          return;
        }
      }
      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
      if (!result.canceled && result.assets[0]?.uri) {
        setImage(persistMedia(result.assets[0].uri));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (_) {}
  }

  function handleAddPostImage() {
    Haptics.selectionAsync();
    if (Platform.OS === "web") {
      pickPostImageFrom("library");
      return;
    }
    Alert.alert("Add a photo", "Add a photo to your post.", [
      { text: "Take Photo", onPress: () => pickPostImageFrom("camera") },
      { text: "Choose from Library", onPress: () => pickPostImageFrom("library") },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  async function handleShare(post: BusinessPost) {
    try {
      await Share.share({ message: `${post.title}\n\n${post.body}\n\nvia DuoDate Business Hub` });
    } catch (_) {}
  }

  function openComments(postId: string) {
    Haptics.selectionAsync();
    setCommentDraft("");
    setCommentPostId(postId);
  }

  function handleSendComment() {
    if (!commentPostId || !commentDraft.trim()) return;
    addBusinessComment(commentPostId, commentDraft.trim());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCommentDraft("");
  }

  function handleConnect(id: string) {
    if (!isBusiness) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (businessConnections[id] !== "connected") requestBusinessConnection(id);
    router.push(`/chat/${id}`);
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View
        style={[s.header, { paddingTop: topPad + 8 }]}
      >
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#000000" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>DuoDate Business Hub</Text>
          <Text style={s.headerSub} numberOfLines={1}>Connect with couple-run businesses</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Premium hero ─────────────────────────────────────────── */}
        <View style={s.heroWrap}>
          <LinearGradient
            colors={["#211A36", "#14101D"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.hero}
          >
            <View style={s.heroGlow} pointerEvents="none" />
            <View style={s.heroGlow2} pointerEvents="none" />
            <View style={s.heroGridV} pointerEvents="none" />
            <View style={s.heroGridV2} pointerEvents="none" />
            <View style={s.heroGridH} pointerEvents="none" />

            <View style={s.heroTopRow}>
              <View style={s.heroBadge}>
                <Feather name="award" size={12} color="#C9B6FF" />
                <Text style={s.heroBadgeText}>DUODATE · BUSINESS</Text>
              </View>
              <View style={s.heroLive}>
                <View style={s.heroLiveDot} />
                <Text style={s.heroLiveText}>Live</Text>
              </View>
            </View>

            {isBusiness ? (
              <View style={s.heroBrandRow}>
                <View style={s.heroLogo}>
                  {isImageUri(profile?.business?.logo) ? (
                    <Image source={{ uri: profile?.business?.logo }} style={s.heroLogoImg} />
                  ) : (
                    <Text style={s.heroLogoEmoji}>{profile?.business?.logo || "💼"}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.heroGreeting}>Welcome back</Text>
                  {businessName ? (
                    <Text style={s.heroBrandName} numberOfLines={1}>{businessName}</Text>
                  ) : null}
                </View>
              </View>
            ) : null}
            <Text style={s.heroTitle}>Where couple-run brands and business partners grow together.</Text>
            <Text style={s.heroSub}>
              Connect, collaborate and share offers with a curated community of businesses across South London.
            </Text>
          </LinearGradient>
        </View>

        {/* ── Dashboard metrics ────────────────────────────────────── */}
        <View style={s.metricsWrap}>
          <View style={s.metricsHeadRow}>
            <Text style={[s.metricsTitle, { color: c.foreground }]}>
              {isBusiness ? "Your dashboard" : "Community at a glance"}
            </Text>
            {isBusiness && dashboard.pending > 0 ? (
              <View style={[s.metricsBadge, { backgroundColor: c.primary + "12", borderColor: c.primary + "33" }]}>
                <Feather name="clock" size={11} color={c.primary} />
                <Text style={[s.metricsBadgeText, { color: c.primary }]}>{dashboard.pending} pending</Text>
              </View>
            ) : null}
          </View>
          <View style={s.metricsGrid}>
            {metricTiles.map((m) => (
              <View key={m.label} style={[s.metricTile, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={[s.metricTopRow]}>
                  <View style={[s.metricIcon, { backgroundColor: m.color + "14" }]}>
                    <Feather name={m.icon} size={16} color={m.color} />
                  </View>
                  <View style={[s.metricAccentBar, { backgroundColor: m.color + "22" }]} />
                </View>
                <Text style={[s.metricValue, { color: c.foreground }]}>{m.value}</Text>
                <Text style={[s.metricLabel, { color: c.mutedForeground }]}>{m.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Networking tools ─────────────────────────────────────── */}
        <View style={s.section}>
          <Text style={[s.metricsTitle, { color: c.foreground, marginBottom: 12 }]}>Networking</Text>
          <View style={s.navGrid}>
            {[
              { label: "Business Feed", desc: "Updates, products & polls", icon: "rss", route: "/business/feed", color: "#6C3BFF" },
              { label: "Collaborations", desc: "Find partners & projects", icon: "users", route: "/business/collaborations", color: "#4A90E2" },
              { label: "Matching", desc: "Swipe to connect", icon: "shuffle", route: "/business/matching", color: "#FF8C42" },
              { label: "DuoDate Deals", desc: "Share member offers", icon: "tag", route: "/business/deals", color: "#36D1A0" },
              { label: "Analytics", desc: "Track your reach", icon: "bar-chart-2", route: "/business/analytics", color: "#FF5E8A" },
            ].map((n) => (
              <TouchableOpacity
                key={n.route}
                style={[s.navCard, { backgroundColor: c.card, borderColor: c.border }]}
                activeOpacity={0.85}
                onPress={() => {
                  Haptics.selectionAsync();
                  router.push(n.route as any);
                }}
              >
                <View style={[s.navIcon, { backgroundColor: n.color + "14" }]}>
                  <Feather name={n.icon as any} size={18} color={n.color} />
                </View>
                <Text style={[s.navCardTitle, { color: c.foreground }]}>{n.label}</Text>
                <Text style={[s.navCardDesc, { color: c.mutedForeground }]}>{n.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Compose (business accounts only) ─────────────────────── */}
        {isBusiness ? (
          <View style={s.section}>
            {!composeOpen ? (
              <TouchableOpacity
                style={[s.composeCta, { borderColor: c.border }]}
                activeOpacity={0.85}
                onPress={handleStartPost}
              >
                <View style={[s.composeIcon, { backgroundColor: c.primary }]}>
                  <Feather name={isPremium ? "plus" : "lock"} size={18} color="#fff" />
                </View>
                <Text style={[s.composeCtaText, { color: c.mutedForeground }]}>
                  Share an update, offer or collaboration…
                </Text>
                {!isPremium && (
                  <View style={[s.premiumPill, { backgroundColor: c.primary + "15", borderColor: c.primary + "40" }]}>
                    <Feather name="star" size={11} color={c.primary} />
                    <Text style={[s.premiumPillText, { color: c.primary }]}>Premium</Text>
                  </View>
                )}
              </TouchableOpacity>
            ) : (
              <View style={[s.composeCard, { backgroundColor: c.card, borderColor: c.border }]}>
                <Text style={[s.composeTitle, { color: c.foreground }]}>Create a post</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.typeRow}>
                  {POST_TYPES.map((t) => {
                    const sel = postType === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[s.typeChip, {
                          backgroundColor: sel ? c.primary + "15" : c.muted,
                          borderColor: sel ? c.primary : c.border,
                        }]}
                        onPress={() => { Haptics.selectionAsync(); setPostType(t); }}
                      >
                        <Text style={[s.typeChipText, { color: sel ? c.primary : c.mutedForeground }]}>
                          {POST_TYPE_LABEL[t]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <TextInput
                  style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                  placeholder="Title"
                  placeholderTextColor={c.mutedForeground}
                  value={title}
                  onChangeText={setTitle}
                  maxLength={80}
                />
                <TextInput
                  style={[s.input, s.inputMulti, { backgroundColor: c.muted, color: c.foreground, borderColor: c.border }]}
                  placeholder="What would you like to share?"
                  placeholderTextColor={c.mutedForeground}
                  value={body}
                  onChangeText={setBody}
                  multiline
                  maxLength={400}
                />
                {image ? (
                  <View style={s.postImagePreviewWrap}>
                    <Image source={{ uri: image }} style={s.postImagePreview} />
                    <TouchableOpacity
                      style={s.postImageRemove}
                      onPress={() => { Haptics.selectionAsync(); setImage(null); }}
                      activeOpacity={0.85}
                    >
                      <Feather name="x" size={16} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[s.addPhotoBtn, { borderColor: c.border, backgroundColor: c.muted }]}
                    onPress={handleAddPostImage}
                    activeOpacity={0.85}
                  >
                    <Feather name="image" size={18} color={c.primary} />
                    <Text style={[s.addPhotoText, { color: c.mutedForeground }]}>Add a photo</Text>
                  </TouchableOpacity>
                )}
                <Text style={[s.shareLabel, { color: c.foreground }]}>Also share this ad to</Text>
                <View style={s.destRow}>
                  {([
                    { key: "profile", icon: "user", label: "Profile" },
                    { key: "feed", icon: "globe", label: "Community Feed" },
                    { key: "story", icon: "radio", label: "Live Story" },
                  ] as const).map((d) => {
                    const sel = destinations[d.key];
                    return (
                      <TouchableOpacity
                        key={d.key}
                        style={[s.destPill, {
                          backgroundColor: sel ? c.primary + "15" : c.muted,
                          borderColor: sel ? c.primary : c.border,
                        }]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setDestinations((p) => ({ ...p, [d.key]: !p[d.key] }));
                        }}
                        activeOpacity={0.85}
                      >
                        <Feather name={sel ? "check" : d.icon} size={13} color={sel ? c.primary : c.mutedForeground} />
                        <Text style={[s.destPillText, { color: sel ? c.primary : c.mutedForeground }]}>{d.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {(destinations.feed || destinations.story) && !image ? (
                  <Text style={[s.destHint, { color: c.primary }]}>Add a photo to share to your feed or live story.</Text>
                ) : (
                  <Text style={[s.destHint, { color: c.mutedForeground }]}>This ad always appears in the Business Hub feed.</Text>
                )}
                <View style={s.composeActions}>
                  <TouchableOpacity
                    style={[s.cancelBtn, { borderColor: c.border }]}
                    onPress={closeCompose}
                  >
                    <Text style={[s.cancelBtnText, { color: c.mutedForeground }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.postBtn, { backgroundColor: title.trim() && body.trim() ? c.primary : c.muted }]}
                    onPress={handleSubmitPost}
                    disabled={!title.trim() || !body.trim()}
                  >
                    <Text style={[s.postBtnText, { color: title.trim() && body.trim() ? "#fff" : c.mutedForeground }]}>
                      Post
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        ) : (
          <View style={s.section}>
            <View style={[s.gateNote, { backgroundColor: c.primary + "0A", borderColor: c.border }]}>
              <Feather name="info" size={16} color={c.primary} />
              <Text style={[s.gateNoteText, { color: c.mutedForeground }]}>
                Only business accounts can post & connect. Switch to a business account to share updates and connect with other businesses.
              </Text>
            </View>
          </View>
        )}

        {/* ── Businesses rail ──────────────────────────────────────── */}
        <View style={s.sectionHeaderRow}>
          <View style={s.sectionHeadLeft}>
            <View style={[s.sectionIcon, { backgroundColor: c.primary + "12" }]}>
              <Feather name="briefcase" size={14} color={c.primary} />
            </View>
            <Text style={[s.sectionHeader, { color: c.foreground }]}>Businesses on DuoDate</Text>
          </View>
          <Text style={[s.sectionCount, { color: c.mutedForeground }]}>{MOCK_BUSINESSES.length}</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.rail}
        >
          {MOCK_BUSINESSES.map((biz) => {
            const state = businessConnections[biz.id];
            return (
              <View key={biz.id} style={[s.bizCard, { backgroundColor: c.card, borderColor: c.border }]}>
                <TouchableOpacity
                  style={s.bizTap}
                  activeOpacity={0.8}
                  onPress={() => openBusiness(biz.id)}
                >
                  <LinearGradient
                    colors={biz.gradient}
                    style={s.bizLogo}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={s.bizLogoEmoji}>{biz.logoEmoji}</Text>
                  </LinearGradient>
                  <View style={s.bizNameRow}>
                    <Text style={[s.bizName, { color: c.foreground }]} numberOfLines={1}>{biz.name}</Text>
                    {biz.verified && <Feather name="check-circle" size={14} color={c.verified} />}
                  </View>
                </TouchableOpacity>
                <Text style={[s.bizOwners, { color: c.mutedForeground }]} numberOfLines={1}>{biz.owners}</Text>
                <View style={s.bizMetaRow}>
                  <Feather name="briefcase" size={11} color={c.mutedForeground} />
                  <Text style={[s.bizMeta, { color: c.mutedForeground }]} numberOfLines={1}>{biz.industry}</Text>
                </View>
                <View style={s.bizMetaRow}>
                  <Feather name="map-pin" size={11} color={c.mutedForeground} />
                  <Text style={[s.bizMeta, { color: c.mutedForeground }]} numberOfLines={1}>{biz.location}</Text>
                </View>
                <View style={s.bizRatingRow}>
                  <Feather name="star" size={12} color="#FF9500" />
                  <Text style={[s.bizRating, { color: c.foreground }]}>{biz.rating.toFixed(1)}</Text>
                  <Text style={[s.bizReviews, { color: c.mutedForeground }]}>({biz.reviews})</Text>
                </View>
                {biz.website ? (
                  <TouchableOpacity
                    style={s.bizWebsiteRow}
                    activeOpacity={0.8}
                    onPress={() => { Haptics.selectionAsync(); openWebsite(biz.website); }}
                  >
                    <Feather name="globe" size={11} color={c.primary} />
                    <Text style={[s.bizWebsiteText, { color: c.primary }]} numberOfLines={1}>
                      {biz.website.replace(/^https?:\/\//, "")}
                    </Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={[s.connectBtn, {
                    backgroundColor: state === "connected"
                      ? c.success + "18"
                      : state === "pending"
                        ? c.muted
                        : isBusiness ? c.primary : c.muted,
                    borderColor: state === "connected" ? c.success + "40" : c.border,
                  }]}
                  activeOpacity={isBusiness ? 0.85 : 1}
                  disabled={!isBusiness}
                  onPress={() => handleConnect(biz.id)}
                >
                  <Feather
                    name={state === "connected" ? "check" : state === "pending" ? "clock" : "user-plus"}
                    size={13}
                    color={
                      state === "connected" ? c.success
                      : state === "pending" ? c.mutedForeground
                      : isBusiness ? "#fff" : c.mutedForeground
                    }
                  />
                  <Text style={[s.connectBtnText, {
                    color:
                      state === "connected" ? c.success
                      : state === "pending" ? c.mutedForeground
                      : isBusiness ? "#fff" : c.mutedForeground,
                  }]}>
                    {state === "connected" ? "Connected" : state === "pending" ? "Pending" : "Connect"}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </ScrollView>

        {/* ── Feed ─────────────────────────────────────────────────── */}
        <View style={s.sectionHeaderRow}>
          <View style={s.sectionHeadLeft}>
            <View style={[s.sectionIcon, { backgroundColor: "#4A90E214" }]}>
              <Feather name="activity" size={14} color="#4A90E2" />
            </View>
            <Text style={[s.sectionHeader, { color: c.foreground }]}>Latest from the community</Text>
          </View>
          <Text style={[s.sectionCount, { color: c.mutedForeground }]}>{sortedPosts.length}</Text>
        </View>
        <View style={s.feed}>
          {sortedPosts.map((post) => {
            const biz = resolvePostBusiness(post);
            const liked = likedBusinessPosts.includes(post.id);
            const saved = savedBusinessPosts.includes(post.id);
            const likeCount = post.likes + (liked ? 1 : 0);
            const commentCount = post.comments + (businessComments[post.id]?.length ?? 0);
            return (
              <View key={post.id} style={[s.postCard, { backgroundColor: c.card, borderColor: c.border }]}>
                {isImageUri(post.image) ? (
                  <View style={s.postImageBanner}>
                    <Image source={{ uri: post.image }} style={s.postImageBannerImg} />
                    <View style={s.postTypeTagFloat}>
                      <Text style={s.postTypeTagText}>{POST_TYPE_LABEL[post.type]}</Text>
                    </View>
                  </View>
                ) : (
                  <LinearGradient
                    colors={post.gradient}
                    style={s.postBanner}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View style={s.postTypeTag}>
                      <Text style={s.postTypeTagText}>{POST_TYPE_LABEL[post.type]}</Text>
                    </View>
                  </LinearGradient>
                )}

                <View style={s.postBody}>
                  <View style={s.postBizRow}>
                    <TouchableOpacity
                      style={s.postBizTap}
                      activeOpacity={0.7}
                      onPress={() => openBusiness(post.businessId)}
                    >
                      <View style={[s.postBizLogo, { backgroundColor: c.muted }]}>
                        {biz.logoImage ? (
                          <Image source={{ uri: biz.logoImage }} style={s.postBizLogoImg} />
                        ) : (
                          <Text style={s.postBizLogoEmoji}>{biz.logoEmoji}</Text>
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={s.postBizNameRow}>
                          <Text style={[s.postBizName, { color: c.foreground }]} numberOfLines={1}>{biz.name}</Text>
                          {biz.verified && <Feather name="check-circle" size={13} color={c.verified} />}
                        </View>
                        <Text style={[s.postBizMeta, { color: c.mutedForeground }]} numberOfLines={1}>
                          {[biz.industry, biz.location].filter(Boolean).join(" · ")}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <Text style={[s.postTime, { color: c.mutedForeground }]}>{timeAgo(post.timestamp)}</Text>
                  </View>

                  <Text style={[s.postTitle, { color: c.foreground }]}>{post.title}</Text>
                  <Text style={[s.postText, { color: c.mutedForeground }]}>{post.body}</Text>

                  {biz.website ? (
                    <TouchableOpacity
                      style={[s.websiteRow, { borderColor: c.border }]}
                      onPress={() => { Haptics.selectionAsync(); openWebsite(biz.website); }}
                      activeOpacity={0.8}
                    >
                      <Feather name="globe" size={14} color={c.primary} />
                      <Text style={[s.websiteText, { color: c.primary }]} numberOfLines={1}>
                        {biz.website.replace(/^https?:\/\//, "")}
                      </Text>
                      <Feather name="external-link" size={13} color={c.primary} />
                    </TouchableOpacity>
                  ) : null}

                  <View style={[s.actionRow, { borderTopColor: c.border }]}>
                    <TouchableOpacity
                      style={s.actionBtn}
                      onPress={() => { Haptics.selectionAsync(); toggleBusinessLike(post.id); }}
                    >
                      <Feather name="heart" size={17} color={liked ? c.primary : c.mutedForeground} />
                      <Text style={[s.actionText, { color: liked ? c.primary : c.mutedForeground }]}>{likeCount}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.actionBtn} onPress={() => openComments(post.id)}>
                      <Feather name="message-circle" size={17} color={c.mutedForeground} />
                      <Text style={[s.actionText, { color: c.mutedForeground }]}>{commentCount}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.actionBtn} onPress={() => handleShare(post)}>
                      <Feather name="share-2" size={17} color={c.mutedForeground} />
                      <Text style={[s.actionText, { color: c.mutedForeground }]}>Share</Text>
                    </TouchableOpacity>
                    <View style={{ flex: 1 }} />
                    <TouchableOpacity
                      style={s.actionBtn}
                      onPress={() => { Haptics.selectionAsync(); toggleBusinessSave(post.id); }}
                    >
                      <Feather name="bookmark" size={17} color={saved ? c.accent : c.mutedForeground} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <Modal
        visible={commentPostId !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setCommentPostId(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={s.commentOverlay}
        >
          <TouchableOpacity
            style={s.commentBackdrop}
            activeOpacity={1}
            onPress={() => setCommentPostId(null)}
          />
          <View style={[s.commentSheet, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={s.commentHandle} />
            <View style={s.commentHeaderRow}>
              <Text style={[s.commentTitle, { color: c.foreground }]}>Comments</Text>
              <TouchableOpacity onPress={() => setCommentPostId(null)}>
                <Feather name="x" size={22} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>
            <ScrollView style={s.commentList} keyboardShouldPersistTaps="handled">
              {(commentPostId ? businessComments[commentPostId] ?? [] : []).length === 0 ? (
                <View style={s.commentEmpty}>
                  <Feather name="message-circle" size={32} color={c.mutedForeground} />
                  <Text style={[s.commentEmptyText, { color: c.mutedForeground }]}>
                    {(commentPostId ? sortedPosts.find((p) => p.id === commentPostId)?.comments ?? 0 : 0) > 0
                      ? "Join the conversation — add your comment below."
                      : "No comments yet. Be the first to reply."}
                  </Text>
                </View>
              ) : (
                (commentPostId ? businessComments[commentPostId] ?? [] : []).map((cm) => (
                  <View key={cm.id} style={[s.commentItem, { borderBottomColor: c.border }]}>
                    <View style={[s.commentAvatar, { backgroundColor: c.primary + "1A" }]}>
                      <Feather name="user" size={15} color={c.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.commentAuthor, { color: c.foreground }]}>You</Text>
                      <Text style={[s.commentText, { color: c.foreground }]}>{cm.text}</Text>
                      <Text style={[s.commentTime, { color: c.mutedForeground }]}>{timeAgo(cm.timestamp)}</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
            <View style={[s.commentInputRow, { borderTopColor: c.border }]}>
              <TextInput
                style={[s.commentInput, { backgroundColor: c.muted, color: c.foreground }]}
                placeholder="Add a comment…"
                placeholderTextColor={c.mutedForeground}
                value={commentDraft}
                onChangeText={setCommentDraft}
                multiline
              />
              <TouchableOpacity
                style={[s.commentSend, { backgroundColor: commentDraft.trim() ? c.primary : c.muted }]}
                disabled={!commentDraft.trim()}
                onPress={handleSendComment}
              >
                <Feather name="send" size={18} color={commentDraft.trim() ? "#fff" : c.mutedForeground} />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.07)",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F4F4F7",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.07)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.55)", marginTop: 1 },

  heroWrap: { paddingHorizontal: 20, paddingTop: 16 },
  hero: {
    borderRadius: 24,
    padding: 22,
    overflow: "hidden",
    shadowColor: "#15101F",
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  heroGlow: {
    position: "absolute",
    top: -60,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(124,77,255,0.16)",
  },
  heroGlow2: {
    position: "absolute",
    bottom: -70,
    left: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(74,144,226,0.10)",
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  heroBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.88)", letterSpacing: 1.2 },
  heroTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  heroLive: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
  },
  heroLiveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#34C759" },
  heroLiveText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.8)", letterSpacing: 0.3 },
  heroBrandRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  heroLogo: {
    width: 46, height: 46, borderRadius: 13, alignItems: "center", justifyContent: "center", overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)",
  },
  heroLogoImg: { width: 46, height: 46, borderRadius: 13 },
  heroLogoEmoji: { fontSize: 24 },
  heroGreeting: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: "rgba(201,182,255,0.92)", letterSpacing: 0.2 },
  heroBrandName: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: -0.2, marginTop: 1 },
  heroGridV: { position: "absolute", top: 0, bottom: 0, left: "33%", width: 1, backgroundColor: "rgba(255,255,255,0.045)" },
  heroGridV2: { position: "absolute", top: 0, bottom: 0, left: "66%", width: 1, backgroundColor: "rgba(255,255,255,0.045)" },
  heroGridH: { position: "absolute", left: 0, right: 0, top: "52%", height: 1, backgroundColor: "rgba(255,255,255,0.045)" },
  heroTitle: { fontSize: 23, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", letterSpacing: -0.4, lineHeight: 30 },
  heroSub: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.66)", lineHeight: 20, marginTop: 9 },

  section: { paddingHorizontal: 20, paddingTop: 20 },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 12,
  },
  sectionHeadLeft: { flexDirection: "row", alignItems: "center", gap: 9 },
  sectionIcon: { width: 28, height: 28, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  sectionHeader: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  sectionCount: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  metricsWrap: { paddingHorizontal: 20, paddingTop: 18 },
  metricsHeadRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  metricsTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  metricsBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  metricsBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metricTile: {
    flexBasis: "47%", flexGrow: 1, borderRadius: 16, borderWidth: 1, padding: 14, gap: 8,
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 2,
  },
  metricTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  metricIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  metricAccentBar: { width: 26, height: 4, borderRadius: 2 },
  metricValue: { fontSize: 22, fontFamily: "Inter_600SemiBold", letterSpacing: -0.5 },
  metricLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },

  composeCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: "#FFFFFF",
    shadowColor: "#15101F",
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  composeIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  composeCtaText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  premiumPill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, borderWidth: 1,
  },
  premiumPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  navGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  navCard: { width: "48%", borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  navIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 2 },
  navCardTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  navCardDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },

  composeCard: {
    borderRadius: 20, borderWidth: 1, padding: 18, gap: 14,
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  composeTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  typeRow: { gap: 8, paddingVertical: 2 },
  typeChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  typeChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  input: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  inputMulti: { minHeight: 100, textAlignVertical: "top" },
  addPhotoBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    height: 48, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", marginBottom: 12,
  },
  addPhotoText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  shareLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginTop: 4 },
  destRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  destPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1 },
  destPillText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  destHint: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  postImagePreviewWrap: { position: "relative", borderRadius: 12, overflow: "hidden", marginBottom: 12 },
  postImagePreview: { width: "100%", height: 180 },
  postImageRemove: {
    position: "absolute", top: 8, right: 8,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center",
  },
  composeActions: { flexDirection: "row", gap: 12, marginTop: 4 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, borderWidth: 1, alignItems: "center" },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  postBtn: { flex: 2, paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  postBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  gateNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  gateNoteText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 19 },

  rail: { paddingHorizontal: 20, gap: 14, paddingBottom: 4 },
  bizCard: {
    width: 220, borderRadius: 20, borderWidth: 1, padding: 16, gap: 5,
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  bizTap: { alignItems: "center" },
  bizLogo: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  bizLogoEmoji: { fontSize: 26 },
  bizNameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  bizName: { flexShrink: 1, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  bizOwners: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 4 },
  bizMetaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  bizMeta: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  bizRatingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6, marginBottom: 4 },
  bizRating: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  bizReviews: { fontSize: 13, fontFamily: "Inter_400Regular" },
  bizWebsiteRow: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 6 },
  bizWebsiteText: { flex: 1, fontSize: 12, fontFamily: "Inter_600SemiBold" },
  connectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  connectBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  feed: { paddingHorizontal: 20, gap: 16 },
  postCard: {
    borderRadius: 20, borderWidth: 1, overflow: "hidden",
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 3,
  },
  postBanner: { height: 90, justifyContent: "flex-start", alignItems: "flex-start", padding: 16 },
  postImageBanner: { width: "100%", height: 200, position: "relative" },
  postImageBannerImg: { width: "100%", height: "100%" },
  postTypeTagFloat: {
    position: "absolute", top: 12, left: 12,
    backgroundColor: "rgba(255,255,255,0.92)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10,
  },
  postTypeTag: { backgroundColor: "rgba(255,255,255,0.92)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  postTypeTagText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#000000" },
  postBody: { padding: 18, gap: 10 },
  postBizRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  postBizTap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  postBizLogo: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  postBizLogoEmoji: { fontSize: 20 },
  postBizLogoImg: { width: 40, height: 40, borderRadius: 12 },
  postBizNameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  postBizName: { flexShrink: 1, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  postBizMeta: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 1 },
  postTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  postTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginTop: 4 },
  postText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 18, borderTopWidth: 1, paddingTop: 14, marginTop: 6 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  websiteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  websiteText: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold" },

  commentOverlay: { flex: 1, justifyContent: "flex-end" },
  commentBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  commentSheet: {
    maxHeight: "80%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  commentHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.18)",
    marginTop: 10,
    marginBottom: 8,
  },
  commentHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  commentTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  commentList: { flexGrow: 0 },
  commentEmpty: { alignItems: "center", gap: 10, paddingVertical: 40 },
  commentEmptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  commentItem: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  commentAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  commentAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  commentText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginTop: 2 },
  commentTime: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 3 },
  commentInputRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, borderTopWidth: 1, paddingTop: 12, marginTop: 4 },
  commentInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  commentSend: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
