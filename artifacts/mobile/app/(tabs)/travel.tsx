import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Image as RNImage,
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
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useScreenFocused } from "@/hooks/useScreenFocused";

import MediaEditor from "@/components/MediaEditor";
import MediaView from "@/components/MediaView";
import OwnershipCheckRow from "@/components/OwnershipCheckRow";
import PostComments from "@/components/PostComments";
import ShareSheet from "@/components/ShareSheet";
import VideoTrimSheet from "@/components/VideoTrimSheet";
import { activeColors, themed } from "@/constants/theme";
import {
  useApp,
  type PostComment,
  type SharedContentPreview,
  type TravelBudgetTier,
  type TravelPost,
} from "@/context/AppContext";
import { useShare } from "@/context/ShareContext";
import { TRAVEL_SEED_POSTS, isSeedTravelPost, resolveTravelSource } from "@/data/travelData";
import { coupleImage } from "@/data/imageAssets";
import { fullscreenFit } from "@/utils/mediaFit";
import { pickMediaMulti, type PickedMedia } from "@/utils/media";

// Legacy budget-tier labels — only used to render older posts that stored one.
const BUDGET_LABEL: Record<TravelBudgetTier, string> = {
  budget: "£ Budget",
  mid: "££ Mid-range",
  luxury: "£££ Luxury",
};
const BUDGET_SHORT: Record<TravelBudgetTier, string> = { budget: "£", mid: "££", luxury: "£££" };

// ─────────────────────────────────────────────────────────────── screen ──

export default function TravelScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { shareContent } = useShare();
  const {
    travelPosts,
    addTravelPost,
    removeTravelPost,
    profile,
    postComments,
    postLikes,
    postSaves,
    postShares,
    addPostComment,
    togglePostLike,
    togglePostSave,
    toggleCommentLike,
    isCommentLiked,
    recordPostShare,
  } = useApp();

  const [query, setQuery] = useState("");
  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const [composing, setComposing] = useState(false);
  const [commentsPost, setCommentsPost] = useState<TravelPost | null>(null);
  const [sharePost, setSharePost] = useState<TravelPost | null>(null);

  // User uploads first, then seed inspiration — one list, newest first per group.
  const myAuthor = useMemo(() => {
    const names = profile ? [profile.name1, profile.name2].map((name) => name.trim()).filter(Boolean) : [];
    return {
      accountId: "me",
      name: profile?.accountName?.trim() || names.join(" & ") || "Your account",
      photo: profile?.profilePhoto,
    };
  }, [profile]);
  const allPosts = useMemo(
    () => [
      ...travelPosts.map((post) =>
        post.author && post.author.accountId !== "me" ? post : { ...post, author: myAuthor },
      ),
      ...TRAVEL_SEED_POSTS,
    ],
    [travelPosts, myAuthor],
  );
  const likedSet = useMemo(() => new Set(postLikes), [postLikes]);
  const savedSet = useMemo(() => new Set(postSaves), [postSaves]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return allPosts.filter((p) => {
      if (!q) return true;
      const hay = [
        p.destination,
        p.hotel ?? "",
        p.activities.join(" "),
        p.priceNote ?? "",
        p.food ?? "",
        p.description ?? "",
        p.tips ?? "",
        p.budgetTier ? BUDGET_LABEL[p.budgetTier] : "",
      ]
        .join(" ")
        .toLowerCase();
      return q.split(/\s+/).every((w) => hay.includes(w));
    });
  }, [allPosts, q]);

  // Responsive grid: 2 columns on phones, 3 on wide screens.
  const numColumns = width >= 700 ? 3 : 2;
  const GAP = 8;
  const H_PAD = 16;
  const tileW = (width - H_PAD * 2 - GAP * (numColumns - 1)) / numColumns;

  const c = activeColors();

  function openAuthorProfile(post: TravelPost) {
    const accountId = post.author?.accountId ?? "me";
    setCommentsPost(null);
    setSharePost(null);
    setViewIndex(null);
    requestAnimationFrame(() => router.push(`/couple/${accountId}` as any));
  }

  function travelPreview(post: TravelPost): SharedContentPreview {
    const first = post.media[0];
    const source = first ? resolveTravelSource(first.uri) : undefined;
    const imageUri =
      first?.kind === "image"
        ? typeof source === "number"
          ? RNImage.resolveAssetSource(source)?.uri
          : source && typeof source === "object" && "uri" in source
            ? source.uri
            : undefined
        : undefined;
    return {
      contentType: "travel",
      refId: post.id,
      title: post.destination,
      subtitle: post.description ?? post.tips ?? post.hotel,
      imageUri,
      mediaKind: first?.kind,
      creator: post.author?.name ?? myAuthor.name,
      route: "/travel",
    };
  }

  function shareTravelExternal(post: TravelPost) {
    const image = post.media.find((item) => item.kind === "image");
    shareContent({
      type: "travel",
      title: post.destination,
      body: post.description ?? post.tips ?? post.hotel,
      creator: post.author?.name ?? myAuthor.name,
      imageSource: image ? (resolveTravelSource(image.uri) as any) : null,
    });
  }

  return (
    <View style={[s.screen, { paddingTop: insets.top + 6 }]}>
      <View style={s.topBar}>
        <Text style={s.topBrand}>Travel & Holidays</Text>
        <TouchableOpacity
          style={s.uploadBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setComposing(true);
          }}
          activeOpacity={0.85}
          accessibilityLabel="Share a trip"
        >
          <Feather name="plus" size={16} color="#fff" />
          <Text style={s.uploadBtnText}>Share a trip</Text>
        </TouchableOpacity>
      </View>

      <View style={s.searchWrap}>
        <Feather name="search" size={16} color={c.mutedForeground} />
        <TextInput
          style={s.searchInput}
          placeholder="Destinations, hotels, activities, food…"
          placeholderTextColor={c.mutedForeground}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery("")} accessibilityLabel="Clear search">
            <Feather name="x" size={16} color={c.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        key={numColumns}
        data={filtered}
        keyExtractor={(p) => p.id}
        numColumns={numColumns}
        columnWrapperStyle={{ gap: GAP, paddingHorizontal: H_PAD }}
        contentContainerStyle={{ gap: GAP, paddingBottom: insets.bottom + 90 }}
        renderItem={({ item, index }) => (
          <TravelTile post={item} width={tileW} onPress={() => setViewIndex(index)} />
        )}
        ListEmptyComponent={
          <View style={s.empty}>
            <Feather name="map-pin" size={28} color={c.mutedForeground} />
            <Text style={s.emptyTitle}>No trips found</Text>
            <Text style={s.emptySub}>Try a different search or clear the filters.</Text>
          </View>
        }
      />

      <TravelDetail
        posts={filtered}
        initialIndex={viewIndex}
        paused={commentsPost !== null || sharePost !== null}
        likedSet={likedSet}
        savedSet={savedSet}
        postComments={postComments}
        postShares={postShares}
        onLike={togglePostLike}
        onSave={togglePostSave}
        onOpenComments={setCommentsPost}
        onShare={setSharePost}
        onProfilePress={openAuthorProfile}
        onClose={() => setViewIndex(null)}
        onDelete={(id) => {
          removeTravelPost(id);
          setViewIndex(null);
        }}
      />
      <PostComments
        visible={commentsPost !== null}
        onClose={() => setCommentsPost(null)}
        comments={commentsPost ? postComments[commentsPost.id] ?? [] : []}
        coupleNames={commentsPost?.author?.name ?? myAuthor.name}
        onAdd={(text) => {
          if (commentsPost) addPostComment(commentsPost.id, text, commentsPost.destination, "travel");
        }}
        isLiked={isCommentLiked}
        onToggleLike={(comment) =>
          toggleCommentLike({
            id: comment.id,
            author: comment.author,
            text: comment.text,
            timestamp: comment.timestamp,
            source: "travel",
            targetId: comment.postId,
            targetTitle: commentsPost?.destination ?? "a travel post",
            savedAt: new Date().toISOString(),
          })
        }
      />
      <ShareSheet
        post={null}
        content={sharePost ? travelPreview(sharePost) : null}
        onShareExternal={sharePost ? () => shareTravelExternal(sharePost) : undefined}
        onShared={sharePost ? () => recordPostShare(sharePost.id) : undefined}
        onNavigateAway={() => setViewIndex(null)}
        onClose={() => setSharePost(null)}
      />
      <TravelComposer
        visible={composing}
        onClose={() => setComposing(false)}
        onSubmit={(post) => {
          addTravelPost(post);
          setComposing(false);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }}
      />
    </View>
  );
}

