import { Feather } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useState } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  type ImageSourcePropType,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { themed } from "@/constants/theme";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

export type MemoryItem = {
  key: string;
  uri: string;
  /**
   * Optional resolved image source (e.g. a bundled require() asset for mock
   * scrapbooks on other duos' profiles). When set, it takes priority over
   * `uri` for image rendering; videos still play from `uri`.
   */
  source?: ImageSourcePropType;
  kind: "image" | "video";
  caption?: string;
  /** Optional playback window (seconds) for trimmed videos. */
  trimStart?: number;
  trimEnd?: number;
  /**
   * Set only for direct Memory Lane uploads (MemoryEntry id). Post/photo
   * derived tiles omit it — they're managed from their own surfaces.
   */
  memoryId?: string;
};

// Deterministic pseudo-random helpers keyed by index, so tiles keep a stable
// "scrapbook" feel across renders (rotation + varied heights) without state.
function rotationFor(i: number): number {
  // Alternating gentle tilt, ±2deg.
  const seq = [-2, 1.5, 2, -1.5, 1, -1, 1.75, -1.75];
  return seq[i % seq.length];
}

function heightFor(i: number): number {
  // Column tile base width (two columns with padding + gap).
  const seq = [190, 150, 220, 170, 200, 160, 240, 180];
  return seq[i % seq.length];
}

