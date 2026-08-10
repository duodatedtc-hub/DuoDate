import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Individual privacy controls for shared accounts (frontend-only sim).
 *
 * Shared accounts have multiple holders. Each privacy action (block /
 * restrict / report) is attributed to the member who performed it, and the
 * "acting as" member is chosen in Settings → Visibility. Enforcement remains
 * account-wide on this shared device, but attribution keeps each member's
 * actions visible and reversible individually.
 */

const ACTIVE_MEMBER_KEY = "@duodate:activeMember";
const ATTRIBUTION_KEY = "@duodate:privacyAttributions";

export async function getActiveMember(fallback: string): Promise<string> {
  const v = await AsyncStorage.getItem(ACTIVE_MEMBER_KEY);
  return v || fallback;
}

export async function setActiveMember(name: string): Promise<void> {
  await AsyncStorage.setItem(ACTIVE_MEMBER_KEY, name);
}

export type PrivacyAttributions = Record<string, string>; // coupleId → member name

export async function getAttributions(): Promise<PrivacyAttributions> {
  const raw = await AsyncStorage.getItem(ATTRIBUTION_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as PrivacyAttributions;
  } catch {
    return {};
  }
}

export async function recordAttribution(coupleId: string, member: string): Promise<void> {
  const map = await getAttributions();
  map[coupleId] = member;
  await AsyncStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(map));
}

export async function clearAttribution(coupleId: string): Promise<void> {
  const map = await getAttributions();
  if (map[coupleId]) {
    delete map[coupleId];
    await AsyncStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(map));
  }
}
