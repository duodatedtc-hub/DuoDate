import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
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
import { confirmDialog } from "@/utils/dialog";
import { fullscreenFit } from "@/utils/mediaFit";

const { width: SW, height: SH } = Dimensions.get("window");
const SCREEN_RATIO = SW / SH;

interface MyStoryViewerProps {
  segments: StorySegment[];
  authorName: string;
  visible: boolean;
  onClose: () => void;
  onDelete?: (id: string) => void;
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

export default function MyStoryViewer({ segments, authorName, visible, onClose, onDelete }: MyStoryViewerProps) {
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
  const isVideo = current?.media?.kind === "video";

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

  function handleDelete() {
    if (!current || !onDelete) return;
    const deletedId = current.id;
    const remaining = ordered.length - 1;
    // Pause playback while the confirmation dialog is open (Alert is async on native).
    stopTimer();
    setPaused(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDialog({
      title: "Delete Story",
      message: "Remove this from your story?",
      confirmText: "Delete",
      destructive: true,
      onConfirm: () => {
        onDelete(deletedId);
        if (remaining <= 0) {
          onClose();
        } else {
          setIdx((i) => Math.min(i, remaining - 1));
          setProgress(0);
          elapsedRef.current = 0;
          setPaused(false);
        }
      },
      onCancel: () => setPaused(false),
    });
  }

  if (!visible || !current) return null;

  const topPad = insets.top + 12;

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Media (or branded quote card for media-less reposts) */}
        <View style={StyleSheet.absoluteFill}>
          {current.card ? (
            <LinearGradient
              colors={current.card.colors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardFill}
            >
              <Feather name="message-circle" size={30} color="rgba(255,255,255,0.85)" />
              <Text style={styles.cardQuote} numberOfLines={8}>
                {current.card.quote ? `“${current.card.quote}”` : "Shared a moment"}
              </Text>
              {current.card.venue ? (
                <View style={styles.cardVenueRow}>
                  <Feather name="map-pin" size={13} color="rgba(255,255,255,0.9)" />
                  <Text style={styles.cardVenue}>{current.card.venue}</Text>
                </View>
              ) : null}
              <Text style={styles.cardAuthor}>{current.card.author}</Text>
              <View style={styles.cardBrand}>
                <Text style={styles.cardBrandText}>DuoDate</Text>
              </View>
            </LinearGradient>
          ) : current.media ? (
            <MediaView
              key={current.id}
              uri={current.media.uri}
              kind={current.media.kind}
              style={styles.media}
              contentFit={fullscreenFit(current.media, SCREEN_RATIO)}
              autoPlay
              autoPlaySound
              loop={false}
              paused={paused}
              controls={false}
              onEnd={advance}
            />
          ) : null}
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
            <View style={styles.headerAvatar}>
              <Feather name="user" size={16} color="#fff" />
            </View>
            <View style={styles.headerInfo}>
              <Text style={styles.headerName}>{authorName}</Text>
              <Text style={styles.headerSub}>Your Story · {timeAgo(current.timestamp)}</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            {onDelete && (
              <TouchableOpacity
                onPress={handleDelete}
                style={styles.closeBtn}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Feather name="trash-2" size={20} color="#fff" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Feather name="x" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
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

        {/* Caption */}
        {current.caption ? (
          <>
            <LinearGradient
              colors={["transparent", "rgba(0,0,0,0.6)"]}
              style={styles.bottomScrim}
              pointerEvents="none"
            />
            <View
              style={[styles.captionWrap, { paddingBottom: insets.bottom + (isVideo ? 52 : 28) }]}
              pointerEvents="none"
            >
              <Text style={styles.captionText}>{current.caption}</Text>
            </View>
          </>
        ) : null}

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
  cardFill: {
    width: "100%", height: "100%",
    alignItems: "center", justifyContent: "center",
    paddingHorizontal: 34, gap: 18,
  },
  cardQuote: {
    fontSize: 24, lineHeight: 33, fontFamily: "Inter_600SemiBold",
    color: "#fff", textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.35)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6,
  },
  cardVenueRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardVenue: {
    fontSize: 14, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.95)",
  },
  cardAuthor: {
    fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff",
    marginTop: 4, opacity: 0.95,
  },
  cardBrand: {
    position: "absolute", bottom: 42, alignSelf: "center",
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  cardBrandText: {
    fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff", letterSpacing: 0.5,
  },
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
    borderWidth: 1, borderColor: "#000000", backgroundColor: "#4C29B3",
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerInfo: { gap: 1 },
  headerName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },
  headerSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  closeBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.3)", alignItems: "center", justifyContent: "center",
  },
  bottomScrim: { position: "absolute", bottom: 0, left: 0, right: 0, height: 220 },
  captionWrap: { position: "absolute", bottom: 0, left: 0, right: 0, paddingHorizontal: 18 },
  captionText: {
    fontSize: 15, lineHeight: 21, fontFamily: "Inter_500Medium", color: "#fff",
    textShadowColor: "rgba(0,0,0,0.55)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
  tapZones: { ...StyleSheet.absoluteFillObject, flexDirection: "row", top: 120 },
  hint: { alignItems: "center", paddingTop: 8, position: "absolute", bottom: 0, left: 0, right: 0 },
  hintText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", letterSpacing: 0.3 },
});
