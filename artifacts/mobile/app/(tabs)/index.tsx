import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Image,
  KeyboardAvoidingView,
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
import MediaView from "@/components/MediaView";
import MediaLightbox, { type LightboxMedia } from "@/components/MediaLightbox";
import StoryRing from "@/components/StoryRing";
import StoryViewer from "@/components/StoryViewer";
import MyStoryViewer from "@/components/MyStoryViewer";
import PostComments from "@/components/PostComments";
import { useApp, STORY_TTL_MS, type UserPost, type PostMention } from "@/context/AppContext";
import { MOCK_COUPLES, type Couple } from "@/data/mockData";
import { FEED_POSTS, type FeedPost } from "@/data/feedData";
import { coupleImage, mediaImage, mediaVideo } from "@/data/imageAssets";
import { useColors } from "@/hooks/useColors";
import { captureMedia, pickMedia, type PickedMedia } from "@/utils/media";
import { confirmDialog } from "@/utils/dialog";

type FeedItem =
  | { kind: "user"; post: UserPost }
  | { kind: "feed"; post: FeedPost };

type PostDestination = "story" | "feed" | "profile";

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
];

const TAG_COLORS: Record<string, string> = {
  experience:   "#6C3BFF",
  venue_review: "#4A90E2",
  date_night:   "#FF8C42",
  travel:       "#34C759",
  networking:   "#FF3B30",
};

