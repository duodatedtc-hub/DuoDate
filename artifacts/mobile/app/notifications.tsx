import { themed } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES, type Couple } from "@/data/mockData";
import { coupleImage } from "@/data/imageAssets";
import {
  MOCK_NOTIFICATIONS,
  type NotificationType,
} from "@/data/notificationData";
import { getVibe } from "@/data/vibeData";
import { useColors } from "@/hooks/useColors";

type RowType = NotificationType | "follow";

interface NotificationRow {
  id: string;
  type: RowType;
  couple?: Couple;
  title: string;
  body: string;
  ts: number;
  /** Free users can't see who follows/vibes them — tapping prompts upgrade. */
  locked?: boolean;
  /** Optional in-app route to open when tapped (feature notifications). */
  route?: string;
}

const TYPE_META: Record<
  RowType,
  { icon: keyof typeof Feather.glyphMap; color: string }
> = {
  match: { icon: "heart", color: "#B32922" },
  vibe: { icon: "zap", color: "#B3622E" },
  follow: { icon: "user-plus", color: "#4C29B3" },
  like: { icon: "thumbs-up", color: "#4C29B3" },
  message: { icon: "message-circle", color: "#34659E" },
  system: { icon: "bell", color: "#4C29B3" },
  challenge: { icon: "flag", color: "#4C29B3" },
  weekend: { icon: "calendar", color: "#248B3E" },
  recommendation: { icon: "star", color: "#B3622E" },
  nearby: { icon: "map-pin", color: "#E85D9E" },
  duoconnect: { icon: "heart", color: "#4C29B3" },
};

// Each notification row "shines" a different colour, cycling through this
// vibrant palette (brand hues + accents) by its position in the list.
const SHINE_COLORS = [
  "#4C29B3", // brand purple
  "#34659E", // brand blue
  "#B3622E", // brand orange
  "#B32922", // red
  "#248B3E", // green
  "#FF2D9B", // pink
  "#00C2C7", // teal
  "#FFB300", // amber
];

function coupleName(c?: Couple) {
  return c ? `${c.names[0]} & ${c.names[1]}` : "DuoDate";
}

