import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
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
import { calcCompatibility } from "@/hooks/useCompatibility";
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
  const { profile, liked, passed, matches, isPremium } = useApp();

  const [viewedStories, setViewedStories] = useState<Set<string>>(new Set());
  const [activeStory, setActiveStory] = useState<Couple | null>(null);
  const [postLikes, setPostLikes] = useState<Set<string>>(new Set());
  const [postSaves, setPostSaves] = useState<Set<string>>(new Set());

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  const whoLikedYou = MOCK_COUPLES.filter(
    (c) => !liked.includes(c.id) && !passed.includes(c.id)
  ).slice(0, 6);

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
      {/* ── Header ── */}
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
            <TouchableOpacity style={ss.headerBtn} activeOpacity={0.8}>
              <Feather name="bell" size={18} color="rgba(255,255,255,0.7)" />
              <View style={ss.notifDot} />
            </TouchableOpacity>
            <TouchableOpacity style={ss.headerBtn} activeOpacity={0.8} onPress={() => router.push("/(tabs)/messages" as any)}>
              <Feather name="send" size={18} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
          </View>
        </View>
        <Text style={ss.headerSub}>South London · What's happening</Text>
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

      {/* ── Liked You (compact) ── */}
      {whoLikedYou.length > 0 && (
        <View style={ss.likedSection}>
          <View style={ss.likedHeader}>
            <View style={ss.likedHeaderLeft}>
              <View style={ss.likedDot} />
              <Text style={ss.likedTitle}>
                {whoLikedYou.length} couple{whoLikedYou.length !== 1 ? "s" : ""} liked you
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => { Haptics.selectionAsync(); router.push("/(tabs)/discover" as any); }}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={["#6C3BFF", "#4A90E2"]}
                style={ss.likedViewAll}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={ss.likedViewAllText}>{isPremium ? "View All" : "✦ Unlock"}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ss.likedScroll}>
            {whoLikedYou.map((couple, idx) => {
              const initials = couple.names[0][0] + couple.names[1][0];
              const compatScore = profile ? calcCompatibility(profile, couple) : null;
              return (
                <TouchableOpacity
                  key={couple.id}
                  style={ss.likedCard}
                  onPress={() => isPremium && router.push(`/couple/${couple.id}` as any)}
                  activeOpacity={isPremium ? 0.85 : 1}
                >
                  <View style={ss.likedAvatarWrap}>
                    <LinearGradient
                      colors={couple.gradientColors as [string, string]}
                      style={[ss.likedAvatar, !isPremium && ss.likedAvatarBlur]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Text style={ss.likedInitials}>{initials}</Text>
                    </LinearGradient>
                    {!isPremium && (
                      <View style={ss.likedLock}>
                        <Feather name="lock" size={10} color="#fff" />
                      </View>
                    )}
                    <View style={[ss.likedHeart, { backgroundColor: idx % 2 === 0 ? "#6C3BFF" : "#FF8C42" }]}>
                      <Text style={ss.likedHeartText}>♥</Text>
                    </View>
                  </View>
                  <Text style={ss.likedName} numberOfLines={1}>
                    {isPremium ? couple.names[0] : "???"}
                  </Text>
                  {isPremium && compatScore !== null && (
                    <Text style={ss.likedCompat}>{compatScore}%</Text>
                  )}
                </TouchableOpacity>
              );
            })}
            {!isPremium && (
              <TouchableOpacity style={ss.likedUnlockCard} activeOpacity={0.85}>
                <LinearGradient
                  colors={["rgba(108,59,255,0.2)", "rgba(74,144,226,0.2)"]}
                  style={ss.likedUnlockGrad}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={ss.likedUnlockIcon}>✦</Text>
                  <Text style={ss.likedUnlockText}>See{"\n"}all</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      )}

      {/* ── Feed section header ── */}
      <View style={ss.feedSectionHeader}>
        <View style={ss.feedSectionLine} />
        <Text style={ss.feedSectionTitle}>Community Feed</Text>
        <View style={ss.feedSectionLine} />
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
      {/* Header — tappable to open profile */}
      <TouchableOpacity style={ss.postHeader} onPress={onProfilePress} activeOpacity={0.8}>
        <LinearGradient
          colors={post.gradientColors as [string, string]}
          style={ss.postAvatar}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={ss.postAvatarText}>{initials}</Text>
        </LinearGradient>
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

      {/* Content */}
      <Text style={ss.postContent}>{post.content}</Text>

      {/* Venue chip */}
      {post.venue && (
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

        <TouchableOpacity style={ss.actionBtn} activeOpacity={0.7}>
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
  header: { paddingHorizontal: 18, paddingBottom: 12 },
  headerInner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 10,
  },
  wordmark: { flexDirection: "row", alignItems: "center", gap: 6 },
  wordmarkGrad: { borderRadius: 4, paddingHorizontal: 2, paddingVertical: 1 },
  wordmarkText: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.5 },
  wordmarkSpark: { fontSize: 16, color: "#FF8C42" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerBtn: {
    width: 38, height: 38, borderRadius: 19,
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
  headerSub: {
    fontSize: 12, fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.35)", marginTop: 4,
  },

  // Stories
  storiesSection: { paddingVertical: 8 },
  storiesContent: {
    paddingHorizontal: 14, paddingBottom: 4, gap: 10,
    flexDirection: "row", alignItems: "center",
  },

  // Liked You (compact)
  likedSection: { paddingBottom: 8 },
  likedHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, marginBottom: 10,
  },
  likedHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 7 },
  likedDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#FF8C42" },
  likedTitle: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff" },
  likedViewAll: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 },
  likedViewAllText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },
  likedScroll: { paddingHorizontal: 14, gap: 10, paddingBottom: 2 },
  likedCard: { alignItems: "center", gap: 4, width: 56 },
  likedAvatarWrap: { position: "relative" },
  likedAvatar: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "rgba(108,59,255,0.5)",
  },
  likedAvatarBlur: { opacity: 0.35 },
  likedInitials: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#fff" },
  likedLock: {
    position: "absolute",
    top: "50%", left: "50%",
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: "rgba(108,59,255,0.85)",
    alignItems: "center", justifyContent: "center",
    transform: [{ translateX: -10 }, { translateY: -10 }],
  },
  likedHeart: {
    position: "absolute", bottom: -2, right: -2,
    width: 16, height: 16, borderRadius: 8,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "#0D0020",
  },
  likedHeartText: { fontSize: 8, color: "#fff" },
  likedName: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.7)", textAlign: "center" },
  likedCompat: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#9B7BFF", textAlign: "center" },
  likedUnlockCard: { width: 56, alignItems: "center", justifyContent: "center", borderRadius: 12, overflow: "hidden" },
  likedUnlockGrad: {
    width: 56, height: 52, borderRadius: 12,
    alignItems: "center", justifyContent: "center", gap: 2,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.3)",
  },
  likedUnlockIcon: { fontSize: 12, color: "#9B7BFF" },
  likedUnlockText: { fontSize: 8, fontFamily: "Inter_700Bold", color: "#9B7BFF", textAlign: "center", lineHeight: 11 },

  // Feed section header
  feedSectionHeader: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 16, paddingVertical: 12,
  },
  feedSectionLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(255,255,255,0.1)" },
  feedSectionTitle: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 1.2, color: "rgba(255,255,255,0.35)", textTransform: "uppercase" },

  // Post card
  postCard: {
    marginHorizontal: 14, marginBottom: 14,
    backgroundColor: "#140830", borderRadius: 20, padding: 16, gap: 12,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.15)",
    shadowColor: "#6C3BFF", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 12, elevation: 4,
  },
  postHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  postAvatar: {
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
  postContent: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.82)", lineHeight: 22 },
  venueRow: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(108,59,255,0.1)", borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 7,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.2)",
  },
  venueText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#9B7BFF" },
  postActions: {
    flexDirection: "row", alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.08)",
    paddingTop: 12, gap: 0,
  },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 5, marginRight: 18 },
  actionBtnRight: { marginRight: 0, marginLeft: "auto" },
  actionCount: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.4)" },

  feedFooter: { alignItems: "center", paddingVertical: 24 },
  feedFooterText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.2)" },
});
