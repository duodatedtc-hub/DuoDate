import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useMemo, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { captureRef } from "react-native-view-shot";
import Svg, { Path } from "react-native-svg";
import { useRouter } from "expo-router";
import { useApp } from "@/context/AppContext";
import UpgradePrompt from "@/components/UpgradePrompt";
import { persistMedia, type PickedMedia } from "@/utils/media";

/**
 * Full-screen media editing suite for the upload composer.
 *
 * Images: text overlays, emoji stickers, draw/markup, filters + adjustments,
 * crop/rotate/straighten — all baked into a new image file via view-shot.
 * Videos: playback speed, mute, cover frame, alt text — stored as metadata and
 * enforced at playback (same pattern as trim; no re-encoding in Expo Go).
 *
 * Premium Creator Studio (Creator Badge + Premium): premium filters and saved
 * custom presets.
 */

const SCREEN_W = Dimensions.get("window").width;
const CANVAS_W = SCREEN_W;

// ── Filters: rendered as tinted overlay layers (approximations — no native
// image processing is available in Expo Go). ──
interface FilterDef {
  key: string;
  label: string;
  premium?: boolean;
  overlays: { color: string; opacity: number }[];
}

export const FILTERS: FilterDef[] = [
  { key: "original", label: "Original", overlays: [] },
  { key: "warm", label: "Warm", overlays: [{ color: "#FF8C42", opacity: 0.14 }] },
  { key: "cool", label: "Cool", overlays: [{ color: "#4A90E2", opacity: 0.14 }] },
  { key: "fade", label: "Fade", overlays: [{ color: "#FFFFFF", opacity: 0.18 }] },
  { key: "mono", label: "Mono", overlays: [{ color: "#808080", opacity: 0.35 }, { color: "#000000", opacity: 0.08 }] },
  { key: "dusk", label: "Dusk", overlays: [{ color: "#4C29B3", opacity: 0.12 }, { color: "#000000", opacity: 0.08 }] },
  // Premium (Creator Studio)
  { key: "goldhour", label: "Gold Hour", premium: true, overlays: [{ color: "#F5B24B", opacity: 0.18 }, { color: "#7A3B00", opacity: 0.06 }] },
  { key: "film", label: "Film", premium: true, overlays: [{ color: "#2E4A3B", opacity: 0.1 }, { color: "#FFF8E1", opacity: 0.1 }] },
  { key: "noir", label: "Noir", premium: true, overlays: [{ color: "#5A5A5A", opacity: 0.4 }, { color: "#000000", opacity: 0.18 }] },
  { key: "blush", label: "Blush", premium: true, overlays: [{ color: "#FF6B9A", opacity: 0.12 }, { color: "#FFFFFF", opacity: 0.08 }] },
];

// Adjustment sliders (stepped -2..+2). Brightness/contrast/warmth are overlay
// approximations; saturation & sharpness need native processing so they're
// intentionally NOT offered — we never fake a no-op control.
const ADJUSTMENTS = [
  { key: "brightness", label: "Brightness", icon: "sun" as const },
  { key: "contrast", label: "Contrast", icon: "circle" as const },
  { key: "warmth", label: "Warmth", icon: "thermometer" as const },
  { key: "fade", label: "Fade", icon: "cloud" as const },
];

