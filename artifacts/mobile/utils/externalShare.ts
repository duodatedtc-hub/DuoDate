import { Platform, Share } from "react-native";
import * as Sharing from "expo-sharing";

/**
 * Branded external sharing helpers. These build a consistent, on-brand message
 * and hand off to the device's native share sheet (Instagram, WhatsApp, X,
 * TikTok, Snapchat, Messenger, Telegram, LinkedIn, Email, SMS, Copy Link, …).
 *
 * Note on platforms: the OS share sheet decides which apps appear and does not
 * reliably report which one the user picked (iOS exposes activityType, Android
 * does not), so we cannot force per-platform buttons or perfectly attribute a
 * destination. Total + per-content-type analytics are tracked reliably.
 */

export const SHARE_TAGLINE =
  "Shared from DuoDate – Connect. Socialise. Experience. Together.";

export type ShareContentType =
  | "post"
  | "story"
  | "recommendation"
  | "achievement"
  | "passport"
  | "bucket"
  | "challenge"
  | "travel"
  | "profile";

export function buildShareMessage(opts: {
  title?: string;
  body?: string;
  creator?: string;
}): string {
  const lines: string[] = [];
  if (opts.title) lines.push(opts.title.trim());
  if (opts.body) lines.push(opts.body.trim());
  if (opts.creator) lines.push(`— ${opts.creator} on DuoDate`);
  lines.push("");
  lines.push(SHARE_TAGLINE);
  return lines.join("\n").trim();
}

/** Share plain text (+ optional link) through the native sheet. */
export async function shareText(message: string): Promise<boolean> {
  try {
    const res = await Share.share({ message });
    return res.action !== Share.dismissedAction;
  } catch {
    return false;
  }
}

/**
 * Share a local image file (already watermarked). On iOS we can attach both the
 * file and the message; elsewhere we use expo-sharing for the file. Falls back
 * to a text-only share if file sharing is unavailable (e.g. web / Expo Go gaps).
 */
export async function shareImageFile(
  fileUri: string,
  message: string,
): Promise<boolean> {
  if (Platform.OS === "ios") {
    try {
      const res = await Share.share({ url: fileUri, message });
      return res.action !== Share.dismissedAction;
    } catch {
      // fall through to expo-sharing
    }
  }
  try {
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: "image/png",
        dialogTitle: "Share from DuoDate",
        UTI: "public.png",
      });
      return true;
    }
  } catch {
    // fall through to text
  }
  return shareText(message);
}
