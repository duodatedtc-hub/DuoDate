import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import type { MediaKind } from "@/utils/media";

interface MediaViewProps {
  uri: string;
  kind: MediaKind;
  style?: StyleProp<ViewStyle>;
  autoPlay?: boolean;
  /** Loop video playback. Defaults to true (feed tiles); set false for stories. */
  loop?: boolean;
  /** When true, pause video playback. */
  paused?: boolean;
  /** Show native video controls. Defaults to true. */
  controls?: boolean;
  /** Called when a non-looping video plays to the end. */
  onEnd?: () => void;
}

export default function MediaView({
  uri, kind, style, autoPlay = false, loop = true, paused = false, controls = true, onEnd,
}: MediaViewProps) {
  if (kind === "video") {
    return (
      <VideoTile
        uri={uri}
        style={style}
        autoPlay={autoPlay}
        loop={loop}
        paused={paused}
        controls={controls}
        onEnd={onEnd}
      />
    );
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

function VideoTile({
  uri, style, autoPlay, loop, paused, controls, onEnd,
}: {
  uri: string;
  style?: StyleProp<ViewStyle>;
  autoPlay: boolean;
  loop: boolean;
  paused: boolean;
  controls: boolean;
  onEnd?: () => void;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = loop;
    p.muted = autoPlay;
    if (autoPlay) p.play();
  });

  useEffect(() => {
    if (paused) player.pause();
    else if (autoPlay) player.play();
  }, [paused, autoPlay, player]);

  useEffect(() => {
    if (!onEnd) return;
    const sub = player.addListener("playToEnd", () => onEnd());
    return () => sub.remove();
  }, [player, onEnd]);

  return (
    <View style={[styles.media, style, styles.videoWrap]}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={controls}
        allowsFullscreen={controls}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  media: { width: "100%", aspectRatio: 4 / 3, borderRadius: 14, backgroundColor: "#F7F6FB" },
  videoWrap: { overflow: "hidden" },
});
