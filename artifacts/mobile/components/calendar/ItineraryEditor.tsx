import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React, { useMemo, useRef, useState } from "react";
import { Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { formatCalendarTimeInput, formatUkDateInput, isoDateToUk, ukDateToIso } from "@/utils/calendarDateTime";
import {
  itineraryId, normalizeItinerary, reorderItineraryStops, validateItinerary,
  type DateItinerary, type DateItineraryInput,
} from "@/utils/dateItinerary";
import StopEditor, { draftToStop, stopToDraft, type StopDraft } from "./StopEditor";
import ItineraryTimeline, { ItinerarySummary } from "./ItineraryTimeline";
import { CATEGORY_ICONS, ConfirmOverlay, DeviceNote, ErrorBanner, formatMoney, isOvernight } from "./itineraryShared";

interface Draft {
  title: string;
  date: string; // DD/MM/YYYY
  startTime: string;
  endTime: string;
  notes: string;
  attendees: string;
  stops: StopDraft[];
}

function toDraft(source: DateItinerary | null, isoDate: string): Draft {
  if (!source) return { title: "", date: isoDateToUk(isoDate), startTime: "", endTime: "", notes: "", attendees: "", stops: [] };
  return {
    title: source.title,
    date: isoDateToUk(source.date),
    startTime: source.startTime,
    endTime: source.endTime,
    notes: source.notes,
    attendees: source.attendees.join(", "),
    stops: source.stops.map(stopToDraft),
  };
}

function toInput(d: Draft): DateItineraryInput {
  return {
    title: d.title,
    date: ukDateToIso(d.date) ?? "",
    startTime: d.startTime,
    endTime: d.endTime,
    notes: d.notes,
    attendees: d.attendees.split(",").map((s) => s.trim()).filter(Boolean),
    stops: d.stops.map(draftToStop),
  };
}

function blankStop(previous?: StopDraft): StopDraft {
  return {
    id: itineraryId(), title: "", category: "Restaurant", location: "",
    startTime: previous?.endTime ?? "", endTime: "", cost: "", bookingReference: "",
    website: "", travelMethod: "", travel: "", notes: "",
  };
}

export default function ItineraryEditor({
  visible, initial, defaultDate, saving, onSave, onClose,
}: {
  visible: boolean;
  initial: DateItinerary | null;
  defaultDate: string;
  saving: boolean;
  onSave: (input: DateItineraryInput, id?: string) => Promise<DateItinerary>;
  onClose: (saved?: DateItinerary) => void;
}) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial, defaultDate));
  const snapshot = useRef(JSON.stringify(toDraft(initial, defaultDate)));
  const [stopIndex, setStopIndex] = useState<number | null>(null); // -1 = new stop
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | { kind: "discard" | "discardStop" } | { kind: "deleteStop"; index: number }>(null);
  const [busy, setBusy] = useState(false);
  const muted = activeColors().mutedForeground;

  const preview = useMemo(() => draft.stops.map(draftToStop), [draft.stops]);
  const dirty = JSON.stringify(draft) !== snapshot.current;
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setError(null);
    setDraft((p) => ({ ...p, [key]: value }));
  };

  function requestClose() {
    if (busy || saving) return;
    if (stopIndex !== null) { setConfirm({ kind: "discardStop" }); return; }
    if (dirty) setConfirm({ kind: "discard" });
    else onClose();
  }

  function move(index: number, delta: number) {
    const ordered = reorderItineraryStops(preview, index, index + delta).map((s) => s.id);
    setDraft((p) => ({ ...p, stops: ordered.map((id) => p.stops.find((s) => s.id === id)!) }));
  }

  async function save() {
    const input = toInput(draft);
    if (!ukDateToIso(draft.date)) { setError("Enter a real date in DD/MM/YYYY format, for example 31/12/2026."); return; }
    const issue = validateItinerary(input);
    if (issue) { setError(issue); return; }
    setError(null);
    setBusy(true);
    try {
      const saved = await onSave(normalizeItinerary(input), initial?.id);
      snapshot.current = JSON.stringify(draft);
      onClose(saved);
    } catch (e) {
      setError(e instanceof Error ? `Couldn't save: ${e.message}` : "Couldn't save your itinerary. Your changes are still here — try again.");
    } finally {
      setBusy(false);
    }
  }

  const isSaving = busy || saving;
  const editingStop = useMemo(
    () => stopIndex === null ? null : stopIndex === -1 ? blankStop(draft.stops[draft.stops.length - 1]) : draft.stops[stopIndex],
    [stopIndex, draft.stops],
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={requestClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{initial ? "Edit date plan" : "Plan a date"}</Text>
            <TouchableOpacity onPress={requestClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Close itinerary editor">
              <Feather name="x" size={20} color={activeColors().text} />
            </TouchableOpacity>
          </View>

          <KeyboardAwareScrollViewCompat style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {editingStop ? (
              <StopEditor
                key={editingStop.id}
                initial={editingStop}
                isNew={stopIndex === -1}
                onCancel={() => setConfirm({ kind: "discardStop" })}
                onDone={(stop) => {
                  setDraft((p) => ({
                    ...p,
                    stops: stopIndex === -1 ? [...p.stops, stop] : p.stops.map((s, i) => (i === stopIndex ? stop : s)),
                  }));
                  setStopIndex(null);
                }}
              />
            ) : (
              <>
                <Text style={styles.label}>Title</Text>
                <TextInput style={styles.input} value={draft.title} onChangeText={(v) => set("title", v)} placeholder="Saturday date night" placeholderTextColor={muted} maxLength={80} accessibilityLabel="Itinerary title" />

                <Text style={styles.label}>Date</Text>
                <TextInput style={styles.input} value={draft.date} onChangeText={(v) => set("date", formatUkDateInput(v))} placeholder="DD/MM/YYYY" placeholderTextColor={muted} keyboardType="numeric" maxLength={10} accessibilityLabel="Itinerary date in day month year format" />

                <View style={styles.row}>
                  <View style={styles.flex}>
                    <Text style={styles.label}>Start</Text>
                    <TextInput style={styles.input} value={draft.startTime} onChangeText={(v) => set("startTime", formatCalendarTimeInput(v))} placeholder="HH:mm" placeholderTextColor={muted} keyboardType="numeric" maxLength={5} accessibilityLabel="Date start time, 24 hour" />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.label}>End{isOvernight(draft.startTime, draft.endTime) && draft.endTime.length === 5 ? "  +1 day" : ""}</Text>
                    <TextInput style={styles.input} value={draft.endTime} onChangeText={(v) => set("endTime", formatCalendarTimeInput(v))} placeholder="HH:mm" placeholderTextColor={muted} keyboardType="numeric" maxLength={5} accessibilityLabel="Date end time, 24 hour" />
                  </View>
                </View>

                <Text style={styles.label}>Who's coming (optional)</Text>
                <TextInput style={styles.input} value={draft.attendees} onChangeText={(v) => set("attendees", v)} placeholder="Names, separated by commas" placeholderTextColor={muted} maxLength={200} accessibilityLabel="Attendees, comma separated" />

                <Text style={styles.label}>Notes (optional)</Text>
                <TextInput style={[styles.input, styles.multi]} value={draft.notes} onChangeText={(v) => set("notes", v)} placeholder="Dress code, surprises, reminders..." placeholderTextColor={muted} multiline textAlignVertical="top" maxLength={800} accessibilityLabel="Itinerary notes" />

                <View style={styles.sectionHead}>
                  <Text style={styles.section}>Stops</Text>
                  <Text style={styles.sectionMeta}>{draft.stops.length} added</Text>
                </View>

                {draft.stops.map((stop, i) => (
                  <View key={stop.id} style={styles.stopRow}>
                    <View style={styles.stopNum}><Text style={styles.stopNumText}>{i + 1}</Text></View>
                    <TouchableOpacity style={styles.flex} onPress={() => setStopIndex(i)} accessibilityRole="button" accessibilityLabel={`Edit stop ${i + 1}, ${stop.title}`}>
                      <View style={styles.stopTitleRow}>
                        <Feather name={CATEGORY_ICONS[stop.category]} size={12} color={activeColors().primary} />
                        <Text style={styles.stopTitle} numberOfLines={1}>{stop.title}</Text>
                      </View>
                      <Text style={styles.stopMeta}>
                        {stop.startTime}–{stop.endTime}{isOvernight(stop.startTime, stop.endTime) ? " +1" : ""}
                        {preview[i]?.estimatedCost ? ` · ${formatMoney(preview[i].estimatedCost)}` : ""}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconBtn} disabled={i === 0} onPress={() => move(i, -1)} accessibilityRole="button" accessibilityLabel={`Move stop ${i + 1} up`} accessibilityState={{ disabled: i === 0 }}>
                      <Feather name="arrow-up" size={14} color={i === 0 ? activeColors().border : activeColors().text} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconBtn} disabled={i === draft.stops.length - 1} onPress={() => move(i, 1)} accessibilityRole="button" accessibilityLabel={`Move stop ${i + 1} down`} accessibilityState={{ disabled: i === draft.stops.length - 1 }}>
                      <Feather name="arrow-down" size={14} color={i === draft.stops.length - 1 ? activeColors().border : activeColors().text} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconBtn} onPress={() => setConfirm({ kind: "deleteStop", index: i })} accessibilityRole="button" accessibilityLabel={`Delete stop ${i + 1}`}>
                      <Feather name="trash-2" size={14} color={activeColors().destructive} />
                    </TouchableOpacity>
                  </View>
                ))}

                <TouchableOpacity style={styles.addStop} onPress={() => setStopIndex(-1)} accessibilityRole="button" accessibilityLabel="Add a stop">
                  <Feather name="plus" size={16} color={activeColors().primary} />
                  <Text style={styles.addStopText}>Add a stop</Text>
                </TouchableOpacity>

                {draft.stops.length > 0 ? (
                  <>
                    <Text style={[styles.section, { marginTop: 20, marginBottom: 12 }]}>Preview</Text>
                    <ItineraryTimeline stops={preview} />
                    <ItinerarySummary stops={preview} startTime={draft.startTime} endTime={draft.endTime} />
                  </>
                ) : null}

                {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
                <TouchableOpacity style={[styles.save, isSaving && styles.saveDisabled]} onPress={save} disabled={isSaving} accessibilityRole="button" accessibilityLabel="Save itinerary" accessibilityState={{ busy: isSaving }}>
                  <Text style={styles.saveText}>{isSaving ? "Saving..." : "Save itinerary"}</Text>
                </TouchableOpacity>
                <DeviceNote />
              </>
            )}
          </KeyboardAwareScrollViewCompat>

          <ConfirmOverlay
            visible={confirm?.kind === "discard"}
            icon="alert-triangle"
            title="Discard changes?"
            message="You have unsaved changes to this date plan. Closing now will lose them."
            confirmText="Discard"
            destructive
            onCancel={() => setConfirm(null)}
            onConfirm={() => { setConfirm(null); onClose(); }}
          />
          <ConfirmOverlay
            visible={confirm?.kind === "discardStop"}
            icon="alert-triangle"
            title="Discard stop changes?"
            message="Changes to this stop haven't been added to your itinerary. Go back without keeping them?"
            confirmText="Discard"
            destructive
            onCancel={() => setConfirm(null)}
            onConfirm={() => { setConfirm(null); setStopIndex(null); }}
          />
          <ConfirmOverlay
            visible={confirm?.kind === "deleteStop"}
            icon="trash-2"
            title="Remove stop?"
            message={confirm?.kind === "deleteStop" ? `Remove “${draft.stops[confirm.index]?.title ?? "this stop"}” from the plan?` : ""}
            confirmText="Remove"
            destructive
            onCancel={() => setConfirm(null)}
            onConfirm={() => {
              if (confirm?.kind === "deleteStop") {
                const index = confirm.index;
                setDraft((p) => ({ ...p, stops: p.stops.filter((_, i) => i !== index) }));
              }
              setConfirm(null);
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = themed((c) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  sheet: { backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10, height: "94%", borderWidth: 1, borderColor: c.border, overflow: "hidden" },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: c.border, marginBottom: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  title: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text },
  close: { padding: 4 },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: 48 },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 12, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 9, fontSize: 14.5, fontFamily: "Inter_400Regular", color: c.text, backgroundColor: c.card,
  },
  multi: { minHeight: 80 },
  row: { flexDirection: "row", gap: 10 },
  sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 22, marginBottom: 10 },
  section: { fontSize: 15, fontFamily: "Inter_700Bold", color: c.text },
  sectionMeta: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  stopRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, marginBottom: 8, borderRadius: 14, borderWidth: 1, borderColor: c.border },
  stopNum: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: activeColors().primary },
  stopNumText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },
  stopTitleRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  stopTitle: { flexShrink: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  stopMeta: { marginTop: 2, fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  iconBtn: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.border },
  addStop: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 13, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: activeColors().primary },
  addStopText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  save: { marginTop: 24, backgroundColor: activeColors().primary, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  saveDisabled: { opacity: 0.6 },
  saveText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
}));
