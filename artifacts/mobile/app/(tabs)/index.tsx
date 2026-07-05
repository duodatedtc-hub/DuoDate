import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MediaView from "@/components/MediaView";
import MediaCarousel from "@/components/MediaCarousel";
import PostViewer from "@/components/PostViewer";
import StoryRing from "@/components/StoryRing";
import StoryViewer from "@/components/StoryViewer";
import MyStoryViewer from "@/components/MyStoryViewer";
import PostComments from "@/components/PostComments";
import { useApp, STORY_TTL_MS, type UserPost, type PostMention } from "@/context/AppContext";
import { type Couple } from "@/data/mockData";
import { FEED_POSTS, type FeedPost } from "@/data/feedData";
import {
  RECOMMEND_CATEGORIES,
  recommendCategoryMeta,
  type RecommendCategory,
} from "@/data/recommendData";
import { coupleImage, mediaImage, mediaVideo } from "@/data/imageAssets";
import { useColors } from "@/hooks/useColors";
import { accentAt, BLUE, ORANGE } from "@/constants/accents";
import { captureMedia, pickMediaMulti, type PickedMedia } from "@/utils/media";
import { confirmDialog } from "@/utils/dialog";

type FeedItem =
  | { kind: "user"; post: UserPost }
  | { kind: "feed"; post: FeedPost };

type PostDestination = "story" | "feed" | "profile" | "recommendation";

const DESTINATIONS: {
  key: PostDestination;
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle: string;
  cta: string;
}[] = [
  { key: "story", icon: "radio", title: "Live Story", subtitle: "Disappears in 24 hours", cta: "Share to Story" },
  { key: "feed", icon: "globe", title: "Community Feed", subtitle: "Visible to everyone", cta: "Share to Feed" },
  { key: "profile", icon: "user", title: "Your Profile", subtitle: "Added to your gallery", cta: "Add to Profile" },
  { key: "recommendation", icon: "map-pin", title: "Local Recommendation", subtitle: "Share a place with the community", cta: "Share Recommendation" },
];

const TAG_COLORS: Record<string, string> = {
  experience:   "#4C29B3",
  venue_review: "#34659E",
  date_night:   "#B3622E",
  travel:       "#248B3E",
  networking:   "#B32922",
};

