import { themed } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { Image } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useState } from "react";
import {
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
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

const SCREEN = Dimensions.get("window");
const H_PADDING = 20;
const PAGE_W = SCREEN.width - H_PADDING * 2;
const MEDIA_H = Math.min(Math.round(SCREEN.height * 0.42), 380);

/**
 * Shared caption editor used when uploading to the profile grid and when
 * editing an existing post/photo caption. Shows each image/video in a large
 * preview (paged when there are multiple) while keeping the caption field
 * visible below. Supports line breaks, emoji, and @mentions / #hashtags
 * (entered as plain text and highlighted where shown).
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
  const [activeIndex, setActiveIndex] = useState(0);

  // Re-seed the field each time the sheet is (re)opened for a new target.
  useEffect(() => {
    if (visible) {
      setCaption(initialCaption);
      setActiveIndex(0);
    }
  }, [visible, initialCaption]);

  const count = media.length;

  const onMediaScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / PAGE_W);
    if (i !== activeIndex) setActiveIndex(i);
  };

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

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {count > 0 && (
              <View style={styles.previewBlock}>
                <ScrollView
                  horizontal
                  pagingEnabled={count > 1}
                  showsHorizontalScrollIndicator={false}
                  onScroll={onMediaScroll}
                  scrollEventThrottle={16}
                  scrollEnabled={count > 1}
                >
                  {media.map((m, i) => (
                    <View key={`${m.uri}-${i}`} style={styles.previewWrap}>
                      {m.kind === "video" ? (
                        <PreviewVideo uri={m.uri} active={visible && activeIndex === i} />
                      ) : (
                        <Image
                          source={{ uri: m.uri }}
                          style={styles.previewMedia}
                          resizeMode="cover"
                        />
                      )}
                      {m.kind === "video" && (
                        <View style={styles.playBadge}>
                          <Feather name="play" size={13} color="#fff" />
                        </View>
                      )}
                    </View>
                  ))}
                </ScrollView>

                {count > 1 && (
                  <View style={styles.dots}>
                    {media.map((_, i) => (
                      <View
                        key={i}
                        style={[styles.dot, i === activeIndex && styles.dotActive]}
                      />
                    ))}
                  </View>
                )}
              </View>
            )}

            <TextInput
              style={styles.input}
              value={caption}
              onChangeText={setCaption}
              placeholder="Write a caption… add #hashtags and @mentions"
              placeholderTextColor="#9AA0A6"
              multiline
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
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function PreviewVideo({ uri, active }: { uri: string; active: boolean }) {
  const player = useVideoPlayer(uri, (p) => {
    p.muted = true;
    p.loop = true;
  });

  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);

  return (
    <VideoView
      player={player}
      style={styles.previewMedia}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

const styles = themed((c) => StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(8,5,18,0.5)" },
  sheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: H_PADDING,
    paddingTop: 10,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
    borderWidth: 1,
    borderColor: c.border,
    maxHeight: SCREEN.height * 0.9,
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
  save: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.primary },
  body: { flexGrow: 0 },
  bodyContent: { paddingBottom: 4 },
  previewBlock: { marginBottom: 14 },
  previewWrap: { position: "relative", width: PAGE_W },
  previewMedia: {
    width: PAGE_W,
    height: MEDIA_H,
    borderRadius: 14,
    backgroundColor: "#F2F3F5",
    borderWidth: 1,
    borderColor: c.border,
  },
  playBadge: {
    position: "absolute",
    right: 10,
    bottom: 10,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#D6D8DD",
  },
  dotActive: { backgroundColor: c.primary, width: 18 },
  input: {
    minHeight: 96,
    maxHeight: 160,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
    color: "#0B0B0F",
    borderWidth: 1,
    borderColor: c.border,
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
}));
