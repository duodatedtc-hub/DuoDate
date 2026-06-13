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
            <LightboxVideo source={media.source} />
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

function LightboxVideo({ source }: { source: ImageSourcePropType }) {
  const player = useVideoPlayer(source as never, (p) => {
    p.loop = true;
    p.play();
  });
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
