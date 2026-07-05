import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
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
import { useApp } from "@/context/AppContext";
import {
  type AvailabilityVisibility,
  currentWeekendOf,
  isWeekendActive,
  TIME_SLOTS,
  type TimeSlot,
  WEEKEND_ACTIVITIES,
  WEEKEND_DAYS,
  weekendActivityMeta,
  type WeekendActivity,
  type WeekendAvailability,
  type WeekendDay,
  weekendLabel,
} from "@/data/weekendData";
import { confirmDialog, notify } from "@/utils/dialog";

const PURPLE = "#4C29B3";
const BORDER = "#000000";

const VIS_OPTIONS: { key: AvailabilityVisibility; label: string }[] = [
  { key: "public", label: "Everyone" },
  { key: "connections", label: "Connections" },
  { key: "friends", label: "Matches only" },
];

function toggle<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

export default function WeekendScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    weekendAvailability,
    myWeekendAvailability,
    setMyAvailability,
    clearMyAvailability,
    weekendFreeReceived,
    weekendFreeSent,
    sendWeekendFree,
    dismissWeekendFree,
  } = useApp();

  const weekendOf = currentWeekendOf();
  const [dayFilter, setDayFilter] = useState<"all" | WeekendDay>("all");

  // "We're free" day-picker (per couple)
  const [freeTarget, setFreeTarget] = useState<WeekendAvailability | null>(null);
  const [freeDays, setFreeDays] = useState<WeekendDay[]>([]);

  // Set-availability modal
  const [formOpen, setFormOpen] = useState(false);
  const [fDays, setFDays] = useState<WeekendDay[]>([]);
  const [fSlots, setFSlots] = useState<TimeSlot[]>([]);
  const [fActivities, setFActivities] = useState<WeekendActivity[]>([]);
  const [fNote, setFNote] = useState("");
  const [fVis, setFVis] = useState<AvailabilityVisibility>("public");

  const others = useMemo(
    () =>
      weekendAvailability
        .filter((w) => w.actor.id !== "me" && w.visibility !== "hidden")
        .filter((w) => dayFilter === "all" || w.days.includes(dayFilter))
        .sort((a, b) => (a.actor.distanceKm ?? 99) - (b.actor.distanceKm ?? 99)),
    [weekendAvailability, dayFilter],
  );

  function openForm() {
    if (myWeekendAvailability) {
      setFDays(myWeekendAvailability.days);
      setFSlots(myWeekendAvailability.slots);
      setFActivities(myWeekendAvailability.activities);
      setFNote(myWeekendAvailability.note ?? "");
      setFVis(myWeekendAvailability.visibility);
    } else {
      setFDays([]);
      setFSlots([]);
      setFActivities([]);
      setFNote("");
      setFVis("public");
    }
    setFormOpen(true);
  }

  function save() {
    if (fDays.length === 0) {
      notify("Pick a day", "Let others know which days you're free.");
      return;
    }
    if (fSlots.length === 0) {
      notify("Pick a time", "Add at least one time slot.");
      return;
    }
    setMyAvailability({
      days: fDays,
      slots: fSlots,
      activities: fActivities,
      note: fNote.trim() || undefined,
      visibility: fVis,
    });
    setFormOpen(false);
    notify("You're on the list! 🎉", "Other duos can now see you're free this weekend.");
  }

  function onClear() {
    confirmDialog({
      title: "Remove availability",
      message: "You'll no longer show as free this weekend.",
      confirmText: "Remove",
      destructive: true,
      onConfirm: clearMyAvailability,
    });
  }

  // Days I've told this couple I'm free — only valid for the current weekend
  // and only days the couple is still free.
  function sentDaysFor(w: WeekendAvailability): WeekendDay[] {
    const entry = weekendFreeSent[w.actor.id];
    if (!entry || !isWeekendActive(entry.weekendOf)) return [];
    return entry.days.filter((d) => w.days.includes(d));
  }

  function openFreeModal(w: WeekendAvailability) {
    const already = sentDaysFor(w);
    setFreeDays(already.length ? already : w.days.slice(0, 1));
    setFreeTarget(w);
  }

  function saveFree() {
    if (!freeTarget) return;
    if (freeDays.length === 0) {
      notify("Pick a day", "Choose at least one day you're free to meet.");
      return;
    }
    const name = freeTarget.actor.name;
    sendWeekendFree(freeTarget.actor.id, freeDays);
    setFreeTarget(null);
    notify("You're free! 🎉", `We've let ${name} know you're free ${freeDays.join(", ")}.`);
  }

  const dayChips: ("all" | WeekendDay)[] = ["all", ...WEEKEND_DAYS];

  return (
    <View style={styles.container}>
      <PageHeader title="Who's Free This Weekend?" subtitle={weekendLabel(weekendOf)} />

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        {/* My availability */}
        {myWeekendAvailability ? (
          <View style={styles.myCard}>
            <View style={styles.myTop}>
              <View style={styles.myBadge}>
                <Feather name="check" size={13} color="#fff" />
              </View>
              <Text style={styles.myTitle}>You're free this weekend</Text>
            </View>
            <View style={styles.tagWrap}>
              {myWeekendAvailability.days.map((d) => (
                <View key={d} style={styles.tag}><Text style={styles.tagText}>{d}</Text></View>
              ))}
              {myWeekendAvailability.slots.map((s) => (
                <View key={s} style={[styles.tag, styles.tagGhost]}><Text style={[styles.tagText, { color: PURPLE }]}>{s}</Text></View>
              ))}
            </View>
            {myWeekendAvailability.activities.length > 0 ? (
              <Text style={styles.myActivities}>Up for: {myWeekendAvailability.activities.join(", ")}</Text>
            ) : null}
            {myWeekendAvailability.note ? <Text style={styles.myNote}>"{myWeekendAvailability.note}"</Text> : null}
            <View style={styles.myActions}>
              <TouchableOpacity style={styles.editBtn} onPress={openForm} activeOpacity={0.85}>
                <Feather name="edit-2" size={14} color={PURPLE} />
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.clearBtn} onPress={onClear} activeOpacity={0.85}>
                <Feather name="x" size={14} color="#B32922" />
                <Text style={styles.clearBtnText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.promptCard}>
            <Text style={styles.promptEmoji}>🗓️</Text>
            <Text style={styles.promptTitle}>Are you free this weekend?</Text>
            <Text style={styles.promptSub}>Share your availability and discover duos who are free at the same time.</Text>
            <TouchableOpacity style={styles.promptBtn} onPress={openForm} activeOpacity={0.9}>
              <Feather name="plus" size={16} color="#fff" />
              <Text style={styles.promptBtnText}>Set my availability</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Day filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {dayChips.map((d) => {
            const on = dayFilter === d;
            return (
              <TouchableOpacity
                key={d}
                style={[styles.filterChip, on && { backgroundColor: PURPLE, borderColor: PURPLE }]}
                onPress={() => setDayFilter(d)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterChipText, on && { color: "#fff" }]}>{d === "all" ? "All days" : d}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={styles.sectionLabel}>Free this weekend</Text>
        {others.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="calendar" size={26} color={PURPLE} />
            <Text style={styles.emptyText}>No duos free for that day yet. Check back soon!</Text>
          </View>
        ) : (
          others.map((w) => (
            <View key={w.id} style={styles.card}>
              <View style={styles.cardTop}>
                <TouchableOpacity onPress={() => router.push(`/couple/${w.actor.id}`)} activeOpacity={0.8}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{w.actor.name.charAt(0)}</Text>
                  </View>
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.authorName} numberOfLines={1}>{w.actor.name}</Text>
                    {w.actor.verified ? <Feather name="check-circle" size={13} color={PURPLE} /> : null}
                  </View>
                  {typeof w.actor.distanceKm === "number" ? (
                    <Text style={styles.distText}>about {w.actor.distanceKm} km away</Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.tagWrap}>
                {w.days.map((d) => (
                  <View key={d} style={styles.tag}><Text style={styles.tagText}>{d}</Text></View>
                ))}
                {w.slots.map((s) => (
                  <View key={s} style={[styles.tag, styles.tagGhost]}><Text style={[styles.tagText, { color: PURPLE }]}>{s}</Text></View>
                ))}
              </View>

              {w.activities.length > 0 ? (
                <View style={styles.actChips}>
                  {w.activities.map((a) => {
                    const m = weekendActivityMeta(a);
                    return (
                      <View key={a} style={styles.actChip}>
                        <Feather name={m.icon} size={11} color={m.color} />
                        <Text style={styles.actChipText}>{a}</Text>
                      </View>
                    );
                  })}
                </View>
              ) : null}

              {w.note ? <Text style={styles.note}>"{w.note}"</Text> : null}

              {(() => {
                const sent = sentDaysFor(w);
                const hasSent = sent.length > 0;
                return (
                  <TouchableOpacity
                    style={[styles.freeBtn, hasSent && styles.freeBtnSent]}
                    onPress={() => openFreeModal(w)}
                    activeOpacity={0.9}
                  >
                    <Feather name={hasSent ? "check-circle" : "calendar"} size={15} color="#fff" />
                    <Text style={styles.freeBtnText}>
                      {hasSent ? `We're free · ${sent.join(", ")}` : "We're free"}
                    </Text>
                  </TouchableOpacity>
                );
              })()}
            </View>
          ))
        )}

        {/* Duos who clicked "We're free" toward you */}
        {weekendFreeReceived.length > 0 ? (
          <>
            <Text style={styles.sectionLabel}>Clicked "We're free" for you</Text>
            {weekendFreeReceived.map((w) => (
              <View key={w.id} style={[styles.card, styles.receivedCard]}>
                <View style={styles.cardTop}>
                  <TouchableOpacity onPress={() => router.push(`/couple/${w.actor.id}`)} activeOpacity={0.8}>
                    <View style={[styles.avatar, styles.avatarGreen]}>
                      <Text style={styles.avatarText}>{w.actor.name.charAt(0)}</Text>
                    </View>
                  </TouchableOpacity>
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.authorName} numberOfLines={1}>{w.actor.name}</Text>
                      {w.actor.verified ? <Feather name="check-circle" size={13} color={PURPLE} /> : null}
                    </View>
                    <Text style={styles.freeSince}>said they're free · {w.days.join(", ")}</Text>
                  </View>
                  <TouchableOpacity onPress={() => dismissWeekendFree(w.id)} hitSlop={8} activeOpacity={0.7}>
                    <Feather name="x" size={18} color="rgba(0,0,0,0.35)" />
                  </TouchableOpacity>
                </View>

                {w.note ? <Text style={styles.note}>"{w.note}"</Text> : null}

                <TouchableOpacity
                  style={styles.respondBtn}
                  onPress={() => router.push(`/chat/${w.actor.id}`)}
                  activeOpacity={0.9}
                >
                  <Feather name="message-circle" size={15} color="#fff" />
                  <Text style={styles.freeBtnText}>Respond</Text>
                </TouchableOpacity>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>

      {/* Set availability modal */}
      <Modal visible={formOpen} animationType="slide" transparent onRequestClose={() => setFormOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Your weekend availability</Text>
            <Text style={styles.sheetSub}>{weekendLabel(weekendOf)}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Which days?</Text>
              <View style={styles.pickWrap}>
                {WEEKEND_DAYS.map((d) => {
                  const on = fDays.includes(d);
                  return (
                    <TouchableOpacity
                      key={d}
                      style={[styles.pick, on && { backgroundColor: PURPLE, borderColor: PURPLE }]}
                      onPress={() => setFDays((prev) => toggle(prev, d))}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.pickText, on && { color: "#fff" }]}>{d}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>What times?</Text>
              <View style={styles.pickWrap}>
                {TIME_SLOTS.map((s) => {
                  const on = fSlots.includes(s);
                  return (
                    <TouchableOpacity
                      key={s}
                      style={[styles.pick, on && { backgroundColor: PURPLE, borderColor: PURPLE }]}
                      onPress={() => setFSlots((prev) => toggle(prev, s))}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.pickText, on && { color: "#fff" }]}>{s}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Up for… (optional)</Text>
              <View style={styles.pickWrap}>
                {WEEKEND_ACTIVITIES.map((a) => {
                  const on = fActivities.includes(a.key);
                  return (
                    <TouchableOpacity
                      key={a.key}
                      style={[styles.pick, on && { backgroundColor: a.color, borderColor: a.color }]}
                      onPress={() => setFActivities((prev) => toggle(prev, a.key))}
                      activeOpacity={0.8}
                    >
                      <Feather name={a.icon} size={12} color={on ? "#fff" : a.color} />
                      <Text style={[styles.pickText, on && { color: "#fff" }]}>{a.key}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Note (optional)</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={fNote}
                onChangeText={setFNote}
                placeholder="e.g. Fancy a double date?"
                placeholderTextColor="rgba(0,0,0,0.35)"
                multiline
                maxLength={120}
              />

              <Text style={styles.inputLabel}>Who can see this?</Text>
              <View style={styles.pickWrap}>
                {VIS_OPTIONS.map((v) => {
                  const on = fVis === v.key;
                  return (
                    <TouchableOpacity
                      key={v.key}
                      style={[styles.pick, on && { backgroundColor: PURPLE, borderColor: PURPLE }]}
                      onPress={() => setFVis(v.key)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.pickText, on && { color: "#fff" }]}>{v.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.sheetActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setFormOpen(false)} activeOpacity={0.8}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={save} activeOpacity={0.9}>
                <Text style={styles.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* "We're free" day-picker */}
      <Modal visible={!!freeTarget} animationType="slide" transparent onRequestClose={() => setFreeTarget(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Let {freeTarget?.actor.name} know you're free</Text>
            <Text style={styles.sheetSub}>Pick the days you're free to meet.</Text>

            <Text style={styles.inputLabel}>Which days?</Text>
            <View style={styles.pickWrap}>
              {(freeTarget?.days ?? WEEKEND_DAYS).map((d) => {
                const on = freeDays.includes(d);
                return (
                  <TouchableOpacity
                    key={d}
                    style={[styles.pick, on && { backgroundColor: PURPLE, borderColor: PURPLE }]}
                    onPress={() => setFreeDays((prev) => toggle(prev, d))}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.pickText, on && { color: "#fff" }]}>{d}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.sheetActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => { setFreeTarget(null); setFreeDays([]); }}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveFree} activeOpacity={0.9}>
                <Text style={styles.saveBtnText}>We're free</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  myCard: {
    margin: 16,
    marginBottom: 6,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#F5FBF6",
  },
  myTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  myBadge: { width: 26, height: 26, borderRadius: 13, backgroundColor: "#248B3E", alignItems: "center", justifyContent: "center" },
  myTitle: { fontSize: 15.5, fontFamily: "Inter_600SemiBold", color: "#000" },
  myActivities: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.65)", marginTop: 10 },
  myNote: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.7)", fontStyle: "italic", marginTop: 8 },
  myActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PURPLE,
    backgroundColor: "#fff",
  },
  editBtnText: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: PURPLE },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  clearBtnText: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: "#B32922" },
  promptCard: {
    margin: 16,
    marginBottom: 6,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#F7F4FF",
    alignItems: "center",
  },
  promptEmoji: { fontSize: 34 },
  promptTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: "#000", marginTop: 8, letterSpacing: -0.3 },
  promptSub: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", textAlign: "center", marginTop: 6, lineHeight: 19 },
  promptBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: PURPLE,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 16,
  },
  promptBtnText: { color: "#fff", fontSize: 14.5, fontFamily: "Inter_600SemiBold" },
  chipRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  filterChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000" },
  sectionLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(0,0,0,0.55)",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 8,
  },
  empty: { alignItems: "center", gap: 8, paddingVertical: 30, paddingHorizontal: 30 },
  emptyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", textAlign: "center" },
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: PURPLE, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  authorName: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#000" },
  distText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", marginTop: 1 },
  tagWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: PURPLE },
  tagGhost: { backgroundColor: "#fff", borderWidth: 1, borderColor: PURPLE },
  tagText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },
  actChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  actChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: BORDER,
  },
  actChipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.7)" },
  note: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.7)", fontStyle: "italic", marginTop: 10 },
  freeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: PURPLE,
    marginTop: 14,
  },
  freeBtnSent: { backgroundColor: "#248B3E" },
  freeBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  receivedCard: { backgroundColor: "#F5FBF6" },
  avatarGreen: { backgroundColor: "#248B3E" },
  freeSince: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: "#248B3E", marginTop: 1 },
  respondBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: PURPLE,
    marginTop: 14,
  },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: BORDER,
  },
  sheetHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "#ddd", marginBottom: 12 },
  sheetTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#000", marginBottom: 4 },
  sheetSub: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", marginBottom: 8 },
  inputLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#000", marginTop: 16, marginBottom: 8 },
  pickWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pick: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  pickText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000" },
  input: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 9,
    fontSize: 14.5,
    fontFamily: "Inter_400Regular",
    color: "#000",
    backgroundColor: "#fff",
  },
  inputMultiline: { minHeight: 64, textAlignVertical: "top" },
  sheetActions: { flexDirection: "row", gap: 12, marginTop: 16 },
  cancelBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  cancelBtnText: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#000" },
  saveBtn: { flex: 1, alignItems: "center", paddingVertical: 13, borderRadius: 12, backgroundColor: PURPLE },
  saveBtnText: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
