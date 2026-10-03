import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  type DateItinerary, type DateItineraryInput, itineraryId, normalizeItinerary,
} from "@/utils/dateItinerary";
import { changeItineraries, itineraryStorageKey, readItineraries } from "@/utils/itineraryStorage";

type Snapshot = { key: string | null; items: DateItinerary[]; loaded: boolean; error: string | null };

/** Private, device-persisted calendar plans, isolated by authenticated account. */
export function useDateItineraries() {
  const { userId, isLoaded, isSignedIn } = useAuth();
  const key = isLoaded && isSignedIn && userId ? itineraryStorageKey(userId) : null;
  const activeKey = useRef(key);
  activeKey.current = key;
  const mounted = useRef(true);
  const [snapshot, setSnapshot] = useState<Snapshot>({ key: null, items: [], loaded: false, error: null });
  const [revision, setRevision] = useState(0);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; activeKey.current = null; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setSnapshot({ key, items: [], loaded: false, error: null });
    if (!key) return;
    readItineraries(AsyncStorage, key).then((items) => {
      if (!cancelled) setSnapshot({ key, items, loaded: true, error: null });
    }).catch((error: unknown) => {
      if (!cancelled) setSnapshot({
        key, items: [], loaded: true,
        error: error instanceof Error ? error.message : "Couldn't load your saved itineraries.",
      });
    });
    return () => { cancelled = true; };
  }, [key, revision]);

  const ready = snapshot.key === key && snapshot.loaded && !!key;

  async function commit(change: (items: DateItinerary[]) => DateItinerary[]): Promise<DateItinerary[]> {
    if (!ready || !key) throw new Error("Please wait for your itineraries to load.");
    if (snapshot.error) throw new Error(snapshot.error);
    if (busyRef.current) throw new Error("A save is already in progress. Please wait.");
    busyRef.current = true;
    setBusyKey(key);
    try {
      const items = await changeItineraries(AsyncStorage, key, change, () => mounted.current && activeKey.current === key);
      if (!mounted.current || activeKey.current !== key) throw new Error("Your account changed. Reopen Calendar to continue.");
      setSnapshot({ key, items, loaded: true, error: null });
      return items;
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : "Couldn't save this itinerary. Please try again.");
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusyKey(null);
    }
  }

  async function saveItinerary(input: DateItineraryInput, id?: string): Promise<DateItinerary> {
    const normalized = normalizeItinerary(input);
    const target = id ?? itineraryId();
    const now = new Date().toISOString();
    const items = await commit((previous) => {
      const existing = id ? previous.find((item) => item.id === id) : undefined;
      if (id && !existing) throw new Error("This itinerary no longer exists. Reopen Calendar to continue.");
      const item: DateItinerary = {
        ...normalized, id: target, completed: existing?.completed ?? false,
        createdAt: existing?.createdAt ?? now, updatedAt: now,
      };
      return existing ? previous.map((old) => old.id === target ? item : old) : [...previous, item];
    });
    return items.find((item) => item.id === target)!;
  }

  async function deleteItinerary(id: string): Promise<void> {
    await commit((items) => items.filter((item) => item.id !== id));
  }

  async function setItineraryCompleted(id: string, completed: boolean): Promise<void> {
    await commit((items) => {
      if (!items.some((item) => item.id === id)) throw new Error("This itinerary no longer exists.");
      return items.map((item) => item.id === id ? { ...item, completed, updatedAt: new Date().toISOString() } : item);
    });
  }

  return {
    itineraries: snapshot.key === key && key ? snapshot.items : [],
    loading: !ready,
    saving: !!key && busyKey === key,
    error: snapshot.key === key ? snapshot.error : null,
    reload: () => { if (!busyRef.current) setRevision((value) => value + 1); },
    saveItinerary, deleteItinerary, setItineraryCompleted,
  };
}