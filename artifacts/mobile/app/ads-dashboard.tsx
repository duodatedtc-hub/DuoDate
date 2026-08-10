import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { confirmDialog } from "@/utils/dialog";
import {
  OBJECTIVES,
  campaignPhase,
  simulateMetrics,
  type Campaign,
  type CampaignStatus,
} from "@/data/promotionData";

const STATUS_META: Record<CampaignStatus, { label: string; color: string; bg: string }> = {
  in_review: { label: "In review", color: "#8A6D1A", bg: "#FBF3D8" },
  active: { label: "Active", color: "#1E7F50", bg: "#DFF5E9" },
  paused: { label: "Paused", color: "#6B7280", bg: "#EEF0F3" },
  rejected: { label: "Rejected", color: "#C0392B", bg: "#FDECEC" },
  completed: { label: "Completed", color: "#4C29B3", bg: "#EEE9FB" },
  cancelled: { label: "Cancelled", color: "#6B7280", bg: "#EEF0F3" },
};

/** Advertiser dashboard — reach, spend and performance for every campaign. */
export default function AdsDashboardScreen() {
  const insets = useSafeAreaInsets();
  const { campaigns, setCampaignState } = useApp();
  const c = activeColors();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  // Snapshot the clock once per render so all cards agree.
  const now = Date.now();

  const totals = useMemo(() => {
    let spend = 0, reach = 0, impressions = 0, engagements = 0;
    for (const cp of campaigns) {
      const m = simulateMetrics(cp, now);
      spend += m.spend; reach += m.reach; impressions += m.impressions; engagements += m.engagements;
    }
    return { spend, reach, impressions, rate: impressions ? engagements / impressions : 0 };
  }, [campaigns, now]);

  function handleCancel(cp: Campaign) {
    confirmDialog({
      title: "End this campaign?",
      message: "It stops running immediately. You won't be charged for unused days.",
      confirmText: "End campaign",
      destructive: true,
      onConfirm: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        setCampaignState(cp.id, "cancelled");
      },
    });
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <PageHeader title="Ads Dashboard" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 14 }}>
        {/* Totals */}
        <View style={styles.totalsRow}>
          <TotalCard label="Total spend" value={`£${totals.spend.toFixed(2)}`} icon="credit-card" />
          <TotalCard label="Reach" value={totals.reach.toLocaleString()} icon="users" />
        </View>
        <View style={styles.totalsRow}>
          <TotalCard label="Impressions" value={totals.impressions.toLocaleString()} icon="eye" />
          <TotalCard label="Engagement rate" value={`${(totals.rate * 100).toFixed(1)}%`} icon="heart" />
        </View>

        <Text style={styles.sectionTitle}>Campaigns</Text>
        {campaigns.length === 0 && (
          <View style={styles.emptyCard}>
            <Feather name="trending-up" size={26} color={c.primary} />
            <Text style={styles.emptyTitle}>No campaigns yet</Text>
            <Text style={styles.emptySub}>
              Tap Promote on any of your posts, listings or creator content to launch your first Featured Placement.
            </Text>
          </View>
        )}

        {campaigns.map((cp) => {
          const phase = campaignPhase(cp, now);
          const meta = STATUS_META[phase];
          const m = simulateMetrics(cp, now);
          const obj = OBJECTIVES.find((o) => o.key === cp.objective);
          const open = !!expanded[cp.id];
          return (
            <View key={cp.id} style={styles.campCard}>
              <TouchableOpacity
                style={styles.campHead}
                activeOpacity={0.8}
                onPress={() => setExpanded((p) => ({ ...p, [cp.id]: !p[cp.id] }))}
              >
                {cp.contentImageUri ? (
                  <Image source={{ uri: cp.contentImageUri }} style={styles.campThumb} />
                ) : (
                  <View style={[styles.campThumb, styles.campThumbFallback]}>
                    <Feather name={(obj?.icon as any) ?? "star"} size={16} color={c.primary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.campTitle} numberOfLines={1}>{cp.contentTitle}</Text>
                  <Text style={styles.campSub} numberOfLines={1}>
                    {obj?.label} · £{cp.budget} · {cp.durationDays}d
                  </Text>
                </View>
                <View style={[styles.statusChip, { backgroundColor: meta.bg }]}>
                  <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
                </View>
                <Feather name={open ? "chevron-up" : "chevron-down"} size={16} color={c.mutedForeground} />
              </TouchableOpacity>

              {phase === "rejected" && cp.rejectionReason ? (
                <Text style={styles.rejectText}>{cp.rejectionReason}</Text>
              ) : (
                <>
                  {/* Delivery progress */}
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${Math.round(m.progress * 100)}%` }]} />
                  </View>
                  <View style={styles.spendRow}>
                    <Text style={styles.spendText}>£{m.spend.toFixed(2)} of £{cp.budget}.00 spent</Text>
                    <Text style={styles.spendText}>{(m.engagementRate * 100).toFixed(1)}% engagement</Text>
                  </View>
                </>
              )}

              {open && (
                <>
                  <View style={styles.metricsGrid}>
                    <Metric label="Reach" value={m.reach} />
                    <Metric label="Impressions" value={m.impressions} />
                    <Metric label="Profile visits" value={m.profileVisits} />
                    <Metric label="Link clicks" value={m.linkClicks} />
                    <Metric label="Messages" value={m.messages} />
                    <Metric label="Followers gained" value={m.followersGained} />
                    <Metric label="Bookings" value={m.bookings} />
                    <Metric label="Engagements" value={m.engagements} />
                  </View>
                  <Text style={styles.targetLine} numberOfLines={2}>
                    {cp.targetLocation} · {cp.targetAudiences.join(", ")} · ages {cp.ageMin}–{cp.ageMax}
                    {cp.interests.length ? ` · ${cp.interests.join(", ")}` : ""}
                  </Text>
                  <Text style={styles.receiptLine}>
                    Paid with card •••• {cp.payment.last4} · receipt {cp.payment.receiptId}
                  </Text>
                  {(phase === "active" || phase === "paused" || phase === "in_review") && (
                    <View style={styles.actionRow}>
                      {phase !== "in_review" && (
                        <TouchableOpacity
                          style={styles.actionBtn}
                          activeOpacity={0.8}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setCampaignState(cp.id, phase === "paused" ? "approved" : "paused");
                          }}
                        >
                          <Feather name={phase === "paused" ? "play" : "pause"} size={14} color={c.foreground} />
                          <Text style={styles.actionText}>{phase === "paused" ? "Resume" : "Pause"}</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity style={styles.actionBtn} activeOpacity={0.8} onPress={() => handleCancel(cp)}>
                        <Feather name="x-circle" size={14} color={c.destructive} />
                        <Text style={[styles.actionText, { color: c.destructive }]}>End campaign</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function TotalCard({ label, value, icon }: { label: string; value: string; icon: any }) {
  const c = activeColors();
  return (
    <View style={styles.totalCard}>
      <Feather name={icon} size={16} color={c.primary} />
      <Text style={styles.totalValue}>{value}</Text>
      <Text style={styles.totalLabel}>{label}</Text>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value.toLocaleString()}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  totalsRow: { flexDirection: "row", gap: 12 },
  totalCard: {
    flex: 1, borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 14, gap: 5,
  },
  totalValue: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: c.foreground },
  totalLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.foreground, marginTop: 8 },
  emptyCard: {
    alignItems: "center", gap: 8, padding: 28,
    borderWidth: 1, borderColor: c.border, borderRadius: 14,
  },
  emptyTitle: { fontSize: 15.5, fontFamily: "Inter_600SemiBold", color: c.foreground },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", lineHeight: 18 },
  campCard: { borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 14, gap: 10 },
  campHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  campThumb: { width: 40, height: 40, borderRadius: 9 },
  campThumbFallback: { alignItems: "center", justifyContent: "center", backgroundColor: "rgba(76,41,179,0.08)" },
  campTitle: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: c.foreground },
  campSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  statusChip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  rejectText: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: c.destructive, lineHeight: 17 },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: c.muted, overflow: "hidden" },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: activeColors().primary },
  spendRow: { flexDirection: "row", justifyContent: "space-between" },
  spendText: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 2 },
  metric: {
    width: "47%", borderWidth: 1, borderColor: c.border, borderRadius: 12,
    paddingVertical: 10, paddingHorizontal: 12, gap: 2, flexGrow: 1,
  },
  metricValue: { fontSize: 16.5, fontFamily: "Inter_600SemiBold", color: c.foreground },
  metricLabel: { fontSize: 11.5, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  targetLine: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 16 },
  receiptLine: { fontSize: 11.5, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 2 },
  actionBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderWidth: 1, borderColor: c.border, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8,
  },
  actionText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: c.foreground },
}));
