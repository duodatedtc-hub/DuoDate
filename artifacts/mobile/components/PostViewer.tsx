import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ImageSourcePropType,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp, type UserPost } from "@/context/AppContext";
import Badge from "@/components/Badge";
import { type FeedPost } from "@/data/feedData";
import { coupleImage, mediaImage, mediaVideo } from "@/data/imageAssets";
import { fullscreenFit } from "@/utils/mediaFit";

/** Full-screen fit via the shared rules (portrait covers, wide contains). */
function viewerFit(media: { width?: number; height?: number }): "cover" | "contain" {
  const { width: sw, height: sh } = Dimensions.get("window");
  return fullscreenFit(media, sw / sh);
}

export type ViewerItem =
  | { kind: "user"; post: UserPost }
  | { kind: "feed"; post: FeedPost };

const TAG_COLORS: Record<string, string> = {
  experience: "#4C29B3",
  venue_review: "#34659E",
  date_night: "#B3622E",
  travel: "#248B3E",
  networking: "#B32922",
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

interface PostViewerProps {
  visible: boolean;
  items: ViewerItem[];
  initialIndex: number;
  onClose: () => void;
  postLikes: Set<string>;
  postSaves: Set<string>;
  matches: string[];
  postComments: Record<string, unknown[]>;
  myName: string;
  myPhoto?: string;
  isFollowing: (coupleId: string) => boolean;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onToggleFollow: (coupleId: string) => void;
  onOpenComments: (id: string, title: string) => void;
  onShare: (post: FeedPost) => void;
  hasVibed: (coupleId: string) => boolean;
  onVibe: (post: FeedPost) => void;
  onProfilePress: (coupleId: string) => void;
}

export default function PostViewer({
  visible,
  items,
  initialIndex,
  onClose,
  postLikes,
  postSaves,
  matches,
  postComments,
  myName,
  myPhoto,
  isFollowing,
  onToggleLike,
  onToggleSave,
  onToggleFollow,
  onOpenComments,
  onShare,
  hasVibed,
  onVibe,
  onProfilePress,
}: PostViewerProps) {
  const insets = useSafeAreaInsets();
  const { height: H, width: W } = Dimensions.get("window");
  const startIndex = Math.max(0, Math.min(initialIndex, items.length - 1));
  const [activeIndex, setActiveIndex] = useState(startIndex);
  const listRef = useRef<FlatList<ViewerItem>>(null);

  useEffect(() => {
    if (!visible) return;
    setActiveIndex(startIndex);
    // initialScrollIndex only applies on first mount; the modal stays mounted
    // across open/close, so scroll imperatively each time it reopens.
    const raf = requestAnimationFrame(() => {
      try {
        listRef.current?.scrollToIndex({ index: startIndex, animated: false });
      } catch {
        /* getItemLayout makes this reliable; ignore transient failures */
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [visible, startIndex]);

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 80 }).current;
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => {
      const first = viewableItems[0];
      if (first && first.index != null) setActiveIndex(first.index);
    },
  ).current;

  function renderItem({ item, index }: { item: ViewerItem; index: number }) {
    const active = index === activeIndex && visible;
    return (
      <View style={{ width: W, height: H }}>
        {item.kind === "user" ? (
          <UserPage
            post={item.post}
            active={active}
            authorName={myName}
            authorPhoto={myPhoto}
            insets={insets}
            isLiked={postLikes.has(item.post.id)}
            isSaved={postSaves.has(item.post.id)}
            commentCount={postComments[item.post.id]?.length ?? 0}
            onLike={() => onToggleLike(item.post.id)}
            onSave={() => onToggleSave(item.post.id)}
            onOpenComments={() => onOpenComments(item.post.id, myName)}
          />
        ) : (
          <FeedPage
            post={item.post}
            active={active}
            insets={insets}
            isLiked={postLikes.has(item.post.id)}
            isSaved={postSaves.has(item.post.id)}
            isMatch={matches.includes(item.post.coupleId)}
            following={isFollowing(item.post.coupleId)}
            commentCount={item.post.comments + (postComments[item.post.id]?.length ?? 0)}
            onLike={() => onToggleLike(item.post.id)}
            onSave={() => onToggleSave(item.post.id)}
            onToggleFollow={() => onToggleFollow(item.post.coupleId)}
            onShare={() => onShare(item.post)}
            hasVibed={hasVibed(item.post.coupleId)}
            onVibe={() => onVibe(item.post)}
            onProfilePress={() => onProfilePress(item.post.coupleId)}
            onOpenComments={() =>
              onOpenComments(
                item.post.id,
                `${item.post.coupleNames[0]} & ${item.post.coupleNames[1]}`,
              )
            }
          />
        )}
      </View>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <FlatList
          ref={listRef}
          data={items}
          keyExtractor={(item) => item.kind + ":" + item.post.id}
          renderItem={renderItem}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          initialScrollIndex={startIndex}
          getItemLayout={(_, index) => ({ length: H, offset: H * index, index })}
          onScrollToIndexFailed={({ index }) => {
            setTimeout(() => {
              try {
                listRef.current?.scrollToIndex({ index, animated: false });
              } catch {
                /* ignore */
              }
            }, 50);
          }}
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          windowSize={3}
          maxToRenderPerBatch={2}
          removeClippedSubviews
        />

        <TouchableOpacity
          style={[styles.closeBtn, { top: insets.top + 12 }]}
          onPress={onClose}
          activeOpacity={0.85}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="chevron-down" size={22} color="#000" />
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

function ViewerVideo({
  source,
  active,
  trimStart,
  trimEnd,
  speed,
  muted,
  contentFit = "cover",
}: {
  source: number | { uri: string };
  active: boolean;
  trimStart?: number;
  trimEnd?: number;
  speed?: number;
  /** Editor "Mute" choice — when true the video always plays silent. */
  muted?: boolean;
  contentFit?: "cover" | "contain";
}) {
  const hasTrim = (trimStart ?? 0) > 0 || trimEnd != null;
  // Full-screen viewer plays WITH sound (unless the creator muted it), with a
  // speaker toggle for the watcher.
  const [userMuted, setUserMuted] = useState(false);
  const silent = !!muted || userMuted;
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = silent;
    if (speed && speed !== 1) p.playbackRate = speed;
    if (hasTrim) {
      p.timeUpdateEventInterval = 0.25;
      p.currentTime = trimStart ?? 0;
    }
  });
  useEffect(() => {
    player.muted = silent;
  }, [player, silent]);
  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);
  useEffect(() => {
    player.playbackRate = speed && speed !== 1 ? speed : 1;
  }, [player, speed]);
  useEffect(() => {
    if (!hasTrim) return;
    const s = trimStart ?? 0;
    const sub = player.addListener("timeUpdate", ({ currentTime }) => {
      if ((trimEnd != null && currentTime >= trimEnd) || currentTime < Math.max(0, s - 0.5)) {
        player.currentTime = s;
      }
    });
    return () => sub.remove();
  }, [player, hasTrim, trimStart, trimEnd]);
  return (
    <View style={StyleSheet.absoluteFill}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit={contentFit}
        nativeControls={false}
      />
      {!muted && (
        <TouchableOpacity
          style={viewerSound.btn}
          onPress={() => setUserMuted((m) => !m)}
          activeOpacity={0.8}
          accessibilityLabel={userMuted ? "Unmute video" : "Mute video"}
        >
          <Feather name={userMuted ? "volume-x" : "volume-2"} size={16} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const viewerSound = StyleSheet.create({
  btn: {
    position: "absolute",
    top: 110,
    right: 16,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
});

function HeaderPill({
  top,
  avatar,
  gradient,
  initials,
  name,
  tagLabel,
  tagColor,
  time,
  onPress,
  right,
  nameBadge,
}: {
  top: number;
  avatar?: ImageSourcePropType;
  gradient: [string, string];
  initials: string;
  name: string;
  tagLabel: string;
  tagColor: string;
  time: string;
  onPress?: () => void;
  right?: React.ReactNode;
  nameBadge?: React.ReactNode;
}) {
  return (
    <View style={[styles.headerPill, { top }]}>
      <TouchableOpacity
        style={styles.headerLeft}
        activeOpacity={onPress ? 0.85 : 1}
        onPress={onPress}
        disabled={!onPress}
      >
        {avatar ? (
          <Image source={avatar} style={styles.avatarImg} />
        ) : (
          <LinearGradient colors={gradient} style={styles.avatarGrad}>
            <Text style={styles.avatarText}>{initials}</Text>
          </LinearGradient>
        )}
        <View style={{ flex: 1 }}>
          <View style={styles.authorNameRow}>
            <Text style={styles.authorName} numberOfLines={1}>{name}</Text>
            {nameBadge}
          </View>
          <View style={styles.metaRow}>
            <View style={[styles.tagDot, { backgroundColor: tagColor }]} />
            <Text style={styles.tagText} numberOfLines={1}>{tagLabel}</Text>
            <Text style={styles.metaDivider}>·</Text>
            <Text style={styles.metaText}>{time}</Text>
          </View>
        </View>
      </TouchableOpacity>
      {right}
    </View>
  );
}

function ActionBar({
  isLiked,
  likeCount,
  commentCount,
  isSaved,
  saveCount,
  onLike,
  onSave,
  onOpenComments,
  primary,
}: {
  isLiked: boolean;
  likeCount: number;
  commentCount: number;
  isSaved: boolean;
  saveCount: number;
  onLike: () => void;
  onSave: () => void;
  onOpenComments: () => void;
  primary?: { label: string; icon: keyof typeof Feather.glyphMap; onPress: () => void };
}) {
  return (
    <View style={styles.actionBar}>
      <TouchableOpacity style={styles.actionItem} onPress={onLike} activeOpacity={0.7}>
        <Feather name="heart" size={22} color={isLiked ? "#FF6B6B" : "#fff"} />
        <Text style={[styles.actionCount, isLiked && { color: "#FF6B6B" }]}>{likeCount}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.actionItem} onPress={onOpenComments} activeOpacity={0.7}>
        <Feather name="message-circle" size={22} color="#fff" />
        <Text style={styles.actionCount}>{commentCount}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.actionItem} onPress={onSave} activeOpacity={0.7}>
        <Feather name="bookmark" size={22} color={isSaved ? "#FFB067" : "#fff"} />
        <Text style={[styles.actionCount, isSaved && { color: "#FFB067" }]}>{saveCount}</Text>
      </TouchableOpacity>
      {primary ? (
        <TouchableOpacity style={styles.primaryBtn} onPress={primary.onPress} activeOpacity={0.85}>
          <Feather name={primary.icon} size={15} color="#fff" />
          <Text style={styles.primaryBtnText}>{primary.label}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function UserPage({
  post,
  active,
  authorName,
  authorPhoto,
  insets,
  isLiked,
  isSaved,
  commentCount,
  onLike,
  onSave,
  onOpenComments,
}: {
  post: UserPost;
  active: boolean;
  authorName: string;
  authorPhoto?: string;
  insets: { top: number; bottom: number };
  isLiked: boolean;
  isSaved: boolean;
  commentCount: number;
  onLike: () => void;
  onSave: () => void;
  onOpenComments: () => void;
}) {
  const { profile: authorProfile } = useApp();
  const isCreatorAuthor = authorProfile?.creator?.status === "approved";
  const media = post.mediaItems?.length ? post.mediaItems[0] : post.media;
  const parts = authorName.split("&").map((p) => p.trim()).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? "Y") + (parts[1]?.[0] ?? "")).toUpperCase();

  return (
    <View style={styles.page}>
      {media ? (
        media.kind === "video" ? (
          <ViewerVideo
            source={{ uri: media.uri }}
            active={active}
            trimStart={media.trimStart}
            trimEnd={media.trimEnd}
            speed={media.speed}
            muted={media.muted}
            contentFit={viewerFit(media)}
          />
        ) : (
          <Image
            source={{ uri: media.uri }}
            style={StyleSheet.absoluteFill}
            contentFit={viewerFit(media)}
            accessible={!!media.altText}
            accessibilityLabel={media.altText}
          />
        )
      ) : (
        <LinearGradient colors={["#4C29B3", "#34659E"]} style={styles.textOnly}>
          <Text style={styles.textOnlyCaption}>{post.caption}</Text>
        </LinearGradient>
      )}
      <LinearGradient
        colors={["rgba(0,0,0,0.45)", "transparent"]}
        style={[styles.scrimTop, { height: insets.top + 120 }]}
      />
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.6)"]}
        style={[styles.scrimBottom, { height: insets.bottom + 220 }]}
      />

      <HeaderPill
        top={insets.top + 12}
        avatar={authorPhoto ? { uri: authorPhoto } : undefined}
        gradient={["#4C29B3", "#34659E"]}
        initials={initials}
        name={authorName}
        nameBadge={isCreatorAuthor ? <Badge id="creator" size="sm" /> : undefined}
        tagLabel="Your Post"
        tagColor="#248B3E"
        time={timeAgo(post.timestamp)}
      />

      <View style={[styles.bottomWrap, { bottom: insets.bottom + 18 }]}>
        {!!post.location?.trim() && (
          <View style={styles.venueChip}>
            <Feather name="map-pin" size={12} color="#fff" />
            <Text style={styles.venueText} numberOfLines={1}>{post.location.trim()}</Text>
          </View>
        )}
        {!!post.caption && !!media && (
          <View style={styles.captionCard}>
            <Text style={styles.caption} numberOfLines={3}>{post.caption}</Text>
          </View>
        )}
        <ActionBar
          isLiked={isLiked}
          likeCount={isLiked ? 1 : 0}
          commentCount={commentCount}
          isSaved={isSaved}
          saveCount={isSaved ? 1 : 0}
          onLike={onLike}
          onSave={onSave}
          onOpenComments={onOpenComments}
        />
      </View>
    </View>
  );
}

function FeedPage({
  post,
  active,
  insets,
  isLiked,
  isSaved,
  isMatch,
  following,
  commentCount,
  onLike,
  onSave,
  onToggleFollow,
  onShare,
  hasVibed,
  onVibe,
  onProfilePress,
  onOpenComments,
}: {
  post: FeedPost;
  active: boolean;
  insets: { top: number; bottom: number };
  isLiked: boolean;
  isSaved: boolean;
  isMatch: boolean;
  following: boolean;
  commentCount: number;
  onLike: () => void;
  onSave: () => void;
  onToggleFollow: () => void;
  onShare: () => void;
  hasVibed: boolean;
  onVibe: () => void;
  onProfilePress: () => void;
  onOpenComments: () => void;
}) {
  const initials = post.coupleNames[0][0].toUpperCase() + post.coupleNames[1][0].toUpperCase();
  const tagColor = TAG_COLORS[post.type] ?? "#4C29B3";
  const avatar = coupleImage(post.couplePhotoUrl);
  const videoSrc = post.mediaKind === "video" ? mediaVideo(post.mediaUrl) : undefined;
  const imageSrc: ImageSourcePropType | undefined =
    post.mediaKind !== "video" ? mediaImage(post.mediaUrl) : undefined;
  const hasMedia = !!post.mediaUrl && (!!videoSrc || !!imageSrc);

  // Tap gestures: double-tap → like, triple-tap → open comments.
  const tapCount = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartScale = useRef(new Animated.Value(0)).current;
  const heartOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    return () => {
      if (tapTimer.current) clearTimeout(tapTimer.current);
    };
  }, []);

  function burstHeart() {
    heartScale.setValue(0.4);
    heartOpacity.setValue(1);
    Animated.parallel([
      Animated.spring(heartScale, { toValue: 1, friction: 4, useNativeDriver: true }),
      Animated.timing(heartOpacity, {
        toValue: 0,
        duration: 650,
        delay: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }

  function handleTap() {
    tapCount.current += 1;
    if (tapTimer.current) clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(() => {
      const count = tapCount.current;
      tapCount.current = 0;
      if (count >= 3) {
        onOpenComments();
      } else if (count === 2) {
        if (!isLiked) onLike();
        burstHeart();
      }
      // single tap: no action
    }, 280);
  }

  return (
    <View style={styles.page}>
      {hasMedia && videoSrc ? (
        <ViewerVideo
          source={videoSrc}
          active={active}
          contentFit={viewerFit({ width: post.mediaWidth, height: post.mediaHeight })}
        />
      ) : hasMedia && imageSrc ? (
        <Image
          source={imageSrc}
          style={StyleSheet.absoluteFill}
          contentFit={viewerFit({ width: post.mediaWidth, height: post.mediaHeight })}
        />
      ) : (
        <LinearGradient colors={post.gradientColors as [string, string]} style={styles.textOnly}>
          <Text style={styles.textOnlyCaption}>{post.content}</Text>
        </LinearGradient>
      )}
      <LinearGradient
        colors={["rgba(0,0,0,0.45)", "transparent"]}
        style={[styles.scrimTop, { height: insets.top + 120 }]}
      />
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.6)"]}
        style={[styles.scrimBottom, { height: insets.bottom + 240 }]}
      />

      <Pressable style={StyleSheet.absoluteFill} onPress={handleTap} />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.heartBurst,
          { opacity: heartOpacity, transform: [{ scale: heartScale }] },
        ]}
      >
        <Feather name="heart" size={110} color="#fff" />
      </Animated.View>

      <HeaderPill
        top={insets.top + 12}
        avatar={avatar}
        gradient={post.gradientColors as [string, string]}
        initials={initials}
        name={`${post.coupleNames[0]} & ${post.coupleNames[1]}`}
        tagLabel={post.tag}
        tagColor={tagColor}
        time={post.timeAgo}
        onPress={onProfilePress}
        right={
          <TouchableOpacity
            onPress={onToggleFollow}
            activeOpacity={0.85}
            style={[styles.followChip, following && styles.followChipActive]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name={following ? "check" : "user-plus"}
              size={13}
              color={following ? "#4C29B3" : "#fff"}
            />
            <Text style={[styles.followChipText, following && styles.followChipTextActive]}>
              {following ? "Following" : "Follow"}
            </Text>
          </TouchableOpacity>
        }
      />

      <View style={[styles.bottomWrap, { bottom: insets.bottom + 18 }]}>
        {!!post.venue && (
          <View style={styles.venueChip}>
            <Feather name="map-pin" size={12} color="#fff" />
            <Text style={styles.venueText} numberOfLines={1}>{post.venue}</Text>
          </View>
        )}
        {!!post.content && hasMedia && (
          <View style={styles.captionCard}>
            <Text style={styles.caption} numberOfLines={3}>{post.content}</Text>
          </View>
        )}
        <ActionBar
          isLiked={isLiked}
          likeCount={post.likes + (isLiked ? 1 : 0)}
          commentCount={commentCount}
          isSaved={isSaved}
          saveCount={post.saved + (isSaved ? 1 : 0)}
          onLike={onLike}
          onSave={onSave}
          onOpenComments={onOpenComments}
          primary={
            hasVibed
              ? { label: "Share", icon: "share-2", onPress: onShare }
              : { label: "Vibe", icon: "zap", onPress: onVibe }
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  page: { flex: 1, backgroundColor: "#0B0B10" },

  scrimTop: { position: "absolute", top: 0, left: 0, right: 0 },
  scrimBottom: { position: "absolute", bottom: 0, left: 0, right: 0 },

  heartBurst: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },

  textOnly: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", padding: 32 },
  textOnlyCaption: { color: "#fff", fontSize: 22, fontFamily: "Inter_600SemiBold", textAlign: "center", lineHeight: 30 },

  closeBtn: {
    position: "absolute",
    left: 16,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },

  headerPill: {
    position: "absolute",
    left: 68,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 7,
  },
  headerLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 },
  avatarImg: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#ECE7F6", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.9)" },
  avatarGrad: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.9)" },
  avatarText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  authorNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  authorName: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2, flexShrink: 1 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  tagDot: { width: 6, height: 6, borderRadius: 3 },
  tagText: { color: "rgba(255,255,255,0.9)", fontSize: 11, fontFamily: "Inter_500Medium", maxWidth: 110 },
  metaDivider: { color: "rgba(255,255,255,0.7)", fontSize: 11 },
  metaText: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontFamily: "Inter_500Medium" },

  followChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 11, paddingVertical: 7, borderRadius: 18,
    backgroundColor: "#4C29B3",
  },
  followChipActive: { backgroundColor: "#F2ECFF" },
  followChipText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  followChipTextActive: { color: "#4C29B3" },

  bottomWrap: { position: "absolute", left: 16, right: 16, gap: 10 },

  venueChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 2,
  },
  venueText: { color: "#fff", fontSize: 12, fontFamily: "Inter_500Medium", maxWidth: 220 },

  captionCard: {
    paddingVertical: 2,
  },
  caption: { color: "#fff", fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },

  actionBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    paddingVertical: 6,
  },
  actionItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionCount: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#4C29B3",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  primaryBtnText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
