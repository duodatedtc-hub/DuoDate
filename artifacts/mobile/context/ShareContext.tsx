import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Image,
  ImageSourcePropType,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { captureRef } from "react-native-view-shot";
import { useApp } from "@/context/AppContext";
import {
  buildShareMessage,
  shareImageFile,
  shareText,
  type ShareContentType,
} from "@/utils/externalShare";

const LOGO: ImageSourcePropType = require("@/assets/images/icon.png");

/** Off-screen render width for the exported (watermarked) image, in px. */
const CANVAS_W = 1080;
/** 4:5 portrait fallback when the source aspect ratio is unknown. */
const FALLBACK_ASPECT = 0.8;

export interface ShareInput {
  type: ShareContentType;
  title?: string;
  body?: string;
  /** Couple / duo / group name or username shown in the watermark + message. */
  creator?: string;
  /** Local require() or { uri }. When present, an image is watermarked + shared. */
  imageSource?: ImageSourcePropType | null;
  /** Defaults to true. Private content is refused. */
  isPublic?: boolean;
}

interface ShareContextValue {
  shareContent: (input: ShareInput) => void;
}

const ShareContext = createContext<ShareContextValue | null>(null);

/**
 * App-wide branded sharing. `shareContent` builds an on-brand message and, when
 * the content has an image, renders it off-screen with a subtle DuoDate
 * watermark (logo + "DuoDate" + creator), captures it to a file, and hands it
 * to the device's native share sheet. Every share is recorded for analytics.
 *
 * Videos are shared as text + link (no burned-in overlay): frame-by-frame video
 * watermarking is not possible client-side in Expo.
 */
export function ShareProvider({ children }: { children: React.ReactNode }) {
  const { recordExternalShare } = useApp();
  const shotRef = useRef<View>(null);
  const captured = useRef(false);
  const busy = useRef(false);
  const [pending, setPending] = useState<{
    input: ShareInput;
    source: ImageSourcePropType;
    height: number;
  } | null>(null);

  const shareContent = useCallback(
    (input: ShareInput) => {
      if (input.isPublic === false) {
        Alert.alert(
          "Private content",
          "This content is private and can't be shared outside DuoDate.",
        );
        return;
      }
      if (busy.current) return;
      const message = buildShareMessage(input);

      if (!input.imageSource) {
        busy.current = true;
        recordExternalShare(input.type);
        void shareText(message).finally(() => {
          busy.current = false;
        });
        return;
      }

      // Resolve aspect ratio for local assets; fall back to 4:5 for remote URIs.
      const src = input.imageSource;
      const resolved = Image.resolveAssetSource(src as any);
      const aspect =
        resolved?.width && resolved?.height
          ? resolved.width / resolved.height
          : FALLBACK_ASPECT;
      const height = Math.round(CANVAS_W / aspect);

      busy.current = true;
      captured.current = false;
      setPending({ input, source: src, height });
    },
    [recordExternalShare],
  );

  const onCanvasReady = useCallback(async () => {
    if (!pending || captured.current) return;
    captured.current = true;
    const { input } = pending;
    const message = buildShareMessage(input);
    try {
      // Let the image paint before capturing.
      await new Promise((r) => setTimeout(r, 150));
      const uri = await captureRef(shotRef, {
        format: "png",
        quality: 1,
        result: "tmpfile",
      });
      await shareImageFile(uri, message);
    } catch {
      await shareText(message);
    } finally {
      recordExternalShare(input.type);
      setPending(null);
      busy.current = false;
    }
  }, [pending, recordExternalShare]);

  return (
    <ShareContext.Provider value={{ shareContent }}>
      {children}
      {pending && (
        <View style={styles.offscreen} pointerEvents="none">
          <View
            ref={shotRef}
            collapsable={false}
            style={[styles.canvas, { height: pending.height }]}
          >
            <Image
              source={pending.source}
              style={{ width: CANVAS_W, height: pending.height }}
              resizeMode="cover"
              onLoadEnd={onCanvasReady}
            />
            <View style={styles.badge}>
              <Image source={LOGO} style={styles.badgeLogo} />
              <View>
                <Text style={styles.badgeBrand}>DuoDate</Text>
                {pending.input.creator ? (
                  <Text style={styles.badgeCreator} numberOfLines={1}>
                    {pending.input.creator}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>
        </View>
      )}
    </ShareContext.Provider>
  );
}

export function useShare(): ShareContextValue {
  const ctx = useContext(ShareContext);
  if (!ctx) throw new Error("useShare must be used within a ShareProvider");
  return ctx;
}

const styles = StyleSheet.create({
  // Rendered but pushed far off-screen so it never flashes to the user.
  offscreen: { position: "absolute", left: 10000, top: 0, opacity: 0.99 },
  canvas: { width: CANVAS_W, backgroundColor: "#000000" },
  badge: {
    position: "absolute",
    left: 28,
    bottom: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.42)",
  },
  badgeLogo: { width: 52, height: 52, borderRadius: 12 },
  badgeBrand: {
    fontSize: 30,
    fontFamily: "Inter_600SemiBold",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  badgeCreator: {
    fontSize: 20,
    fontFamily: "Inter_400Regular",
    color: "#FFFFFF",
    opacity: 0.85,
    maxWidth: 520,
  },
});
