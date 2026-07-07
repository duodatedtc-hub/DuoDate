import { themed } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { useRouter, useSegments } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useApp, type MyProfile } from "@/context/AppContext";

const LAST_SHOWN_KEY = "@duodate:profileReminderLastShown";
// Don't nag: at most one reminder per day, even across app restarts.
const COOLDOWN_MS = 1000 * 60 * 60 * 24;
// Wait a beat after the app settles before the first reminder appears.
const INITIAL_DELAY_MS = 6000;
// While the app stays open, re-check on this cadence so the reminder can
// reappear once a full cooldown has elapsed within a long session.
const RECHECK_MS = 1000 * 60 * 30;

/** Human-readable list of profile sections the user hasn't filled out yet. */
function missingItems(p: MyProfile): string[] {
  const items: string[] = [];
  const isBusiness = p.accountType === "business";
  if (!p.about?.trim()) items.push("a short bio");
  if (!isBusiness && !p.profilePhoto) items.push("a profile photo");
  if (!p.interests?.length) items.push("your interests");
  if (!p.vibe?.trim()) items.push("your vibe");
  if (!p.matchTypes?.length) items.push("what you're looking for");
  if (!p.location?.trim()) items.push("your location");
  if (!p.availability?.length) items.push("your availability");
  if (isBusiness) {
    if (!p.business?.industry?.trim()) items.push("your industry");
    if (!p.business?.description?.trim()) items.push("a business description");
    if (!p.business?.logo) items.push("a business logo");
  }
  return items;
}

export default function ProfileReminder() {
  const router = useRouter();
  const segments = useSegments();
  const { profile } = useApp();

  const [items, setItems] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Only nag inside the main app — never over auth or onboarding flows.
  const group = segments[0] as string | undefined;
  const inApp = group === "(tabs)";
  // Mirror `inApp` in a ref so the async check can confirm the user is still
  // in-app right before showing (the route may change while the read is pending).
  const inAppRef = useRef(inApp);
  inAppRef.current = inApp;

  async function maybeShow() {
    if (!profile) return;
    const missing = missingItems(profile);
    if (missing.length === 0) return;
    try {
      const raw = await AsyncStorage.getItem(LAST_SHOWN_KEY);
      const last = raw ? Number(raw) : 0;
      if (Date.now() - last < COOLDOWN_MS) return;
    } catch {
      // If we can't read the timestamp, fail open and remind anyway.
    }
    // Bail if the user navigated out of the app while we were reading storage.
    if (!inAppRef.current) return;
    setItems(missing);
    setVisible(true);
  }

  async function snooze() {
    try {
      await AsyncStorage.setItem(LAST_SHOWN_KEY, String(Date.now()));
    } catch {
      // Best-effort — a failed write just means we may remind again sooner.
    }
  }

  function clearTimers() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }

  useEffect(() => {
    clearTimers();
    if (!profile || !inApp || visible) return;
    // First reminder shortly after the app settles, then on a recurring cadence.
    const first = setTimeout(maybeShow, INITIAL_DELAY_MS);
    const recur = setInterval(maybeShow, RECHECK_MS);
    timers.current.push(first);
    return () => {
      clearTimeout(first);
      clearInterval(recur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, inApp, visible]);

  function handleClose() {
    setVisible(false);
    snooze();
  }

  function handleComplete() {
    Haptics.selectionAsync();
    setVisible(false);
    snooze();
    router.push("/settings/edit-profile");
  }

  if (!visible || items.length === 0) return null;

  const preview = items.slice(0, 4);
  const extra = items.length - preview.length;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={handleClose}>
      <View style={s.overlay}>
        <TouchableOpacity style={s.backdrop} activeOpacity={1} onPress={handleClose} />
        <View style={s.card}>
          <View style={s.badge}>
            <Feather name="edit-3" size={24} color="#fff" />
          </View>

          <Text style={s.title}>Complete your profile</Text>
          <Text style={s.message}>
            A fuller profile gets seen by more couples. You still need to add:
          </Text>

          <View style={s.list}>
            {preview.map((it) => (
              <View key={it} style={s.row}>
                <Feather name="circle" size={7} color="#4C29B3" style={{ marginTop: 6 }} />
                <Text style={s.rowText}>{it}</Text>
              </View>
            ))}
            {extra > 0 ? (
              <Text style={s.more}>and {extra} more…</Text>
            ) : null}
          </View>

          <TouchableOpacity style={s.cta} activeOpacity={0.9} onPress={handleComplete}>
            <View style={s.ctaSolid}>
              <Text style={s.ctaText}>Complete profile</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={s.later} onPress={handleClose} activeOpacity={0.7}>
            <Text style={s.laterText}>Maybe later</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const s = themed((c) => StyleSheet.create({
  overlay: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(20,16,31,0.55)" },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: c.card,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    shadowColor: c.primary,
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    backgroundColor: c.primary,
  },
  title: {
    fontSize: 19,
    fontFamily: "Inter_600SemiBold",
    color: c.text,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  message: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 16,
  },
  list: {
    alignSelf: "stretch",
    backgroundColor: "#F6F2FF",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 8,
    marginBottom: 20,
  },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  rowText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: c.text,
    lineHeight: 19,
  },
  more: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: c.mutedForeground,
    marginLeft: 17,
  },
  cta: { width: "100%", borderRadius: 14, overflow: "hidden" },
  ctaSolid: { alignItems: "center", paddingVertical: 14, backgroundColor: c.primary },
  ctaText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  later: { marginTop: 12, paddingVertical: 6 },
  laterText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
}));
