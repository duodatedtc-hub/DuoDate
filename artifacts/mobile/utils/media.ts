import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { Alert, Platform } from "react-native";

export type MediaKind = "image" | "video";

export interface PickedMedia {
  uri: string;
  kind: MediaKind;
  /** Intrinsic pixel width — captured at pick time so every surface can auto-fit. */
  width?: number;
  /** Intrinsic pixel height — captured at pick time so every surface can auto-fit. */
  height?: number;
  /** Playback window start (seconds) chosen by the user when trimming a video. */
  trimStart?: number;
  /** Playback window end (seconds) chosen by the user when trimming a video. */
  trimEnd?: number;
  /** Video playback speed (0.5 = slow-mo, 2 = fast). Undefined = normal. */
  speed?: number;
  /** Play the video without its original audio. */
  muted?: boolean;
  /** Cover/thumbnail frame time (seconds) chosen for a video. */
  coverTime?: number;
  /** Accessibility description (alt text for images, caption note for videos). */
  altText?: string;
}

function toKind(asset: ImagePicker.ImagePickerAsset): MediaKind {
  return asset.type === "video" ? "video" : "image";
}

/** All video uploads are capped at 4 minutes. */
export const MAX_VIDEO_SECONDS = 240;

/**
 * True when a picked asset is a video longer than the upload cap.
 * `duration` is in milliseconds; the 4-minute cap is strict.
 */
export function videoTooLong(asset: ImagePicker.ImagePickerAsset): boolean {
  return (
    asset.type === "video" &&
    asset.duration != null &&
    asset.duration > MAX_VIDEO_SECONDS * 1000
  );
}

export function alertVideoTooLong(count = 1) {
  Alert.alert(
    "Video too long",
    count > 1
      ? `Videos can be up to 4 minutes long. ${count} longer videos weren't added — trim them and try again.`
      : "Videos can be up to 4 minutes long. Trim it and try again.",
  );
}

/** Convert a picker asset to PickedMedia, keeping intrinsic dimensions for auto-fit. */
function toPicked(asset: ImagePicker.ImagePickerAsset): PickedMedia {
  const m: PickedMedia = { uri: persistMedia(asset.uri), kind: toKind(asset) };
  if (asset.width && asset.height && asset.width > 0 && asset.height > 0) {
    // EXIF rotation (90/270°) is already normalized by expo-image-picker.
    m.width = asset.width;
    m.height = asset.height;
  }
  return m;
}

/**
 * Picked camera/library URIs point at the app cache, which the OS can evict.
 * Copy the file into the persistent document directory so shared media survives
 * relaunches. On web (or on any failure) we keep the original URI.
 */
export function persistMedia(uri: string): string {
  if (Platform.OS === "web") return uri;
  try {
    const dir = new Directory(Paths.document, "duodate-media");
    dir.create({ idempotent: true });
    const source = new File(uri);
    const ext = source.extension || "";
    const dest = new File(dir, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
    source.copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}

/** Take a photo or record a video with the device camera. */
export async function captureMedia(): Promise<PickedMedia | null> {
  // The camera isn't available in the browser, so open the gallery/file
  // picker instead — the button still lets the user add media.
  if (Platform.OS === "web") {
    return pickMedia();
  }

  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      "Camera access needed",
      "Enable camera access for DuoDate in your device settings to take photos and videos.",
    );
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images", "videos"],
    quality: 0.8,
    videoMaxDuration: MAX_VIDEO_SECONDS,
  });

  if (result.canceled || !result.assets?.length) return null;
  if (videoTooLong(result.assets[0])) {
    alertVideoTooLong();
    return null;
  }
  return toPicked(result.assets[0]);
}

/**
 * Pick one or more photos/videos from the library in a single trip.
 * Returns every selected asset (persisted). Empty array if cancelled.
 */
export async function pickMediaMulti(limit = 10): Promise<PickedMedia[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      "Library access needed",
      "Enable photo library access for DuoDate in your device settings to share photos and videos.",
    );
    return [];
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images", "videos"],
    quality: 0.8,
    videoMaxDuration: MAX_VIDEO_SECONDS,
    allowsMultipleSelection: true,
    selectionLimit: limit,
  });

  if (result.canceled || !result.assets?.length) return [];
  const ok = result.assets.filter((a) => !videoTooLong(a));
  const dropped = result.assets.length - ok.length;
  if (dropped > 0) alertVideoTooLong(dropped);
  return ok.map(toPicked);
}

/** Pick an existing photo or video from the library. */
export async function pickMedia(): Promise<PickedMedia | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      "Library access needed",
      "Enable photo library access for DuoDate in your device settings to share photos and videos.",
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images", "videos"],
    quality: 0.8,
    videoMaxDuration: MAX_VIDEO_SECONDS,
  });

  if (result.canceled || !result.assets?.length) return null;
  if (videoTooLong(result.assets[0])) {
    alertVideoTooLong();
    return null;
  }
  return toPicked(result.assets[0]);
}

/** Take a photo with the camera and crop it square — used for avatar pickers. */
export async function captureImage(): Promise<string | null> {
  if (Platform.OS === "web") {
    return pickImage();
  }

  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      "Camera access needed",
      "Enable camera access for DuoDate in your device settings to take photos.",
    );
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    quality: 0.8,
    allowsEditing: true,
    aspect: [1, 1],
  });

  if (result.canceled || !result.assets?.length) return null;
  return persistMedia(result.assets[0].uri);
}

/** Pick a single photo (images only) — used for cover/avatar style pickers. */
export async function pickImage(): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      "Library access needed",
      "Enable photo library access for DuoDate in your device settings to choose a photo.",
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 0.8,
    allowsEditing: true,
    aspect: [1, 1],
  });

  if (result.canceled || !result.assets?.length) return null;
  return persistMedia(result.assets[0].uri);
}
