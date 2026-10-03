import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatUkLongDate } from "@/utils/calendarDateTime";
import { itineraryTotal, type DateItinerary } from "@/utils/dateItinerary";
import ItineraryTimeline, { ItinerarySummary } from "./ItineraryTimeline";
import { ConfirmOverlay, DeviceNote, ErrorBanner, formatMoney, timeRange } from "./itineraryShared";

/** Compact calendar card for a saved itinerary. */
export function ItineraryCard({ itinerary, showDate, onPress }: { itinerary: DateItinerary; showDate: boolean; onPress: () => void }) {
  const total = itineraryTotal(itinerary.stops);
  return (
    <TouchableOpacity style={[cardStyles.card, itinerary.completed && cardStyles.done]} onPress={onPress} accessibilityRole="button" accessibilityLabel={`View itinerary ${itinerary.title}`}>
      <View style={cardStyles.heart}>
        <Feather name={itinerary.completed ? "check" : "heart"} size={16} color="#fff" />
      </View>
      <View style={cardStyles.body}>
        <View style={cardStyles.badgeRow}>
          <Text style={cardStyles.badge}>Date plan</Text>
          {itinerary.completed ? <Text style={cardStyles.doneBadge}>Completed</Text> : null}
        </View>
        <Text style={cardStyles.title} numberOfLines={1}>{itinerary.title}</Text>
        <Text style={cardStyles.meta}>
          {showDate ? `${formatUkLongDate(itinerary.date)} · ` : ""}{timeRange(itinerary.startTime, itinerary.endTime)}
        </Text>
        <Text style={cardStyles.meta}>
          {itinerary.stops.length} {itinerary.stops.length === 1 ? "stop" : "stops"} · {formatMoney(total)} estimated
        </Text>
        <View style={cardStyles.cta}>
          <Text style={cardStyles.ctaText}>View itinerary</Text>
          <Feather name="arrow-right" size={13} color={activeColors().primary} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function ItineraryViewer({
  itinerary, saving, onClose, onEdit, onDelete, onToggleCompleted,
}: {
  itinerary: DateItinerary | null;
  saving: boolean;
  onClose: () => void;
  onEdit: (itinerary: DateItinerary) => void;
  onDelete: (id: string) => Promise<void>;
  onToggleCompleted: (id: string, completed: boolean) => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "delete" | "complete">(null);

  async function toggle() {
    if (!itinerary) return;
    setBusy("complete");
    setError(null);
    try {
      await onToggleCompleted(itinerary.id, !itinerary.completed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't update this plan. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!itinerary) return;
    setConfirmDelete(false);
    setBusy("delete");
    setError(null);
    try {
      await onDelete(itinerary.id);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't delete this plan. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const disabled = !!busy || saving;

  return (
    <Modal visible={!!itinerary} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.kicker}>Date plan</Text>
            <TouchableOpacity onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Close itinerary">
              <Feather name="x" size={20} color={activeColors().text} />
            </TouchableOpacity>
          </View>
          {itinerary ? (
            <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
              <Text style={styles.title}>{itinerary.title}</Text>
              <View style={styles.metaRow}>
                <Feather name="calendar" size={13} color={activeColors().mutedForeground} />
                <Text style={styles.meta}>{formatUkLongDate(itinerary.date)}</Text>
              </View>
              <View style={styles.metaRow}>
                <Feather name="clock" size={13} color={activeColors().mutedForeground} />
                <Text style={styles.meta}>{timeRange(itinerary.startTime, itinerary.endTime)}</Text>
              </View>
              {itinerary.attendees.length ? (
                <View style={styles.metaRow}>
                  <Feather name="users" size={13} color={activeColors().mutedForeground} />
                  <Text style={styles.meta}>{itinerary.attendees.join(", ")}</Text>
                </View>
              ) : null}
              {itinerary.completed ? (
                <View style={styles.doneRow}>
                  <Feather name="check-circle" size={14} color={activeColors().primary} />
                  <Text style={styles.doneText}>Completed</Text>
                </View>
              ) : null}
              {itinerary.notes ? <Text style={styles.notes}>{itinerary.notes}</Text> : null}

              <Text style={styles.section}>Timeline</Text>
              <ItineraryTimeline stops={itinerary.stops} />
              <ItinerarySummary stops={itinerary.stops} startTime={itinerary.startTime} endTime={itinerary.endTime} />

              <View style={styles.actions}>
                <TouchableOpacity style={styles.primary} disabled={disabled} onPress={() => onEdit(itinerary)} accessibilityRole="button" accessibilityLabel="Edit itinerary">
                  <Feather name="edit-2" size={15} color="#fff" />
                  <Text style={styles.primaryText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondary} disabled={disabled} onPress={toggle} accessibilityRole="button" accessibilityLabel={itinerary.completed ? "Mark itinerary as not completed" : "Mark itinerary as completed"}>
                  <Feather name={itinerary.completed ? "rotate-ccw" : "check-circle"} size={15} color={activeColors().primary} />
                  <Text style={styles.secondaryText}>
                    {busy === "complete" ? "Updating..." : itinerary.completed ? "Undo complete" : "Mark complete"}
                  </Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.delete} disabled={disabled} onPress={() => setConfirmDelete(true)} accessibilityRole="button" accessibilityLabel="Delete itinerary">
                <Feather name="trash-2" size={14} color={activeColors().destructive} />
                <Text style={styles.deleteText}>{busy === "delete" ? "Deleting..." : "Delete date plan"}</Text>
              </TouchableOpacity>
              <DeviceNote />
            </ScrollView>
          ) : null}
          <ConfirmOverlay
            visible={confirmDelete}
            icon="trash-2"
            title="Delete date plan?"
            message={`Remove “${itinerary?.title ?? "this plan"}” and all its stops? This can't be undone.`}
            confirmText="Delete"
            destructive
            onCancel={() => setConfirmDelete(false)}
            onConfirm={remove}
          />
        </View>
      </View>
    </Modal>
  );
}

const cardStyles = themed((c) => StyleSheet.create({
  card: { flexDirection: "row", gap: 12, marginHorizontal: 16, marginBottom: 12, padding: 16, borderRadius: 16, borderWidth: 1.5, borderColor: activeColors().primary, backgroundColor: c.card },
  done: { opacity: 0.75, borderColor: c.border },
  heart: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: activeColors().primary },
  body: { flex: 1 },
  badgeRow: { flexDirection: "row", gap: 6, marginBottom: 4 },
  badge: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: activeColors().primary, textTransform: "uppercase", letterSpacing: 0.5 },
  doneBadge: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: c.mutedForeground, textTransform: "uppercase", letterSpacing: 0.5 },
  title: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text, marginBottom: 4 },
  meta: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginBottom: 2 },
  cta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  ctaText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
}));

const styles = themed((c) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  sheet: { backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10, height: "94%", borderWidth: 1, borderColor: c.border, overflow: "hidden" },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: c.border, marginBottom: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  kicker: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: activeColors().primary, textTransform: "uppercase", letterSpacing: 0.8 },
  close: { padding: 4 },
  flex: { flex: 1 },
  content: { paddingBottom: 48 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", color: c.text, marginBottom: 10 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 5 },
  meta: { flexShrink: 1, fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  doneRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  doneText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  notes: { marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: c.muted, fontSize: 13.5, lineHeight: 19, fontFamily: "Inter_400Regular", color: c.text },
  section: { fontSize: 15, fontFamily: "Inter_700Bold", color: c.text, marginTop: 22, marginBottom: 12 },
  actions: { flexDirection: "row", gap: 10, marginTop: 20 },
  primary: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", paddingVertical: 13, borderRadius: 12, backgroundColor: activeColors().primary },
  primaryText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },
  secondary: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", paddingVertical: 13, borderRadius: 12, borderWidth: 1, borderColor: activeColors().primary },
  secondaryText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  delete: { flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", paddingVertical: 12, marginTop: 10 },
  deleteText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: activeColors().destructive },
}));
