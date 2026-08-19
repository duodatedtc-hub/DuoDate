import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import MediaView from "@/components/MediaView";
import type { PickedMedia } from "@/utils/media";
import { carouselRatio } from "@/utils/mediaFit";

interface MediaCarouselProps {
  items: PickedMedia[];
  /** Style applied to a single-item render (passthrough to MediaView). */
  style?: StyleProp<ViewStyle>;
  /** Called when a media item is tapped (e.g. open a lightbox). */
  onPressItem?: (index: number) => void;
  /** For a single item, scale to its natural aspect ratio (feed style). */
  singleScale?: boolean;
  /** Play only the visible video while the containing feed card is on screen. */
  active?: boolean;
}

/**
 * Renders a post's media. A single item renders inline (matching the previous
 * single-media behaviour); multiple items become a horizontally paged carousel
 * with page dots and an "n/total" counter.
 */
export default function MediaCarousel({ items, style, onPressItem, singleScale = false, active = false }: MediaCarouselProps) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  if (!items.length) return null;

  // Instagram-style: all pages of a carousel share one box, derived from the
  // first item's intrinsic ratio (clamped 4:5 .. 1.91:1).
  const sharedRatio = carouselRatio(items);

  if (items.length === 1) {
    const only = items[0];
    return (
      <TouchableOpacity activeOpacity={0.95} onPress={() => onPressItem?.(0)}>
        <MediaView
          uri={only.uri}
          kind={only.kind}
          style={style}
          scale={singleScale}
          contentFit="contain"
          width={only.width}
          height={only.height}
          trimStart={only.trimStart}
          trimEnd={only.trimEnd}
          speed={only.speed}
          muted={only.muted}
          autoPlay={active && only.kind === "video"}
          paused={only.kind === "video" ? !active : false}
          coverTime={only.coverTime}
          altText={only.altText}
        />
      </TouchableOpacity>
    );
  }

  function onScrollEnd(e: NativeSyntheticEvent<NativeScrollEvent>) {
    if (width <= 0) return;
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  }

  return (
    <View style={styles.wrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        scrollEventThrottle={16}
      >
        {items.map((m, i) => (
          <TouchableOpacity
            key={m.uri + i}
            activeOpacity={0.95}
            onPress={() => onPressItem?.(i)}
            style={width > 0 ? { width } : undefined}
          >
            <MediaView
              uri={m.uri}
              kind={m.kind}
              style={[styles.tile, { aspectRatio: sharedRatio }]}
              contentFit="contain"
              trimStart={m.trimStart}
              trimEnd={m.trimEnd}
              speed={m.speed}
              muted={m.muted}
              autoPlay={active && i === index && m.kind === "video"}
              paused={m.kind === "video" ? !(active && i === index) : false}
              coverTime={m.coverTime}
              altText={m.altText}
            />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.counter}>
        <Text style={styles.counterText}>
          {index + 1}/{items.length}
        </Text>
      </View>

      <View style={styles.dots}>
        {items.map((_, i) => (
          <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", position: "relative" },
  tile: { width: "100%", aspectRatio: 4 / 5, borderRadius: 14, backgroundColor: "#ECE7F6" },
  counter: {
    position: "absolute",
    top: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  counterText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#D6CEEA" },
  dotActive: { backgroundColor: "#4C29B3", width: 18 },
});
