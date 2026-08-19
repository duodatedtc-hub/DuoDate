import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import type { SharedContentPreview } from "@/data/mockData";
import { clampRatio } from "@/utils/mediaFit";
import { useColors } from "@/hooks/useColors";

const QUICK_REACTIONS = ["❤️", "👍", "😂"];

const TYPE_LABEL: Record<SharedContentPreview["contentType"], string> = {
  post: "Post",
  photo: "Photo",
  video: "Video",
  recommendation: "Recommendation",
  creator: "Creator content",
  business: "Business post",
  memory: "Memory",
  travel: "Travel post",
  community: "Community",
};

interface SharedContentCardProps {
  shared: SharedContentPreview;
  reactions?: string[];
  onToggleReaction: (emoji: string) => void;
  /** Tint for text on the bubble background. */
  onDark?: boolean;
}

/**
 * Interactive preview of shared DuoDate content inside a chat bubble.
 * Members can open the content (route or full-screen preview), react with
 * quick emojis, and keep discussing in the thread.
 */
export default function SharedContentCard({
  shared,
  reactions,
  onToggleReaction,
  onDark,
}: SharedContentCardProps) {
  const router = useRouter();
  const colors = useColors();
  const [previewOpen, setPreviewOpen] = useState(false);
  // Auto-fit the full-screen preview to the image's own ratio (clamped so
  // extreme panoramas/talls stay usable); falls back to the default box.
  const [previewRatio, setPreviewRatio] = useState<number | null>(null);

  function handleOpen() {
    Haptics.selectionAsync();
    if (shared.route) {
      router.push(shared.route as any);
    } else {
      setPreviewOpen(true);
    }
  }

  const fg = onDark ? "#FFFFFF" : colors.foreground;
  const sub = onDark ? "rgba(255,255,255,0.75)" : colors.mutedForeground;

  return (
    <View>
      <TouchableOpacity
        style={[styles.card, { borderColor: onDark ? "rgba(255,255,255,0.35)" : "#000000" }]}
        activeOpacity={0.85}
        onPress={handleOpen}
      >
        {shared.imageUri ? (
          <Image source={{ uri: shared.imageUri }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbFallback, { backgroundColor: colors.primary + "22" }]}>
            <Feather
              name={shared.mediaKind === "video" ? "play-circle" : "image"}
              size={22}
              color={colors.primary}
            />
          </View>
        )}
        <View style={styles.cardBody}>
          <Text style={[styles.typeLabel, { color: sub }]} numberOfLines={1}>
            {TYPE_LABEL[shared.contentType]}
            {shared.creator ? ` · ${shared.creator}` : ""}
          </Text>
          <Text style={[styles.cardTitle, { color: fg }]} numberOfLines={1}>
            {shared.title}
          </Text>
          {!!shared.subtitle && (
            <Text style={[styles.cardSub, { color: sub }]} numberOfLines={2}>
              {shared.subtitle}
            </Text>
          )}
        </View>
        <Feather name="chevron-right" size={16} color={sub} />
      </TouchableOpacity>

      {/* Quick reactions — tap to toggle. */}
      <View style={styles.reactionsRow}>
        {QUICK_REACTIONS.map((emoji) => {
          const active = reactions?.includes(emoji);
          return (
            <TouchableOpacity
              key={emoji}
              style={[
                styles.reactionChip,
                {
                  backgroundColor: active
                    ? colors.primary + "22"
                    : onDark
                      ? "rgba(255,255,255,0.18)"
                      : "rgba(0,0,0,0.05)",
                  borderColor: active ? colors.primary : "transparent",
                },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                onToggleReaction(emoji);
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.reactionEmoji}>{emoji}</Text>
            </TouchableOpacity>
          );
        })}
        {!!reactions?.length && (
          <Text style={[styles.reactionCount, { color: sub }]}>{reactions.length}</Text>
        )}
      </View>

      {/* Full-screen preview for content without an in-app route. */}
      <Modal visible={previewOpen} transparent animationType="fade" onRequestClose={() => setPreviewOpen(false)}>
        <Pressable style={styles.previewBackdrop} onPress={() => setPreviewOpen(false)}>
          <View style={styles.previewBox}>
            {shared.imageUri ? (
              <Image
                source={{ uri: shared.imageUri }}
                style={[styles.previewImage, previewRatio ? { height: undefined, aspectRatio: previewRatio } : null]}
                resizeMode="cover"
                onLoad={(e) => {
                  const src = e.nativeEvent?.source;
                  if (src?.width && src?.height) setPreviewRatio(clampRatio(src.width / src.height, 0.6, 1.91));
                }}
              />
            ) : (
              <View style={[styles.previewImage, styles.thumbFallback, { backgroundColor: "#2A2140" }]}>
                <Feather
                  name={shared.mediaKind === "video" ? "play-circle" : "image"}
                  size={44}
                  color="#FFFFFF"
                />
              </View>
            )}
            <View style={styles.previewMeta}>
              <Text style={styles.previewType}>
                {TYPE_LABEL[shared.contentType]}
                {shared.creator ? ` · ${shared.creator}` : ""}
              </Text>
              <Text style={styles.previewTitle}>{shared.title}</Text>
              {!!shared.subtitle && <Text style={styles.previewSub}>{shared.subtitle}</Text>}
            </View>
            <TouchableOpacity style={styles.previewClose} onPress={() => setPreviewOpen(false)} hitSlop={10}>
              <Feather name="x" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 8,
    backgroundColor: "rgba(255,255,255,0.35)",
    minWidth: 220,
  },
  thumb: { width: 52, height: 52, borderRadius: 9 },
  thumbFallback: { alignItems: "center", justifyContent: "center" },
  cardBody: { flex: 1, gap: 1 },
  typeLabel: { fontSize: 10.5, fontFamily: "Inter_600SemiBold", textTransform: "uppercase", letterSpacing: 0.4 },
  cardTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  cardSub: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 16 },
  reactionsRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  reactionChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  reactionEmoji: { fontSize: 13 },
  reactionCount: { fontSize: 11, fontFamily: "Inter_600SemiBold", marginLeft: 2 },
  previewBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  previewBox: { width: "100%", borderRadius: 18, overflow: "hidden", backgroundColor: "#15101F" },
  previewImage: { width: "100%", height: 320 },
  previewMeta: { padding: 16, gap: 4 },
  previewType: {
    fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.6)",
    textTransform: "uppercase", letterSpacing: 0.5,
  },
  previewTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  previewSub: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", lineHeight: 19 },
  previewClose: {
    position: "absolute", top: 12, right: 12,
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center",
  },
});
