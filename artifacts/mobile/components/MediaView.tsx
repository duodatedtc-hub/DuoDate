import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import type { MediaKind } from "@/utils/media";

// Instagram-style aspect clamps: 4:5 portrait .. 1.91:1 landscape.
const MIN_RATIO = 0.8;
const MAX_RATIO = 1.91;
const clampRatio = (r: number) => Math.min(Math.max(r, MIN_RATIO), MAX_RATIO);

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
  /** Scale image to its natural aspect ratio (Instagram-style) instead of a fixed crop. */
  scale?: boolean;
}

export default function MediaView({
  uri, kind, style, autoPlay = false, loop = true, paused = false, controls = true, onEnd, scale = false,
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
  return <ImageTile uri={uri} style={style} scale={scale} />;
}

function ImageTile({ uri, style, scale }: { uri: string; style?: StyleProp<ViewStyle>; scale: boolean }) {
  const [ratio, setRatio] = useState<number | null>(null);
  return (
    <Image
      source={{ uri }}
      style={[styles.media, style as any, scale && ratio ? { aspectRatio: ratio } : null]}
      contentFit="cover"
      transition={150}
      onLoad={
        scale
          ? (e) => {
              const w = e?.source?.width;
              const h = e?.source?.height;
              if (w && h) setRatio(clampRatio(w / h));
            }
          : undefined
      }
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
