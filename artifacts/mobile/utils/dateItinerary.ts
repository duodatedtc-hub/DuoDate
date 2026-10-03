import { isValidCalendarTime, isValidIsoCalendarDate } from "./calendarDateTime";

export const STOP_CATEGORIES = ["Restaurant", "Activity", "Drinks", "Cinema", "Hotel", "Travel", "Event", "Other"] as const;
export type StopCategory = typeof STOP_CATEGORIES[number];
export const TRAVEL_METHODS = ["Walking", "Car", "Taxi", "Public transport", "Cycling", "Other"] as const;

export interface ItineraryStop {
  id: string;
  title: string;
  category: StopCategory;
  location: string;
  startTime: string;
  endTime: string;
  estimatedCost: number;
  bookingReference: string;
  website: string;
  travelMethod: string;
  travelMinutes?: number;
  notes: string;
  imageUri?: string;
}

export interface DateItineraryInput {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  notes: string;
  attendees: string[];
  stops: ItineraryStop[];
}

export interface DateItinerary extends DateItineraryInput {
  id: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export function itineraryId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function itineraryTotal(stops: readonly ItineraryStop[]): number {
  return stops.reduce((total, stop) => total + Math.round(stop.estimatedCost * 100), 0) / 100;
}

export function itineraryLink(value: string): string {
  const text = value.trim();
  if (!text) return "";
  const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".") || /\s/.test(text) || (/^[a-z][a-z\d+.-]*:/i.test(text) && !/^https?:\/\//i.test(text))) {
    throw new Error("Enter a valid website or booking link using https://.");
  }
  return url.toString();
}

export function validateItineraryStop(stop: ItineraryStop): string | null {
  if (!stop.title.trim()) return "Enter a name for this stop.";
  if (!STOP_CATEGORIES.includes(stop.category)) return "Choose a category for this stop.";
  if (!isValidCalendarTime(stop.startTime) || !isValidCalendarTime(stop.endTime)) return "Enter stop start and end times in 24-hour HH:mm format.";
  if (stop.startTime === stop.endTime) return "The stop's end time must differ from its start time.";
  if (!Number.isFinite(stop.estimatedCost) || stop.estimatedCost < 0) return "Enter a valid estimated cost of £0 or more.";
  if (stop.travelMinutes !== undefined && (!Number.isSafeInteger(stop.travelMinutes) || stop.travelMinutes < 0)) return "Travel time must be a whole number of minutes, 0 or more.";
  try { itineraryLink(stop.website); } catch { return "Enter a valid website or booking link using https://."; }
  return null;
}

export function validateItinerary(input: DateItineraryInput): string | null {
  if (!input.title.trim()) return "Enter an itinerary title.";
  if (!isValidIsoCalendarDate(input.date)) return "Enter a real date in DD/MM/YYYY format.";
  if (!isValidCalendarTime(input.startTime) || !isValidCalendarTime(input.endTime)) return "Enter start and end times in 24-hour HH:mm format.";
  if (input.startTime === input.endTime) return "The end time must differ from the start time.";
  if (input.stops.length === 0) return "Add at least one stop to your date.";
  if (new Set(input.stops.map((stop) => stop.id)).size !== input.stops.length) return "Each stop must have a unique identifier.";
  for (const [index, stop] of input.stops.entries()) {
    const issue = validateItineraryStop(stop);
    if (issue) return `Stop ${index + 1}: ${issue}`;
  }
  return null;
}

export function normalizeItinerary(input: DateItineraryInput): DateItineraryInput {
  const issue = validateItinerary(input);
  if (issue) throw new Error(issue);
  return {
    ...input,
    title: input.title.trim(),
    notes: input.notes.trim(),
    attendees: [...new Set(input.attendees.map((name) => name.trim()).filter(Boolean))],
    stops: input.stops.map((stop) => ({
      ...stop,
      title: stop.title.trim(),
      location: stop.location.trim(),
      estimatedCost: Math.round(stop.estimatedCost * 100) / 100,
      bookingReference: stop.bookingReference.trim(),
      website: itineraryLink(stop.website),
      notes: stop.notes.trim(),
    })),
  };
}

export function reorderItineraryStops(stops: readonly ItineraryStop[], from: number, to: number): ItineraryStop[] {
  const next = [...stops];
  if (from < 0 || to < 0 || from >= next.length || to >= next.length) return next;
  const [stop] = next.splice(from, 1);
  next.splice(to, 0, stop);
  return next;
}