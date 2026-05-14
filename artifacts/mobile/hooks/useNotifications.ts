import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

const STORAGE_KEY = "@duodate:notif_prompt_shown";

export type NotifPermStatus = "undetermined" | "granted" | "denied";

export interface UseNotificationsResult {
  permStatus: NotifPermStatus;
  hasShownPrompt: boolean;
  isReady: boolean;
  showPrompt: () => void;
  dismiss: () => void;
  requestPermission: () => Promise<boolean>;
  isVisible: boolean;
}

export function useNotifications(): UseNotificationsResult {
  const [permStatus, setPermStatus] = useState<NotifPermStatus>("undetermined");
  const [hasShownPrompt, setHasShownPrompt] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    async function init() {
      const [shown, perm] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY),
        Platform.OS !== "web"
          ? Notifications.getPermissionsAsync()
          : Promise.resolve(null),
      ]);

      if (shown === "1") setHasShownPrompt(true);

      if (perm) {
        if (perm.granted) setPermStatus("granted");
        else if (perm.status === "denied") setPermStatus("denied");
        else setPermStatus("undetermined");
      } else {
        // Web: treat as undetermined until user acts
        setPermStatus("undetermined");
      }

      setIsReady(true);
    }
    init();
  }, []);

  const showPrompt = useCallback(() => {
    if (!hasShownPrompt && permStatus !== "granted") {
      setIsVisible(true);
    }
  }, [hasShownPrompt, permStatus]);

  const dismiss = useCallback(async () => {
    setIsVisible(false);
    setHasShownPrompt(true);
    await AsyncStorage.setItem(STORAGE_KEY, "1");
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    setIsVisible(false);
    setHasShownPrompt(true);
    await AsyncStorage.setItem(STORAGE_KEY, "1");

    if (Platform.OS === "web") {
      // Web Notifications API
      if (!("Notification" in globalThis)) return false;
      try {
        const result = await (globalThis as any).Notification.requestPermission();
        const granted = result === "granted";
        setPermStatus(granted ? "granted" : "denied");
        return granted;
      } catch {
        setPermStatus("denied");
        return false;
      }
    }

    try {
      const result = await Notifications.requestPermissionsAsync();
      const granted = result.granted;
      setPermStatus(granted ? "granted" : "denied");
      return granted;
    } catch {
      setPermStatus("denied");
      return false;
    }
  }, []);

  return {
    permStatus,
    hasShownPrompt,
    isReady,
    showPrompt,
    dismiss,
    requestPermission,
    isVisible,
  };
}
