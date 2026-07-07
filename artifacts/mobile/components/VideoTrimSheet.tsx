import { Feather } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const MIN_LEN = 1; // seconds
const HANDLE_W = 22;

interface Props {
  visible: boolean;
  uri: string;
  initialStart?: number;
  initialEnd?: number;
  onClose: () => void;
  /** end is undefined when the user kept the clip through to its natural end. */
  onSave: (start: number, end: number | undefined) => void;
}

function fmt(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  const d = Math.floor((s % 1) * 10);
  return `${m}:${r.toString().padStart(2, "0")}.${d}`;
}

/**
 * Lets the user pick the section of a video to play (start/end), by dragging
 * two handles on a timeline. The chosen window is stored with the post and
 * respected during playback everywhere the video appears.
 */
export default function VideoTrimSheet({ visible, uri, initialStart, initialEnd, onClose, onSave }: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();

  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [trackW, setTrackW] = useState(0);

  const startRef = useRef(0);
  const endRef = useRef(0);
  const durRef = useRef(0);
  const trackWRef = useRef(0);
  startRef.current = start;
  endRef.current = end;
  durRef.current = duration;
  trackWRef.current = trackW;

  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = false;
    p.timeUpdateEventInterval = 0.25;
    p.play();
  });

  // Read the duration once the video loads, then seed the handles.
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const tick = setInterval(() => {
      if (cancelled) return;
      const d = player.duration;
      if (d && d > 0) {
        clearInterval(tick);
        setDuration(d);
        const s = Math.min(initialStart ?? 0, Math.max(0, d - MIN_LEN));
        const e = Math.min(initialEnd ?? d, d);
        setStart(s);
        setEnd(e > s + MIN_LEN ? e : d);
        player.currentTime = s;
      }
    }, 150);
    return () => {
      cancelled = true;
      clearInterval(tick);
    };
  }, [visible, player, initialStart, initialEnd]);

  // Preview loops inside the selected window.
  useEffect(() => {
    const sub = player.addListener("timeUpdate", ({ currentTime }) => {
      const e = endRef.current;
      const s = startRef.current;
      if (e > 0 && (currentTime >= e || currentTime < Math.max(0, s - 0.4))) {
        player.currentTime = s;
      }
    });
    return () => sub.remove();
  }, [player]);

  function makeHandle(which: "start" | "end") {
    const grabbed = { at: 0 };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        grabbed.at = which === "start" ? startRef.current : endRef.current;
        player.pause();
      },
      onPanResponderMove: (_, g) => {
        const w = trackWRef.current;
        const d = durRef.current;
        if (w <= 0 || d <= 0) return;
        const delta = (g.dx / w) * d;
        if (which === "start") {
          const next = Math.min(Math.max(0, grabbed.at + delta), endRef.current - MIN_LEN);
          setStart(next);
          player.currentTime = next;
        } else {
          const next = Math.max(Math.min(d, grabbed.at + delta), startRef.current + MIN_LEN);
          setEnd(next);
          player.currentTime = Math.max(startRef.current, next - 0.5);
        }
      },
      onPanResponderRelease: () => {
        player.currentTime = startRef.current;
        player.play();
      },
    });
  }

  const startPan = useRef(makeHandle("start")).current;
  const endPan = useRef(makeHandle("end")).current;

  const leftPx = duration > 0 ? (start / duration) * trackW : 0;
  const rightPx = duration > 0 ? (end / duration) * trackW : 0;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: "#000", paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} hitSlop={8}>
            <Text style={styles.cancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Trim video</Text>
          <TouchableOpacity
            onPress={() => {
              const s = Math.max(0, start);
              const e = Math.min(duration || end, end);
              onSave(s, duration > 0 && e >= duration - 0.1 ? undefined : e);
            }}
            hitSlop={8}
            disabled={duration <= 0}
          >
            <Text style={[styles.done, duration <= 0 && { opacity: 0.4 }]}>Done</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.videoWrap}>
          <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} />
        </View>

        <View style={styles.timesRow}>
          <Text style={styles.time}>{fmt(start)}</Text>
          <Text style={[styles.time, { color: "#B29CF4" }]}>
            {duration > 0 ? `${fmt(end - start)} selected` : "Loading…"}
          </Text>
          <Text style={styles.time}>{fmt(end)}</Text>
        </View>

        <View style={styles.trackArea}>
          <View style={styles.track} onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}>
            <View style={[styles.dim, { left: 0, width: leftPx }]} />
            <View style={[styles.dim, { left: rightPx, right: 0 }]} />
            <View style={[styles.window, { left: leftPx, width: Math.max(0, rightPx - leftPx) }]} />
            <View
              {...startPan.panHandlers}
              style={[styles.handle, { left: Math.max(0, leftPx - HANDLE_W / 2) }]}
              hitSlop={{ top: 14, bottom: 14, left: 10, right: 10 }}
            >
              <View style={styles.handleBar} />
            </View>
            <View
              {...endPan.panHandlers}
              style={[styles.handle, { left: Math.min(Math.max(0, trackW - HANDLE_W / 2), rightPx - HANDLE_W / 2) }]}
              hitSlop={{ top: 14, bottom: 14, left: 10, right: 10 }}
            >
              <View style={styles.handleBar} />
            </View>
          </View>
          <View style={styles.hintRow}>
            <Feather name="scissors" size={13} color="rgba(255,255,255,0.6)" />
            <Text style={styles.hint}>Drag the handles to choose which part of your video plays</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  cancel: { color: "rgba(255,255,255,0.75)", fontSize: 14.5, fontFamily: "Inter_500Medium" },
  title: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  done: { color: "#B29CF4", fontSize: 14.5, fontFamily: "Inter_700Bold" },
  videoWrap: { flex: 1, borderRadius: 16, overflow: "hidden", backgroundColor: "#111" },
  timesRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 16, marginBottom: 8 },
  time: { color: "rgba(255,255,255,0.85)", fontSize: 12.5, fontFamily: "Inter_600SemiBold", fontVariant: ["tabular-nums"] },
  trackArea: { marginBottom: 8 },
  track: { height: 44, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.14)", overflow: "visible" },
  dim: { position: "absolute", top: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.55)", borderRadius: 10 },
  window: { position: "absolute", top: 0, bottom: 0, borderWidth: 2, borderColor: "#B29CF4", borderRadius: 10 },
  handle: {
    position: "absolute",
    top: -6,
    bottom: -6,
    width: HANDLE_W,
    borderRadius: 8,
    backgroundColor: "#B29CF4",
    alignItems: "center",
    justifyContent: "center",
  },
  handleBar: { width: 3, height: 18, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.45)" },
  hintRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 14 },
  hint: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "Inter_400Regular" },
});
