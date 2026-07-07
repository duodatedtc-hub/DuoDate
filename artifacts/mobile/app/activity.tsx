import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PageHeader from "@/components/PageHeader";
import PostViewer, { type ViewerItem } from "@/components/PostViewer";
import PostComments from "@/components/PostComments";
import ShareSheet from "@/components/ShareSheet";
import VibePickerSheet from "@/components/VibePickerSheet";
import { useApp, type CommentRef } from "@/context/AppContext";
import { FEED_POSTS, type FeedPost } from "@/data/feedData";
import { coupleImage, mediaImage } from "@/data/imageAssets";


type Tab = "liked" | "saved" | "comments" | "likedComments";

const SOURCE_LABEL: Record<CommentRef["source"], string> = {
  feed: "Community",
  recommendation: "Interests & Recommendations",
  business: "Business Feed",
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function ActivityScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const {
    postLikes,
    postSaves,
    togglePostLike,
    togglePostSave,
    matches,
    postComments,
    addPostComment,
    likedComments,
    myComments,
    toggleCommentLike,
    isCommentLiked,
    profile,
    isFollowing,
    followCouple,
    unfollowCouple,
    hasVibed,
    sendVibe,
  } = useApp();
  const [tab, setTab] = useState<Tab>("liked");
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [sharePost, setSharePost] = useState<FeedPost | null>(null);
  const [vibeTarget, setVibeTarget] = useState<{ coupleId: string; coupleName: string } | null>(null);
  const [commentsPost, setCommentsPost] = useState<{ id: string; title: string } | null>(null);

  const feedById = useMemo(() => new Map(FEED_POSTS.map((p) => [p.id, p])), []);

  // Preserve tap order (most recent first, as stored) and resolve to live posts.
  const likedPosts = useMemo(
    () => postLikes.map((id) => feedById.get(id)).filter((p): p is FeedPost => !!p),
    [postLikes, feedById],
  );
  const savedPosts = useMemo(
    () => postSaves.map((id) => feedById.get(id)).filter((p): p is FeedPost => !!p),
    [postSaves, feedById],
  );

  const gridPosts = tab === "saved" ? savedPosts : likedPosts;

  const likedSet = useMemo(() => new Set(postLikes), [postLikes]);
  const savedSet = useMemo(() => new Set(postSaves), [postSaves]);
  const viewerItems = useMemo<ViewerItem[]>(
    () => gridPosts.map((post) => ({ kind: "feed" as const, post })),
    [gridPosts],
  );

  const myName = profile ? `${profile.name1} & ${profile.name2}` : "You & Partner";

  const GAP = 3;
  const cell = (width - 40 - GAP * 2) / 3;

  function handleToggleFollow(coupleId: string) {
    if (isFollowing(coupleId)) unfollowCouple(coupleId);
    else followCouple(coupleId);
  }

  function commentToRef(c: { id: string; postId: string; author: string; text: string; timestamp: string }): CommentRef {
    return {
      id: c.id,
      author: c.author,
      text: c.text,
      timestamp: c.timestamp,
      source: "feed",
      targetId: c.postId,
      targetTitle: commentsPost?.title ?? "a community post",
      savedAt: new Date().toISOString(),
    };
  }

  function renderGrid(posts: FeedPost[]) {
    if (posts.length === 0) {
      return (
        <View style={s.empty}>
          <Feather
            name={tab === "liked" ? "heart" : "bookmark"}
            size={26}
            color={activeColors().border}
            style={{ opacity: 0.25 }}
          />
          <Text style={s.emptyText}>
            {tab === "liked"
              ? "No liked posts yet. Tap the heart on posts you love."
              : "No saved posts yet. Tap the bookmark to save posts for later."}
          </Text>
        </View>
      );
    }
    return (
      <View style={s.grid}>
        {posts.map((post, index) => {
          const isVideo = post.mediaKind === "video";
          // For image posts show the post media; fall back to the couple photo.
          const src =
            !isVideo && post.mediaUrl
              ? (mediaImage(post.mediaUrl) ?? coupleImage(post.mediaUrl) ?? coupleImage(post.couplePhotoUrl))
              : coupleImage(post.couplePhotoUrl);
          return (
            <TouchableOpacity
              key={post.id}
              style={[s.cell, { width: cell, height: cell }]}
              activeOpacity={0.85}
              onPress={() => setViewerIndex(index)}
            >
              {src ? (
                <Image source={src} style={s.cellImg} />
              ) : (
                <View style={[s.cellFallback, { backgroundColor: post.gradientColors[0] }]}>
                  <Text style={s.cellEmoji}>{post.emoji}</Text>
                </View>
              )}
              {isVideo ? (
                <View style={s.cellBadge}>
                  <Feather name="play" size={11} color="#fff" />
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }

  function renderComments(items: CommentRef[], liked: boolean) {
    if (items.length === 0) {
      return (
        <View style={s.empty}>
          <Feather name="message-circle" size={26} color={activeColors().border} style={{ opacity: 0.25 }} />
          <Text style={s.emptyText}>
            {liked
              ? "No liked comments yet. Tap the heart on a comment to save it here."
              : "No comments yet. Comments you post will show up here."}
          </Text>
        </View>
      );
    }
    return items.map((c) => (
      <View key={c.id} style={s.commentCard}>
        <View style={s.commentTop}>
          <Text style={s.commentAuthor} numberOfLines={1}>{c.author}</Text>
          <Text style={s.commentTime}>{timeAgo(c.timestamp)}</Text>
        </View>
        <Text style={s.commentText}>{c.text}</Text>
        <View style={s.commentMeta}>
          <View style={s.sourceChip}>
            <Text style={s.sourceChipText}>{SOURCE_LABEL[c.source]}</Text>
          </View>
          <Text style={s.commentTarget} numberOfLines={1}>on {c.targetTitle}</Text>
          {liked ? (
            <TouchableOpacity
              style={s.unlikeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => toggleCommentLike(c)}
            >
              <Feather name="heart" size={15} color="#B32922" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    ));
  }

  return (
    <View style={s.container}>
      <PageHeader title="Activity" subtitle="Your likes, saves & collections" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Collections */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>Collections</Text>
          <TouchableOpacity
            style={s.collectionRow}
            activeOpacity={0.75}
            onPress={() => router.push("/post-history" as any)}
          >
            <View style={[s.collectionIcon, { backgroundColor: "rgba(76,41,179,0.08)" }]}>
              <Feather name="grid" size={19} color={activeColors().primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.collectionTitle}>Post History</Text>
              <Text style={s.collectionSub}>Everything you've shared, by category</Text>
            </View>
            <Feather name="chevron-right" size={18} color={activeColors().border} />
          </TouchableOpacity>

          <TouchableOpacity
            style={s.collectionRow}
            activeOpacity={0.75}
            onPress={() => router.push("/bucket-list" as any)}
          >
            <View style={[s.collectionIcon, { backgroundColor: "rgba(76,41,179,0.08)" }]}>
              <Feather name="check-square" size={19} color={activeColors().primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.collectionTitle}>Bucket List</Text>
              <Text style={s.collectionSub}>Shared goals & adventures to tick off</Text>
            </View>
            <Feather name="chevron-right" size={18} color={activeColors().border} />
          </TouchableOpacity>

          <TouchableOpacity
            style={s.collectionRow}
            activeOpacity={0.75}
            onPress={() => router.push("/passport" as any)}
          >
            <View style={[s.collectionIcon, { backgroundColor: "rgba(179,98,46,0.08)" }]}>
              <Feather name="award" size={19} color="#B3622E" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.collectionTitle}>Passport</Text>
              <Text style={s.collectionSub}>Collect a stamp for every experience</Text>
            </View>
            <Feather name="chevron-right" size={18} color={activeColors().border} />
          </TouchableOpacity>
        </View>

        {/* History */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>History</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.tabs}
          >
            <TabButton icon="heart" label={`Liked (${likedPosts.length})`} active={tab === "liked"} onPress={() => setTab("liked")} />
            <TabButton icon="bookmark" label={`Saved (${savedPosts.length})`} active={tab === "saved"} onPress={() => setTab("saved")} />
            <TabButton icon="message-circle" label={`Comments (${myComments.length})`} active={tab === "comments"} onPress={() => setTab("comments")} />
            <TabButton icon="heart" label={`Liked comments (${likedComments.length})`} active={tab === "likedComments"} onPress={() => setTab("likedComments")} />
          </ScrollView>

          {tab === "liked" || tab === "saved"
            ? renderGrid(gridPosts)
            : tab === "comments"
              ? renderComments(myComments, false)
              : renderComments(likedComments, true)}
        </View>
      </ScrollView>

      <PostViewer
        visible={viewerIndex !== null}
        items={viewerItems}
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
        onShare={(post) => setSharePost(post)}
        hasVibed={hasVibed}
        onVibe={(post) =>
          setVibeTarget({
            coupleId: post.coupleId,
            coupleName: `${post.coupleNames[0]} & ${post.coupleNames[1]}`,
          })
        }
        onProfilePress={(coupleId) => router.push(`/couple/${coupleId}` as any)}
      />

      <ShareSheet post={sharePost} onClose={() => setSharePost(null)} />

      <VibePickerSheet
        visible={vibeTarget !== null}
        coupleName={vibeTarget?.coupleName ?? ""}
        onClose={() => setVibeTarget(null)}
        onSend={(vibeId) => {
          if (vibeTarget) sendVibe(vibeTarget.coupleId, vibeId);
          setVibeTarget(null);
        }}
      />

      <PostComments
        visible={commentsPost !== null}
        onClose={() => setCommentsPost(null)}
        comments={commentsPost ? postComments[commentsPost.id] ?? [] : []}
        coupleNames={commentsPost?.title ?? ""}
        onAdd={(text) => commentsPost && addPostComment(commentsPost.id, text, commentsPost.title)}
        isLiked={isCommentLiked}
        onToggleLike={(c) => toggleCommentLike(commentToRef(c))}
      />
    </View>
  );
}

function TabButton({
  icon,
  label,
  active,
  onPress,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={[s.tab, active && s.tabActive]} activeOpacity={0.8} onPress={onPress}>
      <Feather name={icon} size={14} color={active ? "#FFFFFF" : activeColors().border} />
      <Text style={[s.tabText, active && s.tabTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },

  section: { paddingHorizontal: 20, paddingTop: 22 },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: activeColors().border,
    opacity: 0.5,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },

  collectionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  collectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  collectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: activeColors().border },
  collectionSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: activeColors().border,
    opacity: 0.5,
    marginTop: 2,
  },

  tabs: { flexDirection: "row", gap: 8, marginBottom: 16, paddingRight: 8 },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  tabActive: { backgroundColor: activeColors().primary, borderColor: activeColors().primary },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: activeColors().border },
  tabTextActive: { color: "#FFFFFF" },

  empty: { alignItems: "center", gap: 12, paddingVertical: 40, paddingHorizontal: 30 },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: activeColors().border,
    opacity: 0.5,
    textAlign: "center",
    lineHeight: 19,
  },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 3 },
  cell: {
    borderRadius: 6,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.muted,
  },
  cellImg: { width: "100%", height: "100%" },
  cellFallback: { flex: 1, alignItems: "center", justifyContent: "center" },
  cellEmoji: { fontSize: 26 },
  cellBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },

  commentCard: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  commentTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  commentAuthor: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().border },
  commentTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: activeColors().border, opacity: 0.45 },
  commentText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: activeColors().border,
    lineHeight: 20,
    marginTop: 6,
  },
  commentMeta: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  sourceChip: {
    borderWidth: 1,
    borderColor: activeColors().primary,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  sourceChipText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  commentTarget: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: activeColors().border, opacity: 0.55 },
  unlikeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: activeColors().border,
  },
}));
