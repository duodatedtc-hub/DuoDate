import { Alert, Linking } from "react-native";

/**
 * Premium "Atelier" palette used across the Business Hub and its sub-screens.
 * The global `useColors()` tokens are a heavy lavender wash; the Business Hub
 * deliberately overrides them with a neutral white/ink surface set so the space
 * reads as professional and trustworthy. Keep this in sync across hub screens.
 */
export const BIZ = {
  background: "#FFFFFF",
  card: "#FFFFFF",
  foreground: "#15101F",
  mutedForeground: "rgba(21,16,31,0.55)",
  muted: "#F4F4F7",
  border: "#000000",
  primary: "#4C29B3",
  blue: "#34659E",
  orange: "#B3622E",
  green: "#1E7F50",
  verified: "#34659E",
  success: "#1E7F50",
  accent: "#B3622E",
  destructive: "#B32922",
} as const;

export function isImageUri(value?: string): boolean {
  return !!value && /^(file|https?|data|content|assets-library|ph):/.test(value);
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

/** Human-friendly "expires in N days" / "expires today" copy for deals. */
export function expiresIn(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const days = Math.floor(diff / (24 * 3600 * 1000));
  if (days >= 1) return `${days}d left`;
  const hrs = Math.floor(diff / (3600 * 1000));
  if (hrs >= 1) return `${hrs}h left`;
  return "Ending soon";
}

export async function openWebsite(raw?: string) {
  if (!raw) return;
  const url = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
  try {
    const ok = await Linking.canOpenURL(url);
    if (ok) await Linking.openURL(url);
    else Alert.alert("Can't open link", url);
  } catch {
    Alert.alert("Can't open link", url);
  }
}
