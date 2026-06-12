import React, { useEffect, useState } from "react";
import { Image, type ImageSourcePropType, type ImageStyle, type StyleProp } from "react-native";

// Instagram-style aspect clamps: 4:5 portrait .. 1.91:1 landscape.
const MIN_RATIO = 0.8;
const MAX_RATIO = 1.91;
const DEFAULT_RATIO = 4 / 3;
const clampRatio = (r: number) => Math.min(Math.max(r, MIN_RATIO), MAX_RATIO);

function readDimensions(source: ImageSourcePropType): { width?: number; height?: number; uri?: string } {
  // Native: require() returns a number resolvable via resolveAssetSource.
  const resolve = (Image as unknown as { resolveAssetSource?: (s: ImageSourcePropType) => any }).resolveAssetSource;
  if (typeof resolve === "function") {
    try {
      const r = resolve(source);
      if (r) return { width: r.width, height: r.height, uri: r.uri };
    } catch {
      /* fall through */
    }
  }
  // Web: require() / bundled assets often resolve to an object with uri (and sometimes dims).
  if (source && typeof source === "object" && !Array.isArray(source)) {
    const o = source as { uri?: string; width?: number; height?: number };
    return { width: o.width, height: o.height, uri: o.uri };
  }
  return {};
}

export default function ScaledImage({
  source,
  style,
}: {
  source: ImageSourcePropType;
  style?: StyleProp<ImageStyle>;
}) {
  const [ratio, setRatio] = useState<number>(() => {
    const { width, height } = readDimensions(source);
    return width && height ? clampRatio(width / height) : DEFAULT_RATIO;
  });

  useEffect(() => {
    const { width, height, uri } = readDimensions(source);
    if (width && height) {
      setRatio(clampRatio(width / height));
      return;
    }
    if (uri) {
      let active = true;
      Image.getSize(
        uri,
        (w, h) => {
          if (active && w && h) setRatio(clampRatio(w / h));
        },
        () => {},
      );
      return () => {
        active = false;
      };
    }
  }, [source]);

  return (
    <Image
      source={source}
      style={[{ width: "100%", aspectRatio: ratio }, style]}
      resizeMode="cover"
      onLoad={(e) => {
        const src = (e?.nativeEvent as any)?.source;
        if (src?.width && src?.height) setRatio(clampRatio(src.width / src.height));
      }}
    />
  );
}