export default function MemoryLane({
  items,
  onUpload,
  onEditMemory,
  onRemoveMemory,
}: {
  items: MemoryItem[];
  /** When provided, shows an "Add a memory" upload button. */
  onUpload?: () => void;
  /** Long-press "Edit caption" for direct memories (items with memoryId). */
  onEditMemory?: (item: MemoryItem) => void;
  /** Long-press "Remove from Memory Lane" for direct memories. */
  onRemoveMemory?: (item: MemoryItem) => void;
}) {
  const s = styles;
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  // Action sheet target — a long-pressed direct-memory tile.
  const [actionItem, setActionItem] = useState<MemoryItem | null>(null);

  const uploadButton = onUpload ? (
    <TouchableOpacity style={s.uploadBtn} onPress={onUpload} activeOpacity={0.85}>
      <Feather name="plus" size={16} color="#fff" />
      <Text style={s.uploadBtnText}>Add a memory</Text>
    </TouchableOpacity>
  ) : null;

  if (items.length === 0) {
    return (
      <View style={s.empty}>
        <View style={s.emptyIcon}>
          <Feather name="book-open" size={26} color="#4C29B3" />
        </View>
        <Text style={s.emptyTitle}>Your Memory Lane is empty</Text>
        <Text style={s.emptySub}>
          Photos and videos you share appear here as a keepsake collage.
        </Text>
        {uploadButton && <View style={s.emptyUploadWrap}>{uploadButton}</View>}
      </View>
    );
  }

  // Split into two staggered columns for the masonry-style board.
  const left: { item: MemoryItem; index: number }[] = [];
  const right: { item: MemoryItem; index: number }[] = [];
  items.forEach((item, index) => {
    (index % 2 === 0 ? left : right).push({ item, index });
  });

  const renderColumn = (col: { item: MemoryItem; index: number }[]) => (
    <View style={s.column}>
      {col.map(({ item, index }) => (
        <TouchableOpacity
          key={item.key}
          style={[s.polaroid, { transform: [{ rotate: `${rotationFor(index)}deg` }] }]}
          activeOpacity={0.9}
          onPress={() => setGalleryIndex(index)}
          onLongPress={
            item.memoryId && (onEditMemory || onRemoveMemory)
              ? () => setActionItem(item)
              : undefined
          }
          delayLongPress={350}
        >
          <View style={[s.tileMedia, { height: heightFor(index) }]}>
            <Image source={item.source ?? { uri: item.uri }} style={s.tileImage} />
            {item.kind === "video" && (
              <View style={s.videoBadge}>
                <Feather name="play" size={11} color="#fff" />
              </View>
            )}
          </View>
          {!!item.caption?.trim() && (
            <Text style={s.tileCaption} numberOfLines={2}>
              {item.caption.trim()}
            </Text>
          )}
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={s.board}>
      {uploadButton && <View style={s.uploadRow}>{uploadButton}</View>}
      <View style={s.columns}>
        {renderColumn(left)}
        {renderColumn(right)}
      </View>

      <MemoryGallery
        items={items}
        index={galleryIndex}
        onClose={() => setGalleryIndex(null)}
      />

      {/* Long-press action sheet for direct memories. */}
      <Modal
        visible={actionItem != null}
        transparent
        animationType="fade"
        onRequestClose={() => setActionItem(null)}
      >
        <Pressable style={s.actionBackdrop} onPress={() => setActionItem(null)}>
          <View style={s.actionSheet}>
            <Text style={s.actionTitle}>Memory</Text>
            {onEditMemory && (
              <TouchableOpacity
                style={s.actionRow}
                onPress={() => {
                  const item = actionItem;
                  setActionItem(null);
                  if (item) onEditMemory(item);
                }}
              >
                <Feather name="edit-2" size={17} color="#4C29B3" />
                <Text style={s.actionRowText}>Edit caption</Text>
              </TouchableOpacity>
            )}
            {onRemoveMemory && (
              <TouchableOpacity
                style={s.actionRow}
                onPress={() => {
                  const item = actionItem;
                  setActionItem(null);
                  if (item) onRemoveMemory(item);
                }}
              >
                <Feather name="trash-2" size={17} color="#B32922" />
                <Text style={[s.actionRowText, s.actionRowDanger]}>
                  Remove from Memory Lane
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={s.actionCancel} onPress={() => setActionItem(null)}>
              <Text style={s.actionCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function MemoryGallery({
  items,
  index,
  onClose,
}: {
  items: MemoryItem[];
  index: number | null;
  onClose: () => void;
}) {
  const s = styles;
  const [active, setActive] = useState(0);

  React.useEffect(() => {
    if (index != null) setActive(index);
  }, [index]);

  return (
    <Modal
      visible={index != null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={s.galleryBackdrop}>
        <Pressable style={s.galleryClose} onPress={onClose} hitSlop={12}>
          <Feather name="x" size={26} color="#fff" />
        </Pressable>

        <FlatList
          // Remount per open so initialScrollIndex applies to the tapped tile
          // (it only takes effect on first mount; see fullscreen-post-viewer).
          key={`gallery-open-${index ?? 0}`}
          data={items}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={index ?? 0}
          getItemLayout={(_d, i) => ({ length: SCREEN_W, offset: SCREEN_W * i, index: i })}
          keyExtractor={(m) => m.key}
          onMomentumScrollEnd={(e) =>
            setActive(Math.round(e.nativeEvent.contentOffset.x / SCREEN_W))
          }
          renderItem={({ item }) => (
            <View style={s.galleryPage}>
              {item.kind === "video" ? (
                <GalleryVideo item={item} />
              ) : (
                <Image source={item.source ?? { uri: item.uri }} style={s.galleryMedia} resizeMode="contain" />
              )}
            </View>
          )}
        />

        {items.length > 1 && (
          <View style={s.galleryCounter} pointerEvents="none">
            <Text style={s.galleryCounterText}>
              {active + 1} / {items.length}
            </Text>
          </View>
        )}

        {!!items[active]?.caption?.trim() && (
          <View style={s.galleryCaption} pointerEvents="none">
            <Text style={s.galleryCaptionText}>{items[active].caption?.trim()}</Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

function GalleryVideo({ item }: { item: MemoryItem }) {
  const hasTrim = item.trimStart != null || item.trimEnd != null;
  const player = useVideoPlayer(item.uri, (p) => {
    p.loop = !hasTrim;
    p.timeUpdateEventInterval = 0.25;
    if (item.trimStart != null) p.currentTime = item.trimStart;
    p.play();
  });

  React.useEffect(() => {
    if (!hasTrim) return;
    const start = item.trimStart ?? 0;
    const sub = player.addListener("timeUpdate", ({ currentTime }) => {
      if (item.trimEnd != null && currentTime >= item.trimEnd) {
        player.currentTime = start;
      } else if (currentTime < start - 0.3) {
        player.currentTime = start;
      }
    });
    const endSub = player.addListener("playToEnd", () => {
      player.currentTime = start;
      player.play();
    });
    return () => {
      sub.remove();
      endSub.remove();
    };
  }, [player, hasTrim, item.trimStart, item.trimEnd]);

  return <VideoView player={player} style={styles.galleryMedia} contentFit="contain" nativeControls />;
}

const styles = themed((c) =>
  StyleSheet.create({
    board: { paddingHorizontal: 14, paddingTop: 14 },
    columns: { flexDirection: "row", gap: 12 },
    column: { flex: 1, gap: 16 },
    polaroid: {
      backgroundColor: "#FFFFFF",
      borderRadius: 6,
      padding: 8,
      paddingBottom: 10,
      borderWidth: 1,
      borderColor: c.border,
      shadowColor: "#4C29B3",
      shadowOpacity: 0.14,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 3,
    },
    tileMedia: {
      width: "100%",
      borderRadius: 3,
      overflow: "hidden",
      backgroundColor: c.muted,
      position: "relative",
    },
    tileImage: { width: "100%", height: "100%", resizeMode: "cover" },
    videoBadge: {
      position: "absolute",
      top: 8,
      right: 8,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: "rgba(0,0,0,0.55)",
      alignItems: "center",
      justifyContent: "center",
    },
    tileCaption: {
      marginTop: 8,
      fontSize: 12,
      lineHeight: 16,
      fontFamily: "Inter_500Medium",
      color: c.text,
      textAlign: "center",
    },

    // ── Upload button ──
    uploadRow: { marginBottom: 14, alignItems: "flex-start" },
    emptyUploadWrap: { marginTop: 14 },
    uploadBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      backgroundColor: "#4C29B3",
      borderRadius: 20,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    uploadBtnText: {
      color: "#fff",
      fontSize: 13.5,
      fontFamily: "Inter_600SemiBold",
    },

    // ── Empty state ──
    empty: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      paddingHorizontal: 32,
      marginHorizontal: 16,
      marginTop: 8,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: "#FAF8FF",
    },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(76,41,179,0.1)",
      marginBottom: 12,
    },
    emptyTitle: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: c.text,
      marginBottom: 4,
    },
    emptySub: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: c.mutedForeground,
      textAlign: "center",
      lineHeight: 19,
    },

    // ── Long-press action sheet ──
    actionBackdrop: {
      flex: 1,
      backgroundColor: "rgba(8,5,18,0.45)",
      justifyContent: "flex-end",
      padding: 16,
    },
    actionSheet: {
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      paddingVertical: 8,
      paddingHorizontal: 6,
      marginBottom: 24,
    },
    actionTitle: {
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
      color: c.mutedForeground,
      textAlign: "center",
      paddingVertical: 10,
      textTransform: "uppercase",
      letterSpacing: 0.6,
    },
    actionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    actionRowText: {
      fontSize: 15,
      fontFamily: "Inter_500Medium",
      color: c.text,
    },
    actionRowDanger: { color: "#B32922" },
    actionCancel: {
      alignItems: "center",
      paddingVertical: 13,
      borderTopWidth: 1,
      borderTopColor: c.border,
      marginTop: 4,
    },
    actionCancelText: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: c.mutedForeground,
    },

    // ── Gallery modal ──
    galleryBackdrop: {
      flex: 1,
      backgroundColor: "rgba(8,5,18,0.96)",
      justifyContent: "center",
    },
    galleryPage: {
      width: SCREEN_W,
      height: SCREEN_H,
      alignItems: "center",
      justifyContent: "center",
    },
    galleryMedia: { width: SCREEN_W, height: SCREEN_H * 0.82 },
    galleryClose: {
      position: "absolute",
      top: 52,
      right: 18,
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: "rgba(255,255,255,0.16)",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 2,
    },
    galleryCounter: {
      position: "absolute",
      top: 60,
      alignSelf: "center",
      backgroundColor: "rgba(0,0,0,0.45)",
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 5,
    },
    galleryCounterText: {
      color: "#fff",
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
    },
    galleryCaption: {
      position: "absolute",
      left: 20,
      right: 20,
      bottom: 56,
      backgroundColor: "rgba(0,0,0,0.45)",
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    galleryCaptionText: {
      color: "#fff",
      fontSize: 15,
      lineHeight: 21,
      textAlign: "center",
    },
  }),
);