// ───────────────────────────────────────────────────────────── grid tile ──

function TravelTile({ post, width, onPress }: { post: TravelPost; width: number; onPress: () => void }) {
  const media = post.media[0];
  const source = media ? resolveTravelSource(media.uri) : undefined;
  const h = width * (4 / 3);

  return (
    <TouchableOpacity style={[s.tile, { width, height: h }]} onPress={onPress} activeOpacity={0.9}>
      {source != null ? (
        media.kind === "video" ? (
          typeof source === "number" ? (
            <TileVideoThumb source={source} />
          ) : (
            // Uploaded videos: MediaView shows the editor-chosen cover frame
            // (coverTime seek happens when not autoplaying).
            <MediaView
              uri={media.uri}
              kind="video"
              style={StyleSheet.absoluteFill}
              paused
              controls={false}
              width={media.width}
              height={media.height}
              trimStart={media.trimStart}
              trimEnd={media.trimEnd}
              muted
              coverTime={media.coverTime}
              altText={media.altText}
            />
          )
        ) : (
          <Image source={source as any} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} />
        )
      ) : (
        <View style={[StyleSheet.absoluteFill, s.tileFallback]} />
      )}
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.72)"]}
        style={s.tileShade}
        pointerEvents="none"
      />
      {media?.kind === "video" && (
        <View style={s.tilePlay} pointerEvents="none">
          <Feather name="play" size={12} color="#fff" />
        </View>
      )}
      <View style={s.tileInfo} pointerEvents="none">
        <Text style={s.tileDest} numberOfLines={1}>{post.destination}</Text>
        <View style={s.tileMetaRow}>
          {post.budgetTier ? (
            <View style={s.tileBadge}>
              <Text style={s.tileBadgeText}>{BUDGET_SHORT[post.budgetTier]}</Text>
            </View>
          ) : null}
          {post.hotel ? (
            <Text style={s.tileActivity} numberOfLines={1}>{post.hotel}</Text>
          ) : post.activities[0] ? (
            <Text style={s.tileActivity} numberOfLines={1}>{post.activities[0]}</Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

/** Static (paused, muted) first frame of a video for grid thumbnails. */
function TileVideoThumb({ source }: { source: number | { uri: string } }) {
  const player = useVideoPlayer(source, (p) => {
    p.muted = true;
    p.pause();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

// ────────────────────────────────────────────────────────── detail modal ──

/** A page counts as active once most of it is on screen. */
const VIEWABILITY = { itemVisiblePercentThreshold: 60 };

function TravelDetail({
  posts,
  initialIndex,
  paused,
  likedSet,
  savedSet,
  postComments,
  postShares,
  onLike,
  onSave,
  onOpenComments,
  onShare,
  onProfilePress,
  onClose,
  onDelete,
}: {
  posts: TravelPost[];
  initialIndex: number | null;
  paused: boolean;
  likedSet: Set<string>;
  savedSet: Set<string>;
  postComments: Record<string, PostComment[]>;
  postShares: Record<string, number>;
  onLike: (id: string) => void;
  onSave: (id: string) => void;
  onOpenComments: (post: TravelPost) => void;
  onShare: (post: TravelPost) => void;
  onProfilePress: (post: TravelPost) => void;
  onClose: () => void;
  onDelete: (id: string) => void;
}) {
  const { height: pageH } = useWindowDimensions();
  const [listH, setListH] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [mediaIndexByPost, setMediaIndexByPost] = useState<Record<string, number>>({});
  // Stops playback (and sound) if the user navigates away with the viewer open.
  const screenFocused = useScreenFocused();
  const onViewable = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => {
      const idx = viewableItems[0]?.index;
      if (idx != null) setActiveIdx(idx);
    },
  );
  // Synchronous render-time reset so the opened page is active on FIRST
  // render (an effect would gate playback with the previous index briefly).
  const [lastInitial, setLastInitial] = useState<number | null>(null);
  if (initialIndex !== lastInitial) {
    setLastInitial(initialIndex);
    if (initialIndex != null) setActiveIdx(Math.min(initialIndex, Math.max(0, posts.length - 1)));
  }
  if (initialIndex == null || posts.length === 0) return null;
  const startIdx = Math.min(initialIndex, posts.length - 1);
  const reelHeight = listH || pageH;

  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <FlatList
        style={StyleSheet.absoluteFill}
        data={posts}
        keyExtractor={(p) => p.id}
        onLayout={(e) => setListH(e.nativeEvent.layout.height)}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        initialScrollIndex={startIdx}
        getItemLayout={(_, index) => ({ length: reelHeight, offset: reelHeight * index, index })}
        // Viewability (not momentum-end) drives playback so the video of the
        // incoming page starts as soon as the swipe settles on it.
        viewabilityConfig={VIEWABILITY}
        onViewableItemsChanged={onViewable.current}
        removeClippedSubviews
        extraData={{ activeIdx, reelHeight, paused, likedSet, savedSet, postComments, postShares }}
        windowSize={5}
        maxToRenderPerBatch={3}
        renderItem={({ item, index }) => (
          <TravelDetailPage
            post={item}
            height={reelHeight}
            active={screenFocused && !paused && index === activeIdx}
            isLiked={likedSet.has(item.id)}
            isSaved={savedSet.has(item.id)}
            likeCount={(item.social?.likes ?? 0) + (likedSet.has(item.id) ? 1 : 0)}
            commentCount={(item.social?.comments ?? 0) + (postComments[item.id]?.length ?? 0)}
            saveCount={(item.social?.saves ?? 0) + (savedSet.has(item.id) ? 1 : 0)}
            shareCount={(item.social?.shares ?? 0) + (postShares[item.id] ?? 0)}
            mediaIndex={mediaIndexByPost[item.id] ?? 0}
            onMediaIndexChange={(next) =>
              setMediaIndexByPost((current) => (current[item.id] === next ? current : { ...current, [item.id]: next }))
            }
            onLike={() => onLike(item.id)}
            onSave={() => onSave(item.id)}
            onOpenComments={() => onOpenComments(item)}
            onShare={() => onShare(item)}
            onProfilePress={() => onProfilePress(item)}
            onClose={onClose}
            onDelete={onDelete}
          />
        )}
      />
    </Modal>
  );
}

/** One full-screen reel inside the vertical travel viewer. */
function TravelDetailPage({
  post,
  height,
  active,
  isLiked,
  isSaved,
  likeCount,
  commentCount,
  saveCount,
  shareCount,
  mediaIndex,
  onMediaIndexChange,
  onLike,
  onSave,
  onOpenComments,
  onShare,
  onProfilePress,
  onClose,
  onDelete,
}: {
  post: TravelPost;
  height: number;
  active: boolean;
  isLiked: boolean;
  isSaved: boolean;
  likeCount: number;
  commentCount: number;
  saveCount: number;
  shareCount: number;
  mediaIndex: number;
  onMediaIndexChange: (next: number) => void;
  onLike: () => void;
  onSave: () => void;
  onOpenComments: () => void;
  onShare: () => void;
  onProfilePress: () => void;
  onClose: () => void;
  onDelete: (id: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [detailsOpen, setDetailsOpen] = useState(false);
  useEffect(() => {
    if (!active) setDetailsOpen(false);
  }, [active]);
  const mediaIndexRef = useRef(mediaIndex);
  const mediaChangeRef = useRef(onMediaIndexChange);
  const mediaCountRef = useRef(post.media.length);
  mediaIndexRef.current = mediaIndex;
  mediaChangeRef.current = onMediaIndexChange;
  mediaCountRef.current = post.media.length;
  const mediaSwipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 14 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.25,
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx < -48) {
          mediaChangeRef.current(Math.min(mediaCountRef.current - 1, mediaIndexRef.current + 1));
        } else if (gesture.dx > 48) {
          mediaChangeRef.current(Math.max(0, mediaIndexRef.current - 1));
        }
      },
    }),
  ).current;
  const idx = Math.min(mediaIndex, Math.max(0, post.media.length - 1));
  const current = post.media[idx];
  const mine = !isSeedTravelPost(post);
  const author = post.author ?? { accountId: "me", name: "Your account" };
  const authorPhoto = author.photo
    ? author.photo.startsWith("http") ||
      author.photo.startsWith("file:") ||
      author.photo.startsWith("content:") ||
      author.photo.startsWith("data:")
      ? { uri: author.photo }
      : coupleImage(author.photo)
    : undefined;
  const authorParts = author.name.split("&").map((name) => name.trim()).filter(Boolean);
  const authorInitials = ((authorParts[0]?.[0] ?? "?") + (authorParts[1]?.[0] ?? "")).toUpperCase();

  return (
    <View style={[s.reelPage, { height }]} {...mediaSwipe.panHandlers}>
      <TravelReelMedia
        key={current ? `${current.uri}-${idx}` : "empty"}
        item={current}
        active={active && !detailsOpen}
        controlBottom={insets.bottom + 112}
      />
      <LinearGradient colors={["rgba(0,0,0,0.56)", "transparent"]} style={s.reelTopScrim} pointerEvents="none" />
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.12)", "rgba(0,0,0,0.76)"]}
        locations={[0, 0.48, 1]}
        style={s.reelBottomScrim}
        pointerEvents="none"
      />

      {post.media.length > 1 && (
        <View style={[s.reelTapZones, { top: insets.top + 46, bottom: 118 }]} pointerEvents="box-none">
          <Pressable style={s.reelTapSide} onPress={() => onMediaIndexChange(Math.max(0, idx - 1))} />
          <View style={s.reelTapMiddle} pointerEvents="none" />
          <Pressable
            style={s.reelTapSide}
            onPress={() => onMediaIndexChange(Math.min(post.media.length - 1, idx + 1))}
          />
        </View>
      )}

      {post.media.length > 1 && (
        <View style={[s.reelProgressRow, { top: insets.top + 10 }]} pointerEvents="none">
          {post.media.map((media, i) => (
            <View key={`${media.uri}-${i}`} style={s.reelProgressTrack}>
              <View style={[s.reelProgressFill, { width: i <= idx ? "100%" : "0%" }]} />
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity
        style={[s.reelClose, { top: insets.top + 12 }]}
        onPress={onClose}
        activeOpacity={0.8}
        accessibilityLabel="Close travel post"
      >
        <Feather name="x" size={19} color="#fff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          s.reelAuthor,
          s.reelAuthorTop,
          {
            top: insets.top + (post.media.length > 1 ? 24 : 12),
            right: mine ? 108 : 62,
          },
        ]}
        onPress={onProfilePress}
        activeOpacity={0.82}
        accessibilityRole="button"
        accessibilityLabel={`View ${author.name} profile`}
      >
        {authorPhoto ? (
          <Image source={authorPhoto as any} style={s.reelAuthorPhoto} contentFit="cover" />
        ) : (
          <LinearGradient colors={["#4C29B3", "#34659E"]} style={s.reelAuthorPhoto}>
            <Text style={s.reelAuthorInitials}>{authorInitials}</Text>
          </LinearGradient>
        )}
        <Text style={s.reelAuthorName} numberOfLines={1}>{author.name}</Text>
        <Feather name="chevron-right" size={15} color="rgba(255,255,255,0.82)" />
      </TouchableOpacity>

      {mine ? (
        <TouchableOpacity
          style={[s.reelDeleteTop, { top: insets.top + 12 }]}
          onPress={() =>
            Alert.alert("Delete this trip?", "This removes it from Travel & Holidays.", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: () => onDelete(post.id) },
            ])
          }
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Delete travel post"
        >
          <Feather name="trash-2" size={16} color="#fff" />
        </TouchableOpacity>
      ) : null}

      <View style={[s.reelInfo, { bottom: insets.bottom + 16 }]} pointerEvents="box-none">
        <TouchableOpacity
          style={s.reelDestinationButton}
          onPress={() => setDetailsOpen(true)}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel={`View details for ${post.destination}`}
        >
          <Feather name="map-pin" size={15} color="#fff" />
          <Text style={s.reelDestination} numberOfLines={1}>{post.destination}</Text>
          <Text style={s.reelDetailsText}>Details</Text>
          <Feather name="chevron-up" size={14} color="rgba(255,255,255,0.9)" />
        </TouchableOpacity>
        <View style={s.reelSocialRow}>
          <TravelSocialButton
            icon="heart"
            count={likeCount}
            active={isLiked}
            activeColor="#FF7B7B"
            accessibilityLabel={isLiked ? "Unlike travel post" : "Like travel post"}
            onPress={onLike}
          />
          <TravelSocialButton
            icon="message-circle"
            count={commentCount}
            accessibilityLabel="View comments"
            onPress={onOpenComments}
          />
          <TravelSocialButton
            icon="bookmark"
            count={saveCount}
            active={isSaved}
            activeColor="#D6CAFF"
            accessibilityLabel={isSaved ? "Remove saved travel post" : "Save travel post"}
            onPress={onSave}
          />
          <TravelSocialButton
            icon="share-2"
            count={shareCount}
            accessibilityLabel="Share travel post"
            onPress={onShare}
          />
        </View>
      </View>

      <Modal visible={detailsOpen} transparent animationType="slide" onRequestClose={() => setDetailsOpen(false)}>
        <View style={s.detailsModal}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailsOpen(false)} />
          <View style={[s.detailsSheet, { maxHeight: height * 0.76, paddingBottom: insets.bottom + 10 }]}>
            <View style={s.detailsHandle} />
            <View style={s.detailsHeader}>
              <View style={{ flex: 1 }}>
                <Text style={s.detailsTitle}>{post.destination}</Text>
                {post.hotel || post.budgetTier ? (
                  <Text style={s.detailsSubtitle}>
                    {[post.hotel, post.budgetTier ? BUDGET_SHORT[post.budgetTier] : undefined]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                ) : null}
              </View>
              <TouchableOpacity style={s.detailsClose} onPress={() => setDetailsOpen(false)} accessibilityLabel="Close details">
                <Feather name="x" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={s.detailsScroll}
              contentContainerStyle={s.detailsContent}
              showsVerticalScrollIndicator={false}
            >
              {post.priceNote ? <TravelDetailSection label="Price" text={post.priceNote} /> : null}
              {post.activities.length > 0 ? (
                <View style={s.detailsSection}>
                  <Text style={s.detailsLabel}>Activities</Text>
                  <View style={s.detailsChipWrap}>
                    {post.activities.map((activity) => (
                      <View key={activity} style={s.detailsChip}>
                        <Text style={s.detailsChipText}>{activity}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
              {post.food ? <TravelDetailSection label="Food & restaurants" text={post.food} /> : null}
              {post.description ? <TravelDetailSection label="About this trip" text={post.description} /> : null}
              {post.tips ? <TravelDetailSection label="Travel tips" text={post.tips} /> : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function TravelDetailSection({ label, text }: { label: string; text: string }) {
  return (
    <View style={s.detailsSection}>
      <Text style={s.detailsLabel}>{label}</Text>
      <Text style={s.detailsText}>{text}</Text>
    </View>
  );
}

function TravelSocialButton({
  icon,
  count,
  active,
  activeColor = "#fff",
  accessibilityLabel,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  count: number;
  active?: boolean;
  activeColor?: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  const color = active ? activeColor : "#fff";
  return (
    <TouchableOpacity
      style={s.reelSocialButton}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      activeOpacity={0.78}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Feather name={icon} size={18} color={color} />
      <Text style={[s.reelSocialCount, active && { color }]}>{count}</Text>
    </TouchableOpacity>
  );
}

function TravelReelMedia({
  item,
  active,
  controlBottom,
}: {
  item: TravelPost["media"][number] | undefined;
  active: boolean;
  controlBottom: number;
}) {
  const { width, height } = useWindowDimensions();
  if (!item) return <View style={[StyleSheet.absoluteFill, s.reelFallback]} />;
  const source = resolveTravelSource(item.uri);
  if (!source) return <View style={[StyleSheet.absoluteFill, s.reelFallback]} />;
  if (item.kind === "video") {
    return <TravelReelVideo item={item} active={active} controlBottom={controlBottom} />;
  }
  return (
    <Image
      source={source as any}
      style={StyleSheet.absoluteFill}
      contentFit={fullscreenFit(item, width / height)}
      transition={160}
      accessible={!!item.altText}
      accessibilityLabel={item.altText}
    />
  );
}

/** TikTok-style reel player with seeking, skip controls and creator-mute protection. */
function TravelReelVideo({
  item,
  active,
  controlBottom,
}: {
  item: TravelPost["media"][number];
  active: boolean;
  controlBottom: number;
}) {
  const { width, height } = useWindowDimensions();
  const [soundOn, setSoundOn] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [position, setPosition] = useState(item.trimStart ?? 0);
  const [duration, setDuration] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);
  const source = resolveTravelSource(item.uri);
  const videoSource = typeof source === "number" ? source : item.uri;
  const start = item.trimStart ?? 0;
  const player = useVideoPlayer(videoSource, (p) => {
    p.loop = false;
    p.muted = true;
    p.timeUpdateEventInterval = 0.25;
    p.currentTime = start;
    if (item.speed && item.speed !== 1) p.playbackRate = item.speed;
  });

  useEffect(() => {
    player.muted = !!item.muted || !soundOn;
  }, [player, item.muted, soundOn]);
  useEffect(() => {
    player.playbackRate = item.speed && item.speed !== 1 ? item.speed : 1;
  }, [player, item.speed]);
  useEffect(() => {
    if (!active) {
      player.pause();
      setUserPaused(false);
      setSoundOn(false);
      return;
    }
    if (!userPaused) player.play();
  }, [active, userPaused, player]);
  useEffect(() => {
    const sub = player.addListener("timeUpdate", ({ currentTime }) => {
      const playerDuration = Number.isFinite(player.duration) ? player.duration : 0;
      if (playerDuration > 0) setDuration(playerDuration);
      const end = item.trimEnd ?? playerDuration;
      if (end > start && currentTime >= end) {
        player.currentTime = start;
        setPosition(start);
        if (active && !userPaused) player.play();
      } else {
        setPosition(Math.max(start, currentTime));
      }
    });
    const endSub = player.addListener("playToEnd", () => {
      player.currentTime = start;
      setPosition(start);
      if (active && !userPaused) player.play();
    });
    return () => {
      sub.remove();
      endSub.remove();
    };
  }, [active, item.trimEnd, player, start, userPaused]);

  const end = item.trimEnd ?? duration;
  const seekTo = (next: number) => {
    if (end <= start) return;
    const clamped = Math.max(start, Math.min(end, next));
    player.currentTime = clamped;
    setPosition(clamped);
    if (active && !userPaused) player.play();
  };
  const seekBy = (seconds: number) => {
    Haptics.selectionAsync();
    seekTo(position + seconds);
  };
  const progress = end > start ? Math.max(0, Math.min(1, (position - start) / (end - start))) : 0;

  return (
    <View style={StyleSheet.absoluteFill}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit={fullscreenFit(item, width / height)}
        nativeControls={false}
      />
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => setUserPaused((paused) => !paused)}
        accessibilityRole="button"
        accessibilityLabel={userPaused ? "Resume video" : "Pause video"}
      />
      {userPaused ? (
        <View style={s.pauseOverlay} pointerEvents="none">
          <View style={s.pauseBadge}><Feather name="play" size={26} color="#fff" /></View>
        </View>
      ) : null}

      <Pressable
        style={[s.videoScrubber, { bottom: controlBottom }]}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        onPress={(e) => {
          if (trackWidth > 0 && end > start) {
            seekTo(start + (e.nativeEvent.locationX / trackWidth) * (end - start));
          }
        }}
        accessibilityRole="adjustable"
        accessibilityLabel="Video progress"
      >
        <View style={s.videoScrubberTrack}>
          <View style={[s.videoScrubberFill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={s.videoTime}>{formatPlaybackTime(position)} / {formatPlaybackTime(end)}</Text>
      </Pressable>

      <View style={[s.videoRail, { bottom: controlBottom }]}>
        {!item.muted ? (
          <TravelVideoButton
            icon={soundOn ? "volume-2" : "volume-x"}
            label="Sound"
            active={soundOn}
            onPress={() => setSoundOn((on) => !on)}
          />
        ) : null}
        <TravelVideoButton icon="rotate-ccw" label="10s" onPress={() => seekBy(-10)} />
        <TravelVideoButton
          icon={userPaused ? "play" : "pause"}
          label={userPaused ? "Play" : "Pause"}
          onPress={() => setUserPaused((paused) => !paused)}
        />
        <TravelVideoButton icon="rotate-cw" label="10s" onPress={() => seekBy(10)} />
      </View>
    </View>
  );
}

function TravelVideoButton({
  icon,
  label,
  active,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={s.videoRailButton} onPress={onPress} activeOpacity={0.8}>
      <View style={[s.videoRailIcon, active && s.videoRailIconActive]}>
        <Feather name={icon} size={17} color="#fff" />
      </View>
      <Text style={s.videoRailLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function formatPlaybackTime(seconds: number) {
  const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

// ──────────────────────────────────────────────────────── upload composer ──

function TravelComposer({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (post: Omit<TravelPost, "id" | "timestamp">) => void;
}) {
  const insets = useSafeAreaInsets();
  const [media, setMedia] = useState<PickedMedia[]>([]);
  const [destination, setDestination] = useState("");
  const [hotel, setHotel] = useState("");
  const [activities, setActivities] = useState("");
  const [priceNote, setPriceNote] = useState("");
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [trimIndex, setTrimIndex] = useState<number | null>(null);
  const [food, setFood] = useState("");
  const [description, setDescription] = useState("");
  const [tips, setTips] = useState("");
  const [ownershipOk, setOwnershipOk] = useState(false);

  const c = activeColors();

  function reset() {
    setMedia([]);
    setDestination("");
    setHotel("");
    setActivities("");
    setPriceNote("");
    setEditIndex(null);
    setTrimIndex(null);
    setFood("");
    setDescription("");
    setTips("");
    setOwnershipOk(false);
  }

  async function handlePick() {
    Haptics.selectionAsync();
    const picked = await pickMediaMulti(5);
    if (picked.length) setMedia((prev) => [...prev, ...picked].slice(0, 5));
  }

  const canPost = media.length > 0 && destination.trim().length > 0 && ownershipOk;

  // Every close path (X button, Android back / swipe-down) resets the form.
  function handleClose() {
    reset();
    onClose();
  }

  function handleSubmit() {
    if (!canPost) return;
    onSubmit({
      media: media.map((m) => ({
        uri: m.uri,
        kind: m.kind,
        width: m.width,
        height: m.height,
        trimStart: m.trimStart,
        trimEnd: m.trimEnd,
        speed: m.speed,
        muted: m.muted,
        coverTime: m.coverTime,
        altText: m.altText,
      })),
      destination: destination.trim(),
      hotel: hotel.trim() || undefined,
      activities: activities
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
      priceNote: priceNote.trim() || undefined,
      food: food.trim() || undefined,
      description: description.trim() || undefined,
      tips: tips.trim() || undefined,
    });
    reset();
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView style={s.composerScreen} behavior="padding">
        <View style={[s.composerTop, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity onPress={handleClose} accessibilityLabel="Close">
            <Feather name="x" size={22} color={c.text} />
          </TouchableOpacity>
          <Text style={s.composerTitle}>Share a trip</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={!canPost} activeOpacity={0.8}>
            <Text style={[s.composerPost, !canPost && s.composerPostOff]}>Post</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.mediaRow}>
            {media.map((m, i) => (
              <View key={`${m.uri}-${i}`} style={s.mediaThumbWrap}>
                {m.kind === "video" ? (
                  <View style={[s.mediaThumb, s.mediaThumbVideo]}>
                    <Feather name="video" size={18} color="#fff" />
                  </View>
                ) : (
                  <Image source={{ uri: m.uri }} style={s.mediaThumb} contentFit="cover" />
                )}
                <View style={s.mediaTools}>
                  <TouchableOpacity
                    style={s.mediaToolBtn}
                    onPress={() => setEditIndex(i)}
                    accessibilityLabel="Edit media"
                  >
                    <Feather name="edit-2" size={12} color="#fff" />
                  </TouchableOpacity>
                  {m.kind === "video" && (
                    <TouchableOpacity
                      style={s.mediaToolBtn}
                      onPress={() => setTrimIndex(i)}
                      accessibilityLabel="Trim video"
                    >
                      <Feather name="scissors" size={12} color="#fff" />
                    </TouchableOpacity>
                  )}
                </View>
                <TouchableOpacity
                  style={s.mediaRemove}
                  onPress={() => setMedia((prev) => prev.filter((_, j) => j !== i))}
                  accessibilityLabel="Remove media"
                >
                  <Feather name="x" size={11} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
            {media.length < 5 && (
              <TouchableOpacity style={s.mediaAdd} onPress={handlePick} activeOpacity={0.8}>
                <Feather name="plus" size={20} color={c.mutedForeground} />
                <Text style={s.mediaAddText}>{media.length ? "Add more" : "Photos & videos"}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          <Text style={s.fieldLabel}>Destination *</Text>
          <TextInput
            style={s.field}
            placeholder="e.g. Santorini, Greece"
            placeholderTextColor={c.mutedForeground}
            value={destination}
            onChangeText={setDestination}
          />

          <Text style={s.fieldLabel}>Hotel, Shop, Bar, Restaurant, Museum etc.</Text>
          <TextInput
            style={s.field}
            placeholder="Where did you stay? What did you do"
            placeholderTextColor={c.mutedForeground}
            value={hotel}
            onChangeText={setHotel}
          />

          <Text style={s.fieldLabel}>Activities</Text>
          <TextInput
            style={[s.field, s.fieldActivities]}
            placeholder="Comma-separated, e.g. Hiking, Wine tasting"
            placeholderTextColor={c.mutedForeground}
            value={activities}
            onChangeText={setActivities}
            multiline
          />

          <Text style={s.fieldLabel}>Price / budget details</Text>
          <TextInput
            style={s.field}
            value={priceNote}
            onChangeText={setPriceNote}
          />

          <Text style={s.fieldLabel}>Food & restaurants</Text>
          <TextInput
            style={[s.field, s.fieldMulti]}
            placeholder="Where should other couples eat?"
            placeholderTextColor={c.mutedForeground}
            value={food}
            onChangeText={setFood}
            multiline
          />

          <Text style={s.fieldLabel}>Description (optional)</Text>
          <TextInput
            style={[s.field, s.fieldMulti]}
            placeholder="Tell the story of the trip…"
            placeholderTextColor={c.mutedForeground}
            value={description}
            onChangeText={setDescription}
            multiline
          />

          <Text style={s.fieldLabel}>Travel tips (optional)</Text>
          <TextInput
            style={[s.field, s.fieldMulti]}
            placeholder="What do you wish you'd known?"
            placeholderTextColor={c.mutedForeground}
            value={tips}
            onChangeText={setTips}
            multiline
          />

          <OwnershipCheckRow checked={ownershipOk} onToggle={setOwnershipOk} />
        </ScrollView>

        {editIndex !== null && media[editIndex] && (
          <MediaEditor
            visible
            media={media[editIndex]}
            onClose={() => setEditIndex(null)}
            onSave={(updated) => {
              setMedia((prev) => prev.map((m, i) => (i === editIndex ? updated : m)));
              setEditIndex(null);
            }}
          />
        )}

        {trimIndex !== null && media[trimIndex]?.kind === "video" && (
          <VideoTrimSheet
            visible
            uri={media[trimIndex].uri}
            initialStart={media[trimIndex].trimStart}
            initialEnd={media[trimIndex].trimEnd}
            onClose={() => setTrimIndex(null)}
            onSave={(start, end) => {
              setMedia((prev) =>
                prev.map((m, i) =>
                  i === trimIndex
                    ? { ...m, trimStart: start > 0.05 ? start : undefined, trimEnd: end }
                    : m,
                ),
              );
              setTrimIndex(null);
            }}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ──────────────────────────────────────────────────────────────── styles ──

const s = themed((c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingBottom: 10,
    },
    topBrand: { fontSize: 22, fontFamily: "Inter_700Bold", color: c.text },
    uploadBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: c.primary,
      borderRadius: 999,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    uploadBtnText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },

    searchWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginHorizontal: 16,
      marginBottom: 10,
      paddingHorizontal: 12,
      height: 42,
      borderRadius: 14,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", color: c.text, paddingVertical: 0 },

    tile: { borderRadius: 14, overflow: "hidden", backgroundColor: c.card },
    tileFallback: { backgroundColor: c.muted },
    tileShade: { position: "absolute", left: 0, right: 0, bottom: 0, height: "45%" },
    tilePlay: {
      position: "absolute",
      top: 8,
      right: 8,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: "rgba(0,0,0,0.5)",
      alignItems: "center",
      justifyContent: "center",
    },
    tileInfo: { position: "absolute", left: 10, right: 10, bottom: 10 },
    tileDest: { color: "#fff", fontSize: 13, fontFamily: "Inter_700Bold" },
    tileMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 },
    tileBadge: {
      backgroundColor: "rgba(255,255,255,0.25)",
      borderRadius: 6,
      paddingHorizontal: 5,
      paddingVertical: 1,
    },
    tileBadgeText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold" },
    tileActivity: { flex: 1, color: "rgba(255,255,255,0.9)", fontSize: 11, fontFamily: "Inter_400Regular" },

    empty: { alignItems: "center", paddingTop: 70, gap: 8 },
    emptyTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
    emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground },

    reelPage: { width: "100%", backgroundColor: "#0A0020", overflow: "hidden" },
    reelFallback: { backgroundColor: "#160C2E" },
    reelTopScrim: { position: "absolute", top: 0, left: 0, right: 0, height: 130, zIndex: 4 },
    reelBottomScrim: { position: "absolute", bottom: 0, left: 0, right: 0, height: 245, zIndex: 4 },
    reelTapZones: { position: "absolute", left: 0, right: 0, flexDirection: "row", zIndex: 7 },
    reelTapSide: { width: "25%" },
    reelTapMiddle: { flex: 1 },
    reelProgressRow: {
      position: "absolute",
      left: 14,
      right: 58,
      flexDirection: "row",
      gap: 4,
      zIndex: 12,
    },
    reelProgressTrack: {
      flex: 1,
      height: 3,
      borderRadius: 2,
      overflow: "hidden",
      backgroundColor: "rgba(255,255,255,0.38)",
    },
    reelProgressFill: { height: 3, borderRadius: 2, backgroundColor: "#fff" },
    reelClose: {
      position: "absolute",
      right: 14,
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: "rgba(0,0,0,0.42)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.34)",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 20,
    },
    reelInfo: {
      position: "absolute",
      left: 18,
      right: 18,
      gap: 5,
      zIndex: 10,
    },
    reelAuthor: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      paddingRight: 8,
      paddingVertical: 2,
    },
    reelAuthorTop: {
      position: "absolute",
      left: 16,
      zIndex: 20,
    },
    reelAuthorPhoto: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.62)",
      backgroundColor: "rgba(0,0,0,0.35)",
    },
    reelAuthorInitials: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#fff" },
    reelAuthorName: {
      flexShrink: 1,
      fontSize: 13,
      fontFamily: "Inter_700Bold",
      color: "#fff",
      textShadowColor: "rgba(0,0,0,0.65)",
      textShadowRadius: 3,
    },
    reelDestinationButton: {
      minHeight: 36,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      borderRadius: 13,
      backgroundColor: "rgba(0,0,0,0.3)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.18)",
    },
    reelDestination: {
      flex: 1,
      fontSize: 16,
      lineHeight: 20,
      fontFamily: "Inter_700Bold",
      color: "#fff",
      textShadowColor: "rgba(0,0,0,0.55)",
      textShadowRadius: 4,
    },
    reelDetailsText: {
      fontSize: 10,
      fontFamily: "Inter_700Bold",
      color: "rgba(255,255,255,0.88)",
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    reelBudgetPill: {
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: "rgba(76,41,179,0.9)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.38)",
    },
    reelBudgetText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },
    reelMetaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    reelMeta: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.92)" },
    reelPrice: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#D6CAFF" },
    reelChipRow: { flexDirection: "row", gap: 6 },
    reelChip: {
      flexShrink: 1,
      maxWidth: "42%",
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: "rgba(255,255,255,0.15)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.28)",
    },
    reelChipText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#fff" },
    reelDescription: {
      fontSize: 13,
      lineHeight: 18,
      fontFamily: "Inter_400Regular",
      color: "rgba(255,255,255,0.92)",
    },
    reelSocialRow: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 13,
      overflow: "hidden",
      backgroundColor: "rgba(0,0,0,0.24)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.16)",
    },
    reelSocialButton: {
      flex: 1,
      minHeight: 35,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
    },
    reelSocialCount: {
      fontSize: 10,
      fontFamily: "Inter_700Bold",
      color: "#fff",
      textShadowColor: "rgba(0,0,0,0.65)",
      textShadowRadius: 2,
    },
    reelDeleteTop: {
      position: "absolute",
      right: 60,
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: "rgba(0,0,0,0.42)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.34)",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 20,
    },
    reelInfoActions: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
    reelMore: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: "rgba(76,41,179,0.72)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.32)",
    },
    reelMoreText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
    reelDelete: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      marginTop: 2,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: "rgba(0,0,0,0.35)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.28)",
    },
    reelDeleteText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
    detailsModal: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: "rgba(0,0,0,0.5)",
    },
    detailsSheet: {
      minHeight: 300,
      paddingTop: 9,
      paddingHorizontal: 20,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      backgroundColor: "#170E2C",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.13)",
      zIndex: 1,
    },
    detailsHandle: {
      alignSelf: "center",
      width: 38,
      height: 4,
      borderRadius: 2,
      marginBottom: 14,
      backgroundColor: "rgba(255,255,255,0.34)",
    },
    detailsHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
    detailsTitle: { fontSize: 21, fontFamily: "Inter_700Bold", color: "#fff" },
    detailsSubtitle: {
      marginTop: 3,
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: "rgba(255,255,255,0.72)",
    },
    detailsClose: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255,255,255,0.11)",
      zIndex: 2,
    },
    detailsScroll: { flexShrink: 1 },
    detailsContent: { paddingBottom: 18, gap: 18 },
    detailsSection: { gap: 7 },
    detailsLabel: {
      fontSize: 10,
      fontFamily: "Inter_700Bold",
      color: "#B9A6FF",
      letterSpacing: 0.7,
      textTransform: "uppercase",
    },
    detailsText: { fontSize: 14, lineHeight: 21, fontFamily: "Inter_400Regular", color: "#fff" },
    detailsChipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
    detailsChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: "rgba(255,255,255,0.1)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.15)",
    },
    detailsChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },
    pauseOverlay: {
      ...StyleSheet.absoluteFillObject,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 8,
    },
    pauseBadge: {
      width: 62,
      height: 62,
      borderRadius: 31,
      backgroundColor: "rgba(0,0,0,0.45)",
      alignItems: "center",
      justifyContent: "center",
      paddingLeft: 4,
    },
    videoScrubber: {
      position: "absolute",
      left: 18,
      right: 80,
      minHeight: 34,
      justifyContent: "center",
      gap: 5,
      zIndex: 19,
    },
    videoScrubberTrack: {
      height: 4,
      borderRadius: 2,
      overflow: "hidden",
      backgroundColor: "rgba(255,255,255,0.34)",
    },
    videoScrubberFill: { height: 4, borderRadius: 2, backgroundColor: "#fff" },
    videoTime: {
      alignSelf: "flex-end",
      fontSize: 9,
      fontFamily: "Inter_600SemiBold",
      color: "rgba(255,255,255,0.86)",
      textShadowColor: "rgba(0,0,0,0.7)",
      textShadowRadius: 3,
    },
    videoRail: { position: "absolute", right: 10, alignItems: "center", gap: 12, zIndex: 20 },
    videoRailButton: { width: 52, alignItems: "center", gap: 3 },
    videoRailIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(0,0,0,0.42)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.36)",
      alignItems: "center",
      justifyContent: "center",
    },
    videoRailIconActive: { backgroundColor: "rgba(119,79,255,0.9)", borderColor: "#D6CAFF" },
    videoRailLabel: {
      fontSize: 9,
      fontFamily: "Inter_600SemiBold",
      color: "#fff",
      textShadowColor: "rgba(0,0,0,0.65)",
      textShadowRadius: 3,
    },

    composerScreen: { flex: 1, backgroundColor: c.background },
    composerTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingBottom: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    composerTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: c.text },
    composerPost: { fontSize: 15, fontFamily: "Inter_700Bold", color: c.primary },
    composerPostOff: { color: c.mutedForeground },
    mediaRow: { gap: 10, paddingBottom: 4 },
    mediaThumbWrap: { position: "relative" },
    mediaThumb: { width: 84, height: 112, borderRadius: 12, backgroundColor: c.muted },
    mediaThumbVideo: { alignItems: "center", justifyContent: "center", backgroundColor: "#1a1a2e" },
    mediaRemove: {
      position: "absolute",
      top: -6,
      right: -6,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: "rgba(0,0,0,0.7)",
      alignItems: "center",
      justifyContent: "center",
    },
    mediaAdd: {
      width: 84,
      height: 112,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      borderStyle: "dashed",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: 6,
    },
    mediaAddText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: c.mutedForeground, textAlign: "center" },
    mediaTools: { position: "absolute", bottom: 6, left: 6, right: 6, flexDirection: "row", gap: 6 },
    mediaToolBtn: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: "rgba(0,0,0,0.6)",
      alignItems: "center",
      justifyContent: "center",
    },
    fieldLabel: {
      marginTop: 16,
      marginBottom: 6,
      fontSize: 12,
      fontFamily: "Inter_700Bold",
      color: c.text,
    },
    field: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: c.text,
    },
    fieldMulti: { minHeight: 76, textAlignVertical: "top" },
    fieldActivities: { minHeight: 56, textAlignVertical: "top" },
  }),
);
