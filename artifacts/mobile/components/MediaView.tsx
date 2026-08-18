import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import type { MediaKind } from "@/utils/media";
import { clampRatio, mediaRatio } from "@/utils/mediaFit";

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
  /** Scale media to its natural aspect ratio (Instagram-style) instead of a fixed crop. */
  scale?: boolean;
  /** How media fills its box. "cover" crops to fill; "contain" shows the whole frame. Defaults to "cover". */
  contentFit?: "cover" | "contain";
  /** Intrinsic pixel width (from upload) — enables instant auto-fit without a load round-trip. */
  width?: number;
  /** Intrinsic pixel height (from upload). */
  height?: number;
  /** Playback window start (seconds) — set when the user trimmed the video. */
  trimStart?: number;
  /** Playback window end (seconds) — set when the user trimmed the video. */
  trimEnd?: number;
  /** Playback speed chosen in the editor (0.5 = slow-mo, 2 = fast). */
  speed?: number;
  /** Play without the original audio (editor "Mute" choice). */
  muted?: boolean;
  /** Keep audio ON while autoplaying (stories, full-screen viewers). Editor mute still wins. */
  autoPlaySound?: boolean;
  /** Cover frame time (seconds) — seek here when the video is paused. */
  coverTime?: number;
  /** Accessibility description applied to the media. */
  altText?: string;
}

export default function MediaView({
  uri, kind, style, autoPlay = false, loop = true, paused = false, controls = true, onEnd, scale = false, contentFit = "cover", width, height, trimStart, trimEnd, speed, muted, autoPlaySound = false, coverTime, altText,
}: MediaViewProps) {
  // Known intrinsic dimensions → derive the display box synchronously.
  const knownRatio = mediaRatio({ width, height });
  const scaledStyle = scale && knownRatio != null ? { aspectRatio: clampRatio(knownRatio) } : null;
  // When the box exactly matches the (clamped) media ratio, "cover" fills it
  // edge-to-edge with no distortion and only crops when the media is more
  // extreme than the clamp — Instagram behaviour.
  const effectiveFit = scale && knownRatio != null ? "cover" : contentFit;

  if (kind === "video") {
    return (
      <VideoTile
        uri={uri}
        style={[style, scaledStyle]}
        autoPlay={autoPlay}
        loop={loop}
        paused={paused}
        controls={controls}
        onEnd={onEnd}
        contentFit={effectiveFit}
        trimStart={trimStart}
        trimEnd={trimEnd}
        speed={speed}
        muteOverride={muted}
        autoPlaySound={autoPlaySound}
        coverTime={coverTime}
        altText={altText}
      />
    );
  }
  return (
    <ImageTile
      uri={uri}
      style={[style, scaledStyle]}
      scale={scale && knownRatio == null}
      contentFit={effectiveFit}
      altText={altText}
    />
  );
}

function ImageTile({ uri, style, scale, contentFit, altText }: { uri: string; style?: StyleProp<ViewStyle>; scale: boolean; contentFit: "cover" | "contain"; altText?: string }) {
  // Fallback path for media without stored dimensions (legacy posts): read the
  // intrinsic size when the image loads and fit the box then.
  const [ratio, setRatio] = useState<number | null>(null);
  return (
    <Image
      source={{ uri }}
      style={[styles.media, style as any, scale && ratio ? { aspectRatio: ratio } : null]}
      contentFit={scale && ratio ? "cover" : contentFit}
      accessible={!!altText}
      accessibilityLabel={altText}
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
  uri, style, autoPlay, loop, paused, controls, onEnd, contentFit, trimStart, trimEnd, speed, muteOverride, autoPlaySound, coverTime, altText,
}: {
  uri: string;
  style?: StyleProp<ViewStyle>;
  autoPlay: boolean;
  loop: boolean;
  paused: boolean;
  controls: boolean;
  onEnd?: () => void;
  contentFit: "cover" | "contain";
  trimStart?: number;
  trimEnd?: number;
  speed?: number;
  muteOverride?: boolean;
  autoPlaySound?: boolean;
  coverTime?: number;
  altText?: string;
}) {
  const hasTrim = (trimStart ?? 0) > 0 || trimEnd != null;

  const player = useVideoPlayer(uri, (p) => {
    p.loop = loop && !hasTrim;
    p.muted = muteOverride || (autoPlay && !autoPlaySound);
    if (speed && speed !== 1) p.playbackRate = speed;
    if (hasTrim) {
      p.timeUpdateEventInterval = 0.25;
      p.currentTime = trimStart ?? 0;
    }
    // Show the chosen cover frame while the video isn't playing.
    if (coverTime != null && !autoPlay) p.currentTime = coverTime;
    if (autoPlay) p.play();
  });

  // Editor "Mute" wins over the autoplay unmute; keep both reactive.
  useEffect(() => {
    player.muted = muteOverride || (autoPlay && !autoPlaySound);
  }, [player, muteOverride, autoPlay, autoPlaySound]);
  useEffect(() => {
    player.playbackRate = speed && speed !== 1 ? speed : 1;
  }, [player, speed]);

  useEffect(() => {
    if (paused) player.pause();
    else if (autoPlay) player.play();
  }, [paused, autoPlay, player]);

  // Keep playback inside the trimmed window.
  useEffect(() => {
    if (!hasTrim) return;
    const s = trimStart ?? 0;
    const sub = player.addListener("timeUpdate", ({ currentTime }) => {
      if (trimEnd != null && currentTime >= trimEnd) {
        if (loop) {
          player.currentTime = s;
        } else {
          player.pause();
          onEnd?.();
        }
      } else if (currentTime < Math.max(0, s - 0.5)) {
        player.currentTime = s;
      }
    });
    const endSub = player.addListener("playToEnd", () => {
      if (loop) {
        // A start-only trim reaches the natural end: native looping is off
        // (hasTrim), so we must both seek back AND resume playback.
        player.currentTime = s;
        player.play();
      }
    });
    return () => {
      sub.remove();
      endSub.remove();
    };
  }, [player, hasTrim, trimStart, trimEnd, loop, onEnd]);

  useEffect(() => {
    if (!onEnd) return;
    const sub = player.addListener("playToEnd", () => onEnd());
    return () => sub.remove();
  }, [player, onEnd]);

  return (
    <View
      style={[styles.media, style, styles.videoWrap]}
      accessible={!!altText}
      accessibilityLabel={altText}
    >
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit={contentFit}
        nativeControls={controls}
        allowsFullscreen={controls}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  media: { width: "100%", aspectRatio: 4 / 3, borderRadius: 14, backgroundColor: "#ECE7F6" },
  videoWrap: { overflow: "hidden" },
});
