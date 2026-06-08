import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MediaView from "@/components/MediaView";
import type { StorySegment } from "@/context/AppContext";

interface MyStoryViewerProps {
  segments: StorySegment[];
  authorName: string;
  visible: boolean;
  onClose: () => void;
}

const SLIDE_DURATION = 5000; // ms per image segment
const TICK = 40;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}

export default function MyStoryViewer({ segments, authorName, visible, onClose }: MyStoryViewerProps) {
  const insets = useSafeAreaInsets();

  // Play oldest → newest (storage keeps newest first).
  const ordered = useMemo(() => [...segments].reverse(), [segments]);

  const [idx, setIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef(0);

  useEffect(() => {
    if (!visible) return;
    setIdx(0);
    setProgress(0);
    elapsedRef.current = 0;
  }, [visible]);

  const current = ordered[idx];
  const isVideo = current?.media.kind === "video";

  // Images auto-advance; videos wait for a tap (so the clip can play through).
  useEffect(() => {
    if (!visible || paused || isVideo || !current) return;
    timerRef.current = setInterval(() => {
      elapsedRef.current += TICK;
      const pct = Math.min(elapsedRef.current / SLIDE_DURATION, 1);
      setProgress(pct);
      if (pct >= 1) advance();
    }, TICK);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, paused, idx, isVideo]);

  function stopTimer() {
    if (timerRef.current) clearInterval(timerRef.current);
  }

  function advance() {
    stopTimer();
    if (idx < ordered.length - 1) {
      setIdx((i) => i + 1);
      setProgress(0);
      elapsedRef.current = 0;
    } else {
      onClose();
    }
  }

  function goBack() {
    stopTimer();
    setProgress(0);
    elapsedRef.current = 0;
    if (idx > 0) setIdx((i) => i - 1);
  }

  function handleTap(isLeft: boolean) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isLeft) goBack(); else advance();
  }

  if (!visible || !current) return null;

  const topPad = insets.top + 12;

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Media */}
        <View style={StyleSheet.absoluteFill}>
          <MediaView
            key={current.id}
            uri={current.media.uri}
            kind={current.media.kind}
            style={styles.media}
            autoPlay
            loop={false}
            paused={paused}
            controls={false}
            onEnd={advance}
          />
        </View>

        {/* Top scrim for legibility */}
        <LinearGradient
          colors={["rgba(0,0,0,0.55)", "transparent"]}
          style={styles.topScrim}
          pointerEvents="none"
        />

        {/* Progress bars */}
        <View style={[styles.progressRow, { marginTop: topPad }]}>
          {ordered.map((_, i) => (
            <View key={i} style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width:
                      i < idx ? "100%" : i === idx ? `${progress * 100}%` : "0%",
                  },
                ]}
              />
            </View>
          ))}
        </View>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <LinearGradient
              colors={["#6C3BFF", "#4A90E2"]}
              style={styles.headerAvatar}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Feather name="user" size={16} color="#fff" />
            </LinearGradient>
            <View style={styles.headerInfo}>
              <Text style={styles.headerName}>{authorName}</Text>
              <Text style={styles.headerSub}>Your Story · {timeAgo(current.timestamp)}</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Feather name="x" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Tap zones */}
        <View style={styles.tapZones}>
          <TouchableWithoutFeedback
            onPress={() => handleTap(true)}
            onLongPress={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
          >
            <View style={{ flex: 1, height: "100%" }} />
          </TouchableWithoutFeedback>
          <TouchableWithoutFeedback
            onPress={() => handleTap(false)}
            onLongPress={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
          >
            <View style={{ flex: 1.5, height: "100%" }} />
          </TouchableWithoutFeedback>
        </View>

        {isVideo && (
          <View style={[styles.hint, { paddingBottom: insets.bottom + 24 }]} pointerEvents="none">
            <Text style={styles.hintText}>Tap to continue →</Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  media: { width: "100%", height: "100%", borderRadius: 0, aspectRatio: undefined as any },
  topScrim: { position: "absolute", top: 0, left: 0, right: 0, height: 160 },
  progressRow: { flexDirection: "row", gap: 4, paddingHorizontal: 12, marginBottom: 10 },
  progressTrack: {
    flex: 1, height: 3, borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.3)", overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: "#fff", borderRadius: 2 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 14, paddingBottom: 8, zIndex: 10,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerAvatar: {
    width: 38, height: 38, borderRadius: 19,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "rgba(255,255,255,0.6)",
  },
  headerInfo: { gap: 1 },
  headerName: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#fff" },
  headerSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  closeBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.3)", alignItems: "center", justifyContent: "center",
  },
  tapZones: { ...StyleSheet.absoluteFillObject, flexDirection: "row", top: 120 },
  hint: { alignItems: "center", paddingTop: 8, position: "absolute", bottom: 0, left: 0, right: 0 },
  hintText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", letterSpacing: 0.3 },
});
