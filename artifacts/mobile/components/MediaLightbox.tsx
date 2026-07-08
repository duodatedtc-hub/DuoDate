import { Feather } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import React from "react";
import {
  Dimensions,
  Image,
  type ImageSourcePropType,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width, height } = Dimensions.get("window");

export type LightboxMedia = {
  source: ImageSourcePropType;
  kind: "image" | "video";
  caption?: string;
  /** Optional playback window (seconds) for trimmed videos. */
  trimStart?: number;
  trimEnd?: number;
};

export default function MediaLightbox({
  media,
  onClose,
}: {
  media: LightboxMedia | null;
  onClose: () => void;
}) {
  return (
    <Modal visible={!!media} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={12}>
          <Feather name="x" size={26} color="#fff" />
        </Pressable>
        {media &&
          (media.kind === "video" ? (
            <LightboxVideo source={media.source} trimStart={media.trimStart} trimEnd={media.trimEnd} />
          ) : (
            <Image source={media.source} style={styles.media} resizeMode="contain" />
          ))}
        {!!media?.caption && (
          <View style={styles.captionWrap} pointerEvents="none">
            <Text style={styles.captionText}>{media.caption}</Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

function LightboxVideo({
  source,
  trimStart,
  trimEnd,
}: {
  source: ImageSourcePropType;
  trimStart?: number;
  trimEnd?: number;
}) {
  const hasTrim = trimStart != null || trimEnd != null;
  const player = useVideoPlayer(source as never, (p) => {
    p.loop = !hasTrim;
    p.timeUpdateEventInterval = 0.25;
    if (trimStart != null) p.currentTime = trimStart;
    p.play();
  });

  React.useEffect(() => {
    if (!hasTrim) return;
    const start = trimStart ?? 0;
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
  }, [player, hasTrim, trimStart, trimEnd]);

  return (
    <VideoView player={player} style={styles.media} contentFit="contain" nativeControls />
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(8,5,18,0.94)",
    alignItems: "center",
    justifyContent: "center",
  },
  media: {
    width,
    height: height * 0.82,
  },
  captionWrap: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 56,
    backgroundColor: "rgba(0,0,0,0.45)",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  captionText: {
    color: "#fff",
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
  },
  closeBtn: {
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
});
