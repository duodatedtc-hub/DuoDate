import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { Alert, Platform } from "react-native";

export type MediaKind = "image" | "video";

export interface PickedMedia {
  uri: string;
  kind: MediaKind;
}

function toKind(asset: ImagePicker.ImagePickerAsset): MediaKind {
  return asset.type === "video" ? "video" : "image";
}

/**
 * Picked camera/library URIs point at the app cache, which the OS can evict.
 * Copy the file into the persistent document directory so shared media survives
 * relaunches. On web (or on any failure) we keep the original URI.
 */
function persistMedia(uri: string): string {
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
  if (Platform.OS === "web") {
    Alert.alert(
      "Camera not available on web",
      "Taking photos and videos with the camera works in the DuoDate mobile app. On web you can still choose a file from your library.",
    );
    return null;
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
    mediaTypes: ImagePicker.MediaTypeOptions.All,
    quality: 0.8,
    videoMaxDuration: 60,
  });

  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  return { uri: persistMedia(asset.uri), kind: toKind(asset) };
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
    mediaTypes: ImagePicker.MediaTypeOptions.All,
    quality: 0.8,
    videoMaxDuration: 60,
  });

  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  return { uri: persistMedia(asset.uri), kind: toKind(asset) };
}
