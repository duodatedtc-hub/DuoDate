import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { PostComment } from "@/context/AppContext";

interface PostCommentsProps {
  visible: boolean;
  onClose: () => void;
  comments: PostComment[];
  coupleNames: string;
  onAdd: (text: string) => void;
  isLiked?: (id: string) => boolean;
  onToggleLike?: (comment: PostComment) => void;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function initialsOf(name: string): string {
  const parts = name.split("&").map((p) => p.trim()).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function PostComments({ visible, onClose, comments, coupleNames, onAdd, isLiked, onToggleLike }: PostCommentsProps) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState("");

  function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onAdd(trimmed);
    setText("");
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <KeyboardAvoidingView
        behavior="padding"
        style={styles.sheetWrap}
      >
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 8 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Comments</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Feather name="x" size={22} color="rgba(0,0,0,0.5)" />
            </TouchableOpacity>
          </View>

          <FlatList
            data={comments}
            keyExtractor={(c) => c.id}
            contentContainerStyle={comments.length === 0 ? styles.emptyWrap : styles.listContent}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.empty}>
                <Feather name="message-circle" size={32} color="rgba(0,0,0,0.35)" />
                <Text style={styles.emptyText}>No comments yet</Text>
                <Text style={styles.emptySub}>Be the first to say something to {coupleNames}.</Text>
              </View>
            }
            renderItem={({ item }) => {
              const liked = isLiked?.(item.id) ?? false;
              return (
                <View style={styles.commentRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{initialsOf(item.author)}</Text>
                  </View>
                  <View style={styles.commentBody}>
                    <View style={styles.commentMeta}>
                      <Text style={styles.commentAuthor}>{item.author}</Text>
                      <Text style={styles.commentTime}>{timeAgo(item.timestamp)}</Text>
                    </View>
                    <Text style={styles.commentText}>{item.text}</Text>
                  </View>
                  {onToggleLike ? (
                    <TouchableOpacity
                      style={styles.likeBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        onToggleLike(item);
                      }}
                    >
                      <Feather name="heart" size={16} color={liked ? "#B32922" : "rgba(0,0,0,0.35)"} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              );
            }}
          />

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder={`Comment to ${coupleNames}…`}
              placeholderTextColor={activeColors().mutedForeground}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
              onPress={submit}
              disabled={!text.trim()}
              activeOpacity={0.8}
            >
              <Feather name="arrow-up" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = themed((c) => StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  sheetWrap: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    maxHeight: "82%", minHeight: "55%",
  },
  handle: {
    width: 38, height: 4, borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.2)",
    alignSelf: "center", marginTop: 8, marginBottom: 4,
  },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 18, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: c.border,
  },
  title: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text },
  listContent: { paddingHorizontal: 16, paddingVertical: 12, gap: 16 },
  emptyWrap: { flexGrow: 1, justifyContent: "center" },
  empty: { alignItems: "center", gap: 8, paddingHorizontal: 30 },
  emptyText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center" },
  commentRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  likeBtn: { paddingTop: 2, paddingLeft: 4 },
  avatar: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center", backgroundColor: c.muted,
  },
  avatarText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
  commentBody: { flex: 1, gap: 2 },
  commentMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  commentAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  commentTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  commentText: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 20 },
  inputRow: {
    flexDirection: "row", alignItems: "flex-end", gap: 10,
    paddingHorizontal: 14, paddingTop: 10,
    borderTopWidth: 1, borderTopColor: c.border,
  },
  input: {
    flex: 1, maxHeight: 110,
    backgroundColor: c.muted,
    borderRadius: 14, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10,
    fontSize: 14, fontFamily: "Inter_400Regular", color: c.text,
    borderWidth: 1, borderColor: c.border,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 14,
    backgroundColor: c.primary,
    alignItems: "center", justifyContent: "center",
  },
  sendBtnDisabled: { backgroundColor: "rgba(76,41,179,0.15)" },
}));
