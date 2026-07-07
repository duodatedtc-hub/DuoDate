import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import {
  BOOKING_STATUS_META,
  CANCELLATION_POLICY_TEXT,
  type Booking,
} from "@/data/bookingData";
import { useColors } from "@/hooks/useColors";

const REVIEW_TAGS = [
  "Amazing service", "Fun & memorable", "Good value",
  "Great atmosphere", "Great for networking", "Ideal for socialising",
  "Perfect for first meetups", "Would return",
];

function ReviewSheet({
  booking,
  onClose,
  onSubmit,
}: {
  booking: Booking;
  onClose: () => void;
  onSubmit: (id: string) => void;
}) {
  const colors = useColors();
  const [ratings, setRatings] = useState({ atmosphere: 0, service: 0, value: 0, foodDrink: 0, overall: 0 });
  const [tags, setTags] = useState<string[]>([]);

  const cats = [
    { key: "atmosphere" as const, label: "Atmosphere" },
    { key: "service" as const,    label: "Service" },
    { key: "value" as const,      label: "Value" },
    { key: "foodDrink" as const,  label: "Food & Drink" },
    { key: "overall" as const,    label: "Overall" },
  ];

  const canSubmit = Object.values(ratings).every((r) => r > 0);

  return (
    <View style={[rs.sheet, { backgroundColor: colors.card, borderTopColor: "#000000"}]}>
      <View style={rs.handle} />
      <Text style={[rs.title, { color: colors.foreground }]}>Leave a Review</Text>
      <Text style={[rs.sub, { color: colors.mutedForeground }]}>
        {booking.experienceName} at {booking.venueName}
      </Text>

      {cats.map(({ key, label }) => (
        <View key={key} style={rs.ratingRow}>
          <Text style={[rs.ratingLabel, { color: colors.foreground }]}>{label}</Text>
          <View style={rs.stars}>
            {[1, 2, 3, 4, 5].map((s) => (
              <TouchableOpacity key={s} onPress={() => { Haptics.selectionAsync(); setRatings((r) => ({ ...r, [key]: s })); }}>
                <Feather name="star" size={26} color={s <= ratings[key] ? "#FF9500" : colors.border} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}

      <View style={rs.tagsWrap}>
        {REVIEW_TAGS.map((tag) => {
          const sel = tags.includes(tag);
          return (
            <TouchableOpacity
              key={tag}
              style={[rs.tagChip, {
                backgroundColor: sel ? colors.primary + "15" : colors.muted,
                borderColor: activeColors().border,
              }]}
              onPress={() => { Haptics.selectionAsync(); setTags((prev) => sel ? prev.filter((t) => t !== tag) : [...prev, tag]); }}
            >
              <Text style={[rs.tagText, { color: sel ? colors.primary : colors.mutedForeground }]}>{tag}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={rs.actions}>
        <TouchableOpacity style={[rs.skipBtn, { borderColor: activeColors().border}]} onPress={onClose}>
          <Text style={[rs.skipText, { color: colors.mutedForeground }]}>Skip</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[rs.submitBtn, { backgroundColor: canSubmit ? colors.primary : colors.muted }]}
          onPress={() => canSubmit && onSubmit(booking.id)}
          disabled={!canSubmit}
        >
          <Text style={[rs.submitText, { color: canSubmit ? "#fff" : colors.mutedForeground }]}>Submit Review</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function BookingCard({
  booking,
  onCancel,
  onReview,
  onReceipt,
}: {
  booking: Booking;
  onCancel: () => void;
  onReview: () => void;
  onReceipt: () => void;
}) {
  const colors = useColors();
  const sm = BOOKING_STATUS_META[booking.status];
  const pm = CANCELLATION_POLICY_TEXT[booking.cancellationPolicy];

  return (
    <View style={[bs.card, { backgroundColor: colors.card, borderColor: activeColors().border}]}>
      <View style={bs.cardTop}>
        <View style={{ flex: 1 }}>
          <Text style={[bs.cardTitle, { color: colors.foreground }]} numberOfLines={1}>{booking.experienceName}</Text>
          <Text style={[bs.cardVenue, { color: colors.mutedForeground }]}>{booking.venueName}</Text>
        </View>
        <View style={[bs.statusPill, { backgroundColor: sm.color + "18" }]}>
          <Text style={[bs.statusText, { color: sm.color }]}>{sm.emoji} {sm.label}</Text>
        </View>
      </View>

      <View style={[bs.detailsRow, { backgroundColor: colors.muted }]}>
        {([
          { icon: "calendar" as const, text: booking.date },
          { icon: "clock" as const, text: booking.time },
          { icon: "users" as const, text: `${booking.attendees} guests` },
        ]).map((d, i) => (
          <React.Fragment key={d.text}>
            {i > 0 && <View style={[bs.detailDiv, { backgroundColor: colors.border }]} />}
            <View style={bs.detailItem}>
              <Feather name={d.icon} size={13} color={colors.primary} />
              <Text style={[bs.detailText, { color: colors.foreground }]}>{d.text}</Text>
            </View>
          </React.Fragment>
        ))}
      </View>

      <View style={bs.refRow}>
        <View>
          <Text style={[bs.refLabel, { color: colors.mutedForeground }]}>Booking Ref</Text>
          <Text style={[bs.refValue, { color: colors.foreground }]}>{booking.bookingRef}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={[bs.refLabel, { color: colors.mutedForeground }]}>Total Paid</Text>
          <Text style={[bs.totalPaid, { color: colors.primary }]}>£{booking.totalAmount}</Text>
        </View>
      </View>

      <View style={bs.chipsRow}>
        <View style={[bs.policyChip, { backgroundColor: pm.color + "12", borderColor: activeColors().border}]}>
          <Feather name="shield" size={11} color={pm.color} />
          <Text style={[bs.policyChipText, { color: pm.color }]}>{pm.label}</Text>
        </View>
        {booking.splitPayment && (
          <View style={[bs.policyChip, { backgroundColor: "#B3622E12", borderColor: activeColors().border}]}>
            <Feather name="users" size={11} color="#B3622E" />
            <Text style={[bs.policyChipText, { color: activeColors().text }]}>Split payment</Text>
          </View>
        )}
      </View>

      <View style={bs.actions}>
        <TouchableOpacity style={[bs.actBtn, { backgroundColor: colors.muted }]} onPress={onReceipt}>
          <Feather name="file-text" size={14} color={colors.foreground} />
          <Text style={[bs.actBtnText, { color: colors.foreground }]}>Receipt</Text>
        </TouchableOpacity>
        {booking.status === "completed" && !booking.reviewId && (
          <TouchableOpacity style={[bs.actBtn, { backgroundColor: colors.primary + "10", borderColor: activeColors().border, borderWidth: 1 }]} onPress={onReview}>
            <Feather name="star" size={14} color={colors.primary} />
            <Text style={[bs.actBtnText, { color: colors.primary }]}>Review</Text>
          </TouchableOpacity>
        )}
        {(booking.status === "confirmed" || booking.status === "awaiting_venue") && (
          <TouchableOpacity style={[bs.actBtn, { backgroundColor: "#B3292210", borderColor: activeColors().border, borderWidth: 1 }]} onPress={onCancel}>
            <Feather name="x-circle" size={14} color="#B32922" />
            <Text style={[bs.actBtnText, { color: "#B32922" }]}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export default function BookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { bookings, cancelBooking, markReviewed } = useApp();
  const [tab, setTab] = useState<"Upcoming" | "Past">("Upcoming");
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);

  const isUpcoming = (b: Booking) => ["pending", "awaiting_venue", "confirmed"].includes(b.status);
  const isPast = (b: Booking) => ["completed", "cancelled", "refunded"].includes(b.status);
  const shown = bookings.filter(tab === "Upcoming" ? isUpcoming : isPast);

  function handleCancel(b: Booking) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      "Cancel Booking",
      `Cancel ${b.experienceName}?\n\n${CANCELLATION_POLICY_TEXT[b.cancellationPolicy].detail}`,
      [
        { text: "Keep Booking", style: "cancel" },
        { text: "Cancel", style: "destructive", onPress: () => { cancelBooking(b.id); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } },
      ]
    );
  }

  function handleReceipt(b: Booking) {
    Alert.alert(
      `Receipt — ${b.bookingRef}`,
      [
        `Experience: ${b.experienceName}`,
        `Venue: ${b.venueName}`,
        `Date: ${b.date} at ${b.time}`,
        `Guests: ${b.attendees}`,
        `Amount Paid: £${b.totalAmount}`,
        `Payment: ${b.paymentMethod.replace(/_/g, " ")}`,
        `Cancellation: ${CANCELLATION_POLICY_TEXT[b.cancellationPolicy].label}`,
        "",
        "Support: support@duodate.app",
      ].join("\n"),
      [{ text: "Close" }]
    );
  }

  return (
    <View style={[bs.container, { backgroundColor: colors.background }]}>
      <View style={[bs.header, { paddingTop: (Platform.OS === "web" ? 67 : insets.top) + 6 }]}>
        <TouchableOpacity onPress={() => router.back()} style={bs.backBtn}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <View>
          <Text style={[bs.title, { color: colors.foreground }]}>My Bookings</Text>
          <Text style={[bs.subtitle, { color: colors.mutedForeground }]}>
            {bookings.length} booking{bookings.length !== 1 ? "s" : ""}
          </Text>
        </View>
      </View>

      <View style={[bs.tabRow, { backgroundColor: colors.muted }]}>
        {(["Upcoming", "Past"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[bs.tabBtn, tab === t && { backgroundColor: colors.background }]}
            onPress={() => { Haptics.selectionAsync(); setTab(t); }}
          >
            <Text style={[bs.tabText, { color: tab === t ? colors.foreground : colors.mutedForeground }]}>
              {t}{t === "Upcoming" && bookings.filter(isUpcoming).length > 0 ? ` (${bookings.filter(isUpcoming).length})` : ""}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={shown}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[bs.list, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={bs.empty}>
            <LinearGradient colors={["#4C29B320", "#34659E20"]} style={bs.emptyIcon}>
              <Feather name="calendar" size={36} color={colors.primary} />
            </LinearGradient>
            <Text style={[bs.emptyTitle, { color: colors.foreground }]}>
              {tab === "Upcoming" ? "No upcoming bookings" : "No past bookings"}
            </Text>
            <Text style={[bs.emptyText, { color: colors.mutedForeground }]}>
              {tab === "Upcoming"
                ? "Browse experiences and book your next double date"
                : "Your completed experiences will appear here"}
            </Text>
            {tab === "Upcoming" && (
              <TouchableOpacity
                style={[bs.browseBtn, { backgroundColor: colors.primary }]}
                onPress={() => router.push("/(tabs)/experiences")}
              >
                <Text style={bs.browseBtnText}>Browse Experiences</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <BookingCard
            booking={item}
            onCancel={() => handleCancel(item)}
            onReview={() => setReviewBooking(item)}
            onReceipt={() => handleReceipt(item)}
          />
        )}
      />

      {reviewBooking && (
        <ReviewSheet
          booking={reviewBooking}
          onClose={() => setReviewBooking(null)}
          onSubmit={(id) => {
            markReviewed(id);
            setReviewBooking(null);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert("Review Submitted!", "Thank you — your review helps other couples find great experiences.");
          }}
        />
      )}
    </View>
  );
}

const bs = themed((c) => StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 14, paddingHorizontal: 20, paddingBottom: 14 },
  backBtn: { padding: 4, marginTop: 2 },
  title: { fontSize: 24, fontFamily: "Inter_600SemiBold", letterSpacing: -0.5 },
  subtitle: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  tabRow: { flexDirection: "row", marginHorizontal: 16, marginBottom: 12, borderRadius: 10, padding: 4 },
  tabBtn: { flex: 1, paddingVertical: 9, alignItems: "center", borderRadius: 8 },
  tabText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  list: { paddingHorizontal: 16, paddingTop: 4, gap: 14 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  cardTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.2 },
  cardVenue: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, flexShrink: 0 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  detailsRow: { flexDirection: "row", borderRadius: 10, padding: 10, justifyContent: "space-around" },
  detailItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  detailDiv: { width: 1, height: 16 },
  detailText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  refRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  refLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 2 },
  refValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  totalPaid: { fontSize: 20, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  chipsRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  policyChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
  policyChipText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  actions: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  actBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14 },
  actBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  empty: { alignItems: "center", gap: 12, paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", textAlign: "center", letterSpacing: -0.3 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 21 },
  browseBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14, marginTop: 4 },
  browseBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));

const rs = themed((c) => StyleSheet.create({
  sheet: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    borderTopWidth: 1, padding: 20, gap: 14, paddingBottom: 34,
  },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(76,41,179,0.28)", alignSelf: "center", marginBottom: 4 },
  title: { fontSize: 18, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  sub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: -6 },
  ratingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  ratingLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  stars: { flexDirection: "row", gap: 4 },
  tagsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tagChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  tagText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  actions: { flexDirection: "row", gap: 12, marginTop: 4 },
  skipBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, borderWidth: 1, alignItems: "center" },
  skipText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  submitBtn: { flex: 2, paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  submitText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));
