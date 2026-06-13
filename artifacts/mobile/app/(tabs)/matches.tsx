import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { notify } from "@/utils/dialog";
import type { CircleCategory } from "@/context/AppContext";
import { MOCK_COUPLES, type Couple } from "@/data/mockData";
import { FEED_POSTS, type FeedPost } from "@/data/feedData";
import { useColors } from "@/hooks/useColors";

const SEGMENTS = ["Matches", "Circles", "Feed"] as const;
type Segment = typeof SEGMENTS[number];
const CIRCLE_TABS: { key: CircleCategory; label: string; icon: string; color: string }[] = [
  { key: "social",   label: "Social",   icon: "users",    color: "#6C3BFF" },
  { key: "business", label: "Business", icon: "briefcase",color: "#4A90E2" },
  { key: "activity", label: "Activity", icon: "star",     color: "#FF8C42" },
];

export default function SocialScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [segment, setSegment] = useState<Segment>("Matches");
  const [circleTab, setCircleTab] = useState<CircleCategory>("social");
  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Social</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Your matches, circles, and community
        </Text>
      </View>

      {/* Segment control */}
      <View style={[styles.segmentWrap, { backgroundColor: colors.muted }]}>
        {SEGMENTS.map((seg) => (
          <TouchableOpacity
            key={seg}
            style={[
              styles.segmentBtn,
              segment === seg && [styles.segmentBtnActive, { backgroundColor: colors.card }],
            ]}
            onPress={() => { Haptics.selectionAsync(); setSegment(seg); }}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentText,
                { color: segment === seg ? colors.foreground : colors.mutedForeground },
                segment === seg && styles.segmentTextActive,
              ]}
            >
              {seg}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      {segment === "Matches" && <MatchesView colors={colors} />}
      {segment === "Circles" && (
        <CirclesView colors={colors} circleTab={circleTab} onTabChange={setCircleTab} />
      )}
      {segment === "Feed" && <FeedView colors={colors} insets={insets} />}
    </View>
  );
}

function MatchesView({ colors }: { colors: ReturnType<typeof useColors> }) {
  const router = useRouter();
  const { matches } = useApp();
  const matchedCouples = MOCK_COUPLES.filter((c) => matches.includes(c.id));

  return (
    <FlatList
      data={matchedCouples}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Feather name="heart" size={48} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No matches yet</Text>
          <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
            Start discovering couples and you'll see your matches here.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <TouchableOpacity
          style={[styles.card, { backgroundColor: colors.card }]}
          onPress={() => router.push(`/couple/${item.id}`)}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={item.gradientColors as [string, string]}
            style={styles.cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.cardInner}>
              <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{item.names[0][0]}{item.names[1][0]}</Text>
                </View>
                {item.verified && (
                  <View style={styles.verifiedBadge}>
                    <Feather name="check" size={10} color="#fff" />
                  </View>
                )}
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.coupleNames}>{item.names[0]} & {item.names[1]}</Text>
                <View style={styles.metaRow}>
                  <Feather name="map-pin" size={11} color="rgba(255,255,255,0.75)" />
                  <Text style={styles.metaText}>{item.distance}</Text>
                </View>
                <View style={styles.interestsRow}>
                  {item.interests.slice(0, 2).map((i) => (
                    <View key={i} style={styles.interestChip}>
                      <Text style={styles.interestText}>{i}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <TouchableOpacity
                style={styles.chatButton}
                onPress={(e) => { e.stopPropagation(); router.push(`/chat/${item.id}`); }}
                activeOpacity={0.8}
              >
                <Feather name="message-circle" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      )}
    />
  );
}

