import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Couple, MessageItem } from "@/data/mockData";

const UNREAD_GREEN = "#1E7F50";

interface MessageRowProps {
  couple: Couple;
  lastMessage: MessageItem | undefined;
  unread: boolean;
  onPress: () => void;
}

function formatTime(timestamp: string) {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = diff / (1000 * 60 * 60);
  if (hours < 24) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function MessageRow({ couple, lastMessage, unread, onPress }: MessageRowProps) {
  const colors = useColors();
  const initials = couple.names[0][0].toUpperCase() + couple.names[1][0].toUpperCase();
  const preview = lastMessage
    ? lastMessage.senderId === "me"
      ? `You: ${lastMessage.text}`
      : lastMessage.text
    : "Say hello!";

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.6}>
      <View style={[styles.avatar, { backgroundColor: couple.gradientColors[0] }]}>
        <Text style={styles.avatarText}>{initials}</Text>
        {couple.verified && <View style={styles.verifiedDot} />}
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text
            style={[styles.names, { color: colors.foreground }, unread && styles.bold]}
            numberOfLines={1}
          >
            {couple.names[0]} & {couple.names[1]}
          </Text>
          {lastMessage && (
            <Text
              style={[
                styles.time,
                { color: unread ? UNREAD_GREEN : colors.mutedForeground },
                unread && styles.bold,
              ]}
            >
              {formatTime(lastMessage.timestamp)}
            </Text>
          )}
        </View>

        <View style={styles.bottomRow}>
          <Text
            style={[
              styles.preview,
              { color: unread ? colors.foreground : colors.mutedForeground },
              unread && styles.boldPreview,
            ]}
            numberOfLines={1}
          >
            {preview}
          </Text>
          {unread && (
            <View style={[styles.unreadBadge, { backgroundColor: UNREAD_GREEN }]}>
              <Text style={styles.unreadText}>1</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 16,
    gap: 12,
    backgroundColor: "#FFFFFF",
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  avatarText: {
    fontSize: 19,
    fontFamily: "Inter_600SemiBold",
    color: "#ffffff",
  },
  verifiedDot: {
    position: "absolute",
    bottom: 1,
    right: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#34659E",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  content: {
    flex: 1,
    paddingVertical: 13,
    paddingRight: 16,
    gap: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(0,0,0,0.08)",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  names: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  bold: {
    fontFamily: "Inter_600SemiBold",
  },
  time: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  preview: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  boldPreview: {
    fontFamily: "Inter_500Medium",
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  unreadText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
});
