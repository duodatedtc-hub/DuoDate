import { type DateItinerary, normalizeItinerary } from "./dateItinerary";

export interface ItineraryStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export const ITINERARY_STORAGE_PREFIX = "@duodate:dateItineraries:";

export function itineraryStorageKey(owner: string): string {
  if (!owner.trim()) throw new Error("Sign in before opening your itineraries.");
  return `${ITINERARY_STORAGE_PREFIX}${encodeURIComponent(owner)}`;
}

export async function readItineraries(storage: ItineraryStorage, key: string): Promise<DateItinerary[]> {
  const raw = await storage.getItem(key);
  if (raw === null) return [];
  try {
    const saved = JSON.parse(raw);
    if (saved.version !== 1 || !Array.isArray(saved.itineraries)) throw new Error("Invalid format");
    const ids = new Set<string>();
    return saved.itineraries.map((item: DateItinerary) => {
      if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id) ||
          typeof item.completed !== "boolean" || !Number.isFinite(Date.parse(item.createdAt)) ||
          !Number.isFinite(Date.parse(item.updatedAt))) throw new Error("Invalid itinerary");
      normalizeItinerary(item);
      ids.add(item.id);
      return item;
    });
  } catch {
    // Never replace unreadable saved data with an empty list.
    throw new Error("Your saved itineraries couldn't be read. Retry loading them before making changes.");
  }
}

const writes = new Map<string, Promise<unknown>>();

/** Read-modify-write is serialized per owner, including across mounted consumers. */
export async function changeItineraries(
  storage: ItineraryStorage,
  key: string,
  change: (previous: DateItinerary[]) => DateItinerary[],
  stillActive: () => boolean = () => true,
): Promise<DateItinerary[]> {
  const job = (writes.get(key) ?? Promise.resolve()).catch(() => {}).then(async () => {
    if (!stillActive()) throw new Error("Your account changed. Reopen Calendar to continue.");
    const previous = await readItineraries(storage, key);
    if (!stillActive()) throw new Error("Your account changed. Reopen Calendar to continue.");
    const next = change(previous);
    await storage.setItem(key, JSON.stringify({ version: 1, itineraries: next }));
    return next;
  });
  writes.set(key, job);
  try {
    return await job;
  } finally {
    if (writes.get(key) === job) writes.delete(key);
  }
}