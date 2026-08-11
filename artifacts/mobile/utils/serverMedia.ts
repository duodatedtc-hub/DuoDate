import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";
import { requestUploadUrl } from "@workspace/api-client-react";

/**
 * Upload a local media URI (file:// or content:// or blob:/data: on web) to
 * object storage via the API server's presigned-URL flow and return the
 * public serving URL. Returns null on any failure so callers can keep the
 * local URI as an offline fallback.
 */
export async function uploadMediaToServer(
  localUri: string,
  contentType = "image/jpeg",
): Promise<string | null> {
  try {
    const { uploadURL, objectPath } = await requestUploadUrl({
      name: localUri.split("/").pop() ?? "upload",
      contentType,
    });

    if (Platform.OS === "web") {
      const blob = await (await fetch(localUri)).blob();
      const put = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: blob,
      });
      if (!put.ok) return null;
    } else {
      const result = await FileSystem.uploadAsync(uploadURL, localUri, {
        httpMethod: "PUT",
        headers: { "Content-Type": contentType },
      });
      if (result.status < 200 || result.status >= 300) return null;
    }

    // Serve via the API server's object route. Prefix with the API domain so
    // the URL renders anywhere (Image {uri}) regardless of base-url config.
    const domain = process.env.EXPO_PUBLIC_DOMAIN;
    const base = domain ? `https://${domain}` : "";
    return `${base}/api/storage${objectPath}`;
  } catch (_) {
    return null;
  }
}

/** True when a URI is device-local (needs uploading before it can be shared). */
export function isLocalUri(uri: string | undefined | null): uri is string {
  if (!uri) return false;
  return (
    uri.startsWith("file:") ||
    uri.startsWith("content:") ||
    uri.startsWith("blob:") ||
    uri.startsWith("data:")
  );
}
