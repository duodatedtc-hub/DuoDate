import { Feather } from "@expo/vector-icons";
import { Image } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export type ComposerMedia = { uri: string; kind: "image" | "video" };

/**
 * Shared caption editor used when uploading to the profile grid and when
 * editing an existing post/photo caption. Supports line breaks, emoji, and
 * @mentions / #hashtags (entered as plain text and highlighted where shown).
 */
export default function CaptionComposer({
  visible,
  media,
  initialCaption = "",
  title = "Add a caption",
  saveLabel = "Publish",
  onSave,
  onCancel,
}: {
  visible: boolean;
  media: ComposerMedia[];
  initialCaption?: string;
  title?: string;
  saveLabel?: string;
  onSave: (caption: string) => void;
  onCancel: () => void;
}) {
  const [caption, setCaption] = useState(initialCaption);

  // Re-seed the field each time the sheet is (re)opened for a new target.
  useEffect(() => {
    if (visible) setCaption(initialCaption);
  }, [visible, initialCaption]);

  const count = media.length;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === "ios" ? "padding" : "padding"}
      >
        <Pressable style={styles.backdrop} onPress={onCancel} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={onCancel} hitSlop={10}>
              <Text style={styles.cancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={() => onSave(caption)} hitSlop={10}>
              <Text style={styles.save}>{saveLabel}</Text>
            </TouchableOpacity>
          </View>

          {count > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbRow}
            >
              {media.map((m, i) => (
                <View key={`${m.uri}-${i}`} style={styles.thumbWrap}>
                  {m.kind === "video" ? (
                    <ThumbVideo uri={m.uri} />
                  ) : (
                    <Image source={{ uri: m.uri }} style={styles.thumb} />
                  )}
                  {m.kind === "video" && (
                    <View style={styles.playBadge}>
                      <Feather name="play" size={12} color="#fff" />
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>
          )}

          <TextInput
            style={styles.input}
            value={caption}
            onChangeText={setCaption}
            placeholder="Write a caption… add #hashtags and @mentions"
            placeholderTextColor="#9AA0A6"
            multiline
            autoFocus
            textAlignVertical="top"
          />

          {count > 1 && (
            <Text style={styles.hint}>
              This caption will be added to all {count} items.
            </Text>
          )}

          {initialCaption.trim().length > 0 && (
            <TouchableOpacity
              style={styles.removeRow}
              onPress={() => onSave("")}
              hitSlop={8}
            >
              <Feather name="trash-2" size={15} color="#C0392B" />
              <Text style={styles.removeText}>Remove caption</Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ThumbVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.muted = true;
  });
  return <VideoView player={player} style={styles.thumb} contentFit="cover" />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(8,5,18,0.5)" },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
    borderWidth: 1,
    borderColor: "#000",
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E2E4E8",
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  title: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#0B0B0F" },
  cancel: { fontSize: 15, fontFamily: "Inter_500Medium", color: "#6B7280" },
  save: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },
  thumbRow: { gap: 8, paddingBottom: 12 },
  thumbWrap: { position: "relative" },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: "#F2F3F5",
    borderWidth: 1,
    borderColor: "#000",
  },
  playBadge: {
    position: "absolute",
    right: 4,
    bottom: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    minHeight: 96,
    maxHeight: 180,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
    color: "#0B0B0F",
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 14,
    padding: 14,
  },
  hint: {
    marginTop: 8,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#6B7280",
  },
  removeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 14,
    alignSelf: "flex-start",
  },
  removeText: { fontSize: 14, fontFamily: "Inter_500Medium", color: "#C0392B" },
});
