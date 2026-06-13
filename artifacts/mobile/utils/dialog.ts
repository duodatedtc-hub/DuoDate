import { Alert, Platform } from "react-native";

/**
 * Cross-platform confirmation. React Native Web no-ops `Alert.alert`, so on web
 * we fall back to `window.confirm` to keep destructive/confirm actions working.
 */
export function confirmDialog(opts: {
  title: string;
  message?: string;
  confirmText?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}) {
  const { title, message = "", confirmText = "Confirm", destructive, onConfirm, onCancel } = opts;
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.confirm(message ? `${title}\n\n${message}` : title)) {
      onConfirm();
    } else {
      onCancel?.();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel", onPress: onCancel },
    { text: confirmText, style: destructive ? "destructive" : "default", onPress: onConfirm },
  ]);
}

/** Cross-platform info alert (Alert.alert is a no-op on web). */
export function notify(title: string, message?: string) {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined") window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}
