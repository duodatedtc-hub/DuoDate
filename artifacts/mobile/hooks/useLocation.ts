import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

export interface UserCoords {
  lat: number;
  lng: number;
}

export type LocationStatus =
  | "idle"
  | "requesting"
  | "granted"
  | "denied"
  | "unavailable";

export interface UseLocationResult {
  coords: UserCoords | null;
  status: LocationStatus;
  canAskAgain: boolean;
  requestLocation: () => Promise<void>;
}

/** Haversine distance in miles between two lat/lng pairs */
export function distanceMiles(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 3958.8; // Earth radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(miles: number): string {
  if (miles < 0.1) return "< 0.1 mi";
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}

async function getWebCoords(): Promise<UserCoords> {
  return new Promise((resolve, reject) => {
    if (!navigator?.geolocation) {
      reject(new Error("Geolocation not available"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { timeout: 10000, maximumAge: 60000 }
    );
  });
}

export function useLocation(): UseLocationResult {
  const [coords, setCoords] = useState<UserCoords | null>(null);
  const [status, setStatus] = useState<LocationStatus>("idle");
  const [canAskAgain, setCanAskAgain] = useState(true);

  // On web, use native browser geolocation
  async function requestLocationWeb() {
    setStatus("requesting");
    try {
      const c = await getWebCoords();
      setCoords(c);
      setStatus("granted");
    } catch {
      setStatus("denied");
      setCanAskAgain(false);
    }
  }

  // On native, use expo-location
  const [permission, requestPermission] = Location.useForegroundPermissions();

  async function requestLocationNative() {
    setStatus("requesting");
    let perm = permission;
    if (!perm?.granted) {
      perm = await requestPermission();
    }
    if (!perm?.granted) {
      setStatus("denied");
      setCanAskAgain(perm?.canAskAgain ?? false);
      return;
    }
    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      setStatus("granted");
    } catch {
      setStatus("unavailable");
    }
  }

  async function requestLocation() {
    if (Platform.OS === "web") {
      await requestLocationWeb();
    } else {
      await requestLocationNative();
    }
  }

  // Reflect native permission state changes
  useEffect(() => {
    if (Platform.OS === "web") return;
    if (!permission) return;
    if (permission.granted && status === "idle") {
      // Permission already granted from a previous session — fetch immediately
      requestLocationNative();
    } else if (
      permission.status === "denied" &&
      !permission.canAskAgain &&
      status === "idle"
    ) {
      setStatus("denied");
      setCanAskAgain(false);
    }
  }, [permission]);

  return { coords, status, canAskAgain, requestLocation };
}
