import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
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
import { mediaImage } from "@/data/imageAssets";
import {
  MOCK_NOTIFICATIONS,
  type NotificationType,
} from "@/data/notificationData";
import { useColors } from "@/hooks/useColors";

interface NotificationRow {
  id: string;
  type: NotificationType;
  couple?: Couple;
  title: string;
  body: string;
  ts: number;
}

const TYPE_META: Record<
  NotificationType,
  { icon: keyof typeof Feather.glyphMap; color: string }
> = {
  match: { icon: "heart", color: "#FF3B30" },
  vibe: { icon: "zap", color: "#FF8C42" },
  like: { icon: "thumbs-up", color: "#6C3BFF" },
  message: { icon: "message-circle", color: "#4A90E2" },
  system: { icon: "bell", color: "#6C3BFF" },
};

// Each notification row "shines" a different colour, cycling through this
// vibrant palette (brand hues + accents) by its position in the list.
const SHINE_COLORS = [
  "#6C3BFF", // brand purple
  "#4A90E2", // brand blue
  "#FF8C42", // brand orange
  "#FF3B30", // red
  "#34C759", // green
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
  const { matches, conversations } = useApp();

  const notifications = useMemo<NotificationRow[]>(() => {
    const rows: NotificationRow[] = [];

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

    // Latest incoming message per conversation
    Object.entries(conversations).forEach(([coupleId, msgs]) => {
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
          couple,
          title: `${coupleName(couple)} liked your profile`,
          body: "Like them back to start a conversation.",
          ts,
        });
      } else if (n.type === "vibe") {
        rows.push({
          id: n.id,
          type: "vibe",
          couple,
          title: `${coupleName(couple)} sent you a vibe`,
          body: "They think you'd get along — check them out.",
          ts,
        });
      } else {
        rows.push({
          id: n.id,
          type: "system",
          title: "Welcome to DuoDate",
          body: "Discover couples near you in South London and start vibing.",
          ts,
        });
      }
    });

    return rows.sort((a, b) => b.ts - a.ts);
  }, [matches, conversations]);

  const onPressRow = (row: NotificationRow) => {
    if (!row.couple) return;
    if (row.type === "message") router.push(`/chat/${row.couple.id}` as never);
    else router.push(`/couple/${row.couple.id}` as never);
  };

  const renderItem = ({ item, index }: { item: NotificationRow; index: number }) => {
    const meta = TYPE_META[item.type];
    const shine = SHINE_COLORS[index % SHINE_COLORS.length];
    return (
      <TouchableOpacity
        style={[
          styles.row,
          {
            borderBottomColor: colors.border,
            backgroundColor: shine + "0D",
            borderLeftWidth: 3,
            borderLeftColor: shine,
            shadowColor: shine,
          },
        ]}
        activeOpacity={item.couple ? 0.7 : 1}
        disabled={!item.couple}
        onPress={() => onPressRow(item)}
      >
        <View style={styles.avatarWrap}>
          {item.couple ? (
            mediaImage(item.couple.photoUrl) ? (
              <Image
                source={mediaImage(item.couple.photoUrl)}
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
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + 8, borderBottomColor: colors.border },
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

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 14,
    borderBottomWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  avatarWrap: { width: 52, height: 52 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  iconBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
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
  emptyTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  emptyBody: { fontSize: 13.5, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
});
