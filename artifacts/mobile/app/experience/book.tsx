import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MOCK_EXPERIENCES, MOCK_COUPLES } from "@/data/mockData";
import {
  EXPERIENCE_PACKAGES,
  CANCELLATION_POLICY_TEXT,
  BOOKING_STATUS_META,
  type Booking,
  type PaymentMethod,
  type SplitPaymentParticipant,
} from "@/data/bookingData";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const STEPS = ["Date & Time", "Guests", "Payment", "Confirm"] as const;

const PAYMENT_METHODS: { id: PaymentMethod; label: string; icon: "credit-card" | "smartphone" | "dollar-sign"; sub: string }[] = [
  { id: "card",       label: "Debit / Credit Card", icon: "credit-card", sub: "Visa, Mastercard, Amex" },
  { id: "apple_pay",  label: "Apple Pay",            icon: "smartphone",  sub: "Touch or Face ID" },
  { id: "google_pay", label: "Google Pay",           icon: "smartphone",  sub: "Instant checkout" },
  { id: "paypal",     label: "PayPal",               icon: "dollar-sign", sub: "Pay via PayPal balance" },
];

export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addBooking, matches, profile } = useApp();

  const exp = MOCK_EXPERIENCES.find((e) => e.id === id);
  const pkg = EXPERIENCE_PACKAGES.find((p) => p.experienceId === id);
  const matchedCouples = MOCK_COUPLES.filter((c) => matches.includes(c.id));

  const [step, setStep] = useState(0);
  const [selDate, setSelDate] = useState("");
  const [selTime, setSelTime] = useState("");
  const [attendees, setAttendees] = useState(2);
  const [invited, setInvited] = useState<string[]>([]);
  const [splitPayment, setSplitPayment] = useState(false);
  const [notes, setNotes] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("card");
  const [cardNum, setCardNum] = useState("");
  const [cardExp, setCardExp] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [agreed, setAgreed] = useState({ terms: false, privacy: false, cancel: false, extras: false, guidelines: false });
  const [processing, setProcessing] = useState(false);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  // Guest-count rules adapt to account type:
  //  · Group accounts: 3–20 guests, in steps of 1 (any whole number).
  //  · Couple / Duo (friends) accounts: 2–10 guests, in steps of 2 (even only).
  // The account range is then intersected with the venue/package capacity, and
  // we build the exact list of valid options so we never offer (or coerce to) a
  // value outside the venue's capacity — even when capacity is narrow or odd.
  const isGroup = profile?.accountType === "group";
  const guestStep = isGroup ? 1 : 2;
  const acctMin = isGroup ? 3 : 2;
  const acctMax = isGroup ? 20 : 10;
  const guestOptions = React.useMemo(() => {
    const lo = Math.max(acctMin, pkg?.minCapacity ?? acctMin);
    const hi = Math.min(acctMax, pkg?.maxCapacity ?? acctMax);
    let start = lo;
    if (!isGroup && start % 2 !== 0) start += 1; // standard accounts book in pairs
    const opts: number[] = [];
    for (let v = start; v <= hi; v += guestStep) opts.push(v);
    return opts;
  }, [isGroup, guestStep, acctMin, acctMax, pkg?.minCapacity, pkg?.maxCapacity]);

  const hasValidGuests = guestOptions.length > 0;
  const guestMin = hasValidGuests ? guestOptions[0] : 0;
  const guestMax = hasValidGuests ? guestOptions[guestOptions.length - 1] : 0;

  // Keep the selected count valid whenever the rules change (e.g. account type
  // or package), snapping into range and onto an allowed increment.
  useEffect(() => {
    if (!hasValidGuests) return;
    setAttendees((a) => {
      let v = a;
      if (!isGroup && v % 2 !== 0) v += 1;
      if (v < guestMin) v = guestMin;
      if (v > guestMax) v = guestMax;
      return v;
    });
  }, [guestMin, guestMax, isGroup, hasValidGuests]);

  if (!exp || !pkg) {
    return (
      <View style={[ss.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.foreground, textAlign: "center", marginTop: 200 }}>
          Experience not found.
        </Text>
      </View>
    );
  }

  const total =
    pkg.pricingType === "per_couple"
      ? pkg.priceAmount * Math.ceil(attendees / 2)
      : pkg.priceAmount * attendees;

  const invitedCouples = matchedCouples.filter((c) => invited.includes(c.id));
  const payingCouples = splitPayment ? invitedCouples.length + 1 : 1;
  const perCouple = Math.ceil(total / payingCouples);

  const allAgreed = Object.values(agreed).every(Boolean);

  const canNext = [
    selDate !== "" && selTime !== "",
    hasValidGuests && attendees >= guestMin && attendees <= guestMax && (isGroup || attendees % 2 === 0),
    payMethod !== "card" || (cardNum.replace(/\s/g, "").length >= 13 && cardExp.length >= 5 && cardCvc.length >= 3),
    allAgreed,
  ];

  function go(dir: 1 | -1) {
    Haptics.selectionAsync();
    setStep((s) => Math.max(0, Math.min(STEPS.length - 1, s + dir)));
  }

  function fmtCard(v: string) {
    return v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
  }
  function fmtExp(v: string) {
    const d = v.replace(/\D/g, "").slice(0, 4);
    return d.length >= 3 ? d.slice(0, 2) + "/" + d.slice(2) : d;
  }

  async function handlePay() {
    if (!allAgreed) {
      Alert.alert("Please agree to all terms", "Tick all checkboxes before proceeding.");
      return;
    }
    if (attendees < guestMin || attendees > guestMax || (!isGroup && attendees % 2 !== 0)) {
      Alert.alert(
        "Invalid guest count",
        isGroup
          ? `Choose between ${guestMin} and ${guestMax} guests.`
          : `Standard accounts book in pairs — choose an even number between ${guestMin} and ${guestMax}.`,
      );
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 2000));

    const booking: Booking = {
      id: Date.now().toString() + Math.floor(Math.random() * 1000),
      bookingRef: "DD" + Math.random().toString(36).toUpperCase().slice(2, 8),
      experienceId: exp!.id,
      experienceName: exp!.name,
      venueName: exp!.venue,
      packageId: pkg!.id,
      packageName: pkg!.name,
      date: selDate,
      time: selTime,
      attendees,
      totalAmount: total,
      pricingType: pkg!.pricingType,
      paymentMethod: payMethod,
      status: "awaiting_venue",
      cancellationPolicy: pkg!.cancellationPolicy,
      splitPayment,
      participants: invitedCouples.map<SplitPaymentParticipant>((c) => ({
        coupleId: c.id,
        names: c.names.join(" & "),
        amountDue: splitPayment ? perCouple : 0,
        amountPaid: 0,
        status: "pending",
      })),
      specialNotes: notes,
      createdAt: new Date().toISOString(),
    };

    addBooking(booking);
    setProcessing(false);
    setConfirmed(booking);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  // ── Confirmation screen ──
  if (confirmed) {
    const sm = BOOKING_STATUS_META[confirmed.status];
    const pm = CANCELLATION_POLICY_TEXT[confirmed.cancellationPolicy];
    return (
      <View style={[ss.container, { backgroundColor: colors.background }]}>
        <ScrollView contentContainerStyle={[ss.confirmBody, { paddingBottom: insets.bottom + 32 }]}>
          <LinearGradient colors={["#6C3BFF", "#4A90E2"]} style={ss.confirmHero}>
            <View style={ss.confirmCheck}>
              <Feather name="check" size={40} color="#fff" />
            </View>
            <Text style={ss.confirmTitle}>Booking Requested!</Text>
            <Text style={ss.confirmSub}>
              Awaiting venue confirmation. You'll be notified once approved.
            </Text>
          </LinearGradient>

          <View style={[ss.receiptCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {([
              ["Booking Ref",   confirmed.bookingRef],
              ["Experience",    confirmed.experienceName],
              ["Venue",         confirmed.venueName],
              ["Date & Time",   `${confirmed.date} at ${confirmed.time}`],
              ["Guests",        `${confirmed.attendees} people`],
              ["Total Paid",    `£${confirmed.totalAmount}`],
            ] as [string, string][]).map(([label, value], i, arr) => (
              <View key={label}>
                <View style={ss.receiptRow}>
                  <Text style={[ss.receiptLabel, { color: colors.mutedForeground }]}>{label}</Text>
                  <Text style={[
                    label === "Total Paid" ? ss.receiptValueBig : ss.receiptValue,
                    { color: label === "Total Paid" ? colors.primary : colors.foreground },
                  ]}>{value}</Text>
                </View>
                {i < arr.length - 1 && <View style={[ss.receiptDivider, { backgroundColor: colors.border }]} />}
              </View>
            ))}
            <View style={[ss.receiptDivider, { backgroundColor: colors.border }]} />
            <View style={ss.receiptRow}>
              <Text style={[ss.receiptLabel, { color: colors.mutedForeground }]}>Status</Text>
              <View style={[ss.statusPill, { backgroundColor: sm.color + "18" }]}>
                <Text style={[ss.statusPillText, { color: sm.color }]}>{sm.emoji} {sm.label}</Text>
              </View>
            </View>
            <View style={[ss.receiptDivider, { backgroundColor: colors.border }]} />
            <View style={ss.receiptRow}>
              <Text style={[ss.receiptLabel, { color: colors.mutedForeground }]}>Cancellation</Text>
              <Text style={[ss.receiptValue, { color: pm.color }]}>{pm.label}</Text>
            </View>
          </View>

          <View style={[ss.confirmNote, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Feather name="bell" size={15} color={colors.primary} />
            <Text style={[ss.confirmNoteText, { color: colors.mutedForeground }]}>
              Track your booking status anytime in My Bookings on your profile.
            </Text>
          </View>

          <TouchableOpacity
            style={[ss.doneBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push("/(tabs)/experiences")}
          >
            <Text style={ss.doneBtnText}>Back to Experiences</Text>
          </TouchableOpacity>
          <TouchableOpacity style={ss.viewBtn} onPress={() => router.push("/bookings")}>
            <Text style={[ss.viewBtnText, { color: colors.primary }]}>View My Bookings →</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ── Booking steps ──
  return (
    <KeyboardAvoidingView
      style={[ss.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header */}
      <View style={[ss.header, { paddingTop: (Platform.OS === "ios" ? insets.top : 16) + 6, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => (step === 0 ? router.back() : go(-1))} style={ss.headerBack}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[ss.headerTitle, { color: colors.foreground }]}>Book Experience</Text>
          <Text style={[ss.headerSub, { color: colors.mutedForeground }]} numberOfLines={1}>{exp.name}</Text>
        </View>
        <Text style={[ss.stepCount, { color: colors.mutedForeground }]}>{step + 1}/{STEPS.length}</Text>
      </View>

      {/* Progress */}
      <View style={[ss.progressTrack, { backgroundColor: colors.muted }]}>
        <View style={[ss.progressFill, { width: `${((step + 1) / STEPS.length) * 100}%`, backgroundColor: colors.primary }]} />
      </View>
      <View style={ss.stepLabels}>
        {STEPS.map((l, i) => (
          <Text key={l} style={[ss.stepLabel, { color: i <= step ? colors.primary : colors.mutedForeground }]}>{l}</Text>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={[ss.body, { paddingBottom: insets.bottom + 110 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ── STEP 0: Date & Time ── */}
        {step === 0 && (
          <View style={ss.stepContent}>
            <Text style={[ss.stepHeading, { color: colors.foreground }]}>Select Date & Time</Text>
            <Text style={[ss.stepSub, { color: colors.mutedForeground }]}>
              Choose from available slots at {exp.venue}
            </Text>

            <Text style={[ss.fieldLabel, { color: colors.foreground }]}>Date</Text>
            <View style={ss.chipsGrid}>
              {pkg.availableDates.map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[ss.selChip, selDate === d
                    ? { backgroundColor: colors.primary, borderColor: colors.primary }
                    : { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                  onPress={() => { Haptics.selectionAsync(); setSelDate(d); }}
                >
                  <Text style={[ss.selChipText, { color: selDate === d ? "#fff" : colors.foreground }]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[ss.fieldLabel, { color: colors.foreground }]}>Time</Text>
            <View style={ss.chipsGrid}>
              {pkg.availableTimes.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[ss.selChip, selTime === t
                    ? { backgroundColor: colors.primary, borderColor: colors.primary }
                    : { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                  onPress={() => { Haptics.selectionAsync(); setSelTime(t); }}
                >
                  <Feather name="clock" size={13} color={selTime === t ? "#fff" : colors.mutedForeground} />
                  <Text style={[ss.selChipText, { color: selTime === t ? "#fff" : colors.foreground }]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={[ss.infoBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Feather name="info" size={14} color={colors.mutedForeground} />
              <Text style={[ss.infoText, { color: colors.mutedForeground }]}>
                Duration: {exp.duration} · Location: {exp.location}
              </Text>
            </View>
          </View>
        )}

        {/* ── STEP 1: Guests ── */}
        {step === 1 && (
          <View style={ss.stepContent}>
            <Text style={[ss.stepHeading, { color: colors.foreground }]}>Number of Guests</Text>
            <Text style={[ss.stepSub, { color: colors.mutedForeground }]}>
              {hasValidGuests
                ? `${pkg.pricingType === "per_couple" ? "Priced per couple" : "Priced per person"} · ${guestMin}–${guestMax} guests · in steps of ${guestStep}`
                : "This venue's capacity doesn't fit your account's group size."}
            </Text>

            {!hasValidGuests ? (
              <View style={[ss.infoBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Feather name="users" size={14} color={colors.mutedForeground} />
                <Text style={[ss.infoText, { color: colors.mutedForeground }]}>
                  {isGroup
                    ? `Group bookings need ${acctMin}–${acctMax} guests, but this venue can't accommodate that range. Try another experience.`
                    : `Couple & Duo bookings come in pairs of ${acctMin}–${acctMax}, which this venue can't accommodate. Try another experience.`}
                </Text>
              </View>
            ) : (
              <View style={[ss.attendeeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <TouchableOpacity
                  style={[ss.attendeeBtn, { backgroundColor: colors.muted, opacity: attendees <= guestMin ? 0.4 : 1 }]}
                  disabled={attendees <= guestMin}
                  onPress={() => { if (attendees > guestMin) { Haptics.selectionAsync(); setAttendees((a) => Math.max(guestMin, a - guestStep)); } }}
                >
                  <Feather name="minus" size={20} color={colors.foreground} />
                  <Text style={[ss.attendeeBtnStep, { color: colors.mutedForeground }]}>{guestStep}</Text>
                </TouchableOpacity>
                <View style={ss.attendeeCenter}>
                  <Text style={[ss.attendeeNum, { color: colors.foreground }]}>{attendees}</Text>
                  <Text style={[ss.attendeeSub, { color: colors.mutedForeground }]}>guests</Text>
                </View>
                <TouchableOpacity
                  style={[ss.attendeeBtn, { backgroundColor: colors.muted, opacity: attendees >= guestMax ? 0.4 : 1 }]}
                  disabled={attendees >= guestMax}
                  onPress={() => { if (attendees < guestMax) { Haptics.selectionAsync(); setAttendees((a) => Math.min(guestMax, a + guestStep)); } }}
                >
                  <Feather name="plus" size={20} color={colors.foreground} />
                  <Text style={[ss.attendeeBtnStep, { color: colors.mutedForeground }]}>{guestStep}</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={[ss.totalRow, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
              <Text style={[ss.totalLabel, { color: colors.foreground }]}>Total</Text>
              <Text style={[ss.totalAmt, { color: colors.primary }]}>£{total}</Text>
            </View>

            {/* Invite matches */}
            <View style={ss.inviteHeader}>
              <Text style={[ss.fieldLabel, { color: colors.foreground, marginBottom: 0 }]}>Invite Your Matches</Text>
              {invited.length > 0 && (
                <View style={[ss.inviteBadge, { backgroundColor: colors.primary }]}>
                  <Text style={ss.inviteBadgeText}>{invited.length}</Text>
                </View>
              )}
            </View>
            <Text style={[ss.stepSub, { color: colors.mutedForeground, marginTop: -4, marginBottom: 10 }]}>
              Bring matched couples along to this experience
            </Text>

            {matchedCouples.length === 0 ? (
              <View style={[ss.infoBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Feather name="users" size={14} color={colors.mutedForeground} />
                <Text style={[ss.infoText, { color: colors.mutedForeground }]}>
                  No matches yet — match with couples on Discover to invite them here.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {matchedCouples.map((c) => {
                  const sel = invited.includes(c.id);
                  return (
                    <TouchableOpacity
                      key={c.id}
                      style={[ss.inviteRow, {
                        backgroundColor: sel ? colors.primary + "10" : colors.card,
                        borderColor: sel ? colors.primary : colors.border,
                      }]}
                      activeOpacity={0.8}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setInvited((prev) =>
                          prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id],
                        );
                      }}
                    >
                      <LinearGradient colors={c.gradientColors} style={ss.inviteAvatar}>
                        <Text style={ss.inviteAvatarText}>
                          {c.names[0][0]}{c.names[1][0]}
                        </Text>
                      </LinearGradient>
                      <View style={{ flex: 1 }}>
                        <Text style={[ss.inviteName, { color: colors.foreground }]} numberOfLines={1}>
                          {c.names.join(" & ")}
                        </Text>
                        <Text style={[ss.inviteSub, { color: colors.mutedForeground }]} numberOfLines={1}>
                          {c.location}
                        </Text>
                      </View>
                      <View style={[ss.inviteCheck, {
                        backgroundColor: sel ? colors.primary : "transparent",
                        borderColor: sel ? colors.primary : colors.border,
                      }]}>
                        {sel && <Feather name="check" size={13} color="#fff" />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Split payment toggle */}
            <View style={[ss.splitCard, { backgroundColor: colors.card, borderColor: colors.border, opacity: invited.length === 0 ? 0.5 : 1 }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[ss.splitTitle, { color: colors.foreground }]}>Split Payment</Text>
                <Text style={[ss.splitSub, { color: colors.mutedForeground }]}>
                  {invited.length === 0
                    ? "Invite matches above to split the cost"
                    : `Share the cost across ${payingCouples} couples — £${perCouple} each`}
                </Text>
              </View>
              <TouchableOpacity
                disabled={invited.length === 0}
                style={[ss.toggle, { backgroundColor: splitPayment && invited.length > 0 ? colors.primary : colors.muted }]}
                onPress={() => { Haptics.selectionAsync(); setSplitPayment((v) => !v); }}
              >
                <View style={[ss.toggleThumb, { transform: [{ translateX: splitPayment && invited.length > 0 ? 20 : 2 }] }]} />
              </TouchableOpacity>
            </View>

            {splitPayment && invited.length > 0 && (
              <View style={[ss.splitInfo, { backgroundColor: colors.accent + "10", borderColor: colors.accent + "30" }]}>
                <Feather name="users" size={15} color={colors.accent} />
                <Text style={[ss.splitInfoText, { color: colors.accent }]}>
                  Your invited matches will receive a payment request for £{perCouple} each. Booking confirms when all payments are collected.
                </Text>
              </View>
            )}

            {/* Special notes */}
            <View style={[ss.notesCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[ss.fieldLabel, { color: colors.foreground }]}>Special Notes (optional)</Text>
              <TextInput
                style={[ss.textArea, { color: colors.foreground, borderColor: colors.border }]}
                placeholder="E.g. birthday celebration, dietary requirements…"
                placeholderTextColor={colors.mutedForeground}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
              />
            </View>
          </View>
        )}

        {/* ── STEP 2: Payment ── */}
        {step === 2 && (
          <View style={ss.stepContent}>
            <Text style={[ss.stepHeading, { color: colors.foreground }]}>Payment Method</Text>
            <Text style={[ss.stepSub, { color: colors.mutedForeground }]}>
              All payments collected securely by DuoDate
            </Text>

            {PAYMENT_METHODS.map((pm) => (
              <TouchableOpacity
                key={pm.id}
                style={[ss.payOption, {
                  backgroundColor: payMethod === pm.id ? colors.primary + "10" : colors.card,
                  borderColor: payMethod === pm.id ? colors.primary : colors.border,
                }]}
                onPress={() => { Haptics.selectionAsync(); setPayMethod(pm.id); }}
                activeOpacity={0.8}
              >
                <View style={[ss.payIconWrap, { backgroundColor: payMethod === pm.id ? colors.primary : colors.muted }]}>
                  <Feather name={pm.icon} size={18} color={payMethod === pm.id ? "#fff" : colors.mutedForeground} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[ss.payLabel, { color: colors.foreground }]}>{pm.label}</Text>
                  <Text style={[ss.paySub, { color: colors.mutedForeground }]}>{pm.sub}</Text>
                </View>
                {payMethod === pm.id && (
                  <View style={[ss.selectedDot, { backgroundColor: colors.primary }]}>
                    <Feather name="check" size={12} color="#fff" />
                  </View>
                )}
              </TouchableOpacity>
            ))}

            {payMethod === "card" && (
              <View style={[ss.cardForm, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[ss.fieldLabel, { color: colors.foreground }]}>Card Number</Text>
                <TextInput
                  style={[ss.cardInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                  placeholder="1234 5678 9012 3456"
                  placeholderTextColor={colors.mutedForeground}
                  value={cardNum}
                  onChangeText={(v) => setCardNum(fmtCard(v))}
                  keyboardType="numeric"
                  maxLength={19}
                />
                <View style={ss.cardRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[ss.fieldLabel, { color: colors.foreground }]}>Expiry</Text>
                    <TextInput
                      style={[ss.cardInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                      placeholder="MM/YY"
                      placeholderTextColor={colors.mutedForeground}
                      value={cardExp}
                      onChangeText={(v) => setCardExp(fmtExp(v))}
                      keyboardType="numeric"
                      maxLength={5}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[ss.fieldLabel, { color: colors.foreground }]}>CVC</Text>
                    <TextInput
                      style={[ss.cardInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
                      placeholder="123"
                      placeholderTextColor={colors.mutedForeground}
                      value={cardCvc}
                      onChangeText={setCardCvc}
                      keyboardType="numeric"
                      maxLength={4}
                      secureTextEntry
                    />
                  </View>
                </View>
              </View>
            )}

            <View style={[ss.secureNote, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Feather name="lock" size={13} color={colors.mutedForeground} />
              <Text style={[ss.secureNoteText, { color: colors.mutedForeground }]}>
                Your payment is secured with 256-bit SSL encryption. DuoDate never stores your full card details.
              </Text>
            </View>
          </View>
        )}

        {/* ── STEP 3: Review & Confirm ── */}
        {step === 3 && (
          <View style={ss.stepContent}>
            <Text style={[ss.stepHeading, { color: colors.foreground }]}>Review & Confirm</Text>
            <Text style={[ss.stepSub, { color: colors.mutedForeground }]}>Check everything before completing payment</Text>

            {/* Summary */}
            <View style={[ss.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {([
                ["Experience",   exp.name],
                ["Venue",        exp.venue],
                ["Date",         selDate],
                ["Time",         selTime],
                ["Guests",       `${attendees} people`],
                ["Payment",      PAYMENT_METHODS.find((p) => p.id === payMethod)?.label ?? ""],
                ...(invitedCouples.length > 0
                  ? [["Invited", invitedCouples.map((c) => c.names.join(" & ")).join(", ")]]
                  : []) as [string, string][],
                ...(splitPayment && invitedCouples.length > 0
                  ? [["Split", `£${perCouple} each · ${payingCouples} couples`]]
                  : []) as [string, string][],
              ] as [string, string][]).map(([l, v], i, arr) => (
                <View key={l}>
                  <View style={ss.summaryRow}>
                    <Text style={[ss.summaryLabel, { color: colors.mutedForeground }]}>{l}</Text>
                    <Text style={[ss.summaryValue, { color: colors.foreground }]} numberOfLines={2}>{v}</Text>
                  </View>
                  {i < arr.length - 1 && <View style={[ss.summaryDivider, { backgroundColor: colors.border }]} />}
                </View>
              ))}
              <View style={[ss.summaryDivider, { backgroundColor: colors.border }]} />
              <View style={ss.summaryTotalRow}>
                <Text style={[ss.summaryTotalLabel, { color: colors.foreground }]}>Total</Text>
                <Text style={[ss.summaryTotalAmt, { color: colors.primary }]}>£{total}</Text>
              </View>
            </View>

            {/* Terms */}
            <View style={[ss.termsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[ss.termsTitle, { color: colors.foreground }]}>Terms & Agreements</Text>
              {([
                ["terms",      "I agree to the Terms & Conditions"],
                ["privacy",    "I agree to the Privacy Policy"],
                ["cancel",     "I understand the cancellation policy"],
                ["extras",     "I understand additional venue purchases are not included unless stated"],
                ["guidelines", "I agree to DuoDate Community Guidelines"],
              ] as [keyof typeof agreed, string][]).map(([key, label]) => (
                <TouchableOpacity
                  key={key}
                  style={ss.checkRow}
                  onPress={() => { Haptics.selectionAsync(); setAgreed((a) => ({ ...a, [key]: !a[key] })); }}
                  activeOpacity={0.8}
                >
                  <View style={[ss.checkbox, {
                    borderColor: agreed[key] ? colors.primary : colors.border,
                    backgroundColor: agreed[key] ? colors.primary : "transparent",
                  }]}>
                    {agreed[key] && <Feather name="check" size={12} color="#fff" />}
                  </View>
                  <Text style={[ss.checkLabel, { color: colors.foreground }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Disclaimers */}
            <View style={[ss.disclaimerBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Text style={[ss.disclaimerTitle, { color: colors.foreground }]}>Booking Disclaimer</Text>
              <Text style={[ss.disclaimerText, { color: colors.mutedForeground }]}>
                DuoDate facilitates bookings with partner venues. Venue partners are responsible for delivering the experience. Failure to attend may result in charges per the venue's cancellation policy. All users must comply with DuoDate Community Guidelines.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer CTA */}
      <View style={[ss.footer, { paddingBottom: insets.bottom + 10, backgroundColor: colors.background, borderTopColor: colors.border }]}>
        {step === 3 ? (
          <TouchableOpacity
            style={[ss.ctaBtn, { backgroundColor: allAgreed && !processing ? colors.primary : colors.muted }]}
            onPress={handlePay}
            disabled={processing || !allAgreed}
            activeOpacity={0.85}
          >
            {processing ? (
              <Text style={[ss.ctaBtnText, { color: "#fff" }]}>Processing Payment…</Text>
            ) : (
              <>
                <Feather name="lock" size={16} color={allAgreed ? "#fff" : colors.mutedForeground} />
                <Text style={[ss.ctaBtnText, { color: allAgreed ? "#fff" : colors.mutedForeground }]}>
                  Pay £{total} Securely
                </Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[ss.ctaBtn, { backgroundColor: canNext[step] ? colors.primary : colors.muted }]}
            onPress={() => canNext[step] && go(1)}
            activeOpacity={0.85}
          >
            <Text style={[ss.ctaBtnText, { color: canNext[step] ? "#fff" : colors.mutedForeground }]}>Continue</Text>
            <Feather name="arrow-right" size={16} color={canNext[step] ? "#fff" : colors.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const ss = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 16,
    paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12,
  },
  headerBack: { padding: 4 },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  stepCount: { fontSize: 13, fontFamily: "Inter_500Medium" },
  progressTrack: { height: 3 },
  progressFill: { height: "100%", borderRadius: 2 },
  stepLabels: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 8, paddingHorizontal: 8 },
  stepLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold" },

  body: { padding: 20, gap: 0 },
  stepContent: { gap: 16 },
  stepHeading: { fontSize: 22, fontFamily: "Inter_700Bold" },
  stepSub: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginTop: -8 },
  fieldLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 2 },

  chipsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  selChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 22, borderWidth: 1.5 },
  selChipText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  infoBox: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 10, borderWidth: 1.5, padding: 12 },
  infoText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },

  attendeeCard: { flexDirection: "row", alignItems: "center", borderRadius: 18, borderWidth: 1.5, padding: 10, gap: 20, alignSelf: "center" },
  attendeeBtn: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  attendeeBtnStep: { fontSize: 10, fontWeight: "700", marginTop: 1 },
  attendeeCenter: { alignItems: "center", minWidth: 60 },
  attendeeNum: { fontSize: 38, fontFamily: "Inter_700Bold" },
  attendeeSub: { fontSize: 12, fontFamily: "Inter_400Regular" },

  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: 14, borderWidth: 1.5, padding: 16 },
  totalLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  totalAmt: { fontSize: 30, fontFamily: "Inter_700Bold" },

  splitCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1.5, padding: 16, gap: 12 },
  splitTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  splitSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  toggle: { width: 48, height: 28, borderRadius: 14, justifyContent: "center", position: "relative" },
  toggleThumb: { position: "absolute", width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff", shadowColor: "#2A0E63", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.2, shadowRadius: 2, elevation: 2 },
  splitInfo: { flexDirection: "row", alignItems: "flex-start", gap: 10, borderRadius: 12, borderWidth: 1.5, padding: 12 },
  splitInfoText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 19 },

  inviteHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  inviteBadge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" },
  inviteBadgeText: { color: "#fff", fontSize: 12, fontFamily: "Inter_700Bold" },
  inviteRow: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, borderWidth: 1.5, padding: 12 },
  inviteAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  inviteAvatarText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold" },
  inviteName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  inviteSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  inviteCheck: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },

  notesCard: { borderRadius: 14, borderWidth: 1.5, padding: 14, gap: 8 },
  textArea: { borderWidth: 1.5, borderRadius: 10, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 80, textAlignVertical: "top" },

  payOption: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 14, borderWidth: 1.5, padding: 14 },
  payIconWrap: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  payLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  paySub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  selectedDot: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },

  cardForm: { borderRadius: 14, borderWidth: 1.5, padding: 14, gap: 12 },
  cardInput: { borderWidth: 1.5, borderRadius: 10, padding: 12, fontSize: 16, fontFamily: "Inter_500Medium" },
  cardRow: { flexDirection: "row", gap: 12 },
  secureNote: { flexDirection: "row", alignItems: "flex-start", gap: 8, borderRadius: 10, borderWidth: 1.5, padding: 12 },
  secureNoteText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 17 },

  summaryCard: { borderRadius: 16, borderWidth: 1.5, padding: 16, gap: 10 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  summaryLabel: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 0.4 },
  summaryValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", flex: 0.6, textAlign: "right" },
  summaryDivider: { height: 1 },
  summaryTotalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  summaryTotalLabel: { fontSize: 16, fontFamily: "Inter_700Bold" },
  summaryTotalAmt: { fontSize: 28, fontFamily: "Inter_700Bold" },

  termsCard: { borderRadius: 16, borderWidth: 1.5, padding: 16, gap: 12 },
  termsTitle: { fontSize: 15, fontFamily: "Inter_700Bold" },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 },
  checkLabel: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 19 },

  disclaimerBox: { borderRadius: 14, borderWidth: 1.5, padding: 14, gap: 6 },
  disclaimerTitle: { fontSize: 13, fontFamily: "Inter_700Bold" },
  disclaimerText: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },

  footer: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  ctaBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, borderRadius: 16 },
  ctaBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },

  // Confirmation
  confirmBody: { padding: 20, gap: 18, alignItems: "stretch" },
  confirmHero: { borderRadius: 20, padding: 30, alignItems: "center", gap: 12 },
  confirmCheck: { width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  confirmTitle: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#fff" },
  confirmSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", textAlign: "center", lineHeight: 21 },
  receiptCard: { borderRadius: 16, borderWidth: 1.5, padding: 16, gap: 10 },
  receiptRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  receiptDivider: { height: 1 },
  receiptLabel: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 0.45 },
  receiptValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", flex: 0.55, textAlign: "right" },
  receiptValueBig: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "right" },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  confirmNote: { flexDirection: "row", alignItems: "flex-start", gap: 10, borderRadius: 12, borderWidth: 1.5, padding: 14 },
  confirmNoteText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 19 },
  doneBtn: { paddingVertical: 16, borderRadius: 16, alignItems: "center" },
  doneBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  viewBtn: { alignItems: "center", paddingVertical: 8 },
  viewBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
