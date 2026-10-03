import assert from "node:assert/strict";
import { test } from "node:test";
import {
  type DateItinerary, type ItineraryStop, itineraryLink, itineraryTotal,
  normalizeItinerary, reorderItineraryStops, validateItinerary,
} from "./dateItinerary";
import { changeItineraries, itineraryStorageKey, readItineraries } from "./itineraryStorage";

const stop = (id = "dinner"): ItineraryStop => ({
  id, title: "Dinner", category: "Restaurant", location: "Test venue",
  startTime: "18:00", endTime: "19:30", estimatedCost: 80,
  bookingReference: "TEST-123", website: "https://example.com/",
  travelMethod: "Walking", travelMinutes: 12, notes: "Window table",
});
const plan = (id = "plan-1"): DateItinerary => ({
  id, title: "Saturday Date Night", date: "2026-10-12",
  startTime: "18:00", endTime: "23:00", notes: "An evening together",
  attendees: ["Alex", "Sam"], stops: [stop()],
  completed: false, createdAt: "2026-10-03T00:00:00.000Z", updatedAt: "2026-10-03T00:00:00.000Z",
});
function memoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: async (key: string) => data.get(key) ?? null,
    setItem: async (key: string, value: string) => { data.set(key, value); },
  };
}

test("valid plans and overnight itineraries retain all fields", () => {
  const input = plan();
  assert.equal(validateItinerary(input), null);
  assert.deepEqual(normalizeItinerary(input), input);
  assert.equal(validateItinerary({ ...input, endTime: "01:00", stops: [{ ...stop(), endTime: "00:30" }] }), null);
});

test("dates, times, blank titles, empty stops, costs and travel minutes are validated", () => {
  for (const patch of [
    { date: "2026-02-30" }, { title: " " }, { startTime: "6pm" }, { endTime: "24:00" },
    { endTime: "18:00" }, { stops: [] },
    ...[
      { title: "" }, { estimatedCost: -1 }, { estimatedCost: NaN }, { travelMinutes: -1 },
      { travelMinutes: 1.5 }, { startTime: "25:00" }, { website: "javascript:alert(1)" },
    ].map((patch) => ({ stops: [{ ...stop(), ...patch }] })),
  ]) assert.ok(validateItinerary({ ...plan(), ...patch }), JSON.stringify(patch));
});

test("totals use integer pennies and reordering retains complete stop metadata", () => {
  const first = { ...stop("a"), estimatedCost: 0.1 };
  const second = { ...stop("b"), estimatedCost: 0.2, imageUri: "data:image/png;base64,test" };
  assert.equal(itineraryTotal([first, second]), 0.3);
  assert.deepEqual(reorderItineraryStops([first, second], 0, 1), [second, first]);
  assert.deepEqual(reorderItineraryStops([first, second], 0, -1), [first, second]);
});

test("links only allow safe HTTP(S), optional fields can be cleared", () => {
  assert.equal(itineraryLink("example.com/booking"), "https://example.com/booking");
  assert.equal(itineraryLink(""), "");
  for (const unsafe of ["javascript:alert(1)", "file:///etc/passwd", "data:text/html,test", "hello world"]) {
    assert.throws(() => itineraryLink(unsafe));
  }
  const clean = normalizeItinerary({
    ...plan(), notes: " ", attendees: [" Alex ", "", "Alex"],
    stops: [{ ...stop(), website: "", notes: "", location: "", bookingReference: "", imageUri: undefined }],
  });
  assert.deepEqual(clean.attendees, ["Alex"]);
  assert.equal(clean.notes, "");
  assert.equal(clean.stops[0].website, "");
});

test("create, edit, reorder, complete, reopen and delete persist without affecting another account", async () => {
  const storage = memoryStorage();
  const key = itineraryStorageKey("account-a");
  const other = itineraryStorageKey("account-b");
  await changeItineraries(storage, key, () => [plan()]);
  await changeItineraries(storage, other, () => [plan("other")]);
  await changeItineraries(storage, key, (items) => items.map((item) => ({
    ...item, title: "Edited date", stops: [stop("drinks"), stop("dinner")],
  })));
  await changeItineraries(storage, key, (items) => items.map((item) => ({ ...item, completed: true })));
  assert.equal((await readItineraries(storage, key))[0].completed, true);
  assert.deepEqual((await readItineraries(storage, key))[0].stops.map((s) => s.id), ["drinks", "dinner"]);
  await changeItineraries(storage, key, () => []);
  assert.deepEqual(await readItineraries(storage, key), []);
  assert.equal((await readItineraries(storage, other))[0].id, "other");
});

test("concurrent saves serialize instead of overwriting each other", async () => {
  const storage = memoryStorage();
  const key = itineraryStorageKey("parallel");
  await Promise.all([
    changeItineraries(storage, key, (items) => [...items, plan("first")]),
    changeItineraries(storage, key, (items) => [...items, plan("second")]),
  ]);
  assert.equal((await readItineraries(storage, key)).length, 2);
});

test("corrupt storage and write failures are surfaced without erasing saved plans", async () => {
  const storage = memoryStorage();
  const key = itineraryStorageKey("broken");
  storage.data.set(key, "not json");
  await assert.rejects(changeItineraries(storage, key, () => [plan()]), /couldn't be read/);
  assert.equal(storage.data.get(key), "not json");
  storage.data.delete(key);
  await changeItineraries(storage, key, () => [plan()]);
  await assert.rejects(changeItineraries({
    ...storage, setItem: async () => { throw new Error("Storage full"); },
  }, key, () => []), /Storage full/);
  assert.equal((await readItineraries(storage, key)).length, 1);
  // A failed write must not poison later writes.
  await changeItineraries(storage, key, () => []);
  assert.deepEqual(await readItineraries(storage, key), []);
});

test("a changed session rejects queued writes before storage mutation", async () => {
  const storage = memoryStorage();
  const key = itineraryStorageKey("previous-account");
  await assert.rejects(changeItineraries(storage, key, () => [plan()], () => false), /account changed/);
  assert.equal(storage.data.size, 0);
});