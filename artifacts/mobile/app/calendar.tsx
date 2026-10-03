import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PageHeader from "@/components/PageHeader";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useApp, type CalendarEvent } from "@/context/AppContext";
import {
  formatCalendarTimeInput,
  formatUkDateInput,
  formatUkLongDate,
  isValidCalendarTime,
  isoDateToUk,
  ukDateToIso,
} from "@/utils/calendarDateTime";
import { notify } from "@/utils/dialog";
import { useDateItineraries } from "@/hooks/useDateItineraries";
import type { DateItinerary } from "@/utils/dateItinerary";
import ItineraryEditor from "@/components/calendar/ItineraryEditor";
import ItineraryViewer, { ItineraryCard } from "@/components/calendar/ItineraryViewer";
import { ErrorBanner } from "@/components/calendar/itineraryShared";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"
];

function formatDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const {
    calendarEvents,
    addCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
  } = useApp();

  const todayDate = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => formatDate(todayDate), [todayDate]);

  const [currentMonth, setCurrentMonth] = useState(() => new Date(todayDate.getFullYear(), todayDate.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => todayStr);
  const [scheduleMode, setScheduleMode] = useState<"day" | "upcoming">("day");

  const [isAdding, setIsAdding] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);

  const {
    itineraries, loading: itinerariesLoading, saving: itinerarySaving, error: itineraryError,
    reload: reloadItineraries, saveItinerary, deleteItinerary, setItineraryCompleted,
  } = useDateItineraries();
  const [planEditor, setPlanEditor] = useState<{ key: number; initial: DateItinerary | null } | null>(null);
  const [viewingPlanId, setViewingPlanId] = useState<string | null>(null);
  const viewingPlan = useMemo(() => itineraries.find((it) => it.id === viewingPlanId) ?? null, [itineraries, viewingPlanId]);
  const sortPlans = (a: DateItinerary, b: DateItinerary) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`);
  const selectedDatePlans = useMemo(() => itineraries.filter((it) => it.date === selectedDate).sort(sortPlans), [itineraries, selectedDate]);
  const upcomingPlans = useMemo(() => itineraries.filter((it) => it.date >= todayStr).sort(sortPlans), [itineraries, todayStr]);

  function openPlanEditor(initial: DateItinerary | null) {
    setViewingPlanId(null);
    setPlanEditor({ key: Date.now(), initial });
  }

  function closePlanEditor(saved?: DateItinerary) {
    setPlanEditor(null);
    if (saved) {
      const [y, m] = saved.date.split("-").map(Number);
      setCurrentMonth(new Date(y, m - 1, 1));
      setSelectedDate(saved.date);
      setScheduleMode("day");
      setViewingPlanId(saved.id);
    }
  }

  const [formTitle, setFormTitle] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formTime, setFormTime] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formNotes, setFormNotes] = useState("");

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();

  const days = useMemo(() => {
    const arr = [];
    for (let i = 0; i < firstDay; i++) {
      arr.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      arr.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i));
    }
    return arr;
  }, [currentMonth, daysInMonth, firstDay]);

  const selectedDateEvents = useMemo(() => {
    return calendarEvents
      .filter(e => e.date === selectedDate)
      .sort((a, b) => {
        if (a.time && b.time) return a.time.localeCompare(b.time);
        if (a.time) return -1;
        if (b.time) return 1;
        return a.title.localeCompare(b.title);
      });
  }, [calendarEvents, selectedDate]);

  const upcomingEvents = useMemo(
    () =>
      calendarEvents
        .filter((event) => event.date >= todayStr)
        .sort((a, b) => `${a.date}T${a.time ?? "23:59"}`.localeCompare(`${b.date}T${b.time ?? "23:59"}`)),
    [calendarEvents, todayStr],
  );

  function moveMonth(delta: number) {
    const next = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + delta, 1);
    setCurrentMonth(next);
    setSelectedDate(formatDate(next));
    setScheduleMode("day");
  }

  function openAdd() {
    setEditingEvent(null);
    setFormTitle("");
    setFormDate(isoDateToUk(selectedDate));
    setFormTime("");
    setFormLocation("");
    setFormNotes("");
    setIsAdding(true);
  }

  function openEdit(event: CalendarEvent) {
    setEditingEvent(event);
    setFormTitle(event.title);
    setFormDate(isoDateToUk(event.date));
    setFormTime(event.time || "");
    setFormLocation(event.location || "");
    setFormNotes(event.notes || "");
    setIsAdding(false);
  }

  function closeModal() {
    setIsAdding(false);
    setEditingEvent(null);
  }

  function saveEvent() {
    const canonicalDate = ukDateToIso(formDate);
    const trimmedTime = formTime.trim();

    if (!formTitle.trim()) {
      notify("Invalid input", "Please enter a title.");
      return;
    }
    if (!canonicalDate) {
      notify("Check the date", "Enter a real date in DD/MM/YYYY format, for example 31/12/2026.");
      return;
    }
    if (trimmedTime && !isValidCalendarTime(trimmedTime)) {
      notify("Check the time", "Enter a 24-hour time in HH:mm format, from 00:00 to 23:59.");
      return;
    }

    if (editingEvent) {
      updateCalendarEvent(editingEvent.id, {
        title: formTitle.trim(),
        date: canonicalDate,
        time: trimmedTime || undefined,
        location: formLocation.trim() || undefined,
        notes: formNotes.trim() || undefined,
      });
    } else {
      addCalendarEvent({
        title: formTitle.trim(),
        date: canonicalDate,
        time: trimmedTime || undefined,
        location: formLocation.trim() || undefined,
        notes: formNotes.trim() || undefined,
      });
    }
    closeModal();
  }

  function confirmDelete(id: string) {
    setDeleteTarget(calendarEvents.find((event) => event.id === id) ?? null);
  }

  function renderEventCard(event: CalendarEvent, showDate: boolean) {
    return (
      <View key={event.id} style={styles.eventCard}>
        <View style={styles.eventInfo}>
          <View style={styles.sourceBadge}>
            <Feather name="lock" size={10} color={activeColors().primary} />
            <Text style={styles.sourceBadgeText}>DuoDate activity</Text>
          </View>
          <Text style={styles.eventTitle}>{event.title}</Text>
          <View style={[styles.eventMetaRow, event.notes ? { marginBottom: 8 } : undefined]}>
            {showDate ? (
              <View style={styles.eventMetaItem}>
                <Feather name="calendar" size={12} color={activeColors().mutedForeground} />
                 <Text style={styles.eventMetaText}>{formatUkLongDate(event.date)}</Text>
              </View>
            ) : null}
            {event.time ? (
              <View style={styles.eventMetaItem}>
                <Feather name="clock" size={12} color={activeColors().mutedForeground} />
                <Text style={styles.eventMetaText}>{event.time}</Text>
              </View>
            ) : null}
            {event.location ? (
              <View style={styles.eventMetaItem}>
                <Feather name="map-pin" size={12} color={activeColors().mutedForeground} />
                <Text style={styles.eventMetaText}>{event.location}</Text>
              </View>
            ) : null}
          </View>
          {event.notes ? <Text style={styles.eventNotes}>{event.notes}</Text> : null}
        </View>
        <View style={styles.eventActions}>
          <TouchableOpacity
            style={styles.eventActionBtn}
            onPress={() => openEdit(event)}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${event.title}`}
          >
            <Feather name="edit-2" size={14} color={activeColors().primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.eventActionBtn}
            onPress={() => confirmDelete(event.id)}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${event.title}`}
          >
            <Feather name="trash-2" size={14} color={activeColors().destructive} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <PageHeader title="Calendar" subtitle="Plan your time together" />
      
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.calendarContainer}>
          <View style={styles.monthHeader}>
            <TouchableOpacity
              onPress={() => moveMonth(-1)}
              style={styles.monthNavBtn}
              accessibilityRole="button"
              accessibilityLabel="Previous month"
            >
              <Feather name="chevron-left" size={20} color={activeColors().text} />
            </TouchableOpacity>
            <Text style={styles.monthTitle}>{MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}</Text>
            <TouchableOpacity
              onPress={() => moveMonth(1)}
              style={styles.monthNavBtn}
              accessibilityRole="button"
              accessibilityLabel="Next month"
            >
              <Feather name="chevron-right" size={20} color={activeColors().text} />
            </TouchableOpacity>
          </View>
          <View style={styles.weekdaysRow}>
            {WEEKDAYS.map((d, i) => (
              <Text key={`wd-${i}`} style={styles.weekdayText}>{d}</Text>
            ))}
          </View>
          <View style={styles.daysGrid}>
            {days.map((date, i) => {
              if (!date) {
                return <View key={`empty-${i}`} style={styles.dayCellContainer} />;
              }
              const dStr = formatDate(date);
              const isSelected = dStr === selectedDate;
              const isToday = dStr === todayStr;
              const hasEvents = calendarEvents.some((event) => event.date === dStr);
              const hasPlans = itineraries.some((it) => it.date === dStr);

              return (
                <TouchableOpacity
                  key={dStr}
                  style={styles.dayCellContainer}
                  onPress={() => {
                    setSelectedDate(dStr);
                    setScheduleMode("day");
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatUkLongDate(dStr)}${hasEvents ? ", has activities" : ""}${hasPlans ? ", has date plans" : ""}`}
                >
                  <View style={[
                    styles.dayCell,
                    isSelected && styles.dayCellSelected,
                    !isSelected && isToday && styles.dayCellToday
                  ]}>
                    <Text style={[
                      styles.dayText,
                      isSelected && styles.dayTextSelected,
                      !isSelected && isToday && styles.dayTextToday
                    ]}>
                      {date.getDate()}
                    </Text>
                    {(hasEvents || hasPlans) && (
                      <View style={styles.eventDotsRow}>
                        {hasEvents ? <View style={[styles.eventDot, isSelected ? styles.eventDotSelected : styles.eventDotPersonal]} /> : null}
                        {hasPlans ? <View style={[styles.eventDot, styles.planDot, isSelected && styles.planDotSelected]} /> : null}
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>

        <View style={styles.viewSwitch}>
          <TouchableOpacity
            style={[styles.viewSwitchButton, scheduleMode === "day" && styles.viewSwitchButtonActive]}
            onPress={() => setScheduleMode("day")}
            accessibilityRole="tab"
            accessibilityState={{ selected: scheduleMode === "day" }}
          >
            <Text style={[styles.viewSwitchText, scheduleMode === "day" && styles.viewSwitchTextActive]}>
              Selected day
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewSwitchButton, scheduleMode === "upcoming" && styles.viewSwitchButtonActive]}
            onPress={() => setScheduleMode("upcoming")}
            accessibilityRole="tab"
            accessibilityState={{ selected: scheduleMode === "upcoming" }}
          >
            <Text style={[styles.viewSwitchText, scheduleMode === "upcoming" && styles.viewSwitchTextActive]}>
              Upcoming
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.eventsHeader}>
          <Text style={[styles.eventsTitle, { flex: 1, marginRight: 8 }]}>
             {scheduleMode === "day" ? `Schedule for ${formatUkLongDate(selectedDate)}` : "Upcoming activities"}
          </Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={openAdd}
            accessibilityRole="button"
            accessibilityLabel="Add calendar event"
          >
            <Feather name="plus" size={16} color="#fff" />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.addBtn, styles.planBtn]}
            onPress={() => openPlanEditor(null)}
            accessibilityRole="button"
            accessibilityLabel="Plan a date itinerary"
          >
            <Feather name="plus" size={16} color={activeColors().primary} />
            <Text style={[styles.addBtnText, styles.planBtnText]}>Plan a Date</Text>
          </TouchableOpacity>
        </View>

        {itineraryError ? (
          <View style={{ marginHorizontal: 16 }}>
            <ErrorBanner message={`Date plans couldn't load: ${itineraryError}`} />
            <TouchableOpacity onPress={reloadItineraries} style={styles.retryBtn} accessibilityRole="button" accessibilityLabel="Retry loading date plans">
              <Feather name="refresh-cw" size={13} color={activeColors().primary} />
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        {itinerariesLoading ? <View style={styles.planSkeleton} accessibilityLabel="Loading date plans" /> : null}
        {(scheduleMode === "day" ? selectedDatePlans : upcomingPlans).map((it) => (
          <ItineraryCard key={it.id} itinerary={it} showDate={scheduleMode === "upcoming"} onPress={() => setViewingPlanId(it.id)} />
        ))}

        {(scheduleMode === "day" ? selectedDateEvents : upcomingEvents).length === 0 &&
        (scheduleMode === "day" ? selectedDatePlans : upcomingPlans).length === 0 && !itinerariesLoading ? (
          <View style={styles.emptyState}>
            <Feather name="calendar" size={32} color={activeColors().mutedForeground} />
            <Text style={styles.emptyText}>
              {scheduleMode === "day" ? "No plans for this day" : "Nothing coming up"}
            </Text>
            <Text style={styles.emptySubtext}>Add an activity to keep track of your time together.</Text>
          </View>
        ) : (
          (scheduleMode === "day" ? selectedDateEvents : upcomingEvents).map((event) =>
            renderEventCard(event, scheduleMode === "upcoming"),
          )
        )}
      </ScrollView>

      <Modal
        visible={isAdding || !!editingEvent}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
          <View style={styles.modalBackdrop}>
            <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>{isAdding ? "New Event" : "Edit Event"}</Text>
                <TouchableOpacity onPress={closeModal} style={styles.sheetCloseBtn}>
                  <Feather name="x" size={20} color={activeColors().text} />
                </TouchableOpacity>
              </View>

              <KeyboardAwareScrollViewCompat
                style={styles.sheetScroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sheetContent}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
              >
                <Text style={styles.inputLabel}>Title</Text>
                <TextInput
                  style={styles.input}
                  value={formTitle}
                  onChangeText={setFormTitle}
                  placeholder="Dinner at Luigi's"
                  placeholderTextColor={activeColors().mutedForeground}
                  autoFocus
                  maxLength={80}
                  accessibilityLabel="Event title"
                />

                <View style={styles.rowInputs}>
                  <View>
                    <Text style={styles.inputLabel}>Date</Text>
                    <TextInput
                      style={styles.input}
                      value={formDate}
                      onChangeText={(value) => setFormDate(formatUkDateInput(value))}
                      placeholder="DD/MM/YYYY"
                      placeholderTextColor={activeColors().mutedForeground}
                      keyboardType="numeric"
                      maxLength={10}
                      accessibilityLabel="Event date in day month year format"
                    />
                  </View>
                  <View>
                    <Text style={styles.inputLabel}>Time (optional)</Text>
                    <TextInput
                      style={styles.input}
                      value={formTime}
                      onChangeText={(value) => setFormTime(formatCalendarTimeInput(value))}
                      placeholder="HH:mm"
                      placeholderTextColor={activeColors().mutedForeground}
                      keyboardType="numeric"
                      maxLength={5}
                      accessibilityLabel="Event time in 24 hour format"
                    />
                  </View>
                </View>

                <Text style={styles.inputLabel}>Location (optional)</Text>
                <TextInput
                  style={styles.input}
                  value={formLocation}
                  onChangeText={setFormLocation}
                  placeholder="e.g. Luigi's Trattoria"
                  placeholderTextColor={activeColors().mutedForeground}
                  maxLength={120}
                  accessibilityLabel="Event location"
                />

                <Text style={styles.inputLabel}>Notes (optional)</Text>
                <TextInput
                  style={[styles.input, styles.inputMultiline]}
                  value={formNotes}
                  onChangeText={setFormNotes}
                  placeholder="Any extra details..."
                  placeholderTextColor={activeColors().mutedForeground}
                  multiline
                  textAlignVertical="top"
                  maxLength={500}
                  accessibilityLabel="Event notes"
                />

                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={saveEvent}
                  accessibilityRole="button"
                  accessibilityLabel={editingEvent ? "Save calendar event changes" : "Save new calendar event"}
                >
                  <Text style={styles.saveBtnText}>Save Event</Text>
                </TouchableOpacity>
              </KeyboardAwareScrollViewCompat>
            </View>
          </View>
      </Modal>

      {planEditor ? (
        <ItineraryEditor
          key={planEditor.key}
          visible
          initial={planEditor.initial}
          defaultDate={selectedDate}
          saving={itinerarySaving}
          onSave={saveItinerary}
          onClose={closePlanEditor}
        />
      ) : null}

      <ItineraryViewer
        key={viewingPlan?.id ?? "closed"}
        itinerary={viewingPlan}
        saving={itinerarySaving}
        onClose={() => setViewingPlanId(null)}
        onEdit={(it) => openPlanEditor(it)}
        onDelete={deleteItinerary}
        onToggleCompleted={setItineraryCompleted}
      />

      <Modal
        visible={!!deleteTarget}
        animationType="fade"
        transparent
        onRequestClose={() => setDeleteTarget(null)}
      >
        <View style={styles.confirmBackdrop}>
          <View style={styles.confirmCard}>
            <View style={styles.confirmIcon}>
              <Feather name="trash-2" size={20} color={activeColors().destructive} />
            </View>
            <Text style={styles.confirmTitle}>Delete event?</Text>
            <Text style={styles.confirmMessage}>
              Remove {deleteTarget?.title ? `“${deleteTarget.title}”` : "this activity"} from your DuoDate calendar?
              This can&apos;t be undone.
            </Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.confirmCancel}
                onPress={() => setDeleteTarget(null)}
                accessibilityRole="button"
                accessibilityLabel="Cancel event deletion"
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmDelete}
                onPress={() => {
                  if (deleteTarget) deleteCalendarEvent(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Confirm delete ${deleteTarget?.title ?? "event"}`}
              >
                <Text style={styles.confirmDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: c.card 
  },
  calendarContainer: {
    margin: 16,
    padding: 16,
    backgroundColor: c.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  monthTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
  },
  monthNavBtn: {
    padding: 8,
  },
  weekdaysRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  weekdayText: {
    flex: 1,
    textAlign: "center",
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: c.mutedForeground,
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCellContainer: {
    width: "14.28%",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
  },
  dayCell: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCellSelected: {
    backgroundColor: activeColors().primary,
  },
  dayCellToday: {
    borderWidth: 1,
    borderColor: activeColors().primary,
  },
  dayText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: c.text,
  },
  dayTextSelected: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
  },
  dayTextToday: {
    color: activeColors().primary,
    fontFamily: "Inter_600SemiBold",
  },
  eventDotsRow: {
    flexDirection: "row",
    gap: 2,
    position: "absolute",
    bottom: 4,
  },
  eventDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  eventDotPersonal: { backgroundColor: activeColors().primary },
  eventDotSelected: { backgroundColor: "#fff" },
  planDot: { backgroundColor: "transparent", borderWidth: 1, borderColor: activeColors().primary },
  planDotSelected: { borderColor: "#fff" },
  planBtn: { marginLeft: 6, backgroundColor: "transparent", borderWidth: 1, borderColor: activeColors().primary },
  planBtnText: { color: activeColors().primary },
  retryBtn: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", marginBottom: 12 },
  retryText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  planSkeleton: { height: 96, marginHorizontal: 16, marginBottom: 12, borderRadius: 16, backgroundColor: c.muted },

  viewSwitch: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 14,
    padding: 3,
    borderRadius: 12,
    backgroundColor: c.muted,
  },
  viewSwitchButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 9,
    borderRadius: 9,
  },
  viewSwitchButtonActive: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  viewSwitchText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: c.mutedForeground,
  },
  viewSwitchTextActive: {
    fontFamily: "Inter_600SemiBold",
    color: c.text,
  },

  eventsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  eventsTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: activeColors().primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
    marginTop: 4,
  },
  emptySubtext: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
    textAlign: "center",
  },
  eventCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: c.card,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
  },
  eventInfo: {
    flex: 1,
  },
  sourceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: "#F1ECFB",
    marginBottom: 8,
  },
  sourceBadgeText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    color: activeColors().primary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  eventTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
    marginBottom: 6,
  },
  eventMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  eventMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  eventMetaText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
  },
  eventNotes: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: c.text,
    lineHeight: 18,
  },
  eventActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: 12,
  },
  eventActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.border,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    height: "94%",
    borderWidth: 1,
    borderColor: c.border,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#ddd",
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
  },
  sheetCloseBtn: {
    padding: 4,
  },
  sheetContent: {
    flexGrow: 1,
    paddingBottom: 48,
  },
  sheetScroll: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 9,
    fontSize: 14.5,
    fontFamily: "Inter_400Regular",
    color: c.text,
    backgroundColor: c.card,
  },
  inputMultiline: {
    minHeight: 80,
    marginTop: 0,
  },
  rowInputs: {
    gap: 2,
  },
  saveBtn: {
    marginTop: 24,
    backgroundColor: activeColors().primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  confirmBackdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0,0,0,0.42)",
  },
  confirmCard: {
    width: "100%",
    maxWidth: 360,
    padding: 22,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
  },
  confirmIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    backgroundColor: c.muted,
  },
  confirmTitle: {
    fontSize: 19,
    fontFamily: "Inter_700Bold",
    color: c.text,
  },
  confirmMessage: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
  },
  confirmActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 22,
  },
  confirmCancel: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
  },
  confirmCancelText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
  },
  confirmDelete: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: activeColors().destructive,
  },
  confirmDeleteText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
}));