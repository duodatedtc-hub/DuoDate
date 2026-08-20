import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MediaView from "@/components/MediaView";
import SharedContentCard from "@/components/SharedContentCard";
import { useApp } from "@/context/AppContext";
import type { CircleMessage, CircleType } from "@/data/circleData";
import { captureMedia, pickMedia } from "@/utils/media";

const TYPE_META: Record<CircleType, { label: string; icon: string; gradient: [string, string] }> = {
  social:   { label: "Social",   icon: "users",     gradient: ["#4C29B3", "#34659E"] },
  business: { label: "Business", icon: "briefcase", gradient: ["#B3622E", "#B32922"] },
};

function colorFor(name: string): string {
  const palette = ["#4C29B3", "#34659E", "#B3622E", "#248B3E", "#B32922", "#9B59B6"];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return palette[Math.abs(h) % palette.length];
}

export default function CircleRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    circleRooms,
    circleMessages,
    sendCircleMessage,
    reactToCircleMessage,
    leaveCircle,
  } = useApp();

  function handleLeave() {
    if (!id) return;
    Haptics.selectionAsync();
    Alert.alert(
      "Leave circle?",
      `You'll be removed from "${circle?.name ?? "this circle"}" and stop receiving its messages.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            leaveCircle(id);
            router.back();
          },
        },
      ],
    );
  }
  const [inputText, setInputText] = useState("");
  const [membersOpen, setMembersOpen] = useState(false);
  const listRef = useRef<FlatList>(null);

  function openProfile(personId: string) {
    if (personId === "me") {
      router.push("/(tabs)/profile");
    } else {
      router.push(`/couple/${personId}`);
    }
  }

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
      sendCircleMessage(id, { media: { uri: media.uri, kind: media.kind, width: media.width, height: media.height } });
    }
  }

  async function handleGallery() {
    if (!id) return;
    const media = await pickMedia();
    if (media) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      sendCircleMessage(id, { media: { uri: media.uri, kind: media.kind, width: media.width, height: media.height } });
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
    <KeyboardAvoidingView
      style={s.container}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View
        style={[s.header, { paddingTop: Platform.OS === "web" ? 60 : insets.top + 6 }]}
      >
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Feather name="arrow-left" size={22} color={activeColors().text} />
        </TouchableOpacity>

        <LinearGradient colors={meta.gradient} style={s.headerIcon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <Feather name={meta.icon as any} size={18} color="#fff" />
        </LinearGradient>

        <TouchableOpacity
          style={s.headerInfo}
          activeOpacity={0.7}
          onPress={() => { Haptics.selectionAsync(); setMembersOpen(true); }}
        >
          <Text style={s.headerName} numberOfLines={1}>{circle.name}</Text>
          <View style={s.headerMetaRow}>
            <View style={[s.liveDot]} />
            <Text style={s.headerMeta}>
              {circle.memberCount} member{circle.memberCount !== 1 ? "s" : ""} · {circle.visibility === "public" ? "Public" : "Private"}
            </Text>
            <Feather name="chevron-right" size={13} color="rgba(0,0,0,0.4)" />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={s.leaveBtn}
          activeOpacity={0.8}
          onPress={handleLeave}
        >
          <Feather name="log-out" size={16} color="#B32922" />
          <Text style={s.leaveBtnText}>Leave</Text>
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
                <TouchableOpacity
                  style={[s.avatar, { backgroundColor: avatarColor }]}
                  onPress={() => openProfile(item.senderId)}
                  activeOpacity={0.8}
                >
                  <Text style={s.avatarText}>{item.senderName[0]?.toUpperCase()}</Text>
                </TouchableOpacity>
              )}
              <View style={{ maxWidth: "76%", gap: 3, alignItems: isMe ? "flex-end" : "flex-start" }}>
                {!isMe && (
                  <TouchableOpacity onPress={() => openProfile(item.senderId)} activeOpacity={0.7}>
                    <Text style={s.senderName}>{item.senderName}</Text>
                  </TouchableOpacity>
                )}
                <View
                  style={[
                    s.bubble,
                    isMe ? s.bubbleMe : s.bubbleThem,
                    (item.media || item.shared) && s.bubbleMedia,
                  ]}
                >
                  {item.shared && (
                    <SharedContentCard
                      shared={item.shared}
                      reactions={item.reactions}
                      onToggleReaction={(emoji) => reactToCircleMessage(id ?? "", item.id, emoji)}
                      onDark={isMe}
                    />
                  )}
                  {item.media && (
                    <MediaView uri={item.media.uri} kind={item.media.kind} style={s.media} scale width={item.media.width} height={item.media.height} />
                  )}
                  {!!item.text && (
                    <Text
                      style={[
                        s.bubbleText,
                        { color: isMe ? "#fff" : "#000000" },
                        (item.media || item.shared) && { marginTop: 8 },
                      ]}
                    >
                      {item.text}
                    </Text>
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
          placeholderTextColor={activeColors().mutedForeground}
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[s.sendBtn, { backgroundColor: inputText.trim() ? "#4C29B3" : "rgba(76,41,179,0.34)" }]}
          onPress={handleSend}
          disabled={!inputText.trim()}
          activeOpacity={0.8}
        >
          <Feather name="send" size={18} color={inputText.trim() ? "#fff" : "rgba(0,0,0,0.35)"} />
        </TouchableOpacity>
      </View>

      {/* Members modal */}
      <Modal
        visible={membersOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setMembersOpen(false)}
      >
        <View style={s.modalOverlay}>
          <TouchableOpacity style={s.modalBackdrop} activeOpacity={1} onPress={() => setMembersOpen(false)} />
          <View style={[s.modalSheet, { paddingBottom: Platform.OS === "web" ? 24 : insets.bottom + 16 }]}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Members</Text>
              <TouchableOpacity onPress={() => setMembersOpen(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Feather name="x" size={22} color="rgba(0,0,0,0.5)" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={s.modalList}>
              {(circle.members ?? []).map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={s.memberRow}
                  activeOpacity={0.75}
                  onPress={() => { setMembersOpen(false); openProfile(m.id); }}
                >
                  <View style={[s.memberAvatar, { backgroundColor: m.id === "me" ? "#4C29B3" : colorFor(m.name) }]}>
                    <Text style={s.avatarText}>{m.name[0]?.toUpperCase()}</Text>
                  </View>
                  <Text style={s.memberName}>{m.id === "me" ? "You" : m.name}</Text>
                  {m.id !== "me" && <Feather name="chevron-right" size={18} color="rgba(0,0,0,0.3)" />}
                </TouchableOpacity>
              ))}
              {(circle.members ?? []).length === 0 && (
                <Text style={s.modalEmpty}>No members to show yet.</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  missing: { color: c.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 15 },
  missingBtn: { marginTop: 14, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: c.primary, borderRadius: 12 },
  missingBtnText: { color: "#fff", fontFamily: "Inter_700Bold" },

  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingBottom: 12, backgroundColor: c.card, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border},
  backBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  headerIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text },
  headerMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.success },
  headerMeta: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  leaveBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: "rgba(179,41,34,0.10)", borderWidth: 1, borderColor: c.border},
  leaveBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.destructive },

  list: { paddingHorizontal: 14, paddingVertical: 16, gap: 12 },
  systemRow: { alignItems: "center", marginVertical: 6, paddingHorizontal: 30 },
  systemText: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground, textAlign: "center", backgroundColor: c.muted, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, overflow: "hidden" },

  msgRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginBottom: 4 },
  msgRowMe: { justifyContent: "flex-end" },
  msgRowThem: { justifyContent: "flex-start" },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  senderName: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: c.mutedForeground, marginLeft: 4 },

  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  bubbleMe: { backgroundColor: c.primary, borderBottomRightRadius: 4 },
  bubbleThem: { backgroundColor: c.muted, borderBottomLeftRadius: 4 },
  bubbleMedia: { padding: 6 },
  media: { width: 220, aspectRatio: 4 / 3, borderRadius: 12 },
  bubbleText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 21, paddingHorizontal: 4 },
  time: { fontSize: 10, fontFamily: "Inter_400Regular", color: c.mutedForeground, paddingHorizontal: 4 },

  composer: {
    flexDirection: "row", alignItems: "flex-end", gap: 8,
    paddingHorizontal: 12, paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border,
    backgroundColor: c.card,
  },
  mediaBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: c.muted },

  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  modalSheet: { backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10, maxHeight: "70%" },
  modalHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.15)", marginBottom: 12 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  modalTitle: { fontSize: 19, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.4 },
  modalList: { marginTop: 4 },
  modalEmpty: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, paddingVertical: 24, textAlign: "center" },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border},
  memberAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  memberName: { flex: 1, fontSize: 15.5, fontFamily: "Inter_500Medium", color: "#15101F" },
  input: {
    flex: 1, backgroundColor: c.muted, borderRadius: 20,
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10,
    fontSize: 15, fontFamily: "Inter_400Regular", color: c.text, maxHeight: 100,
    borderWidth: 1, borderColor: c.border,
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
}));
