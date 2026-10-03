import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { persistMedia } from "@/utils/media";
import type { StopCategory } from "@/utils/dateItinerary";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

export const CATEGORY_ICONS: Record<StopCategory, FeatherName> = {
  Restaurant: "coffee",
  Activity: "activity",
  Drinks: "droplet",
  Cinema: "film",
  Hotel: "home",
  Travel: "navigation",
  Event: "star",
  Other: "map-pin",
};

export function travelIcon(method: string): FeatherName {
  switch (method) {
    case "Walking": return "navigation-2";
    case "Car":
    case "Taxi": return "truck";
    case "Public transport": return "git-commit";
    case "Cycling": return "wind";
    default: return "arrow-down";
  }
}

export function formatMoney(value: number): string {
  return `£${value.toFixed(2).replace(/\.00$/, "")}`;
}

/** End earlier than start means the activity runs past midnight. */
export function isOvernight(start: string, end: string): boolean {
  return !!start && !!end && end < start;
}

export function timeRange(start: string, end: string): string {
  return `${start}–${end}${isOvernight(start, end) ? " (+1 day)" : ""}`;
}

function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that image."));
    reader.readAsDataURL(blob);
  });
}

/** Pick a local image. Native: copied to persistent storage. Web: converted to a data URI so it survives reload. */
export async function pickLocalImage(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6 });
  if (result.canceled || !result.assets[0]?.uri) return null;
  const uri = result.assets[0].uri;
  if (Platform.OS === "web") {
    if (uri.startsWith("data:")) return uri;
    const response = await fetch(uri);
    return blobToDataUri(await response.blob());
  }
  return persistMedia(uri);
}

/** In-sheet confirmation overlay — a visible dialog that works on web and native, unlike Alert.alert. */
export function ConfirmOverlay({
  visible, icon, title, message, confirmText, destructive, onConfirm, onCancel,
}: {
  visible: boolean;
  icon: FeatherName;
  title: string;
  message: string;
  confirmText: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!visible) return null;
  const tone = destructive ? activeColors().destructive : activeColors().primary;
  return (
    <View style={styles.backdrop} accessibilityViewIsModal>
      <View style={styles.card}>
        <View style={styles.icon}><Feather name={icon} size={20} color={tone} /></View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.cancel} onPress={onCancel} accessibilityRole="button" accessibilityLabel="Cancel">
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.confirm, { backgroundColor: tone }]} onPress={onConfirm} accessibilityRole="button" accessibilityLabel={confirmText}>
            <Text style={styles.confirmText}>{confirmText}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <Feather name="alert-circle" size={15} color={activeColors().destructive} />
      <Text style={styles.bannerText}>{message}</Text>
      {onDismiss ? (
        <TouchableOpacity onPress={onDismiss} accessibilityRole="button" accessibilityLabel="Dismiss message">
          <Feather name="x" size={15} color={activeColors().mutedForeground} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function DeviceNote() {
  return (
    <View style={styles.device}>
      <Feather name="smartphone" size={11} color={activeColors().mutedForeground} />
      <Text style={styles.deviceText}>Saved on this device</Text>
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 50,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0,0,0,0.42)",
  },
  card: { width: "100%", maxWidth: 360, padding: 22, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", marginBottom: 14, backgroundColor: c.muted },
  title: { fontSize: 19, fontFamily: "Inter_700Bold", color: c.text },
  message: { marginTop: 8, fontSize: 14, lineHeight: 20, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  actions: { flexDirection: "row", gap: 10, marginTop: 22 },
  cancel: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  cancelText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  confirm: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 12 },
  confirmText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },
  banner: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: activeColors().destructive, backgroundColor: c.muted, marginBottom: 12 },
  bannerText: { flex: 1, fontSize: 13, lineHeight: 18, fontFamily: "Inter_500Medium", color: c.text },
  device: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "center", marginTop: 14 },
  deviceText: { fontSize: 11, fontFamily: "Inter_500Medium", color: c.mutedForeground },
}));
