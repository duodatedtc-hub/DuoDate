import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { FlatList, Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BackgroundDecor from "@/components/BackgroundDecor";
import MessageRow from "@/components/MessageRow";
import NotificationPrompt from "@/components/NotificationPrompt";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";
import { useNotifications } from "@/hooks/useNotifications";

export default function MessagesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { matches, conversations } = useApp();
  const notif = useNotifications();

  // Show the prompt on first visit if permission hasn't been granted or asked
  useEffect(() => {
    if (notif.isReady && !notif.hasShownPrompt && notif.permStatus !== "granted") {
      const timer = setTimeout(() => notif.showPrompt(), 800);
      return () => clearTimeout(timer);
    }
  }, [notif.isReady]);

  const matchedCouples = MOCK_COUPLES.filter((c) => matches.includes(c.id));

  const sortedConversations = matchedCouples
    .map((couple) => {
      const msgs = conversations[couple.id] ?? [];
      const last = msgs.length > 0 ? msgs[msgs.length - 1] : undefined;
      return { couple, last };
    })
    .sort((a, b) => {
      if (!a.last && !b.last) return 0;
      if (!a.last) return 1;
      if (!b.last) return -1;
      return new Date(b.last.timestamp).getTime() - new Date(a.last.timestamp).getTime();
    });

  const topPad = Platform.OS === "web" ? 18 : insets.top + 4;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BackgroundDecor variant="cool" />
      <View style={[styles.header, { paddingTop: topPad }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Messages</Text>
        <View style={styles.headerRight}>
          {sortedConversations.length > 0 && (
            <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.countText}>{sortedConversations.length}</Text>
            </View>
          )}
        </View>
      </View>

      <FlatList
        data={sortedConversations}
        keyExtractor={(item) => item.couple.id}
        showsVerticalScrollIndicator={false}
        scrollEnabled={sortedConversations.length > 0}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="message-circle" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No messages yet</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Match with couples on the Discover tab to start conversations.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <MessageRow
            couple={item.couple}
            lastMessage={item.last}
            unread={!!item.last && item.last.senderId !== "me"}
            onPress={() => router.push(`/chat/${item.couple.id}`)}
          />
        )}
      />

      <NotificationPrompt
        visible={notif.isVisible}
        trigger="messages"
        onAllow={notif.requestPermission}
        onDismiss={notif.dismiss}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_600SemiBold",
    color: "#000000",
    letterSpacing: -0.5,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  countText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  list: { paddingTop: 6, paddingBottom: 100 },
  emptyState: {
    alignItems: "center",
    gap: 12,
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  emptySub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 21,
  },
});
