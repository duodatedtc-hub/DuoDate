import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SharedContentCard from "@/components/SharedContentCard";
import { useApp, type HouseMessage } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

// A small, stable palette so each account holder gets a consistent bubble/avatar
// colour derived from their position in the member list: orange, purple, blue, white.
const MEMBER_COLORS = ["#FF8C42", "#6C3BFF", "#4A90E2", "#FFFFFF"];

function initialOf(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

// Pick a readable text colour for a given bubble background (dark text on light
// backgrounds like white/orange, white text on the deeper purple/blue).
function textOn(bg: string) {
  const hex = bg.replace("#", "");
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 150 ? "#0B141A" : "#FFFFFF";
}

export default function HouseChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, houseMessages, sendHouseMessage, reactToHouseMessage } = useApp();
  const [inputText, setInputText] = useState("");
  const flatListRef = useRef<FlatList>(null);

  // The holders of this shared account. Couples/duos use name1 + name2; groups
  // add their extra members; businesses still have their two owner names.
  const members = useMemo(() => {
    if (!profile) return [];
    return [profile.name1, profile.name2, ...(profile.groupMembers ?? [])]
      .map((n) => n?.trim())
      .filter((n): n is string => !!n);
  }, [profile]);

  const colorFor = (name: string) => {
    const idx = Math.max(0, members.indexOf(name));
    return MEMBER_COLORS[idx % MEMBER_COLORS.length];
  };

  // Which member is composing. Defaults to the first holder.
  const [speakingAs, setSpeakingAs] = useState<string>(members[0] ?? "");
  const activeSender = speakingAs || members[0] || "You";

  function handleSend() {
    if (!inputText.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sendHouseMessage(inputText.trim(), activeSender);
    setInputText("");
  }

  function formatTime(timestamp: string) {
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  const accountTitle =
    profile?.accountName?.trim() || members.join(" & ") || "Your account";

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View
        style={[
          styles.header,
          {
            paddingTop: Platform.OS === "web" ? 28 : insets.top + 4,
            borderBottomColor: "#000000",
          },
        ]}
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>

        <View style={[styles.headerAvatar, { backgroundColor: colors.primary }]}>
          <Feather name="home" size={17} color="#fff" />
        </View>

        <View style={styles.headerInfo}>
          <Text style={[styles.headerNames, { color: colors.foreground }]} numberOfLines={1}>
            Account Chat
          </Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]} numberOfLines={1}>
            {accountTitle}
          </Text>
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={[...houseMessages].reverse()}
        keyExtractor={(item) => item.id}
        inverted
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          houseMessages.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.primary + "15" }]}>
                <Feather name="message-circle" size={26} color={colors.primary} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                Your private space
              </Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                A chat just for the people on this account. Plan dates, swap ideas,
                or leave each other a note — only your account holders can see this.
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }: { item: HouseMessage }) => {
          const isMe = item.senderName === activeSender;
          const senderColor = colorFor(item.senderName);
          return (
            <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowThem]}>
              {!isMe && (
                <View style={[styles.msgAvatar, { backgroundColor: senderColor }]}>
                  <Text style={[styles.msgAvatarText, { color: textOn(senderColor) }]}>
                    {initialOf(item.senderName)}
                  </Text>
                </View>
              )}
              <View style={{ maxWidth: "75%", gap: 3 }}>
                <Text
                  style={[
                    styles.msgSender,
                    { color: colors.mutedForeground, textAlign: isMe ? "right" : "left" },
                  ]}
                  numberOfLines={1}
                >
                  {item.senderName}
                </Text>
                <View style={[styles.bubble, { backgroundColor: senderColor }]}>
                  {item.shared && (
                    <SharedContentCard
                      shared={item.shared}
                      reactions={item.reactions}
                      onToggleReaction={(emoji) => reactToHouseMessage(item.id, emoji)}
                      onDark={textOn(senderColor) === "#FFFFFF"}
                    />
                  )}
                  {(!item.shared || !!item.text) && (
                    <Text style={[styles.bubbleText, { color: textOn(senderColor) }]}>
                      {item.text}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.timestamp,
                    { color: colors.mutedForeground, textAlign: isMe ? "right" : "left" },
                  ]}
                >
                  {formatTime(item.timestamp)}
                </Text>
              </View>
            </View>
          );
        }}
      />

      {/* Member selector — choose which account holder is sending. */}
      {members.length > 1 && (
        <View style={[styles.senderBar, { borderTopColor: "#000000"}]}>
          <Text style={[styles.senderLabel, { color: colors.mutedForeground }]}>You're</Text>
          <FlatList
            data={members}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(m) => m}
            contentContainerStyle={styles.senderChips}
            renderItem={({ item }) => {
              const active = item === activeSender;
              const c = colorFor(item);
              return (
                <TouchableOpacity
                  style={[
                    styles.senderChip,
                    { borderColor: "#000000"},
                    active && { backgroundColor: c, borderColor: "#000000"},
                  ]}
                  onPress={() => {
                    setSpeakingAs(item);
                    Haptics.selectionAsync();
                  }}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.senderChipDot,
                      { backgroundColor: active ? textOn(c) : c },
                    ]}
                  />
                  <Text
                    style={[
                      styles.senderChipText,
                      { color: active ? textOn(c) : colors.foreground },
                    ]}
                    numberOfLines={1}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      )}

      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.background,
            borderTopColor: "#000000",
            paddingBottom: Platform.OS === "web" ? 14 : insets.bottom + 6,
          },
        ]}
      >
        <TextInput
          style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground }]}
          placeholder={`Message as ${activeSender}...`}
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
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  headerInfo: { flex: 1 },
  headerNames: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  headerSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  messagesList: { paddingHorizontal: 16, paddingVertical: 16, gap: 12 },
  msgRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginBottom: 6 },
  msgRowMe: { justifyContent: "flex-end" },
  msgRowThem: { justifyContent: "flex-start" },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  msgAvatarText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  msgSender: { fontSize: 11, fontFamily: "Inter_600SemiBold", paddingHorizontal: 4 },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#000000",
  },
  bubbleText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 21 },
  timestamp: { fontSize: 11, fontFamily: "Inter_400Regular", paddingHorizontal: 4 },
  emptyState: { alignItems: "center", paddingTop: 24, paddingBottom: 16, gap: 10 },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    textAlign: "center",
    paddingHorizontal: 24,
  },
  senderBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 14,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  senderLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  senderChips: { gap: 8, paddingRight: 14 },
  senderChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  senderChipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#000000",
  },
  senderChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold", maxWidth: 120 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingTop: 8,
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
    borderWidth: 1,
    borderColor: "#000000",
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
