import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const KEY_PREFIX = "@duodate:challengeReminder:";
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Schedule a local "time is running out" reminder for a joined challenge.
 * Best-effort + native-only: silently no-ops on web or without permission.
 * Fires ~24h before the deadline (or shortly after joining if already inside
 * the final day). Stores the scheduled id so it can be cancelled on leave.
 */
export async function scheduleChallengeReminder(
  challengeId: string,
  title: string,
  deadlineMs: number,
): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;

    await cancelChallengeReminder(challengeId);

    const remindAt = deadlineMs - DAY_MS;
    const secondsUntil = Math.max(2, Math.round((remindAt - Date.now()) / 1000));

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "⏰ Challenge ending soon",
        body: `Time's almost up — finish "${title}" with your duo before the week resets!`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: secondsUntil,
      },
    });
    await AsyncStorage.setItem(KEY_PREFIX + challengeId, id);
  } catch {
    // Ignore — reminders are a best-effort enhancement.
  }
}

/** Cancel any previously scheduled reminder for a challenge. */
export async function cancelChallengeReminder(challengeId: string): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const id = await AsyncStorage.getItem(KEY_PREFIX + challengeId);
    if (id) {
      await Notifications.cancelScheduledNotificationAsync(id);
      await AsyncStorage.removeItem(KEY_PREFIX + challengeId);
    }
  } catch {
    // Ignore.
  }
}
