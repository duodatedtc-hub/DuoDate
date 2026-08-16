import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MessageRow from "@/components/MessageRow";
import NotificationPrompt from "@/components/NotificationPrompt";
import { useApp } from "@/context/AppContext";

import { useColors } from "@/hooks/useColors";
import { useNotifications } from "@/hooks/useNotifications";

export default function MessagesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { matches, conversations, couples, serverUnread } = useApp();
  const notif = useNotifications();

  // Show the prompt on first visit if permission hasn't been granted or asked
  useEffect(() => {
    if (notif.isReady && !notif.hasShownPrompt && notif.permStatus !== "granted") {
      const timer = setTimeout(() => notif.showPrompt(), 800);
      return () => clearTimeout(timer);
    }
  }, [notif.isReady]);

  // Threads: every match, plus any real account we've exchanged messages with
  // (Premium members can chat before matching).
  const matchedCouples = couples.filter(
    (c) => matches.includes(c.id) || (conversations[c.id]?.length ?? 0) > 0,
  );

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

  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedConversations;
    return sortedConversations.filter(({ couple }) =>
      `${couple.names[0]} ${couple.names[1]}`.toLowerCase().includes(q),
    );
  }, [query, sortedConversations]);

  const topPad = Platform.OS === "web" ? 18 : insets.top + 4;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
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

      <View style={styles.searchWrap}>
        <View style={[styles.searchBox, { backgroundColor: colors.muted }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Search"
            placeholderTextColor={colors.mutedForeground}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.couple.id}
        showsVerticalScrollIndicator={false}
        scrollEnabled={filtered.length > 0}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          query.trim() ? (
            <View style={styles.emptyState}>
              <Feather name="search" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No matches found</Text>
              <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
                No conversations match “{query.trim()}”.
              </Text>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Feather name="message-circle" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No messages yet</Text>
              <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
                Match with couples on the Discover tab to start conversations.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <MessageRow
            couple={item.couple}
            lastMessage={item.last}
            unread={
              (serverUnread[item.couple.id] ?? 0) > 0 ||
              (!!item.last && item.last.senderId !== "me" && item.last.read !== true)
            }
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
    </KeyboardAvoidingView>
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
  searchWrap: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 19,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    paddingVertical: 0,
  },
  list: { paddingTop: 2, paddingBottom: 100 },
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
