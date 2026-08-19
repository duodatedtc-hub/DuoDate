import PageHeader from "@/components/PageHeader";
import { activeColors, themed } from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import {
  addAppeal,
  AppealRecord,
  caseStatusLabel,
  deriveCaseStatus,
  deriveStanding,
  getAppeals,
  getEffectiveStrikes,
  getStrikes,
  standingLabel,
  StrikeRecord,
} from "@/utils/contentPolicy";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const STANDING_COLORS: Record<string, string> = {
  good: "#248B3E",
  warning: "#B39600",
  upload_restricted: "#B3622E",
  under_review: "#B3622E",
  suspended: "#B32922",
};

const LADDER = [
  { step: "1st strike", outcome: "Warning" },
  { step: "2nd strike", outcome: "Uploads restricted for 72 hours" },
  { step: "3rd strike", outcome: "Account review" },
  { step: "4th strike", outcome: "Suspension" },
];

const WORKFLOW = [
  { icon: "flag", text: "A report is filed (copyright, stolen content, impersonation, inappropriate content or spam)." },
  { icon: "search", text: "Moderation reviews the reported content against the Content Policy." },
  { icon: "trash-2", text: "Infringing content is removed and the uploader is notified with the reason." },
  { icon: "rotate-ccw", text: "The uploader can appeal — appeals are reviewed once and the outcome is final." },
  { icon: "archive", text: "Every action is recorded in moderation history." },
];