const TEXT_COLORS = ["#FFFFFF", "#000000", "#4C29B3", "#FF8C42", "#4A90E2", "#FF5A76", "#3CC179"];
const PEN_COLORS = ["#FFFFFF", "#000000", "#4C29B3", "#FF8C42", "#FF5A76", "#3CC179"];
const TEXT_SIZES = [18, 24, 32, 42];
const TEXT_FONTS: { key: string; label: string; style: object }[] = [
  { key: "regular", label: "Classic", style: { fontFamily: "Inter_500Medium" } },
  { key: "bold", label: "Bold", style: { fontFamily: "Inter_700Bold" } },
  { key: "serif", label: "Serif", style: { fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" } },
  { key: "mono", label: "Type", style: { fontFamily: Platform.OS === "ios" ? "Courier" : "monospace" } },
];
const STICKER_EMOJI = ["😍", "😂", "🥂", "❤️", "🔥", "✨", "🎉", "💜", "😎", "🥰", "👏", "🌟", "🍕", "🍷", "🎶", "📍", "☀️", "🌙", "💫", "🤝"];
const CROP_ASPECTS: { key: string; label: string; ratio: number | null }[] = [
  { key: "orig", label: "Original", ratio: null },
  { key: "square", label: "1:1", ratio: 1 },
  { key: "portrait", label: "4:5", ratio: 0.8 },
  { key: "wide", label: "16:9", ratio: 16 / 9 },
];
const SPEEDS = [0.5, 1, 1.5, 2];

interface TextOverlay {
  id: string;
  text: string;
  color: string;
  size: number;
  font: string;
  x: number;
  y: number;
}
interface Sticker {
  id: string;
  emoji: string;
  size: number;
  x: number;
  y: number;
}
interface DrawPath {
  color: string;
  d: string;
}

type Tool = "text" | "sticker" | "draw" | "filter" | "adjust" | "crop" | "alt" | "studio" | "speed" | "sound" | "cover";

function newId() {
  return Date.now().toString() + Math.random().toString(36).slice(2, 7);
}

interface MediaEditorProps {
  visible: boolean;
  media: PickedMedia;
  onClose: () => void;
  onSave: (updated: PickedMedia) => void;
}

export default function MediaEditor({ visible, media, onClose, onSave }: MediaEditorProps) {
  const insets = useSafeAreaInsets();
  const { profile, isPremium, editorPresets, saveEditorPreset, removeEditorPreset } = useApp();
  const router = useRouter();
  const [studioPrompt, setStudioPrompt] = useState<{ title: string; message: string } | null>(null);
  const isCreator = profile?.creator?.status === "approved";
  const studioUnlocked = isCreator && isPremium;
  const isImage = media.kind === "image";

  // Reset any stale nested prompt whenever the editor is (re)opened/closed.
  React.useEffect(() => {
    setStudioPrompt(null);
  }, [visible]);

  const [tool, setTool] = useState<Tool>(isImage ? "filter" : "speed");
  const [saving, setSaving] = useState(false);

  // ── Image edit state ──
  const [texts, setTexts] = useState<TextOverlay[]>([]);
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [paths, setPaths] = useState<DrawPath[]>([]);
  const [filter, setFilter] = useState("original");
  const [adjust, setAdjust] = useState<Record<string, number>>({});
  const [cropKey, setCropKey] = useState("orig");
  const [rotation, setRotation] = useState(0); // 0/90/180/270
  const [straighten, setStraighten] = useState(0); // -10..10 degrees
  const [imgRatio, setImgRatio] = useState(4 / 3);
  const [selectedText, setSelectedText] = useState<string | null>(null);
  const [textDraft, setTextDraft] = useState<string | null>(null); // null = closed
  const [penColor, setPenColor] = useState("#FFFFFF");
  const [presetName, setPresetName] = useState("");

  // ── Video edit state (metadata only) ──
  const [speed, setSpeed] = useState(media.speed ?? 1);
  const [muted, setMuted] = useState(media.muted ?? false);
  const [coverTime, setCoverTime] = useState(media.coverTime ?? media.trimStart ?? 0);
  const [altText, setAltText] = useState(media.altText ?? "");
  const [duration, setDuration] = useState(0);

  const canvasRef = useRef<View>(null);
  const currentPath = useRef<string>("");
  const [livePath, setLivePath] = useState<string | null>(null);

  const cropRatio = CROP_ASPECTS.find((c) => c.key === cropKey)?.ratio ?? null;
  const sideways = rotation === 90 || rotation === 270;
  const baseRatio = sideways ? 1 / imgRatio : imgRatio;
  const canvasRatio = cropRatio ?? Math.min(Math.max(baseRatio, 0.8), 1.91);
  const canvasH = CANVAS_W / canvasRatio;

  const activeFilter = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];

  // Adjustment values → overlay layers.
  const adjustOverlays = useMemo(() => {
    const out: { color: string; opacity: number }[] = [];
    const b = adjust.brightness ?? 0;
    if (b > 0) out.push({ color: "#FFFFFF", opacity: b * 0.1 });
    if (b < 0) out.push({ color: "#000000", opacity: -b * 0.1 });
    const c = adjust.contrast ?? 0;
    if (c > 0) out.push({ color: "#000000", opacity: c * 0.05 });
    if (c < 0) out.push({ color: "#9E9E9E", opacity: -c * 0.08 });
    const w = adjust.warmth ?? 0;
    if (w > 0) out.push({ color: "#FF8C42", opacity: w * 0.07 });
    if (w < 0) out.push({ color: "#4A90E2", opacity: -w * 0.07 });
    const f = adjust.fade ?? 0;
    if (f > 0) out.push({ color: "#FFFFFF", opacity: f * 0.09 });
    return out;
  }, [adjust]);

  const drawPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const { locationX, locationY } = e.nativeEvent;
        currentPath.current = `M${locationX.toFixed(1)},${locationY.toFixed(1)}`;
        setLivePath(currentPath.current);
      },
      onPanResponderMove: (e) => {
        const { locationX, locationY } = e.nativeEvent;
        currentPath.current += ` L${locationX.toFixed(1)},${locationY.toFixed(1)}`;
        setLivePath(currentPath.current);
      },
      onPanResponderRelease: () => {
        const d = currentPath.current;
        currentPath.current = "";
        setLivePath(null);
        if (d.includes("L")) {
          setPaths((prev) => [...prev, { color: penColorRef.current, d }]);
        }
      },
    }),
  ).current;
  // PanResponder is created once; read pen colour through a ref.
  const penColorRef = useRef(penColor);
  penColorRef.current = penColor;

  function addText(text: string) {
    const t: TextOverlay = {
      id: newId(),
      text,
      color: "#FFFFFF",
      size: 28,
      font: "bold",
      x: CANVAS_W / 2 - 60,
      y: canvasH / 2 - 20,
    };
    setTexts((prev) => [...prev, t]);
    setSelectedText(t.id);
  }

  function updateText(id: string, patch: Partial<TextOverlay>) {
    setTexts((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  function requireStudio(): boolean {
    if (studioUnlocked) return true;
    // Shown as a nested modal INSIDE this full-screen Modal — the global
    // UpgradePrompt at the nav root cannot present above a native Modal,
    // so calling promptUpgrade() here would appear to do nothing.
    setStudioPrompt({
      title: "Creator Studio",
      message: isCreator
        ? "Premium filters and saved presets are part of the Creator Studio. Upgrade to DuoDate Premium to unlock them."
        : "Creator Studio tools need a Creator Badge and DuoDate Premium. Turn on the Creator Badge from your profile, then upgrade.",
    });
    return false;
  }

  async function handleSave() {
    if (!isImage) {
      onSave({
        ...media,
        speed: speed !== 1 ? speed : undefined,
        muted: muted || undefined,
        coverTime: coverTime > 0.05 ? coverTime : undefined,
        altText: altText.trim() || undefined,
      });
      return;
    }

    const hasVisualEdits =
      texts.length > 0 ||
      stickers.length > 0 ||
      paths.length > 0 ||
      filter !== "original" ||
      adjustOverlays.length > 0 ||
      cropKey !== "orig" ||
      rotation !== 0 ||
      straighten !== 0;

    if (!hasVisualEdits) {
      onSave({ ...media, altText: altText.trim() || undefined });
      return;
    }

    setSaving(true);
    try {
      const uri = await captureRef(canvasRef, { format: "jpg", quality: 0.92 });
      onSave({ ...media, uri: persistMedia(uri), altText: altText.trim() || undefined });
    } catch {
      Alert.alert(
        "Couldn't export edits",
        "Your edits couldn't be saved on this device. The original photo was kept — alt text was still applied.",
      );
      onSave({ ...media, altText: altText.trim() || undefined });
    } finally {
      setSaving(false);
    }
  }

  const sel = texts.find((t) => t.id === selectedText) ?? null;

  const imageTools: { key: Tool; icon: React.ComponentProps<typeof Feather>["name"]; label: string }[] = [
    { key: "filter", icon: "aperture", label: "Filters" },
    { key: "adjust", icon: "sliders", label: "Adjust" },
    { key: "text", icon: "type", label: "Text" },
    { key: "sticker", icon: "smile", label: "Stickers" },
    { key: "draw", icon: "edit-3", label: "Draw" },
    { key: "crop", icon: "crop", label: "Crop" },
    { key: "alt", icon: "eye", label: "Alt text" },
    { key: "studio", icon: "star", label: "Studio" },
  ];
  const videoTools: { key: Tool; icon: React.ComponentProps<typeof Feather>["name"]; label: string }[] = [
    { key: "speed", icon: "fast-forward", label: "Speed" },
    { key: "sound", icon: "volume-2", label: "Sound" },
    { key: "cover", icon: "image", label: "Cover" },
    { key: "alt", icon: "eye", label: "Captions" },
  ];
  const tools = isImage ? imageTools : videoTools;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[s.root, { paddingTop: insets.top }]}>
        {/* Top bar */}
        <View style={s.topBar}>
          <TouchableOpacity onPress={onClose} hitSlop={10}>
            <Text style={s.topCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={s.topTitle}>{isImage ? "Edit photo" : "Edit video"}</Text>
          <TouchableOpacity onPress={handleSave} disabled={saving} hitSlop={10}>
            <Text style={[s.topDone, saving && { opacity: 0.5 }]}>{saving ? "Saving…" : "Done"}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={s.scrollBody} bounces={false}>
          {/* ── Canvas ── */}
          {isImage ? (
            <View
              ref={canvasRef}
              collapsable={false}
              style={{ width: CANVAS_W, height: canvasH, overflow: "hidden", backgroundColor: "#000" }}
            >
              <Image
                source={{ uri: media.uri }}
                style={[
                  StyleSheet.absoluteFill,
                  {
                    transform: [
                      { rotate: `${rotation + straighten}deg` },
                      { scale: straighten !== 0 ? 1.15 : 1 },
                    ],
                  },
                ]}
                contentFit={cropRatio || rotation ? "cover" : "contain"}
                onLoad={(e) => {
                  const w = e?.source?.width;
                  const h = e?.source?.height;
                  if (w && h) setImgRatio(w / h);
                }}
              />
              {[...activeFilter.overlays, ...adjustOverlays].map((o, i) => (
                <View
                  key={i}
                  pointerEvents="none"
                  style={[StyleSheet.absoluteFill, { backgroundColor: o.color, opacity: o.opacity }]}
                />
              ))}
              {/* Drawn paths */}
              {(paths.length > 0 || livePath) && (
                <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
                  {paths.map((p, i) => (
                    <Path key={i} d={p.d} stroke={p.color} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  ))}
                  {livePath && (
                    <Path d={livePath} stroke={penColor} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  )}
                </Svg>
              )}
              {/* Text overlays */}
              {texts.map((t) => (
                <DragItem
                  key={t.id}
                  x={t.x}
                  y={t.y}
                  onMove={(x, y) => updateText(t.id, { x, y })}
                  onPress={() => {
                    setSelectedText(t.id);
                    setTool("text");
                  }}
                >
                  <Text
                    style={[
                      { color: t.color, fontSize: t.size, textShadowColor: "rgba(0,0,0,0.45)", textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
                      TEXT_FONTS.find((f) => f.key === t.font)?.style,
                      selectedText === t.id && tool === "text" ? s.textSelected : null,
                    ]}
                  >
                    {t.text}
                  </Text>
                </DragItem>
              ))}
              {/* Stickers */}
              {stickers.map((st) => (
                <DragItem
                  key={st.id}
                  x={st.x}
                  y={st.y}
                  onMove={(x, y) => setStickers((prev) => prev.map((p) => (p.id === st.id ? { ...p, x, y } : p)))}
                  onLongPress={() =>
                    setStickers((prev) => prev.filter((p) => p.id !== st.id))
                  }
                >
                  <Text style={{ fontSize: st.size }}>{st.emoji}</Text>
                </DragItem>
              ))}
              {/* Draw capture layer — only active on the Draw tool */}
              {tool === "draw" && <View style={StyleSheet.absoluteFill} {...drawPan.panHandlers} />}
            </View>
          ) : (
            <VideoCanvas
              uri={media.uri}
              speed={speed}
              muted={muted}
              trimStart={media.trimStart}
              trimEnd={media.trimEnd}
              coverTime={tool === "cover" ? coverTime : undefined}
              paused={tool === "cover"}
              onDuration={setDuration}
              height={CANVAS_W * 1.2}
            />
          )}

          {/* ── Tool panel ── */}
          <View style={s.panel}>
            {tool === "filter" && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipRow}>
                {FILTERS.filter((f) => !f.premium).map((f) => (
                  <TouchableOpacity
                    key={f.key}
                    style={[s.filterChip, filter === f.key && s.filterChipOn]}
                    onPress={() => setFilter(f.key)}
                  >
                    <Text style={[s.filterChipText, filter === f.key && s.filterChipTextOn]}>{f.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {tool === "adjust" && (
              <View>
                {ADJUSTMENTS.map((a) => (
                  <View key={a.key} style={s.adjustRow}>
                    <View style={s.adjustLabelWrap}>
                      <Feather name={a.icon} size={14} color="#fff" />
                      <Text style={s.adjustLabel}>{a.label}</Text>
                    </View>
                    <View style={s.stepRow}>
                      {[-2, -1, 0, 1, 2].map((v) => (
                        <TouchableOpacity
                          key={v}
                          style={[s.stepDot, (adjust[a.key] ?? 0) === v && s.stepDotOn]}
                          onPress={() => setAdjust((prev) => ({ ...prev, [a.key]: v }))}
                          hitSlop={6}
                        >
                          <Text style={[s.stepDotText, (adjust[a.key] ?? 0) === v && s.stepDotTextOn]}>
                            {v > 0 ? `+${v}` : v}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ))}
                <Text style={s.panelHint}>Saturation and sharpness need full processing — available after publishing on supported devices.</Text>
              </View>
            )}

            {tool === "text" && (
              <View>
                <TouchableOpacity style={s.addBtn} onPress={() => setTextDraft("")}>
                  <Feather name="plus" size={15} color="#fff" />
                  <Text style={s.addBtnText}>Add text</Text>
                </TouchableOpacity>
                {sel && (
                  <>
                    <View style={s.chipRowWrap}>
                      {TEXT_FONTS.map((f) => (
                        <TouchableOpacity
                          key={f.key}
                          style={[s.filterChip, sel.font === f.key && s.filterChipOn]}
                          onPress={() => updateText(sel.id, { font: f.key })}
                        >
                          <Text style={[s.filterChipText, f.style, sel.font === f.key && s.filterChipTextOn]}>{f.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={s.chipRowWrap}>
                      {TEXT_SIZES.map((size) => (
                        <TouchableOpacity
                          key={size}
                          style={[s.filterChip, sel.size === size && s.filterChipOn]}
                          onPress={() => updateText(sel.id, { size })}
                        >
                          <Text style={[s.filterChipText, sel.size === size && s.filterChipTextOn]}>{size}pt</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={s.chipRowWrap}>
                      {TEXT_COLORS.map((c) => (
                        <TouchableOpacity
                          key={c}
                          style={[s.colorDot, { backgroundColor: c }, sel.color === c && s.colorDotOn]}
                          onPress={() => updateText(sel.id, { color: c })}
                        />
                      ))}
                      <TouchableOpacity
                        style={s.deleteChip}
                        onPress={() => {
                          setTexts((prev) => prev.filter((t) => t.id !== sel.id));
                          setSelectedText(null);
                        }}
                      >
                        <Feather name="trash-2" size={13} color="#FF5A76" />
                        <Text style={s.deleteChipText}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
                {!sel && texts.length > 0 && <Text style={s.panelHint}>Tap a text on the photo to style it. Drag to position.</Text>}
              </View>
            )}

            {tool === "sticker" && (
              <View>
                <View style={s.emojiGrid}>
                  {STICKER_EMOJI.map((e) => (
                    <TouchableOpacity
                      key={e}
                      style={s.emojiCell}
                      onPress={() =>
                        setStickers((prev) => [
                          ...prev,
                          { id: newId(), emoji: e, size: 44, x: CANVAS_W / 2 - 22, y: canvasH / 2 - 22 },
                        ])
                      }
                    >
                      <Text style={{ fontSize: 28 }}>{e}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={s.panelHint}>Drag stickers to position. Long-press a sticker to remove it.</Text>
              </View>
            )}

            {tool === "draw" && (
              <View>
                <View style={s.chipRowWrap}>
                  {PEN_COLORS.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[s.colorDot, { backgroundColor: c }, penColor === c && s.colorDotOn]}
                      onPress={() => setPenColor(c)}
                    />
                  ))}
                  <TouchableOpacity
                    style={s.deleteChip}
                    onPress={() => setPaths((prev) => prev.slice(0, -1))}
                    disabled={paths.length === 0}
                  >
                    <Feather name="rotate-ccw" size={13} color={paths.length ? "#fff" : "#666"} />
                    <Text style={[s.deleteChipText, { color: paths.length ? "#fff" : "#666" }]}>Undo</Text>
                  </TouchableOpacity>
                </View>
                <Text style={s.panelHint}>Draw directly on the photo with your finger.</Text>
              </View>
            )}

            {tool === "crop" && (
              <View>
                <View style={s.chipRowWrap}>
                  {CROP_ASPECTS.map((c) => (
                    <TouchableOpacity
                      key={c.key}
                      style={[s.filterChip, cropKey === c.key && s.filterChipOn]}
                      onPress={() => setCropKey(c.key)}
                    >
                      <Text style={[s.filterChipText, cropKey === c.key && s.filterChipTextOn]}>{c.label}</Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity style={s.filterChip} onPress={() => setRotation((r) => (r + 90) % 360)}>
                    <Feather name="rotate-cw" size={14} color="#fff" />
                  </TouchableOpacity>
                </View>
                <View style={s.adjustRow}>
                  <View style={s.adjustLabelWrap}>
                    <Feather name="git-commit" size={14} color="#fff" />
                    <Text style={s.adjustLabel}>Straighten</Text>
                  </View>
                  <View style={s.stepRow}>
                    {[-10, -5, 0, 5, 10].map((v) => (
                      <TouchableOpacity
                        key={v}
                        style={[s.stepDot, straighten === v && s.stepDotOn]}
                        onPress={() => setStraighten(v)}
                        hitSlop={6}
                      >
                        <Text style={[s.stepDotText, straighten === v && s.stepDotTextOn]}>{v}°</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            )}

            {tool === "alt" && (
              <View>
                <Text style={s.panelTitle}>{isImage ? "Alt text" : "Video caption note"}</Text>
                <TextInput
                  style={s.altInput}
                  placeholder={
                    isImage
                      ? "Describe this photo for people using screen readers"
                      : "Describe what happens in this video (shown to screen readers)"
                  }
                  placeholderTextColor="#888"
                  value={altText}
                  onChangeText={setAltText}
                  multiline
                  maxLength={200}
                />
                <Text style={s.panelHint}>Accessibility descriptions help every duo enjoy your posts.</Text>
              </View>
            )}

            {tool === "speed" && !isImage && (
              <View>
                <Text style={s.panelTitle}>Playback speed</Text>
                <View style={s.chipRowWrap}>
                  {SPEEDS.map((sp) => (
                    <TouchableOpacity
                      key={sp}
                      style={[s.filterChip, speed === sp && s.filterChipOn]}
                      onPress={() => setSpeed(sp)}
                    >
                      <Text style={[s.filterChipText, speed === sp && s.filterChipTextOn]}>
                        {sp === 0.5 ? "0.5× Slow" : sp === 1 ? "1× Normal" : `${sp}× Fast`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {tool === "sound" && !isImage && (
              <View>
                <Text style={s.panelTitle}>Audio</Text>
                <View style={s.chipRowWrap}>
                  <TouchableOpacity style={[s.filterChip, !muted && s.filterChipOn]} onPress={() => setMuted(false)}>
                    <Feather name="volume-2" size={13} color={!muted ? "#000" : "#fff"} />
                    <Text style={[s.filterChipText, !muted && s.filterChipTextOn]}> Original audio</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.filterChip, muted && s.filterChipOn]} onPress={() => setMuted(true)}>
                    <Feather name="volume-x" size={13} color={muted ? "#000" : "#fff"} />
                    <Text style={[s.filterChipText, muted && s.filterChipTextOn]}> Mute</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {tool === "cover" && !isImage && (
              <View>
                <Text style={s.panelTitle}>Cover frame</Text>
                <View style={s.chipRowWrap}>
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                    const start = media.trimStart ?? 0;
                    const end = media.trimEnd ?? duration;
                    const t = start + (Math.max(end - start, 0)) * f;
                    const on = Math.abs(coverTime - t) < 0.15;
                    return (
                      <TouchableOpacity
                        key={f}
                        style={[s.filterChip, on && s.filterChipOn]}
                        onPress={() => setCoverTime(Number(t.toFixed(2)))}
                      >
                        <Text style={[s.filterChipText, on && s.filterChipTextOn]}>{Math.round(f * 100)}%</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <Text style={s.panelHint}>The preview above shows your chosen cover frame.</Text>
              </View>
            )}

            {tool === "studio" && isImage && (
              <View>
                <View style={s.studioHeader}>
                  <Feather name="star" size={14} color="#F5B24B" />
                  <Text style={s.studioTitle}>Creator Studio</Text>
                  {!studioUnlocked && <Feather name="lock" size={13} color="#888" />}
                </View>
                <Text style={s.panelSub}>Premium filters</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipRow}>
                  {FILTERS.filter((f) => f.premium).map((f) => (
                    <TouchableOpacity
                      key={f.key}
                      style={[s.filterChip, filter === f.key && s.filterChipOn]}
                      onPress={() => {
                        if (!requireStudio()) return;
                        setFilter(f.key);
                      }}
                    >
                      {!studioUnlocked && <Feather name="lock" size={11} color="#888" />}
                      <Text style={[s.filterChipText, filter === f.key && s.filterChipTextOn]}> {f.label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <Text style={s.panelSub}>My presets</Text>
                {editorPresets.length === 0 && (
                  <Text style={s.panelHint}>Save your current filter + adjustments as a reusable preset.</Text>
                )}
                {editorPresets.map((p) => (
                  <View key={p.id} style={s.presetRow}>
                    <TouchableOpacity
                      style={{ flex: 1 }}
                      onPress={() => {
                        if (!requireStudio()) return;
                        setFilter(p.filter);
                        setAdjust(p.adjust);
                      }}
                    >
                      <Text style={s.presetName}>{p.name}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => removeEditorPreset(p.id)} hitSlop={8}>
                      <Feather name="trash-2" size={14} color="#888" />
                    </TouchableOpacity>
                  </View>
                ))}
                <View style={s.presetSaveRow}>
                  <TextInput
                    style={s.presetInput}
                    placeholder="Preset name"
                    placeholderTextColor="#888"
                    value={presetName}
                    onChangeText={setPresetName}
                    maxLength={24}
                  />
                  <TouchableOpacity
                    style={s.addBtn}
                    onPress={() => {
                      if (!requireStudio()) return;
                      if (!presetName.trim()) return;
                      saveEditorPreset(presetName.trim(), filter, adjust);
                      setPresetName("");
                    }}
                  >
                    <Feather name="save" size={14} color="#fff" />
                    <Text style={s.addBtnText}>Save</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </ScrollView>

        {/* ── Tool bar ── */}
        <View style={[s.toolBar, { paddingBottom: insets.bottom + 8 }]}>
          {tools.map((t) => (
            <TouchableOpacity key={t.key} style={s.toolBtn} onPress={() => setTool(t.key)}>
              <Feather name={t.icon} size={19} color={tool === t.key ? "#fff" : "#999"} />
              <Text style={[s.toolLabel, tool === t.key && { color: "#fff" }]}>{t.label}</Text>
              {t.key === "studio" && !studioUnlocked && (
                <View style={s.toolLock}>
                  <Feather name="lock" size={8} color="#000" />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Text entry sheet ── */}
        {textDraft !== null && (
          <KeyboardAvoidingView
            behavior="padding"
            style={s.textSheetWrap}
          >
            <View style={s.textSheet}>
              <TextInput
                style={s.textSheetInput}
                placeholder="Type something…"
                placeholderTextColor="#888"
                value={textDraft}
                onChangeText={setTextDraft}
                autoFocus
                maxLength={80}
              />
              <View style={{ flexDirection: "row", gap: 10 }}>
                <TouchableOpacity style={[s.addBtn, { backgroundColor: "#333" }]} onPress={() => setTextDraft(null)}>
                  <Text style={s.addBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={s.addBtn}
                  onPress={() => {
                    if (textDraft.trim()) addText(textDraft.trim());
                    setTextDraft(null);
                  }}
                >
                  <Text style={s.addBtnText}>Add</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        )}

        <UpgradePrompt
          visible={!!studioPrompt}
          title={studioPrompt?.title ?? ""}
          message={studioPrompt?.message ?? ""}
          onUpgrade={() => {
            setStudioPrompt(null);
            onClose();
            router.push("/premium");
          }}
          onClose={() => setStudioPrompt(null)}
        />
      </View>
    </Modal>
  );
}

/** Draggable wrapper for text overlays and stickers. */
function DragItem({
  x, y, onMove, onPress, onLongPress, children,
}: {
  x: number;
  y: number;
  onMove: (x: number, y: number) => void;
  onPress?: () => void;
  onLongPress?: () => void;
  children: React.ReactNode;
}) {
  const start = useRef({ x, y });
  const [pos, setPos] = useState({ x, y });
  const moved = useRef(false);
  const pressedAt = useRef(0);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3,
      onPanResponderGrant: () => {
        start.current = posRef.current;
        moved.current = false;
        pressedAt.current = Date.now();
      },
      onPanResponderMove: (_e, g) => {
        if (Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3) moved.current = true;
        setPos({ x: start.current.x + g.dx, y: start.current.y + g.dy });
      },
      onPanResponderRelease: (_e, g) => {
        if (moved.current) {
          onMoveRef.current(start.current.x + g.dx, start.current.y + g.dy);
        } else if (Date.now() - pressedAt.current > 450) {
          onLongPressRef.current?.();
        } else {
          onPressRef.current?.();
        }
      },
    }),
  ).current;

  // Refs so the once-created PanResponder always sees fresh values.
  const posRef = useRef(pos);
  posRef.current = pos;
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const onPressRef = useRef(onPress);
  onPressRef.current = onPress;
  const onLongPressRef = useRef(onLongPress);
  onLongPressRef.current = onLongPress;

  return (
    <View {...pan.panHandlers} style={{ position: "absolute", left: pos.x, top: pos.y }}>
      {children}
    </View>
  );
}

/** Video preview honouring speed/mute/trim; seeks to the cover frame when picking a cover. */
function VideoCanvas({
  uri, speed, muted, trimStart, trimEnd, coverTime, paused, onDuration, height,
}: {
  uri: string;
  speed: number;
  muted: boolean;
  trimStart?: number;
  trimEnd?: number;
  coverTime?: number;
  paused: boolean;
  onDuration: (d: number) => void;
  height: number;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = muted;
    p.playbackRate = speed;
    p.timeUpdateEventInterval = 0.25;
    if (trimStart) p.currentTime = trimStart;
    p.play();
  });

  React.useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  React.useEffect(() => {
    player.playbackRate = speed;
  }, [player, speed]);
  React.useEffect(() => {
    if (paused) {
      player.pause();
      if (coverTime != null) player.currentTime = coverTime;
    } else {
      player.play();
    }
  }, [player, paused, coverTime]);

  React.useEffect(() => {
    const sub = player.addListener("timeUpdate", ({ currentTime }) => {
      if (player.duration) onDuration(player.duration);
      const s = trimStart ?? 0;
      if (!paused && trimEnd != null && currentTime >= trimEnd) player.currentTime = s;
    });
    return () => sub.remove();
  }, [player, trimStart, trimEnd, paused, onDuration]);

  return (
    <View style={{ width: CANVAS_W, height, backgroundColor: "#000" }}>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0E0B16" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  topCancel: { color: "#bbb", fontSize: 15, fontFamily: "Inter_500Medium" },
  topTitle: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  topDone: { color: "#B9A6FF", fontSize: 15, fontFamily: "Inter_700Bold" },
  scrollBody: { paddingBottom: 24 },
  panel: { paddingHorizontal: 16, paddingTop: 16 },
  panelTitle: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold", marginBottom: 10 },
  panelSub: { color: "#aaa", fontSize: 12, fontFamily: "Inter_600SemiBold", marginTop: 12, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 },
  panelHint: { color: "#888", fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 10, lineHeight: 17 },
  chipRow: { gap: 8, paddingRight: 16 },
  chipRowWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10, alignItems: "center" },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: "#1E1830",
    borderWidth: 1,
    borderColor: "#2E2545",
  },
  filterChipOn: { backgroundColor: "#fff", borderColor: "#fff" },
  filterChipText: { color: "#ddd", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  filterChipTextOn: { color: "#000" },
  adjustRow: { marginTop: 14 },
  adjustLabelWrap: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 8 },
  adjustLabel: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  stepRow: { flexDirection: "row", gap: 8 },
  stepDot: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#1E1830",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2E2545",
  },
  stepDotOn: { backgroundColor: "#fff", borderColor: "#fff" },
  stepDotText: { color: "#bbb", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  stepDotTextOn: { color: "#000" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#4C29B3",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  addBtnText: { color: "#fff", fontSize: 13, fontFamily: "Inter_700Bold" },
  colorDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: "transparent" },
  colorDotOn: { borderColor: "#B9A6FF" },
  deleteChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 7 },
  deleteChipText: { color: "#FF5A76", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  textSelected: { textDecorationLine: "underline" },
  emojiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  emojiCell: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  altInput: {
    backgroundColor: "#1E1830",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2E2545",
    color: "#fff",
    padding: 12,
    minHeight: 80,
    textAlignVertical: "top",
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  studioHeader: { flexDirection: "row", alignItems: "center", gap: 7 },
  studioTitle: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold" },
  presetRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E1830",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2E2545",
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 8,
  },
  presetName: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  presetSaveRow: { flexDirection: "row", gap: 8, marginTop: 12, alignItems: "center" },
  presetInput: {
    flex: 1,
    backgroundColor: "#1E1830",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2E2545",
    color: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  toolBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#231C38",
    paddingTop: 10,
    paddingHorizontal: 6,
  },
  toolBtn: { flex: 1, alignItems: "center", gap: 4 },
  toolLabel: { color: "#999", fontSize: 10, fontFamily: "Inter_500Medium" },
  toolLock: {
    position: "absolute",
    top: -3,
    right: "22%",
    backgroundColor: "#F5B24B",
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  textSheetWrap: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  textSheet: { backgroundColor: "#17112A", padding: 16, gap: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  textSheetInput: {
    backgroundColor: "#1E1830",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2E2545",
    color: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
});
