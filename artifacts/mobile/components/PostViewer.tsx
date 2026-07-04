import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ImageSourcePropType,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { type UserPost } from "@/context/AppContext";
import { type FeedPost } from "@/data/feedData";
import { coupleImage, mediaImage, mediaVideo } from "@/data/imageAssets";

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
  onMessage: (coupleId: string) => void;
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
  onMessage,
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
      <View style={{ width: W, height: H, backgroundColor: "#000" }}>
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
            onMessage={() => onMessage(item.post.coupleId)}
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
      animationType="fade"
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
          style={[styles.closeBtn, { top: insets.top + 8 }]}
          onPress={onClose}
          activeOpacity={0.85}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="chevron-down" size={26} color="#fff" />
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

function ViewerVideo({
  source,
  active,
}: {
  source: number | { uri: string };
  active: boolean;
}) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);
  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

function Overlays() {
  return (
    <>
      <LinearGradient
        colors={["rgba(0,0,0,0.55)", "rgba(0,0,0,0)"]}
        style={styles.topShade}
        pointerEvents="none"
      />
      <LinearGradient
        colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.8)"]}
        style={styles.bottomShade}
        pointerEvents="none"
      />
    </>
  );
}

function ActionRail({
  bottom,
  isLiked,
  likeCount,
  commentCount,
  isSaved,
  saveCount,
  onLike,
  onSave,
  onOpenComments,
  showMessage,
  isMatch,
  onMessage,
}: {
  bottom: number;
  isLiked: boolean;
  likeCount: number;
  commentCount: number;
  isSaved: boolean;
  saveCount: number;
  onLike: () => void;
  onSave: () => void;
  onOpenComments: () => void;
  showMessage?: boolean;
  isMatch?: boolean;
  onMessage?: () => void;
}) {
  return (
    <View style={[styles.rail, { bottom }]}>
      <TouchableOpacity style={styles.railBtn} onPress={onLike} activeOpacity={0.8}>
        <Feather name="heart" size={28} color={isLiked ? "#FF5468" : "#fff"} />
        <Text style={styles.railCount}>{likeCount}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.railBtn} onPress={onOpenComments} activeOpacity={0.8}>
        <Feather name="message-circle" size={28} color="#fff" />
        <Text style={styles.railCount}>{commentCount}</Text>
      </TouchableOpacity>
      {showMessage && onMessage ? (
        <TouchableOpacity style={styles.railBtn} onPress={onMessage} activeOpacity={0.8}>
          <Feather name="send" size={26} color="#fff" />
          <Text style={styles.railCount}>{isMatch ? "Message" : "Connect"}</Text>
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity style={styles.railBtn} onPress={onSave} activeOpacity={0.8}>
        <Feather name="bookmark" size={26} color={isSaved ? "#FFB24C" : "#fff"} />
        <Text style={styles.railCount}>{saveCount}</Text>
      </TouchableOpacity>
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
  const media = post.mediaItems?.length ? post.mediaItems[0] : post.media;
  const parts = authorName.split("&").map((p) => p.trim()).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? "Y") + (parts[1]?.[0] ?? "")).toUpperCase();
  const bottomPad = insets.bottom + 20;

  return (
    <View style={StyleSheet.absoluteFill}>
      {media ? (
        media.kind === "video" ? (
          <ViewerVideo source={{ uri: media.uri }} active={active} />
        ) : (
          <Image source={{ uri: media.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        )
      ) : (
        <LinearGradient colors={["#4C29B3", "#34659E"]} style={StyleSheet.absoluteFill} />
      )}
      <Overlays />

      <ActionRail
        bottom={bottomPad + 70}
        isLiked={isLiked}
        likeCount={isLiked ? 1 : 0}
        commentCount={commentCount}
        isSaved={isSaved}
        saveCount={isSaved ? 1 : 0}
        onLike={onLike}
        onSave={onSave}
        onOpenComments={onOpenComments}
      />

      <View style={[styles.footer, { paddingBottom: bottomPad }]}>
        <View style={styles.authorRow}>
          {authorPhoto ? (
            <Image source={{ uri: authorPhoto }} style={styles.avatarImg} />
          ) : (
            <LinearGradient colors={["#4C29B3", "#34659E"]} style={styles.avatarGrad}>
              <Text style={styles.avatarText}>{initials}</Text>
            </LinearGradient>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.authorName} numberOfLines={1}>{authorName}</Text>
            <Text style={styles.metaText}>Your Post · {timeAgo(post.timestamp)}</Text>
          </View>
        </View>
        {!!post.caption && (
          <Text style={styles.caption} numberOfLines={4}>{post.caption}</Text>
        )}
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
  onMessage,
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
  onMessage: () => void;
  onProfilePress: () => void;
  onOpenComments: () => void;
}) {
  const initials = post.coupleNames[0][0].toUpperCase() + post.coupleNames[1][0].toUpperCase();
  const tagColor = TAG_COLORS[post.type] ?? "#4C29B3";
  const avatar = coupleImage(post.couplePhotoUrl);
  const bottomPad = insets.bottom + 20;
  const videoSrc = post.mediaKind === "video" ? mediaVideo(post.mediaUrl) : undefined;
  const imageSrc: ImageSourcePropType | undefined =
    post.mediaKind !== "video" ? mediaImage(post.mediaUrl) : undefined;

  return (
    <View style={StyleSheet.absoluteFill}>
      {post.mediaUrl && videoSrc ? (
        <ViewerVideo source={videoSrc} active={active} />
      ) : post.mediaUrl && imageSrc ? (
        <Image source={imageSrc} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <LinearGradient colors={post.gradientColors as [string, string]} style={StyleSheet.absoluteFill} />
      )}
      <Overlays />

      <ActionRail
        bottom={bottomPad + 70}
        isLiked={isLiked}
        likeCount={post.likes + (isLiked ? 1 : 0)}
        commentCount={commentCount}
        isSaved={isSaved}
        saveCount={post.saved + (isSaved ? 1 : 0)}
        onLike={onLike}
        onSave={onSave}
        onOpenComments={onOpenComments}
        showMessage
        isMatch={isMatch}
        onMessage={onMessage}
      />

      <View style={[styles.footer, { paddingBottom: bottomPad }]}>
        <View style={styles.authorRow}>
          <TouchableOpacity onPress={onProfilePress} activeOpacity={0.85} style={styles.authorTap}>
            {avatar ? (
              <Image source={avatar} style={styles.avatarImg} />
            ) : (
              <LinearGradient colors={post.gradientColors as [string, string]} style={styles.avatarGrad}>
                <Text style={styles.avatarText}>{initials}</Text>
              </LinearGradient>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.authorName} numberOfLines={1}>
                {post.coupleNames[0]} & {post.coupleNames[1]}
              </Text>
              <View style={styles.metaRow}>
                <View style={[styles.tag, { backgroundColor: tagColor }]}>
                  <Text style={styles.tagText} numberOfLines={1}>{post.tag}</Text>
                </View>
                <Text style={styles.metaText}>{post.timeAgo}</Text>
              </View>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onToggleFollow}
            activeOpacity={0.85}
            style={[styles.followChip, following && styles.followChipActive]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name={following ? "check" : "user-plus"} size={13} color="#fff" />
            <Text style={styles.followChipText}>{following ? "Following" : "Follow"}</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.caption} numberOfLines={4}>{post.content}</Text>
        {!!post.venue && (
          <View style={styles.venueRow}>
            <Feather name="map-pin" size={12} color="#fff" />
            <Text style={styles.venueText} numberOfLines={1}>{post.venue}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  closeBtn: {
    position: "absolute",
    left: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  topShade: { position: "absolute", top: 0, left: 0, right: 0, height: 130 },
  bottomShade: { position: "absolute", bottom: 0, left: 0, right: 0, height: 320 },

  rail: { position: "absolute", right: 12, alignItems: "center", gap: 20 },
  railBtn: { alignItems: "center", gap: 5, width: 62 },
  railCount: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },

  footer: { position: "absolute", left: 0, right: 74, bottom: 0, paddingHorizontal: 16, gap: 10 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  authorTap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  avatarImg: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#333" },
  avatarGrad: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  authorName: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 },
  metaText: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontFamily: "Inter_500Medium" },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, maxWidth: 150 },
  tagText: { color: "#fff", fontSize: 11, fontFamily: "Inter_600SemiBold" },
  followChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)",
  },
  followChipActive: { backgroundColor: "rgba(255,255,255,0.18)" },
  followChipText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  caption: { color: "#fff", fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  venueRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  venueText: { color: "rgba(255,255,255,0.9)", fontSize: 12, fontFamily: "Inter_500Medium" },
});
