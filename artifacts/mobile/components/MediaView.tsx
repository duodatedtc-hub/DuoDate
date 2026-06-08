import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import type { MediaKind } from "@/utils/media";

interface MediaViewProps {
  uri: string;
  kind: MediaKind;
  style?: StyleProp<ViewStyle>;
  autoPlay?: boolean;
}

export default function MediaView({ uri, kind, style, autoPlay = false }: MediaViewProps) {
  if (kind === "video") {
    return <VideoTile uri={uri} style={style} autoPlay={autoPlay} />;
  }
  return (
    <Image
      source={{ uri }}
      style={[styles.media, style as any]}
      contentFit="cover"
      transition={150}
    />
  );
}

function VideoTile({ uri, style, autoPlay }: { uri: string; style?: StyleProp<ViewStyle>; autoPlay: boolean }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = autoPlay;
    if (autoPlay) p.play();
  });

  return (
    <View style={[styles.media, style, styles.videoWrap]}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls
        allowsFullscreen
      />
    </View>
  );
}

const styles = StyleSheet.create({
  media: { width: "100%", aspectRatio: 4 / 3, borderRadius: 14, backgroundColor: "#0D0020" },
  videoWrap: { overflow: "hidden" },
});
