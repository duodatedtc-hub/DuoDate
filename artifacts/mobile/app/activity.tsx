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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PageHeader from "@/components/PageHeader";
import PostViewer, { type ViewerItem } from "@/components/PostViewer";
import PostComments from "@/components/PostComments";
import ShareSheet from "@/components/ShareSheet";
import VibePickerSheet from "@/components/VibePickerSheet";
import { useApp } from "@/context/AppContext";
import { FEED_POSTS, type FeedPost } from "@/data/feedData";
import { coupleImage } from "@/data/imageAssets";

const PURPLE = "#4C29B3";
const BORDER = "#000000";

type Tab = "liked" | "saved";

export default function ActivityScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    postLikes,
    postSaves,
    togglePostLike,
    togglePostSave,
    matches,
    postComments,
    addPostComment,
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

  const feedById = useMemo(
    () => new Map(FEED_POSTS.map((p) => [p.id, p])),
    [],
  );

  // Preserve tap order (most recent first, as stored) and resolve to live posts.
  const likedPosts = useMemo(
    () => postLikes.map((id) => feedById.get(id)).filter((p): p is FeedPost => !!p),
    [postLikes, feedById],
  );
  const savedPosts = useMemo(
    () => postSaves.map((id) => feedById.get(id)).filter((p): p is FeedPost => !!p),
    [postSaves, feedById],
  );

  const posts = tab === "liked" ? likedPosts : savedPosts;

  const likedSet = useMemo(() => new Set(postLikes), [postLikes]);
  const savedSet = useMemo(() => new Set(postSaves), [postSaves]);
  const viewerItems = useMemo<ViewerItem[]>(
    () => posts.map((post) => ({ kind: "feed" as const, post })),
    [posts],
  );

  const myName = profile ? `${profile.name1} & ${profile.name2}` : "You & Partner";

  function handleToggleFollow(coupleId: string) {
    if (isFollowing(coupleId)) unfollowCouple(coupleId);
    else followCouple(coupleId);
  }

  function handleRemove(id: string) {
    if (tab === "liked") togglePostLike(id);
    else togglePostSave(id);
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
            onPress={() => router.push("/bucket-list" as any)}
          >
            <View style={[s.collectionIcon, { backgroundColor: "rgba(76,41,179,0.08)" }]}>
              <Feather name="check-square" size={19} color={PURPLE} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.collectionTitle}>Bucket List</Text>
              <Text style={s.collectionSub}>Shared goals & adventures to tick off</Text>
            </View>
            <Feather name="chevron-right" size={18} color={BORDER} />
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
            <Feather name="chevron-right" size={18} color={BORDER} />
          </TouchableOpacity>
        </View>

        {/* History */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>History</Text>
          <View style={s.tabs}>
            <TouchableOpacity
              style={[s.tab, tab === "liked" && s.tabActive]}
              activeOpacity={0.8}
              onPress={() => setTab("liked")}
            >
              <Feather name="heart" size={14} color={tab === "liked" ? "#FFFFFF" : BORDER} />
              <Text style={[s.tabText, tab === "liked" && s.tabTextActive]}>
                Liked ({likedPosts.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.tab, tab === "saved" && s.tabActive]}
              activeOpacity={0.8}
              onPress={() => setTab("saved")}
            >
              <Feather name="bookmark" size={14} color={tab === "saved" ? "#FFFFFF" : BORDER} />
              <Text style={[s.tabText, tab === "saved" && s.tabTextActive]}>
                Saved ({savedPosts.length})
              </Text>
            </TouchableOpacity>
          </View>

          {posts.length === 0 ? (
            <View style={s.empty}>
              <Feather
                name={tab === "liked" ? "heart" : "bookmark"}
                size={26}
                color={BORDER}
                style={{ opacity: 0.25 }}
              />
              <Text style={s.emptyText}>
                {tab === "liked"
                  ? "No liked posts yet. Tap the heart on posts you love."
                  : "No saved posts yet. Tap the bookmark to save posts for later."}
              </Text>
            </View>
          ) : (
            posts.map((post, index) => (
              <TouchableOpacity
                key={post.id}
                style={s.postRow}
                activeOpacity={0.75}
                onPress={() => setViewerIndex(index)}
              >
                {post.couplePhotoUrl ? (
                  <Image source={coupleImage(post.couplePhotoUrl)!} style={s.postAvatar} />
                ) : (
                  <View style={s.postAvatarFallback}>
                    <Text style={s.postInitials}>
                      {(post.coupleNames[0][0] + post.coupleNames[1][0]).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={s.postAuthor}>
                    {post.coupleNames[0]} & {post.coupleNames[1]}
                  </Text>
                  <Text style={s.postContent} numberOfLines={2}>
                    {post.content}
                  </Text>
                  {post.venue ? (
                    <View style={s.venueRow}>
                      <Feather name="map-pin" size={11} color={BORDER} />
                      <Text style={s.venueText}>{post.venue}</Text>
                    </View>
                  ) : null}
                </View>
                <TouchableOpacity
                  style={s.removeBtn}
                  activeOpacity={0.7}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  onPress={() => handleRemove(post.id)}
                >
                  <Feather name="x" size={16} color={BORDER} />
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          )}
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
        onAdd={(text) => commentsPost && addPostComment(commentsPost.id, text)}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },

  section: { paddingHorizontal: 20, paddingTop: 22 },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: BORDER,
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
    borderColor: BORDER,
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
  collectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: BORDER },
  collectionSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: BORDER,
    opacity: 0.5,
    marginTop: 2,
  },

  tabs: { flexDirection: "row", gap: 10, marginBottom: 16 },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    paddingVertical: 10,
  },
  tabActive: { backgroundColor: PURPLE, borderColor: PURPLE },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: BORDER },
  tabTextActive: { color: "#FFFFFF" },

  empty: { alignItems: "center", gap: 12, paddingVertical: 40, paddingHorizontal: 30 },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: BORDER,
    opacity: 0.5,
    textAlign: "center",
    lineHeight: 19,
  },

  postRow: {
    flexDirection: "row",
    gap: 12,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  postAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: BORDER },
  postAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "rgba(76,41,179,0.08)",
  },
  postInitials: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: PURPLE },
  postAuthor: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: BORDER },
  postContent: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: BORDER,
    opacity: 0.75,
    marginTop: 2,
    lineHeight: 18,
  },
  venueRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  venueText: { fontSize: 12, fontFamily: "Inter_500Medium", color: BORDER, opacity: 0.7 },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#FFFFFF",
  },
});
