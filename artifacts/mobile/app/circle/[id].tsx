import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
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
import MediaView from "@/components/MediaView";
import { useApp } from "@/context/AppContext";
import type { CircleMessage, CircleType } from "@/data/circleData";
import { captureMedia, pickMedia } from "@/utils/media";

const TYPE_META: Record<CircleType, { label: string; icon: string; gradient: [string, string] }> = {
  social:   { label: "Social",   icon: "users",     gradient: ["#6C3BFF", "#4A90E2"] },
  business: { label: "Business", icon: "briefcase", gradient: ["#FF8C42", "#FF3B30"] },
};

function colorFor(name: string): string {
  const palette = ["#6C3BFF", "#4A90E2", "#FF8C42", "#34C759", "#FF3B30", "#9B59B6"];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return palette[Math.abs(h) % palette.length];
}

export default function CircleRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { circleRooms, circleMessages, sendCircleMessage } = useApp();
  const [inputText, setInputText] = useState("");
  const listRef = useRef<FlatList>(null);

  const circle = circleRooms.find((c) => c.id === id);
  const messages: CircleMessage[] = circleMessages[id ?? ""] ?? [];
  const meta = circle ? TYPE_META[circle.type] : TYPE_META.social;

  function handleSend() {
    if (!inputText.trim() || !id) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sendCircleMessage(id, { text: inputText.trim() });
    setInputText("");
  }

  async function handleCamera() {
    if (!id) return;
    const media = await captureMedia();
    if (media) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      sendCircleMessage(id, { media: { uri: media.uri, kind: media.kind } });
    }
  }

  async function handleGallery() {
    if (!id) return;
    const media = await pickMedia();
    if (media) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      sendCircleMessage(id, { media: { uri: media.uri, kind: media.kind } });
    }
  }

  function formatTime(ts: string) {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  if (!circle) {
    return (
      <View style={[s.container, { alignItems: "center", justifyContent: "center" }]}>
        <Text style={s.missing}>This circle no longer exists.</Text>
        <TouchableOpacity onPress={() => router.back()} style={s.missingBtn}>
          <Text style={s.missingBtnText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={s.container} behavior="padding" keyboardVerticalOffset={0}>
      {/* Header */}
      <View
        style={[s.header, { paddingTop: Platform.OS === "web" ? 60 : insets.top + 6 }]}
      >
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Feather name="arrow-left" size={22} color="#15101F" />
        </TouchableOpacity>

        <LinearGradient colors={meta.gradient} style={s.headerIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <Feather name={meta.icon as any} size={18} color="#fff" />
        </LinearGradient>

        <View style={s.headerInfo}>
          <Text style={s.headerName} numberOfLines={1}>{circle.name}</Text>
          <View style={s.headerMetaRow}>
            <View style={[s.liveDot]} />
            <Text style={s.headerMeta}>
              {circle.memberCount} member{circle.memberCount !== 1 ? "s" : ""} · {circle.visibility === "public" ? "Public" : "Private"}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={s.infoBtn}
          activeOpacity={0.7}
          onPress={() => Haptics.selectionAsync()}
        >
          <Feather name="users" size={18} color="rgba(0,0,0,0.5)" />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={[...messages].reverse()}
        keyExtractor={(item) => item.id}
        inverted
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          if (item.senderId === "system") {
            return (
              <View style={s.systemRow}>
                <Text style={s.systemText}>{item.text}</Text>
              </View>
            );
          }
          const isMe = item.senderId === "me";
          const avatarColor = colorFor(item.senderName);
          return (
            <View style={[s.msgRow, isMe ? s.msgRowMe : s.msgRowThem]}>
              {!isMe && (
                <View style={[s.avatar, { backgroundColor: avatarColor }]}>
                  <Text style={s.avatarText}>{item.senderName[0]?.toUpperCase()}</Text>
                </View>
              )}
              <View style={{ maxWidth: "76%", gap: 3, alignItems: isMe ? "flex-end" : "flex-start" }}>
                {!isMe && <Text style={s.senderName}>{item.senderName}</Text>}
                <View style={[s.bubble, isMe ? s.bubbleMe : s.bubbleThem, item.media && s.bubbleMedia]}>
                  {item.media && (
                    <MediaView uri={item.media.uri} kind={item.media.kind} style={s.media} />
                  )}
                  {!!item.text && (
                    <Text style={[s.bubbleText, { color: isMe ? "#fff" : "#15101F" }, item.media && { marginTop: 8 }]}>{item.text}</Text>
                  )}
                </View>
                <Text style={s.time}>{formatTime(item.timestamp)}</Text>
              </View>
            </View>
          );
        }}
      />

      {/* Composer */}
      <View style={[s.composer, { paddingBottom: Platform.OS === "web" ? 30 : insets.bottom + 8 }]}>
        <TouchableOpacity style={s.mediaBtn} onPress={handleCamera} activeOpacity={0.8}>
          <Feather name="camera" size={20} color="#9B7BFF" />
        </TouchableOpacity>
        <TouchableOpacity style={s.mediaBtn} onPress={handleGallery} activeOpacity={0.8}>
          <Feather name="image" size={20} color="#9B7BFF" />
        </TouchableOpacity>
        <TextInput
          style={s.input}
          placeholder="Message the circle..."
          placeholderTextColor="rgba(0,0,0,0.35)"
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[s.sendBtn, { backgroundColor: inputText.trim() ? "#6C3BFF" : "rgba(0,0,0,0.08)" }]}
          onPress={handleSend}
          disabled={!inputText.trim()}
          activeOpacity={0.8}
        >
          <Feather name="send" size={18} color={inputText.trim() ? "#fff" : "rgba(0,0,0,0.35)"} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  missing: { color: "rgba(0,0,0,0.6)", fontFamily: "Inter_500Medium", fontSize: 15 },
  missingBtn: { marginTop: 14, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: "#6C3BFF", borderRadius: 12 },
  missingBtnText: { color: "#fff", fontFamily: "Inter_700Bold" },

  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingBottom: 12, backgroundColor: "#FFFFFF", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(108,59,255,0.22)" },
  backBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  headerIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#15101F" },
  headerMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#34C759" },
  headerMeta: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)" },
  infoBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(0,0,0,0.06)", alignItems: "center", justifyContent: "center" },

  list: { paddingHorizontal: 14, paddingVertical: 16, gap: 12 },
  systemRow: { alignItems: "center", marginVertical: 6, paddingHorizontal: 30 },
  systemText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.5)", textAlign: "center", backgroundColor: "rgba(0,0,0,0.05)", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, overflow: "hidden" },

  msgRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginBottom: 4 },
  msgRowMe: { justifyContent: "flex-end" },
  msgRowThem: { justifyContent: "flex-start" },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },
  senderName: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#9B7BFF", marginLeft: 4 },

  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  bubbleMe: { backgroundColor: "#6C3BFF", borderBottomRightRadius: 4 },
  bubbleThem: { backgroundColor: "#ECE7F6", borderBottomLeftRadius: 4, borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)" },
  bubbleMedia: { padding: 6 },
  media: { width: 220, aspectRatio: 4 / 3, borderRadius: 12 },
  bubbleText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 21, paddingHorizontal: 4 },
  time: { fontSize: 10, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.3)", paddingHorizontal: 4 },

  composer: {
    flexDirection: "row", alignItems: "flex-end", gap: 8,
    paddingHorizontal: 12, paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(108,59,255,0.16)",
    backgroundColor: "#FFFFFF",
  },
  mediaBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(108,59,255,0.12)" },
  input: {
    flex: 1, backgroundColor: "#ECE7F6", borderRadius: 20,
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10,
    fontSize: 15, fontFamily: "Inter_400Regular", color: "#15101F", maxHeight: 100,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