function CirclesView({
  colors,
  circleTab,
  onTabChange,
}: {
  colors: ReturnType<typeof useColors>;
  circleTab: CircleCategory;
  onTabChange: (t: CircleCategory) => void;
}) {
  const { matches, circles, addToCircle, removeFromCircle } = useApp();
  const matchedCouples = MOCK_COUPLES.filter((c) => matches.includes(c.id));
  const activeCircle = CIRCLE_TABS.find((t) => t.key === circleTab)!;
  const circleMembers = circles[circleTab] ?? [];

  return (
    <View style={{ flex: 1 }}>
      {/* Circle sub-tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.circleTabs}
      >
        {CIRCLE_TABS.map((tab) => {
          const active = circleTab === tab.key;
          const count = (circles[tab.key] ?? []).length;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.circleTabBtn,
                {
                  backgroundColor: active ? tab.color : colors.muted,
                  borderColor: active ? tab.color : colors.border,
                },
              ]}
              onPress={() => { Haptics.selectionAsync(); onTabChange(tab.key); }}
              activeOpacity={0.8}
            >
              <Feather name={tab.icon as "users"} size={14} color={active ? "#fff" : colors.mutedForeground} />
              <Text style={[styles.circleTabText, { color: active ? "#fff" : colors.mutedForeground }]}>
                {tab.label}
              </Text>
              {count > 0 && (
                <View style={[styles.circleBadge, { backgroundColor: active ? "rgba(255,255,255,0.3)" : tab.color }]}>
                  <Text style={styles.circleBadgeText}>{count}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.circleContent} showsVerticalScrollIndicator={false}>
        {/* Circle description */}
        <View style={[styles.circleDescCard, { backgroundColor: activeCircle.color + "12", borderColor: activeCircle.color + "30" }]}>
          <Feather name={activeCircle.icon as "users"} size={18} color={activeCircle.color} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.circleDescTitle, { color: activeCircle.color }]}>
              Your {activeCircle.label} Circle
            </Text>
            <Text style={[styles.circleDescSub, { color: colors.mutedForeground }]}>
              {circleTab === "social" && "Couples you love hanging out with socially."}
              {circleTab === "business" && "Connections for networking and business."}
              {circleTab === "activity" && "Couples met through shared experiences."}
            </Text>
          </View>
        </View>

        {/* Current circle members */}
        {circleMembers.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={[styles.circleSubheading, { color: colors.foreground }]}>
              In Your Circle ({circleMembers.length})
            </Text>
            {MOCK_COUPLES.filter((c) => circleMembers.includes(c.id)).map((couple) => (
              <CircleCoupleRow
                key={couple.id}
                couple={couple}
                colors={colors}
                isInCircle
                circleColor={activeCircle.color}
                onToggle={() => removeFromCircle(couple.id, circleTab)}
              />
            ))}
          </View>
        )}

        {/* Add matches to circle */}
        {matchedCouples.filter((c) => !circleMembers.includes(c.id)).length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={[styles.circleSubheading, { color: colors.foreground }]}>
              Add a Match
            </Text>
            {matchedCouples
              .filter((c) => !circleMembers.includes(c.id))
              .map((couple) => (
                <CircleCoupleRow
                  key={couple.id}
                  couple={couple}
                  colors={colors}
                  isInCircle={false}
                  circleColor={activeCircle.color}
                  onToggle={() => addToCircle(couple.id, circleTab)}
                />
              ))}
          </View>
        )}

        {matchedCouples.length === 0 && (
          <View style={styles.emptyState}>
            <Feather name="users" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No matches yet</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Match with couples on Discover to add them to your circles.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function CircleCoupleRow({
  couple,
  colors,
  isInCircle,
  circleColor,
  onToggle,
}: {
  couple: Couple;
  colors: ReturnType<typeof useColors>;
  isInCircle: boolean;
  circleColor: string;
  onToggle: () => void;
}) {
  const initials = couple.names[0][0].toUpperCase() + couple.names[1][0].toUpperCase();
  return (
    <View style={[styles.circleRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <LinearGradient
        colors={couple.gradientColors as [string, string]}
        style={styles.circleRowAvatar}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.circleRowInitials}>{initials}</Text>
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <Text style={[styles.circleRowName, { color: colors.foreground }]}>
          {couple.names[0]} & {couple.names[1]}
        </Text>
        <Text style={[styles.circleRowMeta, { color: colors.mutedForeground }]}>
          {couple.location}
        </Text>
      </View>
      <TouchableOpacity
        style={[
          styles.circleToggleBtn,
          {
            backgroundColor: isInCircle ? circleColor : "transparent",
            borderColor: circleColor,
          },
        ]}
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onToggle(); }}
        activeOpacity={0.8}
      >
        <Feather name={isInCircle ? "check" : "plus"} size={16} color={isInCircle ? "#fff" : circleColor} />
        <Text style={[styles.circleToggleText, { color: isInCircle ? "#fff" : circleColor }]}>
          {isInCircle ? "In Circle" : "Add"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function FeedView({ colors, insets }: { colors: ReturnType<typeof useColors>; insets: ReturnType<typeof import("react-native-safe-area-context").useSafeAreaInsets> }) {
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());

  function toggleLike(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLiked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleSave(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  return (
    <FlatList
      data={FEED_POSTS}
      keyExtractor={(item) => item.id}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.feedList, { paddingBottom: insets.bottom + 100 }]}
      renderItem={({ item }) => (
        <FeedCard
          post={item}
          colors={colors}
          isLiked={liked.has(item.id)}
          isSaved={saved.has(item.id)}
          onLike={() => toggleLike(item.id)}
          onSave={() => toggleSave(item.id)}
        />
      )}
    />
  );
}

function FeedCard({
  post,
  colors,
  isLiked,
  isSaved,
  onLike,
  onSave,
}: {
  post: FeedPost;
  colors: ReturnType<typeof useColors>;
  isLiked: boolean;
  isSaved: boolean;
  onLike: () => void;
  onSave: () => void;
}) {
  const router = useRouter();
  const initials = post.coupleNames[0][0].toUpperCase() + post.coupleNames[1][0].toUpperCase();

  return (
    <View style={[styles.feedCard, { backgroundColor: colors.card }]}>
      {/* Card header */}
      <TouchableOpacity
        style={styles.feedCardHeader}
        onPress={() => router.push(`/couple/${post.coupleId}`)}
        activeOpacity={0.7}
      >
        <LinearGradient
          colors={post.gradientColors as [string, string]}
          style={styles.feedAvatar}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.feedAvatarText}>{initials}</Text>
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={[styles.feedCoupleNames, { color: colors.foreground }]}>
            {post.coupleNames[0]} & {post.coupleNames[1]}
          </Text>
          <View style={styles.feedMetaRow}>
            <View style={[styles.feedTag, { backgroundColor: TAG_COLORS[post.type] + "20" }]}>
              <Text style={[styles.feedTagText, { color: TAG_COLORS[post.type] }]}>{post.tag}</Text>
            </View>
            <Text style={[styles.feedTime, { color: colors.mutedForeground }]}>{post.timeAgo}</Text>
          </View>
        </View>
        <Text style={styles.feedEmoji}>{post.emoji}</Text>
      </TouchableOpacity>

      {/* Content */}
      <Text style={[styles.feedContent, { color: colors.foreground }]}>{post.content}</Text>

      {/* Venue */}
      {post.venue && (
        <View style={[styles.feedVenueRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <Feather name="map-pin" size={12} color={colors.primary} />
          <Text style={[styles.feedVenueText, { color: colors.primary }]}>{post.venue}</Text>
        </View>
      )}

      {/* Actions */}
      <View style={[styles.feedActions, { borderTopColor: colors.border }]}>
        <TouchableOpacity style={styles.feedActionBtn} onPress={onLike} activeOpacity={0.7}>
          <Feather name="heart" size={18} color={isLiked ? "#FF3B30" : colors.mutedForeground} />
          <Text style={[styles.feedActionCount, { color: isLiked ? "#FF3B30" : colors.mutedForeground }]}>
            {post.likes + (isLiked ? 1 : 0)}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.feedActionBtn}
          onPress={() => {
            Haptics.selectionAsync();
            const msg = `Say hi to ${post.coupleNames.join(" & ")} on DuoDate!`;
            Share.share({ message: msg }).catch(() => notify("Share", msg));
          }}
          activeOpacity={0.7}
        >
          <Feather name="message-circle" size={18} color={colors.mutedForeground} />
          <Text style={[styles.feedActionCount, { color: colors.mutedForeground }]}>{post.comments}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.feedActionBtn}
          onPress={() => {
            Haptics.selectionAsync();
            const msg = `Check out ${post.coupleNames.join(" & ")} on DuoDate!`;
            Share.share({ message: msg }).catch(() => notify("Share", msg));
          }}
          activeOpacity={0.7}
        >
          <Feather name="share-2" size={18} color={colors.mutedForeground} />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.feedActionBtn, styles.feedActionBtnRight]} onPress={onSave} activeOpacity={0.7}>
          <Feather name="bookmark" size={18} color={isSaved ? colors.primary : colors.mutedForeground} />
          <Text style={[styles.feedActionCount, { color: isSaved ? colors.primary : colors.mutedForeground }]}>
            {post.saved + (isSaved ? 1 : 0)}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const TAG_COLORS: Record<string, string> = {
  experience: "#6C3BFF",
  venue_review: "#4A90E2",
  date_night: "#FF8C42",
  travel: "#34C759",
  networking: "#FF3B30",
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12, gap: 2 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#15101F", letterSpacing: -0.5 },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },

  // Segment
  segmentWrap: {
    flexDirection: "row",
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 3,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  segmentBtnActive: {
    shadowColor: "#2A0E63",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  segmentTextActive: { fontFamily: "Inter_700Bold" },

  // Matches list
  list: { paddingHorizontal: 16, paddingBottom: 100, gap: 12 },
  card: { borderRadius: 20, overflow: "hidden", shadowColor: "#2A0E63", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.24, shadowRadius: 12, elevation: 4 },
  cardGradient: { borderRadius: 20 },
  cardInner: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
  avatarContainer: { position: "relative" },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(255,255,255,0.4)" },
  avatarText: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#ffffff" },
  verifiedBadge: { position: "absolute", bottom: 0, right: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: "#4A90E2", alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: "#fff" },
  cardContent: { flex: 1, gap: 4 },
  coupleNames: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#ffffff" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  dot: { color: "rgba(255,255,255,0.5)", fontSize: 12 },
  interestsRow: { flexDirection: "row", gap: 6, marginTop: 2 },
  interestChip: { backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  interestText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#ffffff" },
  chatButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },

  // Circles
  circleTabs: { paddingHorizontal: 16, gap: 8, paddingBottom: 8 },
  circleTabBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  circleTabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  circleBadge: { width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  circleBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#fff" },
  circleContent: { paddingHorizontal: 16, gap: 14, paddingBottom: 120 },
  circleDescCard: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1 },
  circleDescTitle: { fontSize: 14, fontFamily: "Inter_700Bold", marginBottom: 2 },
  circleDescSub: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  circleSubheading: { fontSize: 15, fontFamily: "Inter_700Bold" },
  circleRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16, borderWidth: 1 },
  circleRowAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  circleRowInitials: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#fff" },
  circleRowName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  circleRowMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  circleToggleBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, borderWidth: 1.5 },
  circleToggleText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  // Feed
  feedList: { paddingHorizontal: 16, paddingTop: 4, gap: 14 },
  feedCard: { borderRadius: 20, padding: 16, gap: 12, shadowColor: "#2A0E63", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.20, shadowRadius: 8, elevation: 2 },
  feedCardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  feedAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  feedAvatarText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  feedCoupleNames: { fontSize: 14, fontFamily: "Inter_700Bold" },
  feedMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 },
  feedTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  feedTagText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  feedTime: { fontSize: 11, fontFamily: "Inter_400Regular" },
  feedEmoji: { fontSize: 24 },
  feedContent: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  feedVenueRow: { flexDirection: "row", alignItems: "center", gap: 6, padding: 10, borderRadius: 10, borderWidth: 1 },
  feedVenueText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  feedActions: { flexDirection: "row", alignItems: "center", borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, gap: 0 },
  feedActionBtn: { flexDirection: "row", alignItems: "center", gap: 5, marginRight: 20 },
  feedActionBtnRight: { marginRight: 0, marginLeft: "auto" },
  feedActionCount: { fontSize: 13, fontFamily: "Inter_500Medium" },

  // Empty state
  emptyState: { alignItems: "center", gap: 12, paddingTop: 80, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center" },
  emptySub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 21 },
});