export default function ModerationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { flaggedProfiles, couples } = useApp();
  const [strikes, setStrikes] = useState<StrikeRecord[]>([]);
  const [appeals, setAppeals] = useState<AppealRecord[]>([]);
  const [, setTick] = useState(0);

  const load = useCallback(() => {
    getStrikes().then(setStrikes);
    getAppeals().then(setAppeals);
  }, []);

  useEffect(() => {
    load();
    // Statuses are render-derived from timestamps; refresh periodically.
    const t = setInterval(() => setTick((n) => n + 1), 15000);
    return () => clearInterval(t);
  }, [load]);

  // Strikes whose appeal was upheld don't count towards standing — same
  // calculation the publish guard uses (getEffectiveStrikes).
  const [effectiveStrikes, setEffectiveStrikes] = useState<StrikeRecord[]>([]);
  useEffect(() => {
    getEffectiveStrikes().then(setEffectiveStrikes);
  }, [strikes, appeals]);
  const standing = deriveStanding(effectiveStrikes);
  const standingColor = STANDING_COLORS[standing];

  async function appealStrike(strikeId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAppeals(await addAppeal(strikeId));
  }

  function coupleName(coupleId: string): string {
    const c = couples.find((x) => x.id === coupleId);
    return c ? c.names.filter(Boolean).join(" & ") : "A reported account";
  }

  return (
    <View style={s.container}>
      <PageHeader
        title="Reports & Flags"
        subtitle="Reports you've made, strikes and account standing"
        fallbackRoute="/settings"
      />
      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, 16) + 44 }]}
        showsVerticalScrollIndicator
      >
        {/* Account standing */}
        <Text style={s.sectionTitle}>Account standing</Text>
        <View style={s.card}>
          <View style={s.row}>
            <View style={[s.icon, { backgroundColor: standingColor + "20" }]}>
              <Feather
                name={standing === "good" ? "check-circle" : "alert-triangle"}
                size={16}
                color={standingColor}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.label, { color: standingColor }]}>{standingLabel(standing)}</Text>
              <Text style={s.sub}>
                {effectiveStrikes.length === 0
                  ? "No strikes on your account. Keep sharing content you own."
                  : `${effectiveStrikes.length} active strike${effectiveStrikes.length === 1 ? "" : "s"} on your account.`}
              </Text>
            </View>
          </View>
        </View>

        {/* Strikes */}
        {strikes.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Your strikes</Text>
            <View style={s.card}>
              {strikes.map((st, i) => {
                const appeal = appeals.find((a) => a.caseId === st.id);
                const status = deriveCaseStatus(st.id, st.timestamp, appeal);
                return (
                  <View key={st.id}>
                    {i > 0 && <View style={s.divider} />}
                    <View style={s.row}>
                      <View style={[s.icon, { backgroundColor: "#B3292220" }]}>
                        <Feather name="alert-octagon" size={16} color="#B32922" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.label}>{st.reason}</Text>
                        <Text style={s.sub}>
                          {new Date(st.timestamp).toLocaleDateString()} · {appeal ? caseStatusLabel(status) : "Strike recorded"}
                        </Text>
                      </View>
                      {!appeal && (
                        <TouchableOpacity style={s.appealBtn} onPress={() => appealStrike(st.id)} activeOpacity={0.8}>
                          <Text style={s.appealText}>Appeal</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}

        {/* My reports */}
        <Text style={s.sectionTitle}>Reports you've made</Text>
        {flaggedProfiles.length === 0 ? (
          <View style={s.card}>
            <View style={s.row}>
              <View style={[s.icon, { backgroundColor: "#4C29B320" }]}>
                <Feather name="flag" size={16} color="#4C29B3" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>No reports yet</Text>
                <Text style={s.sub}>
                  Report accounts or content from any profile. Reports are confidential.
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={s.card}>
            {flaggedProfiles.map((r, i) => {
              const status = deriveCaseStatus(r.id, new Date(r.timestamp).getTime());
              const resolved = status !== "under_review";
              return (
                <View key={r.id}>
                  {i > 0 && <View style={s.divider} />}
                  <View style={s.row}>
                    <View style={[s.icon, { backgroundColor: (resolved ? "#248B3E" : "#B39600") + "20" }]}>
                      <Feather name={resolved ? "check" : "clock"} size={16} color={resolved ? "#248B3E" : "#B39600"} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.label}>{coupleName(r.coupleId)}</Text>
                      <Text style={s.reportReason}>{r.reason}</Text>
                      {r.description ? (
                        <Text style={s.reportDescription}>{r.description}</Text>
                      ) : null}
                      <Text style={s.sub}>
                        {new Date(r.timestamp).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}{" · "}{caseStatusLabel(status)}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
        <Text style={s.note}>
          The people you report are never told who reported them.
        </Text>

        {/* Strike ladder */}
        <Text style={s.sectionTitle}>How strikes work</Text>
        <View style={s.card}>
          {LADDER.map((l, i) => (
            <View key={l.step}>
              {i > 0 && <View style={s.divider} />}
              <View style={s.row}>
                <View style={[s.stepBadge]}>
                  <Text style={s.stepNum}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>{l.step}</Text>
                  <Text style={s.sub}>{l.outcome}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Workflow */}
        <Text style={s.sectionTitle}>The moderation workflow</Text>
        <View style={s.card}>
          {WORKFLOW.map((w, i) => (
            <View key={w.icon}>
              {i > 0 && <View style={s.divider} />}
              <View style={s.row}>
                <View style={[s.icon, { backgroundColor: "#4C29B320" }]}>
                  <Feather name={w.icon as any} size={16} color="#4C29B3" />
                </View>
                <Text style={[s.sub, { flex: 1, marginTop: 0 }]}>{w.text}</Text>
              </View>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={s.policyLink}
          onPress={() => { Haptics.selectionAsync(); router.push("/legal/content" as any); }}
          activeOpacity={0.7}
        >
          <Feather name="file-text" size={14} color="#4C29B3" />
          <Text style={s.policyLinkText}>Read the full Content Policy</Text>
          <Feather name="chevron-right" size={14} color="#4C29B3" />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const s = themed((c) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.card },
    content: { padding: 16 },
    sectionTitle: { fontSize: 14, fontFamily: "Inter_700Bold", color: c.text, marginTop: 18, marginBottom: 10 },
    card: { borderWidth: 1, borderColor: c.border, borderRadius: 16, backgroundColor: c.card, paddingHorizontal: 14 },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13 },
    icon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
    label: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
    sub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2, lineHeight: 17 },
    reportReason: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 3 },
    reportDescription: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2, lineHeight: 17 },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
    note: { fontSize: 11.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 8, lineHeight: 16 },
    appealBtn: { borderWidth: 1, borderColor: "#4C29B3", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
    appealText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },
    stepBadge: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" },
    stepNum: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#4C29B3" },
    policyLink: { flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center", paddingVertical: 16, marginTop: 8 },
    policyLinkText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },
  })
);