export default function FeedScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { matches, userPosts, addUserPost, removeUserPost, addPhoto, profile, myStory, addStorySegment, removeStorySegment, postComments, addPostComment, isPremium, remaining, promptUpgrade, following, isFollowing, followCouple, unfollowCouple, blocked } = useApp();

  const [viewedStories, setViewedStories] = useState<Set<string>>(new Set());
  const [activeStory, setActiveStory] = useState<Couple | null>(null);
  const [myStoryOpen, setMyStoryOpen] = useState(false);
  const [commentsPost, setCommentsPost] = useState<{ id: string; title: string } | null>(null);
  const [postLikes, setPostLikes] = useState<Set<string>>(new Set());
  const [postSaves, setPostSaves] = useState<Set<string>>(new Set());

  const [composerOpen, setComposerOpen] = useState(false);
  const [draftMedia, setDraftMedia] = useState<PickedMedia | null>(null);
  const [draftCaption, setDraftCaption] = useState("");
  const [draftMentions, setDraftMentions] = useState<PostMention[]>([]);
  const [captionSel, setCaptionSel] = useState({ start: 0, end: 0 });
  const [destination, setDestination] = useState<PostDestination>("feed");
  const [selWidth, setSelWidth] = useState(0);
  const destScrollRef = useRef<ScrollView>(null);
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

  const [lightbox, setLightbox] = useState<LightboxMedia | null>(null);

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

  // Couples the user has matched with — taggable via @ in a caption.
  const matchedCouples = MOCK_COUPLES.filter((c) => matches.includes(c.id));
  const coupleName = (c: Couple) => `${c.names[0]} & ${c.names[1]}`;

  // Detect an active "@…" token immediately before the caret.
  const beforeCaret = draftCaption.slice(0, captionSel.start);
  const mentionMatch = beforeCaret.match(/(?:^|\s)@([^\s@]*)$/);
  const mentionActive = destination === "feed" && mentionMatch !== null;
  const mentionQuery = mentionMatch ? mentionMatch[1].toLowerCase() : "";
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

  // Couples the user follows (resolved + filtered) for the "Following" rail.
  const followedCouples = MOCK_COUPLES.filter(
    (c) => following.includes(c.id) && !blocked.includes(c.id),
  );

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
    if (media) {
      setDraftMedia(media);
      setDraftCaption("");
      setDraftMentions([]);
      setCaptionSel({ start: 0, end: 0 });
      setDestination("feed");
      setComposerOpen(true);
    }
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
    const media = await pickMedia();
    if (media) {
      setDraftMedia(media);
      setDraftCaption("");
      setDraftMentions([]);
      setCaptionSel({ start: 0, end: 0 });
      setDestination("feed");
      setComposerOpen(true);
    }
  }

  function publishPost() {
    if (!draftMedia) return;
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
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const media = { uri: draftMedia.uri, kind: draftMedia.kind };
    if (destination === "story") {
      addStorySegment(media);
    } else if (destination === "profile") {
      addPhoto(draftMedia.uri, draftCaption.trim() || undefined);
    } else {
      const caption = draftCaption.trim();
      // Only keep mentions whose "@Name" token is still present (boundary-aware).
      const mentions = draftMentions.filter((m) =>
        new RegExp(`(?:^|\\s)${escapeRegExp("@" + m.name)}(?=$|\\s)`).test(caption),
      );
      addUserPost({ caption, media, mentions });
    }
    setComposerOpen(false);
    setDraftMedia(null);
    setDraftCaption("");
    setDraftMentions([]);
    setCaptionSel({ start: 0, end: 0 });
  }

  function cancelPost() {
    setComposerOpen(false);
    setDraftMedia(null);
    setDraftCaption("");
    setDraftMentions([]);
    setCaptionSel({ start: 0, end: 0 });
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

  function togglePostLike(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPostLikes((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  function togglePostSave(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPostSaves((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  function handleMessage(coupleId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (matches.includes(coupleId)) {
      router.push(`/chat/${coupleId}`);
    } else {
      router.push(`/couple/${coupleId}`);
    }
  }

  const header = (
    <>
      {/* ── Compact header ── */}
      <LinearGradient
        colors={["#F1EAFF", "#F6F0FF", "#FFFFFF"]}
        style={[ss.header, { paddingTop: topPad }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      >
        <View style={ss.headerInner}>
          <View style={ss.wordmark}>
            <LinearGradient
              colors={["#6C3BFF", "#4A90E2"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={ss.wordmarkGrad}
            >
              <Text style={ss.wordmarkText}>DuoDate</Text>
            </LinearGradient>
            <Text style={ss.wordmarkSpark}>✦</Text>
          </View>
          <View style={ss.headerActions}>
            <TouchableOpacity
              style={ss.headerBtn}
              activeOpacity={0.8}
              onPress={() => router.push("/notifications" as any)}
            >
              <Feather name="bell" size={18} color="rgba(0,0,0,0.7)" />
              <View style={ss.notifDot} />
            </TouchableOpacity>
            <TouchableOpacity
              style={ss.headerBtn}
              activeOpacity={0.8}
              onPress={() => router.push("/(tabs)/messages" as any)}
            >
              <Feather name="send" size={18} color="rgba(0,0,0,0.7)" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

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
              <LinearGradient
                colors={["#6C3BFF", "#FF8C42", "#4A90E2"]}
                style={ss.myStoryRing}
                start={{ x: 0, y: 1 }}
                end={{ x: 1, y: 0 }}
              >
                <View style={ss.myStoryInner}>
                  <LinearGradient
                    colors={["#6C3BFF", "#4A90E2"]}
                    style={ss.myStoryAvatar}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={ss.myStoryInitials}>{myInitials}</Text>
                  </LinearGradient>
                </View>
              </LinearGradient>
            ) : (
              <View style={ss.myStoryRingEmpty}>
                <View style={ss.myStoryInner}>
                  <LinearGradient
                    colors={["#6C3BFF", "#4A90E2"]}
                    style={ss.myStoryAvatar}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={ss.myStoryInitials}>{myInitials}</Text>
                  </LinearGradient>
                </View>
              </View>
            )}
            <View style={ss.myStoryAddBadge}>
              <Feather name="plus" size={12} color="#fff" />
            </View>
            <Text style={ss.myStoryLabel} numberOfLines={1}>Your Story</Text>
          </TouchableOpacity>

          <ScrollView
            horizontal
            style={ss.storiesScroll}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={ss.storiesContent}
          >
            {MOCK_COUPLES.filter((c) => !blocked.includes(c.id)).map((couple) => (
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

      {/* ── Following rail ── */}
      {followedCouples.length > 0 && (
        <View style={ss.followingSection}>
          <View style={ss.followingHeader}>
            <Text style={ss.followingTitle}>Following</Text>
            <Text style={ss.followingCount}>{followedCouples.length}</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={ss.followingContent}
          >
            {followedCouples.map((couple) => {
              const initials = (couple.names[0][0] + couple.names[1][0]).toUpperCase();
              return (
                <TouchableOpacity
                  key={couple.id}
                  style={ss.followingItem}
                  activeOpacity={0.8}
                  onPress={() => router.push(`/couple/${couple.id}` as any)}
                >
                  {couple.photoUrl && coupleImage(couple.photoUrl) ? (
                    <Image source={coupleImage(couple.photoUrl)!} style={ss.followingAvatar} />
                  ) : (
                    <LinearGradient
                      colors={couple.gradientColors as [string, string]}
                      style={ss.followingAvatar}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Text style={ss.followingInitials}>{initials}</Text>
                    </LinearGradient>
                  )}
                  <Text style={ss.followingName} numberOfLines={1}>
                    {couple.names[0]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* ── Composer ── */}
      <View style={ss.composerRow}>
        <TouchableOpacity style={ss.composerPrompt} activeOpacity={0.8} onPress={startCapture}>
          <Feather name="camera" size={16} color="#9B7BFF" />
          <Text style={ss.composerPromptText}>Share a moment with the community…</Text>
        </TouchableOpacity>
        <TouchableOpacity style={ss.composerIconBtn} activeOpacity={0.8} onPress={startPick}>
          <Feather name="image" size={18} color="#9B7BFF" />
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
        renderItem={({ item }) =>
          item.kind === "user" ? (
            <UserPostCard
              post={item.post}
              authorName={myName}
              isLiked={postLikes.has(item.post.id)}
              isSaved={postSaves.has(item.post.id)}
              onLike={() => togglePostLike(item.post.id)}
              onSave={() => togglePostSave(item.post.id)}
              onOpenMedia={setLightbox}
              onDelete={() => handleDeletePost(item.post.id)}
              onMentionPress={(id) => router.push(`/couple/${id}` as any)}
              commentCount={postComments[item.post.id]?.length ?? 0}
              onOpenComments={() => setCommentsPost({ id: item.post.id, title: myName })}
            />
          ) : (
            <FeedPostCard
              post={item.post}
              active={viewableKeys.has("feed:" + item.post.id)}
              isLiked={postLikes.has(item.post.id)}
              isSaved={postSaves.has(item.post.id)}
              isMatch={matches.includes(item.post.coupleId)}
              isFollowing={isFollowing(item.post.coupleId)}
              onToggleFollow={() => handleToggleFollow(item.post.coupleId)}
              commentCount={item.post.comments + (postComments[item.post.id]?.length ?? 0)}
              onLike={() => togglePostLike(item.post.id)}
              onSave={() => togglePostSave(item.post.id)}
              onMessage={() => handleMessage(item.post.coupleId)}
              onProfilePress={() => router.push(`/couple/${item.post.coupleId}` as any)}
              onOpenComments={() =>
                setCommentsPost({
                  id: item.post.id,
                  title: `${item.post.coupleNames[0]} & ${item.post.coupleNames[1]}`,
                })
              }
              onOpenMedia={setLightbox}
            />
          )
        }
        ListFooterComponent={
          <View style={ss.feedFooter}>
            <Text style={ss.feedFooterText}>✦ You're all caught up! Check back tomorrow.</Text>
          </View>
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

      <MediaLightbox media={lightbox} onClose={() => setLightbox(null)} />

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
              style={ss.composerScroll}
              contentContainerStyle={ss.composerScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
            >
            {draftMedia && (
              <MediaView uri={draftMedia.uri} kind={draftMedia.kind} style={ss.previewMedia} autoPlay />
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
                {DESTINATIONS.map((d) => (
                  <View key={d.key} style={[ss.destPage, selWidth > 0 && { width: selWidth }]}>
                    <View style={ss.destIconWrap}>
                      <Feather name={d.icon} size={20} color="#6C3BFF" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={ss.destTitle}>{d.title}</Text>
                      <Text style={ss.destSubtitle}>{d.subtitle}</Text>
                    </View>
                  </View>
                ))}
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

            {(destination === "feed" || destination === "profile") && (
              <>
                <TextInput
                  style={ss.captionInput}
                  placeholder={
                    destination === "feed"
                      ? "Write a caption… use @ to tag a match"
                      : "Add a caption to this upload (optional)"
                  }
                  placeholderTextColor="rgba(0,0,0,0.35)"
                  value={draftCaption}
                  onChangeText={setDraftCaption}
                  selection={captionSel}
                  onSelectionChange={(e) => setCaptionSel(e.nativeEvent.selection)}
                  multiline
                  maxLength={400}
                />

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
                          <Feather name="at-sign" size={15} color="#9B7BFF" />
                        </TouchableOpacity>
                      ))
                    )}
                  </View>
                )}
              </>
            )}

            <View style={ss.modalActionsRow}>
              <TouchableOpacity style={ss.modalActionBtn} onPress={startCapture} activeOpacity={0.8}>
                <Feather name="camera" size={16} color="#9B7BFF" />
                <Text style={ss.modalActionText}>Retake</Text>
              </TouchableOpacity>
              <TouchableOpacity style={ss.modalActionBtn} onPress={startPick} activeOpacity={0.8}>
                <Feather name="image" size={16} color="#9B7BFF" />
                <Text style={ss.modalActionText}>Library</Text>
              </TouchableOpacity>
            </View>
            </ScrollView>

            <TouchableOpacity
              style={[ss.publishBtn, !draftMedia && { opacity: 0.4 }]}
              onPress={publishPost}
              disabled={!draftMedia}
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

// Render a caption, highlighting "@Name" tokens for any tagged matched couple.
function renderCaptionWithMentions(
  caption: string,
  mentions: PostMention[] | undefined,
  onMentionPress: (id: string) => void,
): React.ReactNode {
  if (!mentions || mentions.length === 0) return caption;
  // Longest names first so overlapping names match the most specific token.
  const ordered = [...mentions].sort((a, b) => b.name.length - a.name.length);
  const tokens = ordered.map((m) => escapeRegExp("@" + m.name));
  const re = new RegExp(`(${tokens.join("|")})`, "g");
  const parts = caption.split(re);
  return parts.map((part, i) => {
    const hit = ordered.find((m) => "@" + m.name === part);
    if (hit) {
      return (
        <Text key={i} style={ss.mentionTag} onPress={() => onMentionPress(hit.id)}>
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
  onOpenMedia,
  onDelete,
  onMentionPress,
  commentCount,
  onOpenComments,
}: {
  post: UserPost;
  authorName: string;
  isLiked: boolean;
  isSaved: boolean;
  onLike: () => void;
  onSave: () => void;
  onOpenMedia: (m: LightboxMedia) => void;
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
        <LinearGradient
          colors={["#6C3BFF", "#4A90E2"]}
          style={ss.postAvatarGrad}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={ss.postAvatarText}>{initials}</Text>
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={ss.postNames}>{authorName}</Text>
          <View style={ss.postMetaRow}>
            <View style={[ss.postTag, { backgroundColor: "#34C75922" }]}>
              <Text style={[ss.postTagText, { color: "#34C759" }]}>Your Post</Text>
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
          <Feather name="trash-2" size={17} color="rgba(0,0,0,0.35)" />
        </TouchableOpacity>
      </View>

      {!!post.caption && (
        <Text style={ss.postContent}>
          {renderCaptionWithMentions(post.caption, post.mentions, onMentionPress)}
        </Text>
      )}

      <TouchableOpacity
        activeOpacity={0.95}
        onPress={() => onOpenMedia({ source: { uri: post.media.uri }, kind: post.media.kind })}
      >
        <MediaView uri={post.media.uri} kind={post.media.kind} style={ss.userPostMedia} />
      </TouchableOpacity>

      <View style={ss.postActions}>
        <TouchableOpacity style={ss.actionBtn} onPress={onLike} activeOpacity={0.7}>
          <Feather name="heart" size={17} color={isLiked ? "#FF3B30" : "rgba(0,0,0,0.35)"} />
          <Text style={[ss.actionCount, isLiked && { color: "#FF3B30" }]}>{isLiked ? 1 : 0}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={ss.actionBtn} onPress={onOpenComments} activeOpacity={0.7}>
          <Feather name="message-circle" size={17} color="rgba(0,0,0,0.35)" />
          <Text style={ss.actionCount}>{commentCount}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[ss.actionBtn, ss.actionBtnRight]} onPress={onSave} activeOpacity={0.7}>
          <Feather name="bookmark" size={17} color={isSaved ? "#FF8C42" : "rgba(0,0,0,0.35)"} />
          <Text style={[ss.actionCount, isSaved && { color: "#FF8C42" }]}>{isSaved ? 1 : 0}</Text>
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
  onMessage,
  onProfilePress,
  onOpenComments,
  onOpenMedia,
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
  onMessage: () => void;
  onProfilePress: () => void;
  onOpenComments: () => void;
  onOpenMedia: (m: LightboxMedia) => void;
}) {
  const initials = post.coupleNames[0][0].toUpperCase() + post.coupleNames[1][0].toUpperCase();
  const tagColor = TAG_COLORS[post.type] ?? "#6C3BFF";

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
          <Text style={ss.postNames}>
            {post.coupleNames[0]} & {post.coupleNames[1]}
          </Text>
          <View style={ss.postMetaRow}>
            <View style={[ss.postTag, { backgroundColor: tagColor + "22" }]}>
              <Text style={[ss.postTagText, { color: tagColor }]}>{post.tag}</Text>
            </View>
            <Text style={ss.postTime}>{post.timeAgo}</Text>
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
            color={isFollowing ? "#6C3BFF" : "#FFFFFF"}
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
          onPress={() =>
            onOpenMedia(
              post.mediaKind === "video"
                ? { source: mediaVideo(post.mediaUrl)!, kind: "video" }
                : { source: mediaImage(post.mediaUrl)!, kind: "image" },
            )
          }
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
          <Feather name="map-pin" size={11} color="#9B7BFF" />
          <Text style={ss.venueText}>{post.venue}</Text>
        </View>
      )}

      {/* Actions */}
      <View style={ss.postActions}>
        <TouchableOpacity style={ss.actionBtn} onPress={onLike} activeOpacity={0.7}>
          <Feather name="heart" size={17} color={isLiked ? "#FF3B30" : "rgba(0,0,0,0.35)"} />
          <Text style={[ss.actionCount, isLiked && { color: "#FF3B30" }]}>
            {post.likes + (isLiked ? 1 : 0)}
          </Text>
        </TouchableOpacity>

        {isMatch && (
          <TouchableOpacity style={ss.actionBtn} onPress={onOpenComments} activeOpacity={0.7}>
            <Feather name="message-circle" size={17} color="rgba(0,0,0,0.35)" />
            <Text style={ss.actionCount}>{commentCount}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={ss.actionBtn} onPress={onMessage} activeOpacity={0.7}>
          <Feather
            name="send"
            size={17}
            color={isMatch ? "#6C3BFF" : "rgba(0,0,0,0.35)"}
          />
          <Text style={[ss.actionCount, isMatch && { color: "#9B7BFF" }]}>
            {isMatch ? "Message" : "Connect"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={[ss.actionBtn, ss.actionBtnRight]} onPress={onSave} activeOpacity={0.7}>
          <Feather name="bookmark" size={17} color={isSaved ? "#FF8C42" : "rgba(0,0,0,0.35)"} />
          <Text style={[ss.actionCount, isSaved && { color: "#FF8C42" }]}>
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
  header: { paddingHorizontal: 18, paddingBottom: 5 },
  headerInner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 1,
  },
  wordmark: { flexDirection: "row", alignItems: "center", gap: 6 },
  wordmarkGrad: { borderRadius: 4, paddingHorizontal: 2, paddingVertical: 1 },
  wordmarkText: { fontSize: 24, fontFamily: "Inter_700Bold", color: "#15101F", letterSpacing: -0.5 },
  wordmarkSpark: { fontSize: 14, color: "#FF8C42" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.04)",
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.22)",
    alignItems: "center", justifyContent: "center",
    position: "relative",
  },
  notifDot: {
    position: "absolute", top: 7, right: 7,
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: "#FF8C42",
    borderWidth: 1.5, borderColor: "#FFFFFF",
  },

  // Stories
  storiesSection: { paddingVertical: 6 },
  storiesRow: { flexDirection: "row", alignItems: "center" },
  storiesScroll: { flex: 1 },
  storiesContent: {
    paddingLeft: 4, paddingRight: 14, paddingBottom: 4, gap: 10,
    flexDirection: "row", alignItems: "center",
  },

  // Your Story ring
  myStoryContainer: { alignItems: "center", gap: 5, width: 80 },
  myStoryPinned: {
    paddingLeft: 14, paddingRight: 10, paddingBottom: 4,
    backgroundColor: "#FFFFFF", zIndex: 2,
    shadowColor: "#2A0E63", shadowOffset: { width: 3, height: 0 },
    shadowOpacity: 0.12, shadowRadius: 6, elevation: 4,
  },
  myStoryRing: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center",
  },
  myStoryRingEmpty: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "rgba(108,59,255,0.18)",
    borderStyle: "dashed",
  },
  myStoryInner: {
    width: 67, height: 67, borderRadius: 34,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", overflow: "hidden",
  },
  myStoryAvatar: {
    width: 62, height: 62, borderRadius: 31,
    alignItems: "center", justifyContent: "center",
  },
  myStoryInitials: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#fff" },
  myStoryAddBadge: {
    position: "absolute", bottom: 22, right: 10,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: "#6C3BFF",
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#FFFFFF",
  },
  myStoryLabel: {
    fontSize: 11, fontFamily: "Inter_500Medium",
    color: "#15101F", textAlign: "center", maxWidth: 76,
  },

  // Following rail
  followingSection: { paddingBottom: 6, paddingTop: 2 },
  followingHeader: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 16, marginBottom: 8,
  },
  followingTitle: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#15101F" },
  followingCount: {
    fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: "#6C3BFF",
    backgroundColor: "rgba(108,59,255,0.10)",
    paddingHorizontal: 7, paddingVertical: 1, borderRadius: 8, overflow: "hidden",
  },
  followingContent: { paddingHorizontal: 14, gap: 14, flexDirection: "row" },
  followingItem: { alignItems: "center", gap: 4, width: 62 },
  followingAvatar: {
    width: 54, height: 54, borderRadius: 27,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "rgba(108,59,255,0.30)",
  },
  followingInitials: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  followingName: {
    fontSize: 11, fontFamily: "Inter_500Medium", color: "#15101F",
    textAlign: "center", maxWidth: 60,
  },

  // Follow chip (post header)
  followChip: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#6C3BFF", borderRadius: 12,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  followChipActive: {
    backgroundColor: "rgba(108,59,255,0.08)",
    borderWidth: 1.5, borderColor: "#6C3BFF",
    paddingHorizontal: 8.5, paddingVertical: 3.5,
  },
  followChipText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  followChipTextActive: { color: "#6C3BFF" },

  // Composer strip
  composerRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    marginHorizontal: 14, marginTop: 4, marginBottom: 10,
  },
  composerPrompt: {
    flex: 1, flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "#ECE7F6", borderRadius: 16,
    paddingHorizontal: 14, paddingVertical: 12,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
  },
  composerPromptText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)" },
  composerIconBtn: {
    width: 46, height: 46, borderRadius: 16,
    backgroundColor: "rgba(108,59,255,0.08)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
  },

  // Composer modal
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#FFFFFF", borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 18, paddingTop: 10, maxHeight: "92%",
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
  },
  composerScroll: { flexGrow: 0, flexShrink: 1 },
  composerScrollContent: { paddingBottom: 4 },
  modalHandle: {
    alignSelf: "center", width: 40, height: 4, borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.1)", marginBottom: 14,
  },
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16,
  },
  modalTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#15101F" },
  modalCancel: { fontSize: 15, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.5)" },
  modalShare: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#9B7BFF" },
  previewMedia: { width: "100%", height: 220, borderRadius: 16, marginBottom: 14 },
  captionInput: {
    backgroundColor: "#ECE7F6", borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12, minHeight: 70,
    fontSize: 15, fontFamily: "Inter_400Regular", color: "#15101F",
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
    textAlignVertical: "top", marginBottom: 14,
  },
  mentionBox: {
    marginTop: -6, marginBottom: 14,
    backgroundColor: "#fff", borderRadius: 14,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
    overflow: "hidden",
  },
  mentionEmpty: {
    fontSize: 13, fontFamily: "Inter_400Regular",
    color: "rgba(0,0,0,0.5)", padding: 14,
  },
  mentionRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(108,59,255,0.12)",
  },
  mentionAvatar: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: "center", justifyContent: "center",
  },
  mentionAvatarText: { fontSize: 12, fontFamily: "Inter_700Bold", color: "#fff" },
  mentionName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#15101F" },
  mentionMeta: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.45)", marginTop: 1 },
  mentionTag: { color: "#6C3BFF", fontFamily: "Inter_600SemiBold" },
  modalActionsRow: { flexDirection: "row", gap: 10 },
  modalActionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "rgba(108,59,255,0.08)", borderRadius: 14, paddingVertical: 12,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
  },
  modalActionText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#9B7BFF" },

  sheetGrabZone: { paddingTop: 2 },

  // Destination selector
  destSelector: {
    backgroundColor: "rgba(108,59,255,0.06)", borderRadius: 16,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.18)",
    paddingVertical: 12, marginBottom: 14, overflow: "hidden",
  },
  destPage: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16,
  },
  destIconWrap: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(108,59,255,0.12)",
    alignItems: "center", justifyContent: "center",
  },
  destTitle: { fontSize: 15.5, fontFamily: "Inter_700Bold", color: "#15101F" },
  destSubtitle: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", marginTop: 1 },
  destDots: { flexDirection: "row", justifyContent: "center", gap: 7, marginTop: 12 },
  destDot: {
    width: 7, height: 7, borderRadius: 3.5, backgroundColor: "rgba(108,59,255,0.25)",
  },
  destDotActive: { width: 20, backgroundColor: "#6C3BFF" },
  destHint: {
    fontSize: 11.5, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.4)",
    textAlign: "center", marginTop: 8,
  },
  publishBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "#6C3BFF", borderRadius: 14, paddingVertical: 15, marginTop: 12,
  },
  publishBtnText: { fontSize: 15.5, fontFamily: "Inter_700Bold", color: "#fff" },

  // User post media
  userPostMedia: { width: "100%", aspectRatio: 4 / 5, borderRadius: 0, marginBottom: 0 },

  // Post card
  postCard: {
    marginHorizontal: 14, marginBottom: 12,
    backgroundColor: "#FFFFFF", borderRadius: 20,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
    shadowColor: "#2A0E63", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.20, shadowRadius: 8, elevation: 2,
    overflow: "hidden",
  },
  postHeader: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 14, paddingBottom: 10,
  },
  postAvatarPhoto: {
    width: 44, height: 44, borderRadius: 22, flexShrink: 0,
  },
  postAvatarGrad: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center", flexShrink: 0,
  },
  postAvatarText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff" },
  postNames: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#15101F" },
  postMetaRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 3 },
  postTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  postTagText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  postTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)" },
  postEmoji: { fontSize: 22 },
  postDeleteBtn: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.04)",
  },
  postContent: {
    fontSize: 14, fontFamily: "Inter_400Regular",
    color: "#15101F", lineHeight: 22,
    paddingHorizontal: 14, paddingBottom: 12,
  },

  // Media
  postMedia: {
    width: "100%",
    aspectRatio: 4 / 5,
  },
  feedVideoWrap: { overflow: "hidden", backgroundColor: "#ECE7F6" },
  mediaVenueOverlay: {
    position: "absolute",
    bottom: 10, left: 12,
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1.5, borderColor: "rgba(255,255,255,0.12)",
  },
  mediaVenueText: {
    fontSize: 12, fontFamily: "Inter_500Medium", color: "#fff",
    maxWidth: 220,
  },

  // Venue chip (no-media fallback)
  venueRow: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(108,59,255,0.06)", borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 7,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
    marginHorizontal: 14, marginBottom: 10,
  },
  venueText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#9B7BFF" },

  // Actions
  postActions: {
    flexDirection: "row", alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(108,59,255,0.20)",
    paddingVertical: 12, paddingHorizontal: 14, gap: 0,
  },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 5, marginRight: 18 },
  actionBtnRight: { marginRight: 0, marginLeft: "auto" },
  actionCount: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.5)" },

  feedFooter: { alignItems: "center", paddingVertical: 24 },
  feedFooterText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.35)" },
});
