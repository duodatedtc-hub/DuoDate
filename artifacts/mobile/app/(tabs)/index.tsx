import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import StoryRing from "@/components/StoryRing";
import StoryViewer from "@/components/StoryViewer";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES, type Couple } from "@/data/mockData";
import { FEED_POSTS, type FeedPost } from "@/data/feedData";
import { useColors } from "@/hooks/useColors";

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
  const { matches } = useApp();

  const [viewedStories, setViewedStories] = useState<Set<string>>(new Set());
  const [activeStory, setActiveStory] = useState<Couple | null>(null);
  const [postLikes, setPostLikes] = useState<Set<string>>(new Set());
  const [postSaves, setPostSaves] = useState<Set<string>>(new Set());

  const topPad = Platform.OS === "web" ? 52 : insets.top;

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
        colors={["#1A0840", "#0D0020"]}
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
              onPress={() => router.push("/settings/notifications" as any)}
            >
              <Feather name="bell" size={18} color="rgba(255,255,255,0.7)" />
              <View style={ss.notifDot} />
            </TouchableOpacity>
            <TouchableOpacity
              style={ss.headerBtn}
              activeOpacity={0.8}
              onPress={() => router.push("/(tabs)/messages" as any)}
            >
              <Feather name="send" size={18} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* ── Stories ── */}
      <View style={ss.storiesSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={ss.storiesContent}
        >
          {MOCK_COUPLES.map((couple) => (
            <StoryRing
              key={couple.id}
              couple={couple}
              viewed={viewedStories.has(couple.id)}
              onPress={() => setActiveStory(couple)}
            />
          ))}
        </ScrollView>
      </View>
    </>
  );

  return (
    <View style={[ss.container, { backgroundColor: "#0D0020" }]}>
      <FlatList
        data={FEED_POSTS}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[ss.list, { paddingBottom: insets.bottom + 100 }]}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <FeedPostCard
            post={item}
            isLiked={postLikes.has(item.id)}
            isSaved={postSaves.has(item.id)}
            isMatch={matches.includes(item.coupleId)}
            onLike={() => togglePostLike(item.id)}
            onSave={() => togglePostSave(item.id)}
            onMessage={() => handleMessage(item.coupleId)}
            onProfilePress={() => router.push(`/couple/${item.coupleId}` as any)}
          />
        )}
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
    </View>
  );
}

function FeedPostCard({
  post,
  isLiked,
  isSaved,
  isMatch,
  onLike,
  onSave,
  onMessage,
  onProfilePress,
}: {
  post: FeedPost;
  isLiked: boolean;
  isSaved: boolean;
  isMatch: boolean;
  onLike: () => void;
  onSave: () => void;
  onMessage: () => void;
  onProfilePress: () => void;
}) {
  const initials = post.coupleNames[0][0].toUpperCase() + post.coupleNames[1][0].toUpperCase();
  const tagColor = TAG_COLORS[post.type] ?? "#6C3BFF";

  return (
    <View style={ss.postCard}>
      {/* Header */}
      <TouchableOpacity style={ss.postHeader} onPress={onProfilePress} activeOpacity={0.8}>
        {post.couplePhotoUrl ? (
          <Image source={{ uri: post.couplePhotoUrl }} style={ss.postAvatarPhoto} />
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
        <Text style={ss.postEmoji}>{post.emoji}</Text>
      </TouchableOpacity>

      {/* Caption */}
      <Text style={ss.postContent}>{post.content}</Text>

      {/* Media image */}
      {post.mediaUrl && (
        <TouchableOpacity activeOpacity={0.95} onPress={onProfilePress}>
          <Image
            source={{ uri: post.mediaUrl }}
            style={ss.postMedia}
            resizeMode="cover"
          />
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
          <Feather name="heart" size={17} color={isLiked ? "#FF3B30" : "rgba(255,255,255,0.4)"} />
          <Text style={[ss.actionCount, isLiked && { color: "#FF3B30" }]}>
            {post.likes + (isLiked ? 1 : 0)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={ss.actionBtn} onPress={onProfilePress} activeOpacity={0.7}>
          <Feather name="message-circle" size={17} color="rgba(255,255,255,0.4)" />
          <Text style={ss.actionCount}>{post.comments}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={ss.actionBtn} onPress={onMessage} activeOpacity={0.7}>
          <Feather
            name="send"
            size={17}
            color={isMatch ? "#6C3BFF" : "rgba(255,255,255,0.4)"}
          />
          <Text style={[ss.actionCount, isMatch && { color: "#9B7BFF" }]}>
            {isMatch ? "Message" : "Connect"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={[ss.actionBtn, ss.actionBtnRight]} onPress={onSave} activeOpacity={0.7}>
          <Feather name="bookmark" size={17} color={isSaved ? "#FF8C42" : "rgba(255,255,255,0.4)"} />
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
  header: { paddingHorizontal: 18, paddingBottom: 10 },
  headerInner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 8,
  },
  wordmark: { flexDirection: "row", alignItems: "center", gap: 6 },
  wordmarkGrad: { borderRadius: 4, paddingHorizontal: 2, paddingVertical: 1 },
  wordmarkText: { fontSize: 24, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.5 },
  wordmarkSpark: { fontSize: 14, color: "#FF8C42" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
    alignItems: "center", justifyContent: "center",
    position: "relative",
  },
  notifDot: {
    position: "absolute", top: 7, right: 7,
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: "#FF8C42",
    borderWidth: 1.5, borderColor: "#1A0840",
  },

  // Stories
  storiesSection: { paddingVertical: 6 },
  storiesContent: {
    paddingHorizontal: 14, paddingBottom: 4, gap: 10,
    flexDirection: "row", alignItems: "center",
  },

  // Post card
  postCard: {
    marginHorizontal: 14, marginBottom: 12,
    backgroundColor: "#140830", borderRadius: 20,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.15)",
    shadowColor: "#6C3BFF", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 12, elevation: 4,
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
  postNames: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#fff" },
  postMetaRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 3 },
  postTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  postTagText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  postTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.35)" },
  postEmoji: { fontSize: 22 },
  postContent: {
    fontSize: 14, fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.82)", lineHeight: 22,
    paddingHorizontal: 14, paddingBottom: 12,
  },

  // Media
  postMedia: {
    width: "100%",
    aspectRatio: 700 / 420,
  },
  mediaVenueOverlay: {
    position: "absolute",
    bottom: 10, left: 12,
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
  },
  mediaVenueText: {
    fontSize: 12, fontFamily: "Inter_500Medium", color: "#fff",
    maxWidth: 220,
  },

  // Venue chip (no-media fallback)
  venueRow: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(108,59,255,0.1)", borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 7,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.2)",
    marginHorizontal: 14, marginBottom: 10,
  },
  venueText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#9B7BFF" },

  // Actions
  postActions: {
    flexDirection: "row", alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.08)",
    paddingVertical: 12, paddingHorizontal: 14, gap: 0,
  },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 5, marginRight: 18 },
  actionBtnRight: { marginRight: 0, marginLeft: "auto" },
  actionCount: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.4)" },

  feedFooter: { alignItems: "center", paddingVertical: 24 },
  feedFooterText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.2)" },
});
