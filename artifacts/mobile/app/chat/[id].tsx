import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES, type MessageItem } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";

const ICEBREAKERS = [
  "What was the last restaurant you went to as a couple?",
  "What's your go-to date night activity?",
  "If you could travel anywhere together, where would it be?",
  "What's your favourite game night game?",
];

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { conversations, sendMessage } = useApp();
  const [inputText, setInputText] = useState("");
  const flatListRef = useRef<FlatList>(null);

  const couple = MOCK_COUPLES.find((c) => c.id === id);
  const messages: MessageItem[] = conversations[id ?? ""] ?? [];
  const systemMessages = messages.filter((m) => m.senderId === "system");
  const realMessages = messages.filter((m) => m.senderId !== "system");

  function handleSend() {
    if (!inputText.trim() || !id) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sendMessage(id, inputText.trim());
    setInputText("");
  }

  function handleIcebreaker(text: string) {
    if (!id) return;
    Haptics.selectionAsync();
    sendMessage(id, text);
  }

  function formatTime(timestamp: string) {
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  if (!couple) return null;

  const initials = couple.names[0][0].toUpperCase() + couple.names[1][0].toUpperCase();

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: Platform.OS === "web" ? 67 : insets.top + 4, borderBottomColor: colors.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerIdentity}
          onPress={() => router.push(`/couple/${id}`)}
          activeOpacity={0.7}
        >
          <View style={[styles.headerAvatar, { backgroundColor: couple.gradientColors[0] }]}>
            <Text style={styles.headerAvatarText}>{initials}</Text>
          </View>

          <View style={styles.headerInfo}>
            <Text style={[styles.headerNames, { color: colors.foreground }]} numberOfLines={1}>
              {couple.names[0]} & {couple.names[1]}
            </Text>
            <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
              {couple.vibe}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.profileBtn}
          onPress={() => router.push(`/couple/${id}`)}
          activeOpacity={0.7}
        >
          <Feather name="user" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={[...realMessages].reverse()}
        keyExtractor={(item) => item.id}
        inverted
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          realMessages.length === 0 ? (
            <View style={styles.icebreakerSection}>
              <Text style={[styles.icebreakerTitle, { color: colors.mutedForeground }]}>
                Break the ice
              </Text>
              {ICEBREAKERS.map((ib, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.icebreakerChip, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "40" }]}
                  onPress={() => handleIcebreaker(ib)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.icebreakerText, { color: colors.primary }]}>{ib}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const isMe = item.senderId === "me";
          return (
            <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowThem]}>
              {!isMe && (
                <View style={[styles.msgAvatar, { backgroundColor: couple.gradientColors[0] }]}>
                  <Text style={styles.msgAvatarText}>{initials[0]}</Text>
                </View>
              )}
              <View style={{ maxWidth: "75%", gap: 3 }}>
                <View
                  style={[
                    styles.bubble,
                    isMe
                      ? { backgroundColor: colors.primary }
                      : { backgroundColor: colors.card },
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      { color: isMe ? "#fff" : colors.foreground },
                    ]}
                  >
                    {item.text}
                  </Text>
                </View>
                <Text style={[styles.timestamp, { color: colors.mutedForeground, textAlign: isMe ? "right" : "left" }]}>
                  {formatTime(item.timestamp)}
                </Text>
              </View>
            </View>
          );
        }}
      />

      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 8,
          },
        ]}
      >
        <TextInput
          style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground }]}
          placeholder="Message..."
          placeholderTextColor={colors.mutedForeground}
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={500}
          returnKeyType="default"
        />
        <TouchableOpacity
          style={[
            styles.sendBtn,
            { backgroundColor: inputText.trim() ? colors.primary : colors.muted },
          ]}
          onPress={handleSend}
          disabled={!inputText.trim()}
          activeOpacity={0.8}
        >
          <Feather name="send" size={18} color={inputText.trim() ? "#fff" : colors.mutedForeground} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatarText: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  headerIdentity: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  headerInfo: { flex: 1 },
  headerNames: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  headerSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  profileBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  msgRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 6,
  },
  msgRowMe: { justifyContent: "flex-end" },
  msgRowThem: { justifyContent: "flex-start" },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  msgAvatarText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  bubbleText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 21,
  },
  timestamp: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    paddingHorizontal: 4,
  },
  icebreakerSection: {
    gap: 8,
    paddingTop: 8,
    paddingBottom: 16,
  },
  icebreakerTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  icebreakerChip: {
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  icebreakerText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    lineHeight: 20,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