function formatRelative(ts: number) {
  const diff = Math.max(0, Date.now() - ts);
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return `${Math.floor(d / 7)}w ago`;
}

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    matches,
    conversations,
    followerIds,
    receivedVibes,
    blocked,
    isPremium,
    promptUpgrade,
    couples,
    serverActivity,
    markActivityAllRead,
  } = useApp();

  // Opening the bell marks server activity as read.
  useEffect(() => {
    markActivityAllRead();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const notifications = useMemo<NotificationRow[]>(() => {
    const rows: NotificationRow[] = [];

    // Real inbound activity from the server (likes, vibes, follows, matches,
    // messages between real accounts). Identity of likes/vibes/follows is
    // Premium-gated, matching the local rows below.
    serverActivity.forEach((e) => {
      if (blocked.includes(e.actorId)) return;
      const couple = couples.find((c) => c.id === e.actorId);
      const gated = e.type === "like" || e.type === "vibe" || e.type === "follow";
      const showIdentity = !gated || isPremium;
      const name = showIdentity ? (couple ? coupleName(couple) : e.actorName) : "A duo";
      const titles: Record<string, string> = {
        like: `${name} liked your profile`,
        vibe: `${name} sent you a vibe`,
        follow: `${name} started following you`,
        match: "New match!",
        message: `${name} sent you a message`,
      };
      const bodies: Record<string, string> = {
        like: showIdentity ? "Like them back to start a conversation." : "Upgrade to reveal who liked you.",
        vibe: showIdentity ? "They think you'd get along — check them out." : "Upgrade to reveal who sent it.",
        follow: showIdentity ? "Tap to view their profile and follow back." : "Upgrade to see who's interested in your duo.",
        match: `You and ${couple ? coupleName(couple) : e.actorName} vibed with each other.`,
        message: typeof e.data?.preview === "string" ? (e.data.preview as string) : "Tap to open the chat.",
      };
      rows.push({
        id: `srv_${e.id}`,
        type: (e.type in TYPE_META ? e.type : "system") as RowType,
        couple: showIdentity ? couple : undefined,
        locked: gated && !isPremium,
        title: titles[e.type] ?? "New activity",
        body: bodies[e.type] ?? "Tap to take a look.",
        // Message events must open the chat even when the sender isn't in the
        // local couples directory yet.
        route:
          e.type === "message"
            ? `/chat/${e.actorId}`
            : showIdentity && !couple
              ? `/couple/${e.actorId}`
              : undefined,
        ts: new Date(e.createdAt).getTime() || Date.now(),
      });
    });

    // Inbound follows — identity hidden for free users.
    followerIds
      .filter((id) => !blocked.includes(id))
      .forEach((id, i) => {
        const couple = MOCK_COUPLES.find((c) => c.id === id);
        rows.push({
          id: `follow_${id}`,
          type: "follow",
          couple: isPremium ? couple : undefined,
          locked: !isPremium,
          title: isPremium
            ? `${coupleName(couple)} started following you`
            : "A duo started following you",
          body: isPremium
            ? "Tap to view their profile and follow back."
            : "Upgrade to see who's interested in your duo.",
          ts: Date.now() - (i + 1) * 3 * 3600_000,
        });
      });

    // Inbound vibes — newest first, identity hidden for free users.
    [...receivedVibes]
      .filter((rv) => !blocked.includes(rv.fromCoupleId))
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      )
      .forEach((rv) => {
        const vibe = getVibe(rv.vibeId);
        if (!vibe) return;
        const couple = MOCK_COUPLES.find((c) => c.id === rv.fromCoupleId);
        rows.push({
          id: `rv_${rv.id}`,
          type: "vibe",
          couple: isPremium ? couple : undefined,
          locked: !isPremium,
          title: isPremium
            ? `${coupleName(couple)} sent you a ${vibe.title} ${vibe.emoji}`
            : `A duo sent you a ${vibe.title} ${vibe.emoji}`,
          body: isPremium
            ? `${vibe.meaning} — ${vibe.purpose}`
            : `${vibe.meaning} · Upgrade to reveal who sent it.`,
          ts: new Date(rv.timestamp).getTime() || Date.now(),
        });
      });

    // Matches you've made (most recent first by reverse index)
    matches.forEach((id, i) => {
      const couple = MOCK_COUPLES.find((c) => c.id === id);
      if (!couple) return;
      rows.push({
        id: `match_${id}`,
        type: "match",
        couple,
        title: "New match!",
        body: `You and ${coupleName(couple)} vibed with each other.`,
        ts: Date.now() - (i + 1) * 6 * 3600_000,
      });
    });

    // Latest incoming message per MOCK conversation — real peers are covered
    // by server activity events above (avoids duplicate rows).
    Object.entries(conversations).forEach(([coupleId, msgs]) => {
      if (!MOCK_COUPLES.some((c) => c.id === coupleId)) return;
      const incoming = [...msgs]
        .reverse()
        .find((m) => m.senderId !== "me" && m.senderId !== "system");
      if (!incoming) return;
      const couple = MOCK_COUPLES.find((c) => c.id === coupleId);
      rows.push({
        id: `msg_${coupleId}_${incoming.id}`,
        type: "message",
        couple,
        title: `${coupleName(couple)} sent you a message`,
        body: incoming.text,
        ts: new Date(incoming.timestamp).getTime() || Date.now(),
      });
    });

    // Incoming likes / vibes / system activity
    MOCK_NOTIFICATIONS.forEach((n) => {
      const couple = n.coupleId
        ? MOCK_COUPLES.find((c) => c.id === n.coupleId)
        : undefined;
      const ts = Date.now() - n.minutesAgo * 60000;
      if (n.type === "like") {
        rows.push({
          id: n.id,
          type: "like",
          couple: isPremium ? couple : undefined,
          locked: !isPremium,
          title: isPremium ? `${coupleName(couple)} liked your profile` : "A duo liked your profile",
          body: isPremium
            ? "Like them back to start a conversation."
            : "Upgrade to reveal who liked you.",
          ts,
        });
      } else if (n.type === "vibe") {
        rows.push({
          id: n.id,
          type: "vibe",
          couple: isPremium ? couple : undefined,
          locked: !isPremium,
          title: isPremium ? `${coupleName(couple)} sent you a vibe` : "A duo sent you a vibe",
          body: isPremium
            ? "They think you'd get along — check them out."
            : "Upgrade to reveal who sent it.",
          ts,
        });
      } else if (n.type === "system") {
        rows.push({
          id: n.id,
          type: "system",
          title: n.title ?? "Welcome to DuoDate",
          body: n.body ?? "Discover couples near you in South London and start vibing.",
          ts,
        });
      } else {
        // Feature notifications (challenge / weekend / recommendation / nearby)
        rows.push({
          id: n.id,
          type: n.type,
          title: n.title ?? "New on DuoDate",
          body: n.body ?? "Tap to explore what's new.",
          route: n.route,
          ts,
        });
      }
    });

    return rows
      .filter((r) => !(r.couple && blocked.includes(r.couple.id)))
      .sort((a, b) => b.ts - a.ts);
  }, [matches, conversations, followerIds, receivedVibes, blocked, isPremium, serverActivity, couples]);

  const onPressRow = (row: NotificationRow) => {
    if (row.locked) {
      promptUpgrade({
        title: "See who's interested ✦",
        message:
          "Upgrade to DuoDate Premium to reveal the duos following you and sending you vibes.",
      });
      return;
    }
    if (row.route) {
      router.push(row.route as never);
      return;
    }
    if (!row.couple) return;
    if (row.type === "message") router.push(`/chat/${row.couple.id}` as never);
    else router.push(`/couple/${row.couple.id}` as never);
  };

  const renderItem = ({ item, index }: { item: NotificationRow; index: number }) => {
    const meta = TYPE_META[item.type];
    const shine = SHINE_COLORS[index % SHINE_COLORS.length];
    const tappable = !!item.couple || !!item.locked || !!item.route;
    return (
      <TouchableOpacity
        style={[
          styles.row,
          {
            borderBottomColor: "#000000",
            backgroundColor: shine + "0D",
            borderLeftWidth: 3,
            borderLeftColor: "#000000",
            shadowColor: shine,
          },
        ]}
        activeOpacity={tappable ? 0.7 : 1}
        disabled={!tappable}
        onPress={() => onPressRow(item)}
      >
        <View style={styles.avatarWrap}>
          {item.couple ? (
            coupleImage(item.couple.photoUrl) ? (
              <Image
                source={coupleImage(item.couple.photoUrl)}
                style={styles.avatar}
                contentFit="cover"
              />
            ) : (
              <LinearGradient
                colors={item.couple.gradientColors}
                style={styles.avatar}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.avatarText}>
                  {item.couple.names[0][0]}
                  {item.couple.names[1][0]}
                </Text>
              </LinearGradient>
            )
          ) : item.locked ? (
            <View style={[styles.avatar, { backgroundColor: colors.muted }]}>
              <Feather name="user" size={22} color={colors.mutedForeground} />
            </View>
          ) : (
            <View style={[styles.avatar, { backgroundColor: colors.muted }]}>
              <Feather name="bell" size={20} color={colors.primary} />
            </View>
          )}
          <View style={[styles.iconBadge, { backgroundColor: meta.color }]}>
            <Feather name={meta.icon} size={11} color="#fff" />
          </View>
        </View>

        <View style={styles.rowBody}>
          <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text
            style={[styles.body, { color: colors.mutedForeground }]}
            numberOfLines={2}
          >
            {item.body}
          </Text>
          <Text style={[styles.time, { color: colors.mutedForeground }]}>
            {formatRelative(item.ts)}
          </Text>
        </View>

        {item.couple ? (
          <Feather name="chevron-right" size={20} color={colors.mutedForeground} />
        ) : item.locked ? (
          <Feather name="lock" size={16} color={colors.mutedForeground} />
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + 8, borderBottomColor: "#000000"},
        ]}
      >
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.muted }]}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Notifications
        </Text>
        <View style={styles.backBtn} />
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={
          notifications.length === 0
            ? styles.emptyContainer
            : { paddingBottom: insets.bottom + 24 }
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.muted }]}>
              <Feather name="bell" size={28} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No notifications yet
            </Text>
            <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>
              Likes, vibes, matches and messages will show up here.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatarWrap: { width: 52, height: 52 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  iconBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.border,
  },
  rowBody: { flex: 1, gap: 2 },
  title: { fontSize: 14.5, fontFamily: "Inter_600SemiBold" },
  body: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  time: { fontSize: 11.5, fontFamily: "Inter_500Medium", marginTop: 2 },
  emptyContainer: { flexGrow: 1, justifyContent: "center" },
  empty: { alignItems: "center", paddingHorizontal: 40, gap: 10 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  emptyBody: { fontSize: 13.5, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
}));
