import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Image,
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
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import {
  BUDGET_OPTIONS,
  DURATION_OPTIONS,
  INTEREST_OPTIONS,
  OBJECTIVES,
  TARGET_AUDIENCES,
  estimateReach,
  moderateCampaignContent,
  type CampaignObjective,
  type PromotedContentType,
  type TargetAudience,
} from "@/data/promotionData";

const STEPS = ["Objective", "Budget", "Audience", "Payment"] as const;

/**
 * Promote wizard — create a Featured Placement campaign for a post, event,
 * business listing or creator content. Checkout is a simulated Stripe-style
 * card form (Stripe-ready: swap handlePay for a PaymentIntent flow later).
 */
export default function PromoteScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{
    type?: string;
    id?: string;
    title?: string;
    subtitle?: string;
    image?: string;
    route?: string;
  }>();
  const { canPromote, createCampaign, profile } = useApp();
  const c = activeColors();

  const contentType = (params.type ?? "post") as PromotedContentType;
  const contentTitle = params.title?.trim() || "My content";

  const [step, setStep] = useState(0);
  const [objective, setObjective] = useState<CampaignObjective>("profile_visits");
  const [duration, setDuration] = useState<number>(7);
  const [budget, setBudget] = useState<number>(25);
  const [location, setLocation] = useState(profile?.location ?? "");
  const [audiences, setAudiences] = useState<TargetAudience[]>(["Couples", "Duos"]);
  const [ageMin, setAgeMin] = useState(21);
  const [ageMax, setAgeMax] = useState(45);
  const [interests, setInterests] = useState<string[]>([]);
  const [website, setWebsite] = useState("");
  // Simulated card details — validated for shape only, never stored raw.
  const [cardNum, setCardNum] = useState("");
  const [cardExp, setCardExp] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [payError, setPayError] = useState<string | null>(null);
  const [done, setDone] = useState<"live" | "rejected" | null>(null);
  const [rejectReason, setRejectReason] = useState<string | null>(null);

  const [reachLo, reachHi] = useMemo(() => estimateReach(budget, duration), [budget, duration]);
  // Pre-checkout moderation preview so guideline issues surface before payment.
  const guidelineIssue = useMemo(
    () => moderateCampaignContent(`${contentTitle} ${params.subtitle ?? ""}`),
    [contentTitle, params.subtitle],
  );

  if (!canPromote) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <PageHeader title="Promote" />
        <View style={styles.lockWrap}>
          <View style={styles.lockIcon}>
            <Feather name="trending-up" size={28} color={c.primary} />
          </View>
          <Text style={styles.lockTitle}>Promotions need a badge</Text>
          <Text style={styles.lockSub}>
            Featured Placements are available to Business Badge accounts and approved Creator Badge accounts.
          </Text>
          <TouchableOpacity
            style={styles.lockBtn}
            onPress={() => router.push("/settings/creator" as any)}
            activeOpacity={0.9}
          >
            <Text style={styles.lockBtnText}>Get the Creator Badge</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function toggleAudience(a: TargetAudience) {
    Haptics.selectionAsync();
    setAudiences((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }
  function toggleInterest(i: string) {
    Haptics.selectionAsync();
    setInterests((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  }

  const canNext =
    step === 0
      ? objective !== "website_clicks" || /^https?:\/\/\S+\.\S+/.test(website.trim())
      : step === 1
        ? budget > 0 && duration > 0
        : step === 2
          ? audiences.length > 0 && ageMin < ageMax
          : true;

  function validCard(): string | null {
    const digits = cardNum.replace(/\s+/g, "");
    if (!/^\d{15,16}$/.test(digits)) return "Enter a valid card number.";
    if (!/^\d{2}\/\d{2}$/.test(cardExp)) return "Expiry must be MM/YY.";
    const [mm, yy] = cardExp.split("/").map(Number);
    if (mm < 1 || mm > 12) return "Expiry must be MM/YY.";
    if (new Date(2000 + yy, mm) <= new Date()) return "This card has expired.";
    if (!/^\d{3,4}$/.test(cardCvc)) return "Enter the 3–4 digit CVC.";
    return null;
  }

  function handlePay() {
    const err = validCard();
    if (err) {
      setPayError(err);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setPayError(null);
    const res = createCampaign({
      contentType,
      contentId: params.id ?? "unknown",
      contentTitle,
      contentSubtitle: params.subtitle,
      contentImageUri: params.image,
      route: params.route,
      websiteUrl: objective === "website_clicks" ? website.trim() || undefined : undefined,
      objective,
      durationDays: duration,
      budget,
      targetLocation: location.trim() || "Everywhere",
      targetAudiences: audiences,
      ageMin,
      ageMax,
      interests,
      payment: { last4: cardNum.replace(/\s+/g, "").slice(-4) },
    });
    Haptics.notificationAsync(
      res.ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
    );
    setRejectReason(res.reason ?? null);
    setDone(res.ok ? "live" : "rejected");
  }

  if (done) {
    const ok = done === "live";
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <PageHeader title="Promote" />
        <View style={styles.lockWrap}>
          <View style={[styles.lockIcon, !ok && { backgroundColor: "#FDECEC" }]}>
            <Feather name={ok ? "check-circle" : "alert-triangle"} size={30} color={ok ? c.primary : "#C0392B"} />
          </View>
          <Text style={styles.lockTitle}>{ok ? "Campaign submitted" : "Campaign not approved"}</Text>
          <Text style={styles.lockSub}>
            {ok
              ? "Your ad is in moderation review. Once it passes DuoDate's Community Guidelines check (usually under a minute), it goes live for " +
                `${duration} ${duration === 1 ? "day" : "days"} with a £${budget} budget.`
              : rejectReason ?? "This content doesn't meet our advertising guidelines."}
          </Text>
          {!ok && (
            <Text style={[styles.lockSub, { marginTop: 8 }]}>
              Your payment has not been charged.
            </Text>
          )}
          <TouchableOpacity
            style={styles.lockBtn}
            onPress={() => router.replace("/ads-dashboard" as any)}
            activeOpacity={0.9}
          >
            <Text style={styles.lockBtnText}>Open Ads Dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <PageHeader title="Promote" />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 16 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Step indicator */}
          <View style={styles.stepsRow}>
            {STEPS.map((s, i) => (
              <View key={s} style={styles.stepWrap}>
                <View style={[styles.stepDot, i <= step && { backgroundColor: c.primary, borderColor: c.primary }]}>
                  <Text style={[styles.stepNum, i <= step && { color: "#fff" }]}>{i + 1}</Text>
                </View>
                <Text style={[styles.stepLabel, i === step && { color: c.foreground }]}>{s}</Text>
              </View>
            ))}
          </View>

          {/* What's being promoted */}
          <View style={styles.contentCard}>
            {params.image ? (
              <Image source={{ uri: params.image }} style={styles.contentThumb} />
            ) : (
              <View style={[styles.contentThumb, styles.thumbFallback]}>
                <Feather name="image" size={18} color={c.primary} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.contentKind}>{contentType.toUpperCase()}</Text>
              <Text style={styles.contentTitle} numberOfLines={1}>{contentTitle}</Text>
              {!!params.subtitle && (
                <Text style={styles.contentSub} numberOfLines={1}>{params.subtitle}</Text>
              )}
            </View>
          </View>

          {guidelineIssue && (
            <View style={styles.warnBanner}>
              <Feather name="alert-triangle" size={15} color="#8A4B12" style={{ marginTop: 1 }} />
              <Text style={styles.warnText}>{guidelineIssue} This campaign will be rejected in review.</Text>
            </View>
          )}

          {step === 0 && (
            <>
              <Text style={styles.sectionTitle}>What do you want more of?</Text>
              {OBJECTIVES.map((o) => {
                const sel = objective === o.key;
                return (
                  <TouchableOpacity
                    key={o.key}
                    style={[styles.objRow, sel && { borderColor: c.primary, backgroundColor: c.primary + "0D" }]}
                    onPress={() => { Haptics.selectionAsync(); setObjective(o.key); }}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.objIcon, sel && { backgroundColor: c.primary }]}>
                      <Feather name={o.icon as any} size={17} color={sel ? "#fff" : c.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.objLabel}>{o.label}</Text>
                      <Text style={styles.objDesc}>{o.desc}</Text>
                    </View>
                    <View style={[styles.radio, sel && { borderColor: c.primary }]}>
                      {sel && <View style={[styles.radioDot, { backgroundColor: c.primary }]} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
              {objective === "website_clicks" && (
                <TextInput
                  style={styles.input}
                  placeholder="Website URL (https://…)"
                  placeholderTextColor={c.mutedForeground}
                  value={website}
                  onChangeText={setWebsite}
                  autoCapitalize="none"
                  keyboardType="url"
                />
              )}
            </>
          )}

          {step === 1 && (
            <>
              <Text style={styles.sectionTitle}>Duration</Text>
              <View style={styles.chipRow}>
                {DURATION_OPTIONS.map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.chip, duration === d && styles.chipSel]}
                    onPress={() => { Haptics.selectionAsync(); setDuration(d); }}
                  >
                    <Text style={[styles.chipText, duration === d && styles.chipTextSel]}>
                      {d} {d === 1 ? "day" : "days"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.sectionTitle}>Total budget</Text>
              <View style={styles.chipRow}>
                {BUDGET_OPTIONS.map((b) => (
                  <TouchableOpacity
                    key={b}
                    style={[styles.chip, budget === b && styles.chipSel]}
                    onPress={() => { Haptics.selectionAsync(); setBudget(b); }}
                  >
                    <Text style={[styles.chipText, budget === b && styles.chipTextSel]}>£{b}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.estimateCard}>
                <Feather name="bar-chart-2" size={18} color={c.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.estimateTitle}>
                    Estimated reach: {reachLo.toLocaleString()}–{reachHi.toLocaleString()} accounts
                  </Text>
                  <Text style={styles.estimateSub}>
                    £{(budget / duration).toFixed(2)}/day over {duration} {duration === 1 ? "day" : "days"}
                  </Text>
                </View>
              </View>
            </>
          )}

          {step === 2 && (
            <>
              <Text style={styles.sectionTitle}>Target location</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. London — leave blank for everywhere"
                placeholderTextColor={c.mutedForeground}
                value={location}
                onChangeText={setLocation}
              />
              <Text style={styles.sectionTitle}>Audience</Text>
              <View style={styles.chipRow}>
                {TARGET_AUDIENCES.map((a) => {
                  const sel = audiences.includes(a);
                  return (
                    <TouchableOpacity key={a} style={[styles.chip, sel && styles.chipSel]} onPress={() => toggleAudience(a)}>
                      <Text style={[styles.chipText, sel && styles.chipTextSel]}>{a}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={styles.sectionTitle}>Age range</Text>
              <View style={styles.ageRow}>
                <AgeStepper label="Min" value={ageMin} onChange={(v) => setAgeMin(Math.min(v, ageMax - 1))} min={18} max={79} />
                <Text style={styles.ageDash}>—</Text>
                <AgeStepper label="Max" value={ageMax} onChange={(v) => setAgeMax(Math.max(v, ageMin + 1))} min={19} max={80} />
              </View>
              <Text style={styles.sectionTitle}>Interests (optional)</Text>
              <View style={styles.chipRow}>
                {INTEREST_OPTIONS.map((i) => {
                  const sel = interests.includes(i);
                  return (
                    <TouchableOpacity key={i} style={[styles.chip, sel && styles.chipSel]} onPress={() => toggleInterest(i)}>
                      <Text style={[styles.chipText, sel && styles.chipTextSel]}>{i}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {step === 3 && (
            <>
              {/* Order summary */}
              <View style={styles.summaryCard}>
                <SummaryRow label="Objective" value={OBJECTIVES.find((o) => o.key === objective)?.label ?? ""} />
                <SummaryRow label="Duration" value={`${duration} ${duration === 1 ? "day" : "days"}`} />
                <SummaryRow label="Audience" value={audiences.join(", ")} />
                <SummaryRow label="Ages" value={`${ageMin}–${ageMax}`} />
                <SummaryRow label="Location" value={location.trim() || "Everywhere"} />
                {interests.length > 0 && <SummaryRow label="Interests" value={interests.join(", ")} />}
                <View style={styles.summaryDivider} />
                <SummaryRow label="Total" value={`£${budget}.00`} bold />
              </View>

              <Text style={styles.sectionTitle}>Payment</Text>
              <Text style={styles.paySub}>
                Secure card payment. You're only charged for time your ad runs.
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Card number"
                placeholderTextColor={c.mutedForeground}
                value={cardNum}
                onChangeText={(t) => setCardNum(t.replace(/[^\d ]/g, ""))}
                keyboardType="number-pad"
                maxLength={19}
              />
              <View style={{ flexDirection: "row", gap: 12 }}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="MM/YY"
                  placeholderTextColor={c.mutedForeground}
                  value={cardExp}
                  onChangeText={(t) => {
                    const d = t.replace(/[^\d]/g, "").slice(0, 4);
                    setCardExp(d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d);
                  }}
                  keyboardType="number-pad"
                  maxLength={5}
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="CVC"
                  placeholderTextColor={c.mutedForeground}
                  value={cardCvc}
                  onChangeText={(t) => setCardCvc(t.replace(/[^\d]/g, ""))}
                  keyboardType="number-pad"
                  maxLength={4}
                  secureTextEntry
                />
              </View>
              {payError && <Text style={styles.payError}>{payError}</Text>}
              <View style={styles.secureRow}>
                <Feather name="lock" size={12} color={c.mutedForeground} />
                <Text style={styles.secureText}>
                  Payments are processed securely. Ads are reviewed against DuoDate's Community Guidelines before going live.
                </Text>
              </View>
            </>
          )}

          {/* Nav buttons */}
          <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
            {step > 0 && (
              <TouchableOpacity style={styles.backBtn} onPress={() => setStep((s) => s - 1)} activeOpacity={0.8}>
                <Text style={styles.backBtnText}>Back</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.nextBtn, !canNext && { opacity: 0.4 }]}
              disabled={!canNext}
              onPress={() => {
                Haptics.selectionAsync();
                if (step < 3) setStep((s) => s + 1);
                else handlePay();
              }}
              activeOpacity={0.9}
            >
              <Text style={styles.nextBtnText}>{step < 3 ? "Continue" : `Pay £${budget}.00 & submit`}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function SummaryRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, bold && { fontFamily: "Inter_600SemiBold" }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function AgeStepper({
  label, value, onChange, min, max,
}: { label: string; value: number; onChange: (v: number) => void; min: number; max: number }) {
  const c = activeColors();
  return (
    <View style={styles.ageBox}>
      <Text style={styles.ageLabel}>{label}</Text>
      <View style={styles.ageControls}>
        <TouchableOpacity onPress={() => value > min && onChange(value - 1)} hitSlop={8}>
          <Feather name="minus-circle" size={22} color={c.primary} />
        </TouchableOpacity>
        <Text style={styles.ageValue}>{value}</Text>
        <TouchableOpacity onPress={() => value < max && onChange(value + 1)} hitSlop={8}>
          <Feather name="plus-circle" size={22} color={c.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  stepsRow: { flexDirection: "row", justifyContent: "space-between" },
  stepWrap: { alignItems: "center", gap: 4, flex: 1 },
  stepDot: {
    width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: c.border,
    alignItems: "center", justifyContent: "center",
  },
  stepNum: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
  stepLabel: { fontSize: 11, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  contentCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 12,
  },
  contentThumb: { width: 46, height: 46, borderRadius: 10 },
  thumbFallback: { alignItems: "center", justifyContent: "center", backgroundColor: "rgba(76,41,179,0.08)" },
  contentKind: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: c.primary, letterSpacing: 0.6 },
  contentTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.foreground, marginTop: 1 },
  contentSub: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  warnBanner: {
    flexDirection: "row", gap: 8, padding: 12, borderRadius: 12,
    backgroundColor: "#FFF4E8", borderWidth: 1, borderColor: "#E8CBA8",
  },
  warnText: { flex: 1, fontSize: 12.5, fontFamily: "Inter_500Medium", color: "#8A4B12", lineHeight: 17 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.foreground, marginTop: 6 },
  objRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 13,
  },
  objIcon: {
    width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(76,41,179,0.08)",
  },
  objLabel: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: c.foreground },
  objDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  radio: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: c.border,
    alignItems: "center", justifyContent: "center",
  },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20,
    borderWidth: 1, borderColor: c.border, backgroundColor: c.card,
  },
  chipSel: { backgroundColor: activeColors().primary, borderColor: activeColors().primary },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.foreground },
  chipTextSel: { color: "#fff" },
  estimateCard: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14,
    borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.muted,
  },
  estimateTitle: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: c.foreground },
  estimateSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  input: {
    borderWidth: 1, borderColor: c.border, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: Platform.OS === "ios" ? 13 : 10,
    fontSize: 14.5, fontFamily: "Inter_400Regular", color: c.foreground, backgroundColor: c.card,
  },
  ageRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  ageBox: {
    flex: 1, borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 12, gap: 8,
  },
  ageLabel: { fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: c.mutedForeground, textTransform: "uppercase", letterSpacing: 0.4 },
  ageControls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  ageValue: { fontSize: 19, fontFamily: "Inter_600SemiBold", color: c.foreground },
  ageDash: { fontSize: 16, color: c.mutedForeground },
  summaryCard: { borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 14, gap: 9 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  summaryLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  summaryValue: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", color: c.foreground, textAlign: "right" },
  summaryDivider: { height: 1, backgroundColor: c.border, marginVertical: 2 },
  paySub: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: -6 },
  payError: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: c.destructive },
  secureRow: { flexDirection: "row", gap: 6, alignItems: "flex-start" },
  secureText: { flex: 1, fontSize: 11.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 16 },
  backBtn: {
    paddingVertical: 15, paddingHorizontal: 22, borderRadius: 14,
    borderWidth: 1, borderColor: c.border, alignItems: "center",
  },
  backBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.foreground },
  nextBtn: {
    flex: 1, paddingVertical: 15, borderRadius: 14, alignItems: "center",
    backgroundColor: activeColors().primary,
  },
  nextBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  lockWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 10 },
  lockIcon: {
    width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(76,41,179,0.08)", marginBottom: 4,
  },
  lockTitle: { fontSize: 19, fontFamily: "Inter_600SemiBold", color: c.foreground, textAlign: "center" },
  lockSub: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", lineHeight: 19 },
  lockBtn: {
    marginTop: 12, paddingVertical: 14, paddingHorizontal: 26, borderRadius: 14,
    backgroundColor: activeColors().primary,
  },
  lockBtnText: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));