export default function FeedScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { matches, couples, userPosts, addUserPost, removeUserPost, addPhoto, addRecommendation, profile, myStory, addStorySegment, removeStorySegment, postComments, addPostComment, postLikes, postSaves, togglePostLike, togglePostSave, sendMessage, isPremium, remaining, promptUpgrade, following, isFollowing, followCouple, unfollowCouple, blocked } = useApp();

  const [viewedStories, setViewedStories] = useState<Set<string>>(new Set());
  const [activeStory, setActiveStory] = useState<Couple | null>(null);
  const [myStoryOpen, setMyStoryOpen] = useState(false);
  const [commentsPost, setCommentsPost] = useState<{ id: string; title: string } | null>(null);
  const likedSet = React.useMemo(() => new Set(postLikes), [postLikes]);
  const savedSet = React.useMemo(() => new Set(postSaves), [postSaves]);
  const coupleById = React.useMemo(() => new Map(couples.map((c) => [c.id, c])), [couples]);
  const [sharePost, setSharePost] = useState<FeedPost | null>(null);

  const [composerOpen, setComposerOpen] = useState(false);
  const [draftMedia, setDraftMedia] = useState<PickedMedia[]>([]);
  const [draftCaption, setDraftCaption] = useState("");
  const [draftMentions, setDraftMentions] = useState<PostMention[]>([]);
  const [captionSel, setCaptionSel] = useState({ start: 0, end: 0 });
  const [destination, setDestination] = useState<PostDestination>("feed");
  const [recVenue, setRecVenue] = useState("");
  const [recLocation, setRecLocation] = useState("");
  const [recCategory, setRecCategory] = useState<RecommendCategory>("Restaurants");
  const [selWidth, setSelWidth] = useState(0);
  const destScrollRef = useRef<ScrollView>(null);
  const composerScrollRef = useRef<ScrollView>(null);
  const sheetY = useRef(new Animated.Value(0)).current;
  const sheetPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) sheetY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 120 || g.vy > 0.8) {
          Animated.timing(sheetY, { toValue: 700, duration: 200, useNativeDriver: true }).start(
            () => {
              sheetY.setValue(0);
              cancelPost();
            },
          );
        } else {
          Animated.spring(sheetY, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
        }
      },
    }),
  ).current;

  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  function openViewer(index: number) {
    Haptics.selectionAsync();
    setViewerIndex(index);
  }

  // Only play the feed video(s) currently on screen.
  const [viewableKeys, setViewableKeys] = useState<Set<string>>(new Set());
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ key: string }> }) => {
      setViewableKeys(new Set(viewableItems.map((v) => v.key)));
    },
  ).current;

  const topPad = Platform.OS === "web" ? 18 : insets.top;

  const myName = profile ? `${profile.name1} & ${profile.name2}` : "You & Partner";
  const isBusinessAccount = profile?.accountType === "business";

  // Couples the user has matched with — taggable via @ in a caption.
  const matchedCouples = couples.filter((c) => matches.includes(c.id));
  const coupleName = (c: Couple) => `${c.names[0]} & ${c.names[1]}`;

  // Detect an active "@…" token immediately before the caret.
  const beforeCaret = draftCaption.slice(0, captionSel.start);
  const mentionMatch = beforeCaret.match(/(?:^|\s)@([^\s@]*)$/);
  const mentionActive = destination === "feed" && mentionMatch !== null;
  const mentionQuery = mentionMatch ? mentionMatch[1].toLowerCase() : "";

  // Encourage hashtags on uploads — detect whether the draft already has one.
  const captionHasHashtag = /(?:^|\s)#[^\s#]+/.test(draftCaption);

  // Recommendations can be text-only; every other destination needs media.
  const canPublish =
    destination === "recommendation"
      ? recVenue.trim().length > 0 && recLocation.trim().length > 0 && draftCaption.trim().length > 0
      : draftMedia.length > 0;
  const mentionResults = mentionActive
    ? matchedCouples.filter((c) => {
        if (draftMentions.some((m) => m.id === c.id)) return false;
        const full = coupleName(c).toLowerCase();
        return (
          mentionQuery === "" ||
          full.includes(mentionQuery) ||
          c.names.some((p) => p.toLowerCase().startsWith(mentionQuery))
        );
      })
    : [];

  function insertMention(couple: Couple) {
    const name = coupleName(couple);
    const before = draftCaption.slice(0, captionSel.start);
    const after = draftCaption.slice(captionSel.start);
    const atIdx = before.lastIndexOf("@");
    if (atIdx < 0) return;
    const newBefore = before.slice(0, atIdx) + "@" + name + " ";
    const newCaption = newBefore + after;
    const caret = newBefore.length;
    Haptics.selectionAsync();
    setDraftCaption(newCaption);
    setCaptionSel({ start: caret, end: caret });
    setDraftMentions((prev) =>
      prev.some((m) => m.id === couple.id) ? prev : [...prev, { id: couple.id, name }],
    );
  }

  // Hide blocked duos' content, and surface followed duos' posts first.
  const visibleFeedPosts = FEED_POSTS.filter((p) => !blocked.includes(p.coupleId));
  const feedItems: FeedItem[] = [
    ...userPosts.map((post) => ({ kind: "user" as const, post })),
    ...[...visibleFeedPosts]
      .sort((a, b) => {
        const af = following.includes(a.coupleId) ? 0 : 1;
        const bf = following.includes(b.coupleId) ? 0 : 1;
        return af - bf;
      })
      .map((post) => ({ kind: "feed" as const, post })),
  ];

  function handleToggleFollow(coupleId: string) {
    if (isFollowing(coupleId)) unfollowCouple(coupleId);
    else followCouple(coupleId);
  }

  const liveStory = myStory.filter(
    (s) => Date.now() - new Date(s.timestamp).getTime() < STORY_TTL_MS,
  );
  const hasStory = liveStory.length > 0;
  const myInitials = profile
    ? (profile.name1[0] ?? "Y").toUpperCase() + (profile.name2[0] ?? "P").toUpperCase()
    : "YP";

  async function startCapture() {
    const media = await captureMedia();
    if (!media) return;
    if (composerOpen) {
      setDraftMedia((prev) => [...prev, media]);
      return;
    }
    setDraftMedia([media]);
    setDraftCaption("");
    setDraftMentions([]);
    setCaptionSel({ start: 0, end: 0 });
    setDestination("feed");
    resetRecFields();
    setComposerOpen(true);
  }

  function outOfStories(): boolean {
    if (isPremium || remaining.stories > 0) return false;
    promptUpgrade({
      title: "Story limit reached",
      message:
        "Free members can share 3 stories a day. Upgrade to DuoDate Premium for unlimited stories.",
    });
    return true;
  }

  // The header camera posts straight to Your Story (not the community feed).
  async function postToStory() {
    if (outOfStories()) return;
    const media = await captureMedia();
    if (media) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      addStorySegment({ uri: media.uri, kind: media.kind });
    }
  }

  function handleMyStoryPress() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (hasStory) setMyStoryOpen(true);
    else postToStory();
  }

  function handleDeletePost(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDialog({
      title: "Delete Post",
      message: "Remove this post from your feed? This can't be undone.",
      confirmText: "Delete",
      destructive: true,
      onConfirm: () => removeUserPost(id),
    });
  }

  async function startPick() {
    const items = await pickMediaMulti();
    if (!items.length) return;
    if (composerOpen) {
      setDraftMedia((prev) => [...prev, ...items]);
      return;
    }
    setDraftMedia(items);
    setDraftCaption("");
    setDraftMentions([]);
    setCaptionSel({ start: 0, end: 0 });
    setDestination("feed");
    resetRecFields();
    setComposerOpen(true);
  }

  function resetRecFields() {
    setRecVenue("");
    setRecLocation("");
    setRecCategory("Restaurants");
  }

  function removeDraftMediaAt(index: number) {
    setDraftMedia((prev) => prev.filter((_, i) => i !== index));
  }

  function publishPost() {
    // Recommendations can be text-only (matching the dedicated add-form); all
    // other destinations require at least one photo/video.
    if (!draftMedia.length && destination !== "recommendation") return;
    if (destination === "story" && outOfStories()) return;
    if (destination === "feed" && !isPremium && remaining.posts <= 0) {
      promptUpgrade({
        title: "Weekly post limit reached",
        message:
          "Free members can share 5 posts a week. Upgrade to DuoDate Premium for unlimited posting.",
      });
      return;
    }
    if (destination === "profile" && !isPremium && remaining.photos <= 0) {
      promptUpgrade({
        title: "Gallery is full",
        message:
          "Free profiles can hold up to 10 photos. Upgrade to DuoDate Premium for unlimited uploads.",
      });
      return;
    }
    if (destination === "recommendation") {
      if (!recVenue.trim()) {
        Alert.alert("Add a name", "Give the place a name.");
        return;
      }
      if (!recLocation.trim()) {
        Alert.alert("Add a location", "Where is it?");
        return;
      }
      if (!draftCaption.trim()) {
        Alert.alert("Add a description", "Tell others why you recommend it.");
        return;
      }
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    let items = draftMedia.map((m) => ({ uri: m.uri, kind: m.kind }));
    if (destination === "story") {
      // Free members can only add up to their remaining story quota per publish.
      if (!isPremium && items.length > remaining.stories) {
        items = items.slice(0, remaining.stories);
        Alert.alert(
          "Story limit reached",
          `Only ${remaining.stories} more ${remaining.stories === 1 ? "story" : "stories"} can be shared today on the free plan. The rest weren't added.`,
        );
      }
      // Stories stay one segment per tap; add each selected item as its own.
      items.forEach((m, i) => addStorySegment(m, i === 0 ? draftCaption.trim() || undefined : undefined));
    } else if (destination === "profile") {
      // Free profiles cap total photos; only add up to the remaining slots.
      if (!isPremium && items.length > remaining.photos) {
        items = items.slice(0, remaining.photos);
        Alert.alert(
          "Gallery is full",
          `Only ${remaining.photos} more ${remaining.photos === 1 ? "photo" : "photos"} fit on the free plan. The rest weren't added.`,
        );
      }
      items.forEach((m, i) => addPhoto(m.uri, i === 0 ? draftCaption.trim() || undefined : undefined));
    } else if (destination === "recommendation") {
      addRecommendation({
        venueName: recVenue,
        category: recCategory,
        location: recLocation,
        description: draftCaption,
        media: items,
        suitableFor: [],
        tags: {},
      });
    } else {
      const caption = draftCaption.trim();
      // Only keep mentions whose "@Name" token is still present (boundary-aware).
      const mentions = draftMentions.filter((m) =>
        new RegExp(`(?:^|\\s)${escapeRegExp("@" + m.name)}(?=$|\\s)`).test(caption),
      );
      addUserPost({ caption, media: items[0], mediaItems: items, mentions });
    }
    setComposerOpen(false);
    setDraftMedia([]);
    setDraftCaption("");
    setDraftMentions([]);
    setCaptionSel({ start: 0, end: 0 });
    resetRecFields();
    if (destination === "recommendation") {
      Alert.alert("Recommendation shared 🎉", "Thanks for helping other duos discover great places.");
    }
  }

  function cancelPost() {
    setComposerOpen(false);
    setDraftMedia([]);
    setDraftCaption("");
    setDraftMentions([]);
    setCaptionSel({ start: 0, end: 0 });
    resetRecFields();
  }

  function selectDestination(index: number) {
    const dest = DESTINATIONS[index]?.key;
    if (!dest) return;
    setDestination(dest);
    if (selWidth > 0) destScrollRef.current?.scrollTo({ x: index * selWidth, animated: true });
  }

  function onDestScrollEnd(offsetX: number) {
    if (selWidth <= 0) return;
    const idx = Math.round(offsetX / selWidth);
    const dest = DESTINATIONS[idx]?.key;
    if (dest && dest !== destination) {
      Haptics.selectionAsync();
      setDestination(dest);
    }
  }

  function handleLikePost(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    togglePostLike(id);
  }

  function handleSavePost(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    togglePostSave(id);
  }

  function handleMessage(coupleId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (matches.includes(coupleId)) {
      router.push(`/chat/${coupleId}`);
    } else {
      router.push(`/couple/${coupleId}`);
    }
  }

  function handleSharePost(post: FeedPost) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSharePost(post);
  }

  // Repost a community post to your own 24h story, auto-crediting the source duo.
  function repostToStory(post: FeedPost) {
    const mention = `@${post.coupleNames[0]} & ${post.coupleNames[1]}`;
    const assetMod = post.mediaUrl
      ? (post.mediaKind === "video" ? mediaVideo(post.mediaUrl) : mediaImage(post.mediaUrl))
      : coupleImage(post.couplePhotoUrl);
    const resolved = assetMod ? Image.resolveAssetSource(assetMod as any) : null;
    if (!resolved?.uri) {
      Alert.alert("Can't repost", "This post has no media to share to your story.");
      return;
    }
    const kind: "image" | "video" = post.mediaUrl && post.mediaKind === "video" ? "video" : "image";
    addStorySegment({ uri: resolved.uri, kind }, `Reposted from ${mention}`);
    setSharePost(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Reposted to your story", `Credited to ${mention}. Live for 24 hours.`);
  }

  // Share a community post into an open chat, auto-crediting the source duo.
  function shareToChat(post: FeedPost, coupleId: string) {
    const mention = `@${post.coupleNames[0]} & ${post.coupleNames[1]}`;
    const snippet = post.content.length > 90 ? post.content.slice(0, 90) + "…" : post.content;
    sendMessage(coupleId, `Shared a post from ${mention}: "${snippet}"`);
    setSharePost(null);
    Haptics.selectionAsync();
    router.push(`/chat/${coupleId}`);
  }

  const header = (
    <>
      {/* ── Compact header ── */}
      <View style={[ss.header, { paddingTop: topPad }]}>
        <View style={ss.headerInner}>
          <View style={ss.wordmark}>
            <Text style={ss.wordmarkText}>DuoDate</Text>
          </View>
          <View style={ss.headerActions}>
            <TouchableOpacity
              style={[ss.headerBtn, { backgroundColor: "#fff", borderColor: "#000000"}]}
              activeOpacity={0.8}
              onPress={() => router.push("/notifications" as any)}
            >
              <Feather name="bell" size={18} color="#000" />
              <View style={ss.notifDot} />
            </TouchableOpacity>
            {isBusinessAccount && (
              <TouchableOpacity
                style={ss.bizHubBtn}
                activeOpacity={0.85}
                onPress={() => router.push("/business-hub" as any)}
              >
                <Feather name="briefcase" size={13} color="#fff" />
                <Text style={ss.bizHubBtnText} numberOfLines={1}>View Business Hub</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* ── Stories ── */}
      <View style={ss.storiesSection}>
        <View style={ss.storiesRow}>
          {/* Your Story — pinned so it stays put while the live stories scroll */}
          <TouchableOpacity
            style={[ss.myStoryContainer, ss.myStoryPinned]}
            activeOpacity={0.8}
            onPress={handleMyStoryPress}
          >
            {hasStory ? (
              <View style={[ss.myStoryRing, { borderWidth: 2, borderColor: "#000000"}]}>
                <View style={ss.myStoryInner}>
                  {profile?.profilePhoto ? (
                    <Image source={{ uri: profile.profilePhoto }} style={ss.myStoryAvatarImg} />
                  ) : (
                    <View style={ss.myStoryAvatar}>
                      <Text style={ss.myStoryInitials}>{myInitials}</Text>
                    </View>
                  )}
                </View>
              </View>
            ) : (
              <View style={ss.myStoryRingEmpty}>
                <View style={ss.myStoryInner}>
                  {profile?.profilePhoto ? (
                    <Image source={{ uri: profile.profilePhoto }} style={ss.myStoryAvatarImg} />
                  ) : (
                    <View style={ss.myStoryAvatar}>
                      <Text style={ss.myStoryInitials}>{myInitials}</Text>
                    </View>
                  )}
                </View>
              </View>
            )}
            <View style={ss.myStoryAddBadge}>
              <Feather name="plus" size={12} color="#fff" />
            </View>
            <Text style={ss.myStoryLabel} numberOfLines={2}>Our Story</Text>
          </TouchableOpacity>

          <ScrollView
            horizontal
            style={ss.storiesScroll}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={ss.storiesContent}
          >
            {couples.filter((c) => !blocked.includes(c.id)).map((couple) => (
              <StoryRing
                key={couple.id}
                couple={couple}
                viewed={viewedStories.has(couple.id)}
                onPress={() => setActiveStory(couple)}
              />
            ))}
          </ScrollView>
        </View>
      </View>

      {/* ── Quick shortcuts ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={ss.shortcutsScroll}
        contentContainerStyle={ss.shortcutsContent}
      >
        {[
          { label: "Recommendations", icon: "star", color: "#B3622E", route: "/recommendations" },
          { label: "Nearby", icon: "map-pin", color: "#E85D9E", route: "/nearby" },
          { label: "Weekly Challenge", icon: "flag", color: "#4C29B3", route: "/challenges" },
          { label: "Duo Connect", icon: "heart", color: "#4C29B3", route: "/duo-connect" },
          { label: "Who's Free", icon: "calendar", color: "#248B3E", route: "/weekend" },
        ].map((sc) => (
          <TouchableOpacity
            key={sc.route}
            style={ss.shortcutChip}
            activeOpacity={0.85}
            onPress={() => router.push(sc.route as any)}
          >
            <View style={[ss.shortcutIcon, { backgroundColor: sc.color }]}>
              <Feather name={sc.icon as any} size={15} color="#fff" />
            </View>
            <Text style={ss.shortcutLabel} numberOfLines={1}>{sc.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ── Composer ── */}
      <View style={ss.composerRow}>
        <TouchableOpacity style={ss.composerPrompt} activeOpacity={0.8} onPress={startCapture}>
          <Feather name="camera" size={16} color="#000" />
          <Text style={ss.composerPromptText}>Share a moment with the community…</Text>
        </TouchableOpacity>
        <TouchableOpacity style={ss.composerIconBtn} activeOpacity={0.8} onPress={startPick}>
          <Feather name="image" size={18} color="#000" />
        </TouchableOpacity>
        <TouchableOpacity
          style={ss.composerIconBtn}
          activeOpacity={0.8}
          onPress={() => router.push("/community" as any)}
        >
          <Feather name="help-circle" size={18} color="#4C29B3" />
        </TouchableOpacity>
      </View>
    </>
  );

  return (
    <View style={[ss.container, { backgroundColor: "#FFFFFF" }]}>
      <FlatList
        data={feedItems}
        keyExtractor={(item) => item.kind + ":" + item.post.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[ss.list, { paddingBottom: insets.bottom + 100 }]}
        ListHeaderComponent={header}
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={onViewableItemsChanged}
        renderItem={({ item, index }) =>
          item.kind === "user" ? (
            <UserPostCard
              post={item.post}
              authorName={myName}
              authorPhoto={profile?.profilePhoto}
              isLiked={likedSet.has(item.post.id)}
              isSaved={savedSet.has(item.post.id)}
              onLike={() => handleLikePost(item.post.id)}
              onSave={() => handleSavePost(item.post.id)}
              onOpenPost={() => openViewer(index)}
              onDelete={() => handleDeletePost(item.post.id)}
              onMentionPress={(id) => router.push(`/couple/${id}` as any)}
              commentCount={postComments[item.post.id]?.length ?? 0}
              onOpenComments={() => setCommentsPost({ id: item.post.id, title: myName })}
            />
          ) : (
            <FeedPostCard
              post={item.post}
              active={viewableKeys.has("feed:" + item.post.id)}
              isLiked={likedSet.has(item.post.id)}
              isSaved={savedSet.has(item.post.id)}
              isMatch={matches.includes(item.post.coupleId)}
              isFollowing={isFollowing(item.post.coupleId)}
              onToggleFollow={() => handleToggleFollow(item.post.coupleId)}
              commentCount={item.post.comments + (postComments[item.post.id]?.length ?? 0)}
              onLike={() => handleLikePost(item.post.id)}
              onSave={() => handleSavePost(item.post.id)}
              onShare={() => handleSharePost(item.post)}
              onProfilePress={() => router.push(`/couple/${item.post.coupleId}` as any)}
              onOpenComments={() =>
                setCommentsPost({
                  id: item.post.id,
                  title: `${item.post.coupleNames[0]} & ${item.post.coupleNames[1]}`,
                })
              }
              onOpenPost={() => openViewer(index)}
            />
          )
        }
        ListEmptyComponent={
          <View style={ss.feedEmpty}>
            <View style={[ss.feedEmptyIcon, { backgroundColor: colors.muted }]}>
              <Feather name="users" size={30} color={colors.primary} />
            </View>
            <Text style={[ss.feedEmptyTitle, { color: colors.foreground }]}>
              Your feed is quiet
            </Text>
            <Text style={[ss.feedEmptySub, { color: colors.mutedForeground }]}>
              Follow couples and share your first moment to fill your feed.
            </Text>
            <TouchableOpacity
              style={[ss.feedEmptyCta, { backgroundColor: colors.primary }]}
              activeOpacity={0.9}
              onPress={() => router.push("/discover" as any)}
            >
              <Feather name="compass" size={16} color="#fff" />
              <Text style={ss.feedEmptyCtaText}>Discover couples</Text>
            </TouchableOpacity>
          </View>
        }
        ListFooterComponent={
          feedItems.length === 0 ? null : (
            <View style={ss.feedFooter}>
              <Image
                source={require("../../assets/images/duodate-logo.jpg")}
                style={ss.feedFooterLogo}
                resizeMode="contain"
              />
            </View>
          )
        }
      />

      <StoryViewer
        couple={activeStory}
        onClose={() => setActiveStory(null)}
        onViewed={(coupleId) => setViewedStories((prev) => new Set([...prev, coupleId]))}
      />

      <MyStoryViewer
        segments={liveStory}
        authorName={myName}
        visible={myStoryOpen}
        onClose={() => setMyStoryOpen(false)}
        onDelete={removeStorySegment}
      />

      <PostComments
        visible={commentsPost !== null}
        onClose={() => setCommentsPost(null)}
        comments={commentsPost ? (postComments[commentsPost.id] ?? []) : []}
        coupleNames={commentsPost ? commentsPost.title : ""}
        onAdd={(text) => { if (commentsPost) addPostComment(commentsPost.id, text); }}
      />

      <PostViewer
        visible={viewerIndex !== null}
        items={feedItems}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
        postLikes={likedSet}
        postSaves={savedSet}
        matches={matches}
        postComments={postComments}
        myName={myName}
        myPhoto={profile?.profilePhoto}
        isFollowing={isFollowing}
        onToggleLike={togglePostLike}
        onToggleSave={togglePostSave}
        onToggleFollow={handleToggleFollow}
        onOpenComments={(id, title) => setCommentsPost({ id, title })}
        onShare={(post) => handleSharePost(post)}
        onProfilePress={(coupleId) => router.push(`/couple/${coupleId}` as any)}
      />

      {/* ── Share sheet ── */}
      <Modal
        visible={sharePost !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSharePost(null)}
      >
        <Pressable style={ss.shareBackdrop} onPress={() => setSharePost(null)}>
          <Pressable style={[ss.shareSheet, { paddingBottom: insets.bottom + 16 }]} onPress={(e) => e.stopPropagation()}>
            <View style={ss.shareHandle} />
            <Text style={ss.shareTitle}>Share post</Text>
            {sharePost && (
              <Text style={ss.shareSub}>
                from {sharePost.coupleNames[0]} & {sharePost.coupleNames[1]}
              </Text>
            )}

            <TouchableOpacity
              style={ss.shareStoryRow}
              activeOpacity={0.8}
              onPress={() => sharePost && repostToStory(sharePost)}
            >
              <View style={ss.shareStoryIcon}>
                <Feather name="plus-circle" size={20} color="#4C29B3" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={ss.shareStoryTitle}>Repost to your Story</Text>
                <Text style={ss.shareStoryDesc}>Auto-credits the original duo · live 24h</Text>
              </View>
              <Feather name="chevron-right" size={18} color="#000" />
            </TouchableOpacity>

            <Text style={ss.shareSectionLabel}>Send to a chat</Text>
            {matches.length === 0 ? (
              <Text style={ss.shareEmpty}>No open chats yet. Match with a duo to share directly.</Text>
            ) : (
              <ScrollView style={{ maxHeight: 260 }} keyboardShouldPersistTaps="handled">
                {matches.map((cid) => {
                  const c = coupleById.get(cid);
                  const label = c ? `${c.names[0]} & ${c.names[1]}` : cid;
                  const initials = c ? (c.names[0][0] + c.names[1][0]).toUpperCase() : "?";
                  return (
                    <TouchableOpacity
                      key={cid}
                      style={ss.shareChatRow}
                      activeOpacity={0.7}
                      onPress={() => sharePost && shareToChat(sharePost, cid)}
                    >
                      {c?.photoUrl ? (
                        <Image source={coupleImage(c.photoUrl)!} style={ss.shareChatAvatar} />
                      ) : (
                        <View style={ss.shareChatAvatarFallback}>
                          <Text style={ss.shareChatInitials}>{initials}</Text>
                        </View>
                      )}
                      <Text style={ss.shareChatName}>{label}</Text>
                      <Feather name="send" size={16} color="#4C29B3" />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── Post composer modal ── */}
      <Modal
        visible={composerOpen}
        transparent
        animationType="slide"
        onRequestClose={cancelPost}
        onShow={() => sheetY.setValue(0)}
      >
        <KeyboardAvoidingView
          style={ss.modalBackdrop}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Animated.View
            style={[
              ss.modalSheet,
              { paddingBottom: insets.bottom + 16, transform: [{ translateY: sheetY }] },
            ]}
          >
            <View {...sheetPan.panHandlers} style={ss.sheetGrabZone}>
              <View style={ss.modalHandle} />
              <View style={ss.modalHeader}>
                <TouchableOpacity onPress={cancelPost} hitSlop={8}>
                  <Text style={ss.modalCancel}>Cancel</Text>
                </TouchableOpacity>
                <Text style={ss.modalTitle}>New Post</Text>
                <View style={{ width: 52 }} />
              </View>
            </View>

            <ScrollView
              ref={composerScrollRef}
              style={ss.composerScroll}
              contentContainerStyle={ss.composerScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
            >
            {draftMedia.length === 1 && (
              <MediaView uri={draftMedia[0].uri} kind={draftMedia[0].kind} style={ss.previewMedia} autoPlay scale contentFit="contain" />
            )}
            {draftMedia.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={ss.previewStrip}
                contentContainerStyle={ss.previewStripContent}
              >
                {draftMedia.map((m, i) => (
                  <View key={m.uri + i} style={ss.previewThumbWrap}>
                    <MediaView uri={m.uri} kind={m.kind} style={ss.previewThumb} contentFit="cover" controls={false} paused />
                    <TouchableOpacity
                      style={ss.previewThumbRemove}
                      onPress={() => removeDraftMediaAt(i)}
                      hitSlop={8}
                      activeOpacity={0.85}
                    >
                      <Feather name="x" size={13} color="#fff" />
                    </TouchableOpacity>
                    {m.kind === "video" && (
                      <View style={ss.previewThumbVideo}>
                        <Feather name="play" size={11} color="#fff" />
                      </View>
                    )}
                  </View>
                ))}
              </ScrollView>
            )}

            {/* ── Swipeable destination selector ── */}
            <View
              style={ss.destSelector}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                setSelWidth(w);
                const idx = DESTINATIONS.findIndex((d) => d.key === destination);
                if (w > 0 && idx > 0) {
                  requestAnimationFrame(() =>
                    destScrollRef.current?.scrollTo({ x: idx * w, animated: false }),
                  );
                }
              }}
            >
              <ScrollView
                ref={destScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => onDestScrollEnd(e.nativeEvent.contentOffset.x)}
                scrollEventThrottle={16}
              >
                {DESTINATIONS.map((d, i) => {
                  const accent = accentAt(i);
                  return (
                  <View key={d.key} style={[ss.destPage, selWidth > 0 && { width: selWidth }]}>
                    <View style={[ss.destIconWrap, { backgroundColor: "#fff", borderColor: "#000000"}]}>
                      <Feather name={d.icon} size={20} color="#000" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={ss.destTitle}>{d.title}</Text>
                      <Text style={ss.destSubtitle}>{d.subtitle}</Text>
                    </View>
                  </View>
                  );
                })}
              </ScrollView>
              <View style={ss.destDots}>
                {DESTINATIONS.map((d, i) => (
                  <TouchableOpacity
                    key={d.key}
                    onPress={() => selectDestination(i)}
                    hitSlop={8}
                    activeOpacity={0.7}
                  >
                    <View style={[ss.destDot, destination === d.key && ss.destDotActive]} />
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={ss.destHint}>Swipe to choose where this goes</Text>
            </View>

            {destination === "recommendation" && (
              <>
                <TextInput
                  style={ss.recFieldInput}
                  placeholder="Place name (e.g. The Ivy House)"
                  placeholderTextColor="#000"
                  value={recVenue}
                  onChangeText={setRecVenue}
                  maxLength={60}
                />
                <TextInput
                  style={ss.recFieldInput}
                  placeholder="Location or area (e.g. Peckham)"
                  placeholderTextColor="#000"
                  value={recLocation}
                  onChangeText={setRecLocation}
                  maxLength={60}
                />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={ss.recCatRow}
                  style={{ flexGrow: 0, marginBottom: 16 }}
                >
                  {RECOMMEND_CATEGORIES.map((c) => {
                    const on = recCategory === c.key;
                    return (
                      <TouchableOpacity
                        key={c.key}
                        style={[ss.recCatChip, on && { backgroundColor: c.color, borderColor: c.color }]}
                        onPress={() => setRecCategory(c.key)}
                        activeOpacity={0.8}
                      >
                        <Feather name={c.icon} size={13} color={on ? "#fff" : "#000"} />
                        <Text style={[ss.recCatChipText, on && { color: "#fff" }]}>{c.key}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            )}

            {(destination === "feed" || destination === "profile" || destination === "story" || destination === "recommendation") && (
              <>
                <TextInput
                  style={ss.captionInput}
                  placeholder={
                    destination === "feed"
                      ? "Write a caption… add #hashtags and use @ to tag a match"
                      : destination === "recommendation"
                      ? "Describe the place — why do you recommend it?"
                      : "Add a caption with a few #hashtags (optional)"
                  }
                  placeholderTextColor="#000"
                  value={draftCaption}
                  onChangeText={setDraftCaption}
                  selection={captionSel}
                  onSelectionChange={(e) => setCaptionSel(e.nativeEvent.selection)}
                  onFocus={() => setTimeout(() => composerScrollRef.current?.scrollToEnd({ animated: true }), 150)}
                  multiline
                  maxLength={400}
                />

                {destination !== "recommendation" && !mentionActive && (
                  <View style={ss.hashtagHint}>
                    <Feather name="hash" size={13} color="#4C29B3" />
                    <Text style={ss.hashtagHintText}>
                      {captionHasHashtag
                        ? "Nice — hashtags help more duos discover your upload."
                        : "Add a few #hashtags so more duos can discover this."}
                    </Text>
                  </View>
                )}

                {mentionActive && (
                  <View style={ss.mentionBox}>
                    {matchedCouples.length === 0 ? (
                      <Text style={ss.mentionEmpty}>
                        Match with couples to tag them here.
                      </Text>
                    ) : mentionResults.length === 0 ? (
                      <Text style={ss.mentionEmpty}>No matches found.</Text>
                    ) : (
                      mentionResults.map((c) => (
                        <TouchableOpacity
                          key={c.id}
                          style={ss.mentionRow}
                          onPress={() => insertMention(c)}
                          activeOpacity={0.7}
                        >
                          <LinearGradient
                            colors={c.gradientColors}
                            style={ss.mentionAvatar}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                          >
                            <Text style={ss.mentionAvatarText}>
                              {(c.names[0][0] + c.names[1][0]).toUpperCase()}
                            </Text>
                          </LinearGradient>
                          <View style={{ flex: 1 }}>
                            <Text style={ss.mentionName}>{coupleName(c)}</Text>
                            <Text style={ss.mentionMeta}>{c.location}</Text>
                          </View>
                          <Feather name="at-sign" size={15} color="#000" />
                        </TouchableOpacity>
                      ))
                    )}
                  </View>
                )}
              </>
            )}

            <View style={ss.modalActionsRow}>
              <TouchableOpacity style={ss.modalActionBtn} onPress={startCapture} activeOpacity={0.8}>
                <Feather name="camera" size={16} color="#000" />
                <Text style={ss.modalActionText}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity style={ss.modalActionBtn} onPress={startPick} activeOpacity={0.8}>
                <Feather name="image" size={16} color="#000" />
                <Text style={ss.modalActionText}>Add photos</Text>
              </TouchableOpacity>
            </View>
            </ScrollView>

            <TouchableOpacity
              style={[ss.publishBtn, !canPublish && { opacity: 0.4 }]}
              onPress={publishPost}
              disabled={!canPublish}
              activeOpacity={0.85}
            >
              <Feather
                name={DESTINATIONS.find((d) => d.key === destination)!.icon}
                size={17}
                color="#fff"
              />
              <Text style={ss.publishBtnText}>
                {DESTINATIONS.find((d) => d.key === destination)!.cta}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Render a caption, highlighting "@Name" tokens for tagged couples and "#hashtag" tokens.
function renderCaptionWithMentions(
  caption: string,
  mentions: PostMention[] | undefined,
  onMentionPress: (id: string) => void,
): React.ReactNode {
  // Longest names first so overlapping names match the most specific token.
  const ordered = [...(mentions ?? [])].sort((a, b) => b.name.length - a.name.length);
  const mentionTokens = ordered.map((m) => escapeRegExp("@" + m.name));
  // Split on tagged mentions AND hashtags so both can be styled inline.
  const re = new RegExp(`(${[...mentionTokens, "#[^\\s#]+"].join("|")})`, "g");
  const parts = caption.split(re).filter((p) => p !== "");
  return parts.map((part, i) => {
    const hit = ordered.find((m) => "@" + m.name === part);
    if (hit) {
      return (
        <Text key={i} style={ss.mentionTag} onPress={() => onMentionPress(hit.id)}>
          {part}
        </Text>
      );
    }
    if (/^#[^\s#]+$/.test(part)) {
      return (
        <Text key={i} style={ss.hashtagTag}>
          {part}
        </Text>
      );
    }
    return <Text key={i}>{part}</Text>;
  });
}

function UserPostCard({
  post,
  authorName,
  isLiked,
  isSaved,
  onLike,
  onSave,
  onOpenPost,
  onDelete,
  onMentionPress,
  commentCount,
  onOpenComments,
  authorPhoto,
}: {
  post: UserPost;
  authorName: string;
  authorPhoto?: string;
  isLiked: boolean;
  isSaved: boolean;
  onLike: () => void;
  onSave: () => void;
  onOpenPost: () => void;
  onDelete: () => void;
  onMentionPress: (id: string) => void;
  commentCount: number;
  onOpenComments: () => void;
}) {
  const parts = authorName.split("&").map((p) => p.trim()).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? "Y") + (parts[1]?.[0] ?? "")).toUpperCase();

  return (
    <View style={ss.postCard}>
      <View style={ss.postHeader}>
        {authorPhoto ? (
          <Image source={{ uri: authorPhoto }} style={ss.postAvatarImg} />
        ) : (
          <LinearGradient
            colors={["#4C29B3", "#34659E"]}
            style={ss.postAvatarGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={ss.postAvatarText}>{initials}</Text>
          </LinearGradient>
        )}
        <View style={{ flex: 1 }}>
          <Text style={ss.postNames}>{authorName}</Text>
          <View style={ss.postMetaRow}>
            <View style={[ss.postTag, { backgroundColor: "#248B3E22" }]}>
              <Text style={[ss.postTagText, { color: "#000000" }]}>Your Post</Text>
            </View>
            <Text style={ss.postTime}>{timeAgo(post.timestamp)}</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={onDelete}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={ss.postDeleteBtn}
          activeOpacity={0.7}
        >
          <Feather name="trash-2" size={17} color="#000" />
        </TouchableOpacity>
      </View>

      {!!post.caption && (
        <Text style={ss.postContent}>
          {renderCaptionWithMentions(post.caption, post.mentions, onMentionPress)}
        </Text>
      )}

      <MediaCarousel
        items={post.mediaItems?.length ? post.mediaItems : [post.media]}
        style={ss.userPostMedia}
        singleScale
        onPressItem={() => onOpenPost()}
      />

      <View style={ss.postActions}>
        <TouchableOpacity style={ss.actionBtn} onPress={onLike} activeOpacity={0.7}>
          <Feather name="heart" size={17} color={isLiked ? "#B32922" : "#000"} />
          <Text style={[ss.actionCount, isLiked && { color: "#B32922" }]}>{isLiked ? 1 : 0}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={ss.actionBtn} onPress={onOpenComments} activeOpacity={0.7}>
          <Feather name="message-circle" size={17} color="#000" />
          <Text style={ss.actionCount}>{commentCount}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[ss.actionBtn, ss.actionBtnRight]} onPress={onSave} activeOpacity={0.7}>
          <Feather name="bookmark" size={17} color={isSaved ? "#B3622E" : "#000"} />
          <Text style={[ss.actionCount, isSaved && { color: "#000000" }]}>{isSaved ? 1 : 0}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function FeedVideoTile({ source, style, active }: { source: number; style: any; active: boolean }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);
  return (
    <View style={[style, ss.feedVideoWrap]}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />
    </View>
  );
}

function FeedPostCard({
  post,
  active,
  isLiked,
  isSaved,
  isMatch,
  isFollowing,
  onToggleFollow,
  commentCount,
  onLike,
  onSave,
  onShare,
  onProfilePress,
  onOpenComments,
  onOpenPost,
}: {
  post: FeedPost;
  active: boolean;
  isLiked: boolean;
  isSaved: boolean;
  isMatch: boolean;
  isFollowing: boolean;
  onToggleFollow: () => void;
  commentCount: number;
  onLike: () => void;
  onSave: () => void;
  onShare: () => void;
  onProfilePress: () => void;
  onOpenComments: () => void;
  onOpenPost: () => void;
}) {
  const initials = post.coupleNames[0][0].toUpperCase() + post.coupleNames[1][0].toUpperCase();
  const tagColor = TAG_COLORS[post.type] ?? "#4C29B3";

  return (
    <View style={ss.postCard}>
      {/* Header */}
      <TouchableOpacity style={ss.postHeader} onPress={onProfilePress} activeOpacity={0.8}>
        {post.couplePhotoUrl ? (
          <Image source={coupleImage(post.couplePhotoUrl)!} style={ss.postAvatarPhoto} />
        ) : (
          <LinearGradient
            colors={post.gradientColors as [string, string]}
            style={ss.postAvatarGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={ss.postAvatarText}>{initials}</Text>
          </LinearGradient>
        )}
        <View style={{ flex: 1 }}>
          <Text style={ss.postNames} numberOfLines={1}>
            {post.coupleNames[0]} & {post.coupleNames[1]}
          </Text>
          <View style={ss.postMetaRow}>
            <View style={[ss.postTag, { backgroundColor: tagColor + "22" }]}>
              <Text style={[ss.postTagText, { color: tagColor }]} numberOfLines={1}>{post.tag}</Text>
            </View>
            <Text style={ss.postTime} numberOfLines={1}>{post.timeAgo}</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={onToggleFollow}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.8}
          style={[ss.followChip, isFollowing && ss.followChipActive]}
        >
          <Feather
            name={isFollowing ? "check" : "user-plus"}
            size={13}
            color={isFollowing ? "#4C29B3" : "#FFFFFF"}
          />
          <Text style={[ss.followChipText, isFollowing && ss.followChipTextActive]}>
            {isFollowing ? "Following" : "Follow"}
          </Text>
        </TouchableOpacity>
        <Text style={ss.postEmoji}>{post.emoji}</Text>
      </TouchableOpacity>

      {/* Caption */}
      <Text style={ss.postContent}>{post.content}</Text>

      {/* Media (image or video) */}
      {post.mediaUrl && (
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={onOpenPost}
        >
          {post.mediaKind === "video" ? (
            <FeedVideoTile source={mediaVideo(post.mediaUrl)!} style={ss.postMedia} active={active} />
          ) : (
            <Image source={mediaImage(post.mediaUrl)!} style={ss.postMedia} resizeMode="cover" />
          )}
          {/* Venue overlay */}
          {post.venue && (
            <View style={ss.mediaVenueOverlay}>
              <Feather name="map-pin" size={11} color="#fff" />
              <Text style={ss.mediaVenueText} numberOfLines={1}>{post.venue}</Text>
            </View>
          )}
        </TouchableOpacity>
      )}

      {/* Venue chip (fallback when no media) */}
      {post.venue && !post.mediaUrl && (
        <View style={ss.venueRow}>
          <Feather name="map-pin" size={11} color="#000" />
          <Text style={ss.venueText}>{post.venue}</Text>
        </View>
      )}

      {/* Actions */}
      <View style={ss.postActions}>
        <TouchableOpacity style={ss.actionBtn} onPress={onLike} activeOpacity={0.7}>
          <Feather name="heart" size={17} color={isLiked ? "#B32922" : "#000"} />
          <Text style={[ss.actionCount, isLiked && { color: "#B32922" }]}>
            {post.likes + (isLiked ? 1 : 0)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={ss.actionBtn} onPress={onOpenComments} activeOpacity={0.7}>
          <Feather name="message-circle" size={17} color="#000" />
          <Text style={ss.actionCount}>{commentCount}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={ss.actionBtn} onPress={onShare} activeOpacity={0.7}>
          <Feather name="share-2" size={17} color="#000" />
          <Text style={ss.actionCount}>Share</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[ss.actionBtn, ss.actionBtnRight]} onPress={onSave} activeOpacity={0.7}>
          <Feather name="bookmark" size={17} color={isSaved ? "#B3622E" : "#000"} />
          <Text style={[ss.actionCount, isSaved && { color: "#000000" }]}>
            {post.saved + (isSaved ? 1 : 0)}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const ss = StyleSheet.create({
  container: { flex: 1 },
  list: { gap: 0 },

  // Header
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
  },
  headerInner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 8,
  },
  wordmark: { flexDirection: "row", alignItems: "center", gap: 6 },
  wordmarkGrad: { borderRadius: 4, paddingHorizontal: 2, paddingVertical: 1 },
  wordmarkText: { fontSize: 22, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.5 },
  wordmarkSpark: { display: "none" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "#fff",
    borderWidth: 1, borderColor: "#000000",
    alignItems: "center", justifyContent: "center",
    position: "relative",
  },
  notifDot: {
    position: "absolute", top: 8, right: 8,
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: "#B3622E",
    borderWidth: 1, borderColor: "#000000",
  },
  bizHubBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    height: 38, paddingHorizontal: 13, borderRadius: 19,
    backgroundColor: "#1D4ED8",
  },
  bizHubBtnText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },

  // Stories
  storiesSection: { paddingVertical: 12, backgroundColor: "#FFFFFF" },
  storiesRow: { flexDirection: "row", alignItems: "center" },
  storiesScroll: { flex: 1 },
  storiesContent: {
    paddingLeft: 4, paddingRight: 20, paddingBottom: 4, gap: 12,
    flexDirection: "row", alignItems: "center",
  },

  // Your Story ring
  myStoryContainer: { alignItems: "center", gap: 6, width: 80 },
  myStoryPinned: {
    paddingLeft: 20, paddingRight: 12, paddingBottom: 4,
    zIndex: 2,
  },
  myStoryRing: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center",
  },
  myStoryRingEmpty: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "#000000",
    borderStyle: "dashed",
  },
  myStoryInner: {
    width: 68, height: 68, borderRadius: 34,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", overflow: "hidden",
  },
  myStoryAvatar: {
    width: 64, height: 64, borderRadius: 32,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#fff",
  },
  myStoryInitials: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#000000" },
  myStoryAvatarImg: { width: 64, height: 64, borderRadius: 32 },
  myStoryAddBadge: {
    position: "absolute", bottom: 22, right: 6,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: "#9D3056",
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#000000",
  },
  myStoryLabel: {
    fontSize: 11, lineHeight: 14, fontFamily: "Inter_500Medium",
    color: "#000000", textAlign: "center", maxWidth: 76,
  },

  // Following rail
  followingSection: { paddingBottom: 12, paddingTop: 6, backgroundColor: "#FFFFFF" },
  followingHeader: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 20, marginBottom: 12,
  },
  followingTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.2 },
  followingCount: {
    fontSize: 12, fontFamily: "Inter_500Medium", color: "#000000",
    backgroundColor: "#fff",
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: "hidden",
    borderWidth: 1, borderColor: "#000000",
  },
  followingContent: { paddingHorizontal: 20, gap: 16, flexDirection: "row" },
  followingItem: { alignItems: "center", gap: 6, width: 64 },
  followingAvatar: {
    width: 56, height: 56, borderRadius: 28,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "#000000",
    backgroundColor: "#fff",
  },
  followingInitials: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000000" },
  followingName: {
    fontSize: 12, fontFamily: "Inter_400Regular", color: "#000000",
    textAlign: "center", maxWidth: 64,
  },

  // Follow chip (post header)
  followChip: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#4C29B3", borderRadius: 10,
    paddingHorizontal: 9, paddingVertical: 5,
    borderWidth: 1, borderColor: "#000000",
  },
  followChipActive: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1, borderColor: "#000000",
    paddingHorizontal: 9, paddingVertical: 5,
  },
  followChipText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  followChipTextActive: { color: "#000000" },

  // Composer strip
  shortcutsScroll: { marginTop: 6 },
  shortcutsContent: { paddingHorizontal: 20, gap: 10, paddingVertical: 2 },
  shortcutChip: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#fff", borderRadius: 20,
    paddingLeft: 6, paddingRight: 14, paddingVertical: 6,
    borderWidth: 1, borderColor: "#000000",
  },
  shortcutIcon: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  shortcutLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#000" },
  composerRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    marginHorizontal: 20, marginTop: 8, marginBottom: 16,
  },
  composerPrompt: {
    flex: 1, flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#fff", borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    borderWidth: 1, borderColor: "#000000",
  },
  composerPromptText: { fontSize: 14, fontFamily: "Inter_400Regular", color: "#000000" },
  composerIconBtn: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "#000000",
  },

  // Composer modal
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#FFFFFF", borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 20, paddingTop: 12, maxHeight: "92%",
  },
  composerScroll: { flexGrow: 0, flexShrink: 1 },
  composerScrollContent: { paddingBottom: 4 },
  modalHandle: {
    alignSelf: "center", width: 40, height: 4, borderRadius: 2,
    backgroundColor: "rgba(76,41,179,0.28)", marginBottom: 16,
  },
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.3 },
  modalCancel: { fontSize: 15, fontFamily: "Inter_500Medium", color: "#000000" },
  modalShare: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#000000" },
  previewMedia: { width: "100%", aspectRatio: 3 / 4, borderRadius: 16, marginBottom: 16 },
  previewStrip: { marginBottom: 16 },
  previewStripContent: { gap: 10, paddingRight: 4 },
  previewThumbWrap: { position: "relative", width: 104, height: 130 },
  previewThumb: { width: 104, height: 130, borderRadius: 12, aspectRatio: undefined },
  previewThumbRemove: { position: "absolute", top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center" },
  previewThumbVideo: { position: "absolute", bottom: 6, left: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  captionInput: {
    backgroundColor: "#fff", borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14, minHeight: 80,
    fontSize: 15, fontFamily: "Inter_400Regular", color: "#000000",
    borderWidth: 1, borderColor: "#000000",
    textAlignVertical: "top", marginBottom: 16,
  },
  recFieldInput: {
    backgroundColor: "#fff", borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, fontFamily: "Inter_400Regular", color: "#000000",
    borderWidth: 1, borderColor: "#000000", marginBottom: 12,
  },
  recCatRow: { gap: 8, paddingRight: 4 },
  recCatChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
    backgroundColor: "#fff", borderWidth: 1, borderColor: "#000000",
  },
  recCatChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000" },
  mentionBox: {
    marginTop: -8, marginBottom: 16,
    backgroundColor: "#FFFFFF", borderRadius: 14,
    borderWidth: 1, borderColor: "#000000",
    overflow: "hidden",
  },
  mentionEmpty: {
    fontSize: 14, fontFamily: "Inter_400Regular",
    color: "#000000", padding: 16,
  },
  mentionRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: "#000000",
  },
  mentionAvatar: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#fff",
  },
  mentionAvatarText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#000000" },
  mentionName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#000000" },
  mentionMeta: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#000000", marginTop: 2 },
  mentionTag: { color: "#000000", fontFamily: "Inter_600SemiBold" },
  hashtagTag: { color: "#4C29B3", fontFamily: "Inter_600SemiBold" },
  hashtagHint: {
    flexDirection: "row", alignItems: "center", gap: 7,
    marginTop: -8, marginBottom: 16, paddingHorizontal: 4,
  },
  hashtagHintText: {
    flex: 1, fontSize: 12.5, fontFamily: "Inter_500Medium", color: "#4C29B3", lineHeight: 17,
  },
  modalActionsRow: { flexDirection: "row", gap: 12 },
  modalActionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "#FFFFFF", borderRadius: 14, paddingVertical: 14,
    borderWidth: 1, borderColor: "#000000",
  },
  modalActionText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#000000" },

  sheetGrabZone: { paddingTop: 4 },

  // Destination selector
  destSelector: {
    backgroundColor: "#fff", borderRadius: 16,
    borderWidth: 1, borderColor: "#000000",
    paddingVertical: 16, marginBottom: 16, overflow: "hidden",
  },
  destPage: {
    flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20,
  },
  destIconWrap: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFFFFF",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "#000000",
  },
  destTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.2 },
  destSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#000000", marginTop: 2 },
  destDots: { flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 16 },
  destDot: {
    width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(76,41,179,0.28)",
  },
  destDotActive: { width: 20, backgroundColor: "#15101F" },
  destHint: {
    fontSize: 12, fontFamily: "Inter_500Medium", color: "#000000",
    textAlign: "center", marginTop: 12,
  },
  publishBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "#4C29B3", borderRadius: 14, paddingVertical: 14, marginTop: 16,
  },
  publishBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },

  // User post media
  userPostMedia: { width: "100%", aspectRatio: 3 / 4, borderRadius: 0, marginBottom: 0 },

  // Post card
  postCard: {
    marginHorizontal: 20, marginBottom: 16,
    backgroundColor: "#FFFFFF", borderRadius: 20,
    borderWidth: 1, borderColor: "#000000",
    shadowColor: "#4C29B3", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 12, elevation: 2,
    overflow: "hidden",
  },
  postHeader: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 16, paddingBottom: 12,
  },
  postAvatarPhoto: {
    width: 48, height: 48, borderRadius: 24, flexShrink: 0,
    borderWidth: 1, borderColor: "#000000",
  },
  postAvatarGrad: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: "center", justifyContent: "center", flexShrink: 0,
    backgroundColor: "#fff",
  },
  postAvatarText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000000" },
  postAvatarImg: { width: 48, height: 48, borderRadius: 24, flexShrink: 0 },
  postNames: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#000000", letterSpacing: -0.2 },
  postMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 },
  postTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1, borderColor: "#000000", flexShrink: 1 },
  postTagText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  postTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: "#000000", flexShrink: 0 },
  postEmoji: { fontSize: 16, color: "#000000" }, // Swapped emoji uses in logic
  postDeleteBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#fff",
    borderWidth: 1, borderColor: "#000000",
  },
  postContent: {
    fontSize: 15, fontFamily: "Inter_400Regular",
    color: "#000000", lineHeight: 22,
    paddingHorizontal: 16, paddingBottom: 16,
  },

  // Media
  postMedia: {
    width: "100%",
    aspectRatio: 3 / 4,
  },
  feedVideoWrap: { overflow: "hidden", backgroundColor: "#fff" },
  mediaVenueOverlay: {
    position: "absolute",
    bottom: 12, left: 16,
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: "#000000",
  },
  mediaVenueText: {
    fontSize: 13, fontFamily: "Inter_500Medium", color: "#fff",
    maxWidth: 220,
  },

  // Venue chip (no-media fallback)
  venueRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#fff", borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: "#000000",
    marginHorizontal: 16, marginBottom: 12,
  },
  venueText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000000" },

  // Actions
  postActions: {
    flexDirection: "row", alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#000000",
    paddingVertical: 14, paddingHorizontal: 16, gap: 0,
  },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginRight: 20 },
  actionBtnRight: { marginRight: 0, marginLeft: "auto" },
  actionCount: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000000" },

  // Share sheet
  shareBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  shareSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    borderWidth: 1, borderColor: "#000000",
    paddingTop: 10, paddingHorizontal: 20,
  },
  shareHandle: {
    alignSelf: "center", width: 40, height: 4, borderRadius: 2,
    backgroundColor: "#000000", opacity: 0.15, marginBottom: 14,
  },
  shareTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#000000" },
  shareSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#000000", opacity: 0.5, marginTop: 2 },
  shareStoryRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderColor: "#000000", borderRadius: 14,
    padding: 14, marginTop: 16,
  },
  shareStoryIcon: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(76,41,179,0.08)",
  },
  shareStoryTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#000000" },
  shareStoryDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#000000", opacity: 0.5, marginTop: 2 },
  shareSectionLabel: {
    fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#000000", opacity: 0.5,
    textTransform: "uppercase", letterSpacing: 0.5, marginTop: 22, marginBottom: 6,
  },
  shareEmpty: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#000000", opacity: 0.5, paddingVertical: 12 },
  shareChatRow: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.08)",
  },
  shareChatAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: "#000000" },
  shareChatAvatarFallback: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "#000000", backgroundColor: "rgba(76,41,179,0.08)",
  },
  shareChatInitials: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },
  shareChatName: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium", color: "#000000" },

  feedFooter: { alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  feedFooterLogo: { width: 64, height: 64 },

  feedEmpty: { alignItems: "center", justifyContent: "center", paddingHorizontal: 40, paddingTop: 56, paddingBottom: 40 },
  feedEmptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  feedEmptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  feedEmptySub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 22,
  },
  feedEmptyCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  feedEmptyCtaText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
