import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { Image, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { formatCalendarTimeInput } from "@/utils/calendarDateTime";
import { STOP_CATEGORIES, TRAVEL_METHODS, validateItineraryStop, type ItineraryStop } from "@/utils/dateItinerary";
import { CATEGORY_ICONS, ErrorBanner, isOvernight, pickLocalImage } from "./itineraryShared";

export interface StopDraft extends Omit<ItineraryStop, "estimatedCost" | "travelMinutes"> {
  cost: string;
  travel: string;
}

export function stopToDraft(stop: ItineraryStop): StopDraft {
  const { estimatedCost, travelMinutes, ...rest } = stop;
  return { ...rest, cost: estimatedCost ? String(estimatedCost) : "", travel: travelMinutes !== undefined ? String(travelMinutes) : "" };
}

export function draftToStop(draft: StopDraft): ItineraryStop {
  const { cost, travel, ...rest } = draft;
  const cleanCost = cost.replace(/[£,\s]/g, "");
  const stop: ItineraryStop = { ...rest, estimatedCost: cleanCost ? Number(cleanCost) : 0 };
  if (travel.trim()) stop.travelMinutes = Number(travel.trim());
  else delete stop.travelMinutes;
  if (!stop.imageUri) delete stop.imageUri;
  return stop;
}

export default function StopEditor({
  initial, isNew, onDone, onCancel,
}: {
  initial: StopDraft;
  isNew: boolean;
  onDone: (draft: StopDraft) => void;
  onCancel: () => void;
}) {
  const [d, setD] = useState<StopDraft>(initial);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const set = <K extends keyof StopDraft>(key: K, value: StopDraft[K]) => {
    setError(null);
    setD((prev) => ({ ...prev, [key]: value }));
  };
  const muted = activeColors().mutedForeground;

  async function addImage() {
    setPicking(true);
    try {
      const uri = await pickLocalImage();
      if (uri) set("imageUri", uri);
    } catch {
      setError("Could not add that image. Try another one.");
    } finally {
      setPicking(false);
    }
  }

  function done() {
    const issue = validateItineraryStop(draftToStop(d));
    if (issue) { setError(issue); return; }
    onDone(d);
  }

  const clearBtn = (key: "location" | "cost" | "bookingReference" | "website" | "travel" | "notes", label: string) =>
    d[key] ? (
      <TouchableOpacity onPress={() => set(key, "")} style={styles.clear} accessibilityRole="button" accessibilityLabel={`Clear ${label}`}>
        <Feather name="x-circle" size={15} color={muted} />
      </TouchableOpacity>
    ) : null;

  return (
    <View>
      <TouchableOpacity onPress={onCancel} style={styles.back} accessibilityRole="button" accessibilityLabel="Back to itinerary without saving this stop">
        <Feather name="chevron-left" size={16} color={activeColors().primary} />
        <Text style={styles.backText}>Back to itinerary</Text>
      </TouchableOpacity>
      <Text style={styles.heading}>{isNew ? "New stop" : "Edit stop"}</Text>
      <Text style={styles.label}>Stop name</Text>
      <TextInput style={styles.input} value={d.title} onChangeText={(v) => set("title", v)} placeholder="Dinner at Dishoom" placeholderTextColor={muted} maxLength={80} accessibilityLabel="Stop name" />

      <Text style={styles.label}>Category</Text>
      <View style={styles.chips}>
        {STOP_CATEGORIES.map((cat) => {
          const on = d.category === cat;
          return (
            <TouchableOpacity key={cat} style={[styles.chip, on && styles.chipOn]} onPress={() => set("category", cat)} accessibilityRole="radio" accessibilityState={{ selected: on }}>
              <Feather name={CATEGORY_ICONS[cat]} size={12} color={on ? "#fff" : activeColors().text} />
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{cat}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>Location (optional)</Text>
      <View style={styles.inputWrap}>
        <TextInput style={[styles.input, styles.flex]} value={d.location} onChangeText={(v) => set("location", v)} placeholder="Venue or address" placeholderTextColor={muted} maxLength={120} accessibilityLabel="Stop location" />
        {clearBtn("location", "location")}
      </View>

      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={styles.label}>Start</Text>
          <TextInput style={styles.input} value={d.startTime} onChangeText={(v) => set("startTime", formatCalendarTimeInput(v))} placeholder="HH:mm" placeholderTextColor={muted} keyboardType="numeric" maxLength={5} accessibilityLabel="Stop start time, 24 hour" />
        </View>
        <View style={styles.flex}>
          <Text style={styles.label}>End{isOvernight(d.startTime, d.endTime) && d.endTime.length === 5 ? "  +1 day" : ""}</Text>
          <TextInput style={styles.input} value={d.endTime} onChangeText={(v) => set("endTime", formatCalendarTimeInput(v))} placeholder="HH:mm" placeholderTextColor={muted} keyboardType="numeric" maxLength={5} accessibilityLabel="Stop end time, 24 hour" />
        </View>
      </View>

      <Text style={styles.label}>Estimated cost (£, optional)</Text>
      <View style={styles.inputWrap}>
        <TextInput style={[styles.input, styles.flex]} value={d.cost} onChangeText={(v) => set("cost", v.replace(/[^0-9.]/g, ""))} placeholder="0.00" placeholderTextColor={muted} keyboardType="decimal-pad" maxLength={9} accessibilityLabel="Estimated cost in pounds" />
        {clearBtn("cost", "cost")}
      </View>

      <Text style={styles.label}>Booking reference (optional)</Text>
      <View style={styles.inputWrap}>
        <TextInput style={[styles.input, styles.flex]} value={d.bookingReference} onChangeText={(v) => set("bookingReference", v)} placeholder="e.g. TBL-48213" placeholderTextColor={muted} maxLength={80} accessibilityLabel="Booking reference" />
        {clearBtn("bookingReference", "booking reference")}
      </View>

      <Text style={styles.label}>Website or booking link (optional)</Text>
      <View style={styles.inputWrap}>
        <TextInput style={[styles.input, styles.flex]} value={d.website} onChangeText={(v) => set("website", v)} placeholder="https://" placeholderTextColor={muted} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={300} accessibilityLabel="Website or booking link" />
        {clearBtn("website", "link")}
      </View>

      <Text style={styles.label}>Travel to next stop (optional)</Text>
      <View style={styles.chips}>
        {TRAVEL_METHODS.map((m) => {
          const on = d.travelMethod === m;
          return (
            <TouchableOpacity key={m} style={[styles.chip, on && styles.chipOn]} onPress={() => set("travelMethod", on ? "" : m)} accessibilityRole="radio" accessibilityState={{ selected: on }}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{m}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={[styles.inputWrap, { marginTop: 8 }]}>
        <TextInput style={[styles.input, styles.flex]} value={d.travel} onChangeText={(v) => set("travel", v.replace(/[^0-9]/g, ""))} placeholder="Travel time in minutes" placeholderTextColor={muted} keyboardType="number-pad" maxLength={4} accessibilityLabel="Travel time in minutes" />
        {clearBtn("travel", "travel time")}
      </View>

      <Text style={styles.label}>Notes (optional)</Text>
      <TextInput style={[styles.input, styles.multi]} value={d.notes} onChangeText={(v) => set("notes", v)} placeholder="Ask for the window table..." placeholderTextColor={muted} multiline textAlignVertical="top" maxLength={500} accessibilityLabel="Stop notes" />

      <Text style={styles.label}>Image (optional)</Text>
      {d.imageUri ? (
        <View>
          <Image source={{ uri: d.imageUri }} style={styles.image} accessibilityLabel="Selected stop image" />
          <View style={styles.row}>
            <TouchableOpacity style={styles.ghost} onPress={addImage} disabled={picking} accessibilityRole="button" accessibilityLabel="Replace stop image">
              <Feather name="refresh-cw" size={14} color={activeColors().primary} />
              <Text style={styles.ghostText}>Replace</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.ghost} onPress={() => set("imageUri", undefined)} accessibilityRole="button" accessibilityLabel="Remove stop image">
              <Feather name="trash-2" size={14} color={activeColors().destructive} />
              <Text style={[styles.ghostText, { color: activeColors().destructive }]}>Remove</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity style={styles.imagePick} onPress={addImage} disabled={picking} accessibilityRole="button" accessibilityLabel="Add stop image from library">
          <Feather name="image" size={18} color={muted} />
          <Text style={styles.ghostText}>{picking ? "Opening library..." : "Add a photo"}</Text>
        </TouchableOpacity>
      )}

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
      <TouchableOpacity style={styles.primary} onPress={done} disabled={picking} accessibilityRole="button" accessibilityLabel={isNew ? "Add this stop" : "Update this stop"}>
        <Text style={styles.primaryText}>{isNew ? "Add stop" : "Update stop"}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  back: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 8 },
  backText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  heading: { fontSize: 17, fontFamily: "Inter_700Bold", color: c.text, marginBottom: 6 },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 12, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 9, fontSize: 14.5, fontFamily: "Inter_400Regular", color: c.text, backgroundColor: c.card,
  },
  inputWrap: { flexDirection: "row", alignItems: "center" },
  clear: { position: "absolute", right: 10, padding: 4 },
  multi: { minHeight: 80 },
  flex: { flex: 1 },
  row: { flexDirection: "row", gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: c.border },
  chipOn: { backgroundColor: activeColors().primary, borderColor: activeColors().primary },
  chipText: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: c.text },
  chipTextOn: { color: "#fff" },
  image: { width: "100%", height: 160, borderRadius: 12, backgroundColor: c.muted, marginBottom: 8 },
  imagePick: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 18, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: c.border },
  ghost: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: c.border },
  ghostText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  primary: { marginTop: 24, backgroundColor: activeColors().primary, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  primaryText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
}));
