import { themed } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { Image } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import VideoTrimSheet from "@/components/VideoTrimSheet";
import OwnershipCheckRow from "@/components/OwnershipCheckRow";
import { displayRatio } from "@/utils/mediaFit";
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

export type ComposerMedia = {
  uri: string;
  kind: "image" | "video";
  width?: number;
  height?: number;
  trimStart?: number;
  trimEnd?: number;
};

const SCREEN = Dimensions.get("window");
const H_PADDING = 20;
const PAGE_W = SCREEN.width - H_PADDING * 2;
const MEDIA_H = Math.min(Math.round(SCREEN.height * 0.42), 380);

/**
 * Live-preview box: mirrors the feed's auto-fit (width-based, ratio clamped
 * 4:5..1.91:1) so the composer shows exactly how the post will look. When the
 * exact box would push the caption field off small screens we cap the height
 * and switch to "contain" so the full frame is still visible (no fake crop).
 */
function previewBox(m: { width?: number; height?: number }): { height: number; capped: boolean } {
  const exact = Math.round(PAGE_W / displayRatio(m));
  return exact > MEDIA_H ? { height: MEDIA_H, capped: true } : { height: exact, capped: false };
}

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
  allowTrim = false,
  requireOwnership = false,
  feedShareOption = false,
}: {
  visible: boolean;
  media: ComposerMedia[];
  initialCaption?: string;
  title?: string;
  saveLabel?: string;
  /** items carries any per-video trim windows chosen inside the composer. */
  onSave: (caption: string, items: ComposerMedia[], opts?: { shareToFeed: boolean }) => void;
  onCancel: () => void;
  /** Show a Trim button on video previews (used when uploading new media). */
  allowTrim?: boolean;
  /** Require the copyright ownership confirmation before saving (new uploads). */
  requireOwnership?: boolean;
  /**
   * Show an "Also share to feed" toggle (default ON) so uploads reach the
   * community feed unless the member opts out. Value arrives via onSave opts.
   */
  feedShareOption?: boolean;
}) {
  const [caption, setCaption] = useState(initialCaption);
  const [ownershipOk, setOwnershipOk] = useState(false);
  const [shareToFeed, setShareToFeed] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [items, setItems] = useState<ComposerMedia[]>(media);
  const [trimIndex, setTrimIndex] = useState<number | null>(null);

  // Re-seed the field each time the sheet is (re)opened for a new target.
  useEffect(() => {
    if (visible) {
      setCaption(initialCaption);
      setActiveIndex(0);
      setItems(media);
      setTrimIndex(null);
      setOwnershipOk(false);
      setShareToFeed(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialCaption]);

  const count = items.length;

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
            <TouchableOpacity
              onPress={() => onSave(caption, items, { shareToFeed: feedShareOption && shareToFeed })}
              hitSlop={10}
              disabled={requireOwnership && !ownershipOk}
            >
              <Text style={[styles.save, requireOwnership && !ownershipOk && { opacity: 0.4 }]}>
                {saveLabel}
              </Text>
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
                  {items.map((m, i) => (
                    <View key={`${m.uri}-${i}`} style={styles.previewWrap}>
                      {m.kind === "video" ? (
                        <PreviewVideo
                          uri={m.uri}
                          active={visible && activeIndex === i}
                          trimStart={m.trimStart}
                          trimEnd={m.trimEnd}
                          height={previewBox(m).height}
                          contain={previewBox(m).capped}
                        />
                      ) : (
                        <Image
                          source={{ uri: m.uri }}
                          style={[styles.previewMedia, { height: previewBox(m).height }]}
                          resizeMode={previewBox(m).capped ? "contain" : "cover"}
                        />
                      )}
                      {m.kind === "video" && !allowTrim && (
                        <View style={styles.playBadge}>
                          <Feather name="play" size={13} color="#fff" />
                        </View>
                      )}
                      {m.kind === "video" && allowTrim && (
                        <TouchableOpacity
                          style={styles.trimBtn}
                          onPress={() => setTrimIndex(i)}
                          activeOpacity={0.85}
                        >
                          <Feather name="scissors" size={12} color="#fff" />
                          <Text style={styles.trimBtnText}>
                            {m.trimStart != null || m.trimEnd != null ? "Trimmed" : "Trim"}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </ScrollView>

                {count > 1 && (
                  <View style={styles.dots}>
                    {items.map((_, i) => (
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

            {requireOwnership && (
              <OwnershipCheckRow checked={ownershipOk} onToggle={setOwnershipOk} />
            )}

            {feedShareOption && (
              <TouchableOpacity
                style={styles.feedShareRow}
                onPress={() => setShareToFeed((v) => !v)}
                activeOpacity={0.7}
              >
                <View style={[styles.feedShareBox, shareToFeed && styles.feedShareBoxOn]}>
                  {shareToFeed && <Feather name="check" size={13} color="#fff" />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.feedShareLabel}>Also share to feed</Text>
                  <Text style={styles.feedShareSub}>
                    Your upload will appear on the community feed. Untick to keep it off the feed.
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            {initialCaption.trim().length > 0 && (
              <TouchableOpacity
                style={styles.removeRow}
                onPress={() => onSave("", items)}
                hitSlop={8}
              >
                <Feather name="trash-2" size={15} color="#C0392B" />
                <Text style={styles.removeText}>Remove caption</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          {trimIndex !== null && items[trimIndex]?.kind === "video" && (
            <VideoTrimSheet
              visible
              uri={items[trimIndex].uri}
              initialStart={items[trimIndex].trimStart}
              initialEnd={items[trimIndex].trimEnd}
              onClose={() => setTrimIndex(null)}
              onSave={(start, end) => {
                setItems((prev) =>
                  prev.map((m, i) =>
                    i === trimIndex
                      ? { ...m, trimStart: start > 0.05 ? start : undefined, trimEnd: end }
                      : m,
                  ),
                );
                setTrimIndex(null);
              }}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function PreviewVideo({
  uri,
  active,
  trimStart,
  trimEnd,
  height,
  contain,
}: {
  uri: string;
  active: boolean;
  trimStart?: number;
  trimEnd?: number;
  height?: number;
  contain?: boolean;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.muted = true;
    p.loop = trimStart == null && trimEnd == null;
    p.timeUpdateEventInterval = 0.25;
  });

  useEffect(() => {
    const start = trimStart ?? 0;
    const hasTrim = trimStart != null || trimEnd != null;
    player.loop = !hasTrim;
    if (!hasTrim) return;
    if (player.currentTime < start || (trimEnd != null && player.currentTime > trimEnd)) {
      player.currentTime = start;
    }
    const sub = player.addListener("timeUpdate", ({ currentTime }) => {
      if (trimEnd != null && currentTime >= trimEnd) {
        player.currentTime = start;
      } else if (currentTime < start - 0.3) {
        player.currentTime = start;
      }
    });
    // Start-only trims play through to the natural end — loop back manually.
    const endSub = player.addListener("playToEnd", () => {
      player.currentTime = start;
      player.play();
    });
    return () => {
      sub.remove();
      endSub.remove();
    };
  }, [player, trimStart, trimEnd]);

  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);

  return (
    <VideoView
      player={player}
      style={[styles.previewMedia, height != null ? { height } : null]}
      contentFit={contain ? "contain" : "cover"}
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
  trimBtn: {
    position: "absolute",
    right: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  trimBtnText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },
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
  feedShareRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 14,
    paddingVertical: 4,
  },
  feedShareBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#C8CCD4",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  feedShareBoxOn: { backgroundColor: "#4C29B3", borderColor: "#4C29B3" },
  feedShareLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#1B1D22" },
  feedShareSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#6B7280", marginTop: 2 },
}));
