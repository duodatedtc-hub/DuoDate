import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Couple, MessageItem } from "@/data/mockData";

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

  return (
    <TouchableOpacity
      style={[styles.row, { borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.avatar, { backgroundColor: couple.gradientColors[0] }]}>
        <Text style={styles.avatarText}>{initials}</Text>
        {couple.verified && <View style={[styles.verifiedDot, { borderColor: colors.card }]} />}
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text
            style={[
              styles.names,
              { color: colors.foreground },
              unread && styles.bold,
            ]}
            numberOfLines={1}
          >
            {couple.names[0]} & {couple.names[1]}
          </Text>
          {lastMessage && (
            <Text style={[styles.time, { color: colors.mutedForeground }]}>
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
            {lastMessage
              ? lastMessage.senderId === "me"
                ? `You: ${lastMessage.text}`
                : lastMessage.text
              : "Say hello!"}
          </Text>
          {unread && (
            <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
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
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginHorizontal: 20,
    marginBottom: 10,
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: "#6C3BFF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 2,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  avatarText: {
    fontSize: 20,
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
    backgroundColor: "#4A90E2",
    borderWidth: 2,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
    fontFamily: "Inter_600SemiBold",
  },
  unreadBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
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
