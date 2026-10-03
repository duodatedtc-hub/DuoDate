import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Image, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { itineraryLink, itineraryTotal, type ItineraryStop } from "@/utils/dateItinerary";
import { CATEGORY_ICONS, formatMoney, isOvernight, timeRange, travelIcon } from "./itineraryShared";

function openLink(value: string) {
  try {
    const url = itineraryLink(value);
    if (url) Linking.openURL(url).catch(() => undefined);
  } catch {
    // invalid links are never rendered as tappable
  }
}

function safeLink(value: string): string | null {
  try { return itineraryLink(value) || null; } catch { return null; }
}

export function ItinerarySummary({ stops, startTime, endTime }: { stops: readonly ItineraryStop[]; startTime: string; endTime: string }) {
  return (
    <View style={styles.summary}>
      <View style={styles.summaryCell}>
        <Text style={styles.summaryLabel}>Estimated</Text>
        <Text style={styles.summaryValue}>{formatMoney(itineraryTotal(stops))}</Text>
      </View>
      <View style={styles.summaryDivider} />
      <View style={styles.summaryCell}>
        <Text style={styles.summaryLabel}>Time</Text>
        <Text style={styles.summaryValue}>{startTime || "--:--"}–{endTime || "--:--"}</Text>
        {isOvernight(startTime, endTime) ? <Text style={styles.plusDay}>+1 day</Text> : null}
      </View>
      <View style={styles.summaryDivider} />
      <View style={styles.summaryCell}>
        <Text style={styles.summaryLabel}>Stops</Text>
        <Text style={styles.summaryValue}>{stops.length}</Text>
      </View>
    </View>
  );
}

export default function ItineraryTimeline({ stops }: { stops: readonly ItineraryStop[] }) {
  if (stops.length === 0) {
    return (
      <View style={styles.empty}>
        <Feather name="map" size={22} color={activeColors().mutedForeground} />
        <Text style={styles.emptyText}>Add stops to see your date take shape.</Text>
      </View>
    );
  }
  return (
    <View>
      {stops.map((stop, index) => {
        const last = index === stops.length - 1;
        const link = safeLink(stop.website);
        return (
          <View key={stop.id}>
            <View style={styles.row}>
              <View style={styles.timeCol}>
                <Text style={styles.time}>{stop.startTime}</Text>
                <Text style={styles.timeEnd}>{stop.endTime}{isOvernight(stop.startTime, stop.endTime) ? " +1" : ""}</Text>
              </View>
              <View style={styles.railCol}>
                <View style={styles.node}><Text style={styles.nodeText}>{index + 1}</Text></View>
                <View style={[styles.rail, last && styles.railHidden]} />
              </View>
              <View style={styles.stopCard}>
                <View style={styles.stopHead}>
                  <Feather name={CATEGORY_ICONS[stop.category]} size={14} color={activeColors().primary} />
                  <Text style={styles.category}>{stop.category}</Text>
                  {stop.estimatedCost > 0 ? <Text style={styles.cost}>{formatMoney(stop.estimatedCost)}</Text> : null}
                </View>
                <Text style={styles.stopTitle}>{stop.title}</Text>
                <Text style={styles.meta}>{timeRange(stop.startTime, stop.endTime)}</Text>
                {stop.location ? (
                  <View style={styles.metaRow}>
                    <Feather name="map-pin" size={12} color={activeColors().mutedForeground} />
                    <Text style={styles.meta}>{stop.location}</Text>
                  </View>
                ) : null}
                {stop.bookingReference ? (
                  <View style={styles.metaRow}>
                    <Feather name="bookmark" size={12} color={activeColors().mutedForeground} />
                    <Text style={styles.meta}>Ref: {stop.bookingReference}</Text>
                  </View>
                ) : null}
                {link ? (
                  <TouchableOpacity style={styles.metaRow} onPress={() => openLink(link)} accessibilityRole="link" accessibilityLabel={`Open booking link for ${stop.title}`}>
                    <Feather name="external-link" size={12} color={activeColors().primary} />
                    <Text style={styles.link} numberOfLines={1}>{link.replace(/^https?:\/\//, "").replace(/\/$/, "")}</Text>
                  </TouchableOpacity>
                ) : null}
                {stop.notes ? <Text style={styles.notes}>{stop.notes}</Text> : null}
                {stop.imageUri ? <Image source={{ uri: stop.imageUri }} style={styles.image} accessibilityLabel={`Photo for ${stop.title}`} /> : null}
              </View>
            </View>
            {!last ? (
              <View style={styles.row}>
                <View style={styles.timeCol} />
                <View style={styles.railCol}><View style={[styles.rail, styles.railDashed]} /></View>
                <View style={styles.travel}>
                  <Feather name={travelIcon(stop.travelMethod)} size={12} color={activeColors().mutedForeground} />
                  <Text style={styles.travelText}>
                    {[stop.travelMethod || "Travel", stop.travelMinutes !== undefined ? `${stop.travelMinutes} min` : null].filter(Boolean).join(" · ")}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  empty: { alignItems: "center", gap: 8, padding: 24, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: c.border },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center" },
  row: { flexDirection: "row" },
  timeCol: { width: 48, paddingTop: 2 },
  time: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  timeEnd: { fontSize: 11, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  railCol: { width: 30, alignItems: "center" },
  node: { width: 24, height: 24, borderRadius: 12, backgroundColor: activeColors().primary, alignItems: "center", justifyContent: "center" },
  nodeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },
  rail: { flex: 1, width: 2, backgroundColor: c.border, minHeight: 12 },
  railHidden: { opacity: 0 },
  railDashed: { opacity: 0.7 },
  stopCard: { flex: 1, marginLeft: 6, marginBottom: 6, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  stopHead: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  category: { flex: 1, fontSize: 11, fontFamily: "Inter_600SemiBold", color: activeColors().primary, textTransform: "uppercase", letterSpacing: 0.5 },
  cost: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  stopTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text, marginBottom: 2 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 },
  meta: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  link: { flexShrink: 1, fontSize: 12.5, fontFamily: "Inter_500Medium", color: activeColors().primary, textDecorationLine: "underline" },
  notes: { marginTop: 6, fontSize: 13, lineHeight: 18, fontFamily: "Inter_400Regular", color: c.text },
  image: { marginTop: 8, width: "100%", height: 140, borderRadius: 10, backgroundColor: c.muted },
  travel: { flexDirection: "row", alignItems: "center", gap: 6, marginLeft: 6, paddingVertical: 8 },
  travelText: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  summary: { flexDirection: "row", marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: c.muted },
  summaryCell: { flex: 1, alignItems: "center" },
  summaryDivider: { width: 1, backgroundColor: c.border },
  summaryLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: c.mutedForeground, textTransform: "uppercase", letterSpacing: 0.5 },
  summaryValue: { marginTop: 4, fontSize: 15, fontFamily: "Inter_700Bold", color: c.text },
  plusDay: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
}));
