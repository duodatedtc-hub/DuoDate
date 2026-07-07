import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { pickImage } from "@/utils/media";

interface StoryCoverSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Current covers: [left, right]. Empty string / missing = unset. */
  covers: string[];
  /** Image URIs from the user's profile posts to choose from. */
  sources: string[];
  onSetCover: (slot: number, uri: string) => void;
  onClearCover: (slot: number) => void;
}


export default function StoryCoverSheet({
  visible,
  onClose,
  covers,
  sources,
  onSetCover,
  onClearCover,
}: StoryCoverSheetProps) {
  const insets = useSafeAreaInsets();
  const [activeSlot, setActiveSlot] = useState(0);

  const left = covers[0] || "";
  const right = covers[1] || "";

  // When the sheet opens, target the first empty circle so a single tap fills it.
  useEffect(() => {
    if (!visible) return;
    setActiveSlot(!left ? 0 : !right ? 1 : 0);
  }, [visible, left, right]);

  function applyCover(uri: string) {
    onSetCover(activeSlot, uri);
    // Advance to the other circle if it's still empty so both fill smoothly.
    const other = activeSlot === 0 ? 1 : 0;
    const otherFilled = other === 0 ? !!left : !!right;
    if (!otherFilled) setActiveSlot(other);
  }

  function pickSource(uri: string) {
    Haptics.selectionAsync();
    applyCover(uri);
  }

  // Pick a fresh photo from the library with the native square-crop editor so
  // the chosen region maps cleanly onto the round cover circle.
  async function uploadAndCrop() {
    Haptics.selectionAsync();
    const uri = await pickImage();
    if (uri) applyCover(uri);
  }

  function renderSlot(slot: 0 | 1) {
    const uri = slot === 0 ? left : right;
    const isActive = activeSlot === slot;
    return (
      <View style={ss.slotWrap}>
        <TouchableOpacity
          style={[ss.slot, isActive && ss.slotActive]}
          activeOpacity={0.85}
          onPress={() => {
            Haptics.selectionAsync();
            setActiveSlot(slot);
          }}
        >
          {uri ? (
            <Image source={{ uri }} style={ss.slotImg} resizeMode="cover" />
          ) : (
            <View style={ss.slotEmpty}>
              <Feather name="plus" size={20} color={isActive ? activeColors().primary : "#9A93AE"} />
            </View>
          )}
        </TouchableOpacity>
        {uri ? (
          <TouchableOpacity
            style={ss.slotRemove}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onClearCover(slot);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="x" size={13} color="#fff" />
          </TouchableOpacity>
        ) : null}
        <Text style={ss.slotLabel}>{slot === 0 ? "Left circle" : "Right circle"}</Text>
      </View>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={ss.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={[ss.sheet, { paddingBottom: insets.bottom + 24 }]}>
        <View style={ss.handle} />
        <Text style={ss.title}>Live Story cover</Text>
        <Text style={ss.subtitle}>
          Pick up to two photos from your posts. These become the two circles of your Live Story
          icon that other duos see across the app.
        </Text>

        <View style={ss.slots}>
          {renderSlot(0)}
          {renderSlot(1)}
        </View>

        <TouchableOpacity style={ss.cropBtn} activeOpacity={0.85} onPress={uploadAndCrop}>
          <Feather name="crop" size={15} color={activeColors().primary} />
          <Text style={ss.cropBtnText}>Upload &amp; crop a photo</Text>
        </TouchableOpacity>

        <Text style={ss.pickHint}>
          Tap a circle above, then choose one of your post photos below — or upload &amp; crop a new
          one to frame it exactly.
        </Text>

        {sources.length === 0 ? (
          <View style={ss.emptyState}>
            <Feather name="image" size={22} color="#9A93AE" />
            <Text style={ss.emptyText}>
              No post photos yet. Use “Upload &amp; crop a photo” above to add a Live Story cover, or
              add photos to your profile posts first.
            </Text>
          </View>
        ) : (
          <ScrollView
            style={ss.grid}
            contentContainerStyle={ss.gridContent}
            showsVerticalScrollIndicator={false}
          >
            {sources.map((uri, i) => {
              const used = uri === left || uri === right;
              return (
                <TouchableOpacity
                  key={uri + i}
                  style={ss.thumb}
                  activeOpacity={0.85}
                  onPress={() => pickSource(uri)}
                >
                  <Image source={{ uri }} style={ss.thumbImg} />
                  {used ? (
                    <View style={ss.thumbUsed}>
                      <Feather name="check" size={14} color="#fff" />
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <TouchableOpacity style={ss.done} activeOpacity={0.9} onPress={onClose}>
          <Text style={ss.doneText}>Done</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const ss = themed((c) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: activeColors().border,
    paddingHorizontal: 22,
    paddingTop: 10,
    maxHeight: "88%",
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#00000022",
    marginBottom: 14,
  },
  title: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: activeColors().border },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: "Inter_400Regular",
    color: "#555555",
    marginTop: 4,
    marginBottom: 18,
  },
  slots: { flexDirection: "row", justifyContent: "center", gap: 28 },
  slotWrap: { alignItems: "center", gap: 8 },
  slot: {
    width: 96,
    height: 96,
    borderRadius: 48,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: "#F5F3FA",
    alignItems: "center",
    justifyContent: "center",
  },
  slotActive: { borderWidth: 3, borderColor: activeColors().primary },
  slotImg: { width: "100%", height: "100%" },
  slotEmpty: { flex: 1, width: "100%", alignItems: "center", justifyContent: "center" },
  slotRemove: {
    position: "absolute",
    top: -2,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: activeColors().border,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },
  slotLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: activeColors().border },
  cropBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    alignSelf: "center",
    marginTop: 18,
    paddingHorizontal: 16,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: "#F5F3FA",
  },
  cropBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  pickHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#777777",
    textAlign: "center",
    marginTop: 16,
    marginBottom: 12,
  },
  emptyState: { alignItems: "center", gap: 8, paddingVertical: 26, paddingHorizontal: 16 },
  emptyText: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: "Inter_400Regular",
    color: "#777777",
    textAlign: "center",
  },
  grid: { alignSelf: "stretch" },
  gridContent: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingBottom: 4 },
  thumb: {
    width: "31.7%",
    aspectRatio: 1,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: "#F5F3FA",
  },
  thumbImg: { width: "100%", height: "100%" },
  thumbUsed: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(76,41,179,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  done: {
    marginTop: 18,
    height: 50,
    borderRadius: 14,
    backgroundColor: activeColors().primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: activeColors().border,
  },
  doneText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
}));
