import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES, type Experience } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";

interface DoubleDateSheetProps {
  experience: Experience | null;
  onClose: () => void;
}

const TIME_SLOTS = [
  { label: "Noon", time: "12:00pm" },
  { label: "Afternoon", time: "3:00pm" },
  { label: "Evening", time: "7:00pm" },
  { label: "Late Night", time: "9:00pm" },
];

function getNextDays(count: number) {
  const days: { label: string; short: string; iso: string }[] = [];
  const now = new Date();
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  for (let i = 0; i < count; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const label =
      i === 0
        ? "Today"
        : i === 1
        ? "Tomorrow"
        : `${dayNames[d.getDay()]} ${d.getDate()} ${monthNames[d.getMonth()]}`;
    const short =
      i === 0
        ? "Today"
        : i === 1
        ? "Tmrw"
        : `${dayNames[d.getDay()]} ${d.getDate()}`;
    days.push({ label, short, iso: d.toISOString() });
  }
  return days;
}

export default function DoubleDateSheet({
  experience,
  onClose,
}: DoubleDateSheetProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { matches, sendMessage } = useApp();

  const slideAnim = useRef(new Animated.Value(600)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  const [selectedCoupleId, setSelectedCoupleId] = useState<string | null>(null);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number | null>(null);
  const [selectedTimeIdx, setSelectedTimeIdx] = useState<number | null>(null);
  const [sent, setSent] = useState(false);

  const days = getNextDays(7);
  const matchedCouples = MOCK_COUPLES.filter((c) => matches.includes(c.id));
  const visible = !!experience;

  useEffect(() => {
    if (visible) {
      setSelectedCoupleId(null);
      setSelectedDayIdx(null);
      setSelectedTimeIdx(null);
      setSent(false);
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          friction: 10,
          tension: 75,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 600,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!experience) return null;

  const canSend =
    selectedCoupleId !== null &&
    selectedDayIdx !== null &&
    selectedTimeIdx !== null;

  function handleSend() {
    if (!canSend || !experience) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const day = days[selectedDayIdx!];
    const slot = TIME_SLOTS[selectedTimeIdx!];
    const couple = matchedCouples.find((c) => c.id === selectedCoupleId);
    if (!couple) return;

    const message =
      `📅 Double Date Invite!\n` +
      `We'd love to join you for "${experience.name}" at ${experience.venue} (${experience.location}).\n` +
      `📆 ${day.label} · ${slot.time}\n` +
      `💰 £${experience.price} per couple · ${experience.duration}\n` +
      `Let us know if you're in! 🎉`;

    sendMessage(selectedCoupleId, message);
    setSent(true);
  }

  function handleGoToChat() {
    onClose();
    if (selectedCoupleId) {
      setTimeout(() => router.push(`/chat/${selectedCoupleId}`), 300);
    }
  }

  const selectedCouple = matchedCouples.find((c) => c.id === selectedCoupleId);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        {/* Backdrop */}
        <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            activeOpacity={1}
          />
        </Animated.View>

        {/* Sheet */}
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              paddingBottom: insets.bottom + 20,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Success state */}
            {sent ? (
              <View style={styles.successState}>
                <View style={[styles.successIcon, { backgroundColor: colors.primary + "15" }]}>
                  <View style={[styles.successIconInner, { backgroundColor: colors.primary }]}>
                    <Feather name="send" size={26} color="#fff" />
                  </View>
                </View>
                <Text style={[styles.successTitle, { color: colors.foreground }]}>
                  Invite Sent!
                </Text>
                <Text style={[styles.successSub, { color: colors.mutedForeground }]}>
                  Your double date invite has been sent to{" "}
                  {selectedCouple
                    ? `${selectedCouple.names[0]} & ${selectedCouple.names[1]}`
                    : "your match"}
                  . Head to the chat to keep the conversation going.
                </Text>
                <View
                  style={[
                    styles.previewBubble,
                    { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" },
                  ]}
                >
                  <Text style={[styles.previewText, { color: colors.primary }]}>
                    📅 Double Date Invite!{"\n"}
                    <Text style={{ fontFamily: "Inter_400Regular", color: colors.foreground }}>
                      {experience.name} at {experience.venue} ·{" "}
                      {selectedDayIdx != null ? days[selectedDayIdx].label : ""} ·{" "}
                      {selectedTimeIdx != null ? TIME_SLOTS[selectedTimeIdx].time : ""}{"\n"}
                      £{experience.price} per couple
                    </Text>
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.goToChatBtn, { backgroundColor: colors.primary }]}
                  onPress={handleGoToChat}
                  activeOpacity={0.88}
                >
                  <Feather name="message-circle" size={18} color="#fff" />
                  <Text style={styles.goToChatText}>Go to Chat</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.doneBtn} onPress={onClose} activeOpacity={0.7}>
                  <Text style={[styles.doneBtnText, { color: colors.mutedForeground }]}>
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {/* Header */}
                <View style={styles.sheetHeader}>
                  <Text style={[styles.sheetTitle, { color: colors.foreground }]}>
                    Propose a Double Date
                  </Text>
                  <TouchableOpacity onPress={onClose} activeOpacity={0.7}>
                    <Feather name="x" size={22} color={colors.mutedForeground} />
                  </TouchableOpacity>
                </View>

                {/* Venue recap */}
                <View
                  style={[
                    styles.venueRecap,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                >
                  <LinearGradient
                    colors={["#6C3BFF", "#4A90E2"]}
                    style={styles.venueRecapIcon}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Feather name="map-pin" size={16} color="#fff" />
                  </LinearGradient>
                  <View style={styles.venueRecapInfo}>
                    <Text style={[styles.venueRecapName, { color: colors.foreground }]} numberOfLines={1}>
                      {experience.name}
                    </Text>
                    <Text style={[styles.venueRecapMeta, { color: colors.mutedForeground }]}>
                      {experience.venue} · {experience.location} · £{experience.price}/couple
                    </Text>
                  </View>
                </View>

                {/* Step 1: Pick a match */}
                <Text style={[styles.stepLabel, { color: colors.mutedForeground }]}>
                  1  WHO DO YOU WANT TO INVITE?
                </Text>

                {matchedCouples.length === 0 ? (
                  <View
                    style={[
                      styles.noMatchesBanner,
                      { backgroundColor: colors.muted, borderColor: colors.border },
                    ]}
                  >
                    <Feather name="heart" size={16} color={colors.mutedForeground} />
                    <Text style={[styles.noMatchesText, { color: colors.mutedForeground }]}>
                      Match with couples on Discover first to invite them on a double date.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.couplesList}>
                    {matchedCouples.map((couple) => {
                      const active = selectedCoupleId === couple.id;
                      const initials =
                        couple.names[0][0].toUpperCase() + couple.names[1][0].toUpperCase();
                      return (
                        <TouchableOpacity
                          key={couple.id}
                          style={[
                            styles.coupleRow,
                            {
                              backgroundColor: active
                                ? colors.primary + "10"
                                : colors.background,
                              borderColor: active ? colors.primary : colors.border,
                            },
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setSelectedCoupleId(couple.id);
                          }}
                          activeOpacity={0.8}
                        >
                          <LinearGradient
                            colors={couple.gradientColors as [string, string]}
                            style={styles.coupleAvatar}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                          >
                            <Text style={styles.coupleAvatarText}>{initials}</Text>
                          </LinearGradient>
                          <View style={styles.coupleInfo}>
                            <Text style={[styles.coupleName, { color: colors.foreground }]}>
                              {couple.names[0]} & {couple.names[1]}
                            </Text>
                            <Text style={[styles.coupleLocation, { color: colors.mutedForeground }]}>
                              {couple.location}
                            </Text>
                          </View>
                          {active && (
                            <View style={[styles.checkBadge, { backgroundColor: colors.primary }]}>
                              <Feather name="check" size={12} color="#fff" />
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {/* Step 2: Pick a date */}
                <Text style={[styles.stepLabel, { color: colors.mutedForeground }]}>
                  2  PICK A DATE
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.dayRow}
                >
                  {days.map((day, idx) => {
                    const active = selectedDayIdx === idx;
                    return (
                      <TouchableOpacity
                        key={day.iso}
                        style={[
                          styles.dayChip,
                          {
                            backgroundColor: active ? colors.primary : colors.background,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setSelectedDayIdx(idx);
                        }}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.dayChipText,
                            { color: active ? "#fff" : colors.foreground },
                          ]}
                        >
                          {day.short}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Step 3: Pick a time */}
                <Text style={[styles.stepLabel, { color: colors.mutedForeground }]}>
                  3  PICK A TIME
                </Text>
                <View style={styles.timeGrid}>
                  {TIME_SLOTS.map((slot, idx) => {
                    const active = selectedTimeIdx === idx;
                    return (
                      <TouchableOpacity
                        key={slot.time}
                        style={[
                          styles.timeChip,
                          {
                            backgroundColor: active ? colors.primary : colors.background,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setSelectedTimeIdx(idx);
                        }}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.timeChipLabel,
                            { color: active ? "#fff" : colors.foreground },
                          ]}
                        >
                          {slot.label}
                        </Text>
                        <Text
                          style={[
                            styles.timeChipTime,
                            { color: active ? "rgba(255,255,255,0.75)" : colors.mutedForeground },
                          ]}
                        >
                          {slot.time}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Send button */}
                <TouchableOpacity
                  style={[
                    styles.sendBtn,
                    {
                      backgroundColor: canSend ? colors.primary : colors.muted,
                      opacity: canSend ? 1 : 0.6,
                    },
                  ]}
                  onPress={handleSend}
                  disabled={!canSend}
                  activeOpacity={0.88}
                >
                  <Feather
                    name="send"
                    size={18}
                    color={canSend ? "#fff" : colors.mutedForeground}
                  />
                  <Text
                    style={[
                      styles.sendBtnText,
                      { color: canSend ? "#fff" : colors.mutedForeground },
                    ]}
                  >
                    Send Double Date Invite
                  </Text>
                </TouchableOpacity>

                {!canSend && (
                  <Text style={[styles.hint, { color: colors.mutedForeground }]}>
                    {matchedCouples.length === 0
                      ? "Match with a couple first to send an invite."
                      : "Select a match, date, and time to continue."}
                  </Text>
                )}
              </>
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "92%",
    shadowColor: "#2A0E63",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.20,
    shadowRadius: 20,
    elevation: 16,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 16,
    paddingBottom: 8,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  venueRecap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 12,
  },
  venueRecapIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  venueRecapInfo: { flex: 1, gap: 3 },
  venueRecapName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  venueRecapMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  stepLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  noMatchesBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 14,
  },
  noMatchesText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 19,
  },
  couplesList: { gap: 8 },
  coupleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 12,
  },
  coupleAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  coupleAvatarText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  coupleInfo: { flex: 1, gap: 2 },
  coupleName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  coupleLocation: { fontSize: 12, fontFamily: "Inter_400Regular" },
  checkBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  dayRow: { gap: 8, paddingBottom: 2 },
  dayChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: "center",
    minWidth: 70,
  },
  dayChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  timeChip: {
    flex: 1,
    minWidth: "44%",
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: "center",
    gap: 3,
  },
  timeChipLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  timeChipTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  sendBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 4,
  },
  sendBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  hint: {
    textAlign: "center",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: -8,
  },
  // Success state
  successState: {
    alignItems: "center",
    gap: 14,
    paddingTop: 8,
    paddingBottom: 8,
  },
  successIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  successIconInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  successSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 21,
    paddingHorizontal: 8,
  },
  previewBubble: {
    width: "100%",
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
  },
  previewText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 20,
  },
  goToChatBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 16,
    paddingVertical: 15,
    width: "100%",
  },
  goToChatText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  doneBtn: { paddingVertical: 10 },
  doneBtnText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
