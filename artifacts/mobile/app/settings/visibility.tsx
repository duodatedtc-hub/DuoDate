import { themed, activeColors } from "@/constants/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import PageHeader from "@/components/PageHeader";
import { type AudienceRestrictionScope, useApp } from "@/context/AppContext";
import { getActiveMember, getAttributions, setActiveMember, PrivacyAttributions } from "@/utils/memberPrivacy";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const DISPLAY_KEY = "@duodate:discoveryDisplay";

interface Option {
  key: string;
  label: string;
  sub: string;
  icon: string;
  color: string;
  businessOnly?: boolean;
}

const OPTIONS: Option[] = [
  { key: "photo", label: "Display Picture", sub: "Your main couple, duo or group photo", icon: "user", color: "#4C29B3" },
  { key: "business", label: "Business Picture", sub: "Your business logo", icon: "briefcase", color: "#34659E", businessOnly: true },
  { key: "post", label: "Most Recent Post", sub: "Your latest post from the feed", icon: "grid", color: "#B3622E" },
  { key: "story", label: "Live Story", sub: "Your active 24-hour story", icon: "radio", color: "#248B3E" },
];

const DEFAULTS: Record<string, boolean> = {
  photo: true, business: false, post: false, story: false,
};

export default function VisibilityScreen() {
  const insets = useSafeAreaInsets();
  const {
    profile, matchingEnabled, setMatchingEnabled, setTravelMode, isPremium, promptUpgrade,
    profileViewHistoryEnabled, setProfileViewHistoryEnabled,
    couples, blocked, unblockCouple, hiddenFrom, hideCoupleFrom, unhideCoupleFrom, flaggedProfiles,
    audienceRestrictions, restrictAudience, unrestrictAudience,
  } = useApp();
  const isBusiness = profile?.accountType === "business";

  // ── Individual privacy (shared-account member attribution) ──
  const memberNames = useMemo(() => {
    const names = [profile?.name1, profile?.name2, ...(profile?.groupMembers ?? [])]
      .map((n) => (n ?? "").trim())
      .filter(Boolean);
    return Array.from(new Set(names));
  }, [profile]);
  const [activeMember, setActiveMemberState] = useState("");
  const [attributions, setAttributions] = useState<PrivacyAttributions>({});
  const restrictableCouples = useMemo(
    () => couples.filter((couple) => !blocked.includes(couple.id)),
    [blocked, couples],
  );
  useEffect(() => {
    getActiveMember(memberNames[0] ?? "").then(setActiveMemberState);
    getAttributions().then(setAttributions);
  }, [memberNames]);

  // ── Discovery display ──
  const options = useMemo(
    () => OPTIONS.filter((o) => !o.businessOnly || isBusiness),
    [isBusiness],
  );
  const [prefs, setPrefs] = useState<Record<string, boolean>>(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(DISPLAY_KEY).then((str) => {
      let loaded = DEFAULTS;
      if (str) {
        try {
          loaded = { ...DEFAULTS, ...JSON.parse(str) };
        } catch {
          // corrupted prefs — fall back to defaults
        }
      }
      const anyVisibleOn = options.some((o) => loaded[o.key]);
      if (!anyVisibleOn) {
        loaded = { ...loaded, photo: true };
        AsyncStorage.setItem(DISPLAY_KEY, JSON.stringify(loaded));
      }
      setPrefs(loaded);
    });
  }, [options]);

  function toggleDisplay(key: string) {
    Haptics.selectionAsync();
    setPrefs((prev) => {
      const enabledCount = options.reduce((n, o) => (prev[o.key] ? n + 1 : n), 0);
      if (prev[key] && enabledCount <= 1) return prev;
      const updated = { ...prev, [key]: !prev[key] };
      AsyncStorage.setItem(DISPLAY_KEY, JSON.stringify(updated));
      return updated;
    });
  }

  // ── Matching ──
  function toggleMatching() {
    // Turning matching OFF is a Premium feature. Turning it back on is free.
    if (matchingEnabled && !isPremium) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      promptUpgrade({
        title: "Turn off matching ✦",
        message:
          "Pausing matching is a DuoDate Premium feature. Upgrade to hide yourself from discovery and switch matching off whenever you like.",
      });
      return;
    }
    Haptics.selectionAsync();
    setMatchingEnabled(!matchingEnabled);
  }

  // ── Travel mode ──
  const travelActive = !!profile?.travel?.active;
  const [travelCountry, setTravelCountry] = useState(profile?.travel?.country ?? "");
  const [travelCity, setTravelCity] = useState(profile?.travel?.city ?? "");
  const [travelStart, setTravelStart] = useState(profile?.travel?.startDate ?? "");
  const [travelEnd, setTravelEnd] = useState(profile?.travel?.endDate ?? "");
  const [travelOpen, setTravelOpen] = useState(travelActive);

  function toggleTravel(next: boolean) {
    Haptics.selectionAsync();
    if (next) {
      setTravelOpen(true);
    } else {
      setTravelOpen(false);
      setTravelMode({ active: false });
    }
  }

  function saveTravel() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTravelMode({
      active: true,
      country: travelCountry.trim() || undefined,
      city: travelCity.trim() || undefined,
      startDate: travelStart.trim() || undefined,
      endDate: travelEnd.trim() || undefined,
    });
  }

  function showRestrictionSaveError() {
    Alert.alert(
      "Restriction not saved",
      "We couldn't update this privacy setting. Check your connection and try again.",
    );
  }

  async function toggleAudienceRestriction(
    coupleId: string,
    scope: AudienceRestrictionScope,
  ) {
    Haptics.selectionAsync();
    const saved = audienceRestrictions[scope].includes(coupleId)
      ? await unrestrictAudience(coupleId, scope)
      : await restrictAudience(coupleId, scope);
    if (!saved) showRestrictionSaveError();
  }

  return (
    <View style={s.container}>
      <PageHeader
        title="Restrictions & Visibility"
        subtitle="Control who can see you and your content"
        fallbackRoute="/settings"
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, 16) + 44 }]}
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Matching ── */}
        <Text style={s.sectionTitle}>Matching</Text>
        <Text style={s.intro}>
          Turn matching off if you'd rather just browse. When it's off you won't
          appear in others' discovery, and swiping and match suggestions are
          hidden for you. You can still explore the feed, experiences and messages.
          Pausing matching is a Premium feature.
        </Text>
        <View style={s.card}>
          <View style={s.row}>
            <View style={[s.icon, { backgroundColor: "#4C29B3" + "20" }]}>
              <Feather name="heart" size={16} color="#4C29B3" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={s.labelRow}>
                <Text style={s.label}>Matching features</Text>
                {!isPremium && (
                  <View style={s.premiumPill}>
                    <Feather name="star" size={9} color="#4C29B3" />
                    <Text style={s.premiumPillText}>Premium</Text>
                  </View>
                )}
              </View>
              <Text style={s.sub}>
                {matchingEnabled
                  ? "You're discoverable and can match with others"
                  : "Matching is turned off"}
              </Text>
            </View>
            <Switch
              value={matchingEnabled}
              onValueChange={toggleMatching}
              trackColor={{ false: "rgba(76,41,179,0.22)", true: "#4C29B3" }}
              thumbColor="#fff"
              ios_backgroundColor="rgba(76,41,179,0.22)"
            />
          </View>
        </View>
        <Text style={s.note}>
          Existing matches and conversations are kept. You can turn matching back
          on any time.
        </Text>

        {/* ── Profile View History ── */}
        <Text style={[s.sectionTitle, { marginTop: 10 }]}>Profile View History</Text>
        <Text style={s.intro}>
          When this is off, you can't see who viewed your profile — and other
          accounts can't see when you view theirs.
        </Text>
        <View style={s.card}>
          <View style={s.row}>
            <View style={[s.icon, { backgroundColor: "#34659E" + "20" }]}>
              <Feather name="eye" size={16} color="#34659E" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Profile View History</Text>
              <Text style={s.sub}>
                {profileViewHistoryEnabled
                  ? "Views are recorded both ways"
                  : "View history is off both ways"}
              </Text>
            </View>
            <Switch
              value={profileViewHistoryEnabled}
              onValueChange={(v) => { Haptics.selectionAsync(); setProfileViewHistoryEnabled(v); }}
              trackColor={{ false: "rgba(76,41,179,0.22)", true: "#4C29B3" }}
              thumbColor="#fff"
              ios_backgroundColor="rgba(76,41,179,0.22)"
            />
          </View>
        </View>

        {/* ── Discovery display ── */}
        <Text style={[s.sectionTitle, { marginTop: 10 }]}>Discovery display</Text>
        <Text style={s.intro}>
          Pick one or more sources to show on your discovery card. Choosing a few
          gives people a richer range of content when they come across you.
        </Text>
        <View style={s.card}>
          {options.map((o, i) => (
            <View key={o.key}>
              {i > 0 && <View style={s.divider} />}
              <View style={s.row}>
                <View style={[s.icon, { backgroundColor: o.color + "20" }]}>
                  <Feather name={o.icon as any} size={16} color={o.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>{o.label}</Text>
                  <Text style={s.sub}>{o.sub}</Text>
                </View>
                <Switch
                  value={!!prefs[o.key]}
                  onValueChange={() => toggleDisplay(o.key)}
                  trackColor={{ false: "rgba(76,41,179,0.22)", true: "#4C29B3" }}
                  thumbColor="#fff"
                  ios_backgroundColor="rgba(76,41,179,0.22)"
                />
              </View>
            </View>
          ))}
        </View>
        <Text style={s.note}>
          At least one source stays on so your discovery card is never empty. When
          you pick several, they rotate to show a variety of your content.
        </Text>

        {/* ── Travel mode ── */}
        <Text style={[s.sectionTitle, { marginTop: 10 }]}>Travel mode</Text>
        <Text style={s.intro}>
          Heading somewhere new? Let duos in your destination know you're around
          for the trip.
        </Text>
        <View style={s.card}>
          <View style={s.row}>
            <View style={[s.icon, { backgroundColor: "#248B3E" + "20" }]}>
              <Feather name="navigation" size={16} color="#248B3E" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Travel mode</Text>
              <Text style={s.sub}>
                {travelActive
                  ? `Travelling in ${profile?.travel?.city || profile?.travel?.country || "another city"}`
                  : "You're shown in your home area"}
              </Text>
            </View>
            <Switch
              value={travelOpen}
              onValueChange={toggleTravel}
              trackColor={{ false: "rgba(76,41,179,0.22)", true: "#4C29B3" }}
              thumbColor="#fff"
              ios_backgroundColor="rgba(76,41,179,0.22)"
            />
          </View>
          {travelOpen && (
            <>
              <View style={s.divider} />
              <View style={s.travelBody}>
                <Text style={s.inputLabel}>Country</Text>
                <TextInput
                  style={s.input}
                  value={travelCountry}
                  onChangeText={setTravelCountry}
                  placeholder="e.g. Spain"
                  placeholderTextColor={activeColors().mutedForeground}
                />
                <Text style={s.inputLabel}>City</Text>
                <TextInput
                  style={s.input}
                  value={travelCity}
                  onChangeText={setTravelCity}
                  placeholder="e.g. Barcelona"
                  placeholderTextColor={activeColors().mutedForeground}
                />
                <Text style={s.inputLabel}>From (optional)</Text>
                <TextInput
                  style={s.input}
                  value={travelStart}
                  onChangeText={setTravelStart}
                  placeholder="e.g. 12 Jun"
                  placeholderTextColor={activeColors().mutedForeground}
                />
                <Text style={s.inputLabel}>To (optional)</Text>
                <TextInput
                  style={s.input}
                  value={travelEnd}
                  onChangeText={setTravelEnd}
                  placeholder="e.g. 18 Jun"
                  placeholderTextColor={activeColors().mutedForeground}
                />
                <TouchableOpacity style={s.saveBtn} onPress={saveTravel} activeOpacity={0.85}>
                  <Text style={s.saveBtnText}>{travelActive ? "Update trip" : "Save trip"}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* ── Your audience restrictions ── */}
        <Text style={[s.sectionTitle, { marginTop: 10 }]}>Your audience restrictions</Text>
        <Text style={s.intro}>
          Choose specific accounts that cannot see your posts, stories or profile.
          This limits what they can see from you — it does not hide their content
          from your account, and they are not notified.
        </Text>
        <View style={s.card}>
          {restrictableCouples.length === 0 ? (
            <Text style={s.emptyText}>No accounts are available to restrict</Text>
          ) : (
            restrictableCouples.map((couple, index) => {
              const name = couple.names.filter(Boolean).join(" & ");
              const restrictedCount = AUDIENCE_OPTIONS.filter((option) =>
                audienceRestrictions[option.scope].includes(couple.id),
              ).length;
              const allRestricted = restrictedCount === AUDIENCE_OPTIONS.length;

              return (
                <View key={couple.id}>
                  {index > 0 && <View style={s.divider} />}
                  <View style={s.audienceRow}>
                    <View style={s.audienceHeader}>
                      <View style={[s.icon, { backgroundColor: "rgba(179,41,34,0.10)" }]}>
                        <Feather
                          name={restrictedCount > 0 ? "eye-off" : "eye"}
                          size={16}
                          color={restrictedCount > 0 ? "#B32922" : "#4C29B3"}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.label}>{name}</Text>
                        <Text style={s.sub}>
                          {restrictedCount === 0
                            ? "Can see all of your shared content"
                            : `${restrictedCount} of ${AUDIENCE_OPTIONS.length} areas restricted`}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={[s.smallBtn, allRestricted && s.allowAllBtn]}
                        onPress={async () => {
                          Haptics.selectionAsync();
                          const saved = allRestricted
                            ? await unrestrictAudience(couple.id, "all")
                            : await restrictAudience(couple.id, "all");
                          if (!saved) showRestrictionSaveError();
                        }}
                        activeOpacity={0.8}
                      >
                        <Text style={[s.smallBtnText, allRestricted && s.allowAllBtnText]}>
                          {allRestricted ? "Allow all" : "Restrict all"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <View style={s.restrictionChips}>
                      {AUDIENCE_OPTIONS.map((option) => {
                        const restricted = audienceRestrictions[option.scope].includes(couple.id);
                        return (
                          <TouchableOpacity
                            key={option.scope}
                            style={[
                              s.restrictionChip,
                              restricted && s.restrictionChipActive,
                            ]}
                            onPress={() =>
                              toggleAudienceRestriction(couple.id, option.scope)
                            }
                            activeOpacity={0.75}
                          >
                            <Feather
                              name={restricted ? "eye-off" : "eye"}
                              size={12}
                              color={restricted ? "#B32922" : activeColors().mutedForeground}
                            />
                            <Text
                              style={[
                                s.restrictionChipText,
                                restricted && s.restrictionChipTextActive,
                              ]}
                            >
                              {option.label} {restricted ? "hidden" : "visible"}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
        <Text style={s.note}>
          Blocked accounts already cannot see or contact you, so they are managed
          separately below and do not appear in this list.
        </Text>

        {/* ── Acting member (individual privacy on shared accounts) ── */}
        {memberNames.length > 1 && (
          <>
            <Text style={[s.sectionTitle, { marginTop: 10 }]}>Who's managing privacy?</Text>
            <Text style={s.intro}>
              Shared accounts have multiple holders. Choose who you are so blocks,
              restrictions and reports you make are attributed to you.
            </Text>
            <View style={s.memberRow}>
              {memberNames.map((n) => {
                const sel = n === activeMember;
                return (
                  <TouchableOpacity
                    key={n}
                    style={[s.memberChip, sel && s.memberChipActive]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setActiveMemberState(n);
                      setActiveMember(n);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={[s.memberChipText, sel && { color: "#fff" }]}>{n}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {/* ── Content hidden from this account ── */}
        <Text style={[s.sectionTitle, { marginTop: 10 }]}>Content hidden from you</Text>
        <Text style={s.intro}>
          These settings only hide other accounts and their content from your
          view. They do not stop those accounts seeing your posts or stories.
        </Text>
        {HIDE_SECTIONS.map((sec) => {
          const ids = hiddenFrom[sec.scope];
          return (
            <View key={sec.scope}>
              <View style={s.subHeader}>
                <Feather name={sec.icon as any} size={13} color="#4C29B3" />
                <Text style={s.subHeaderText}>{sec.title}</Text>
                <Text style={s.countPill}>{ids.length}</Text>
              </View>
              <View style={s.card}>
                {ids.length === 0 ? (
                  <Text style={s.emptyText}>No one restricted here</Text>
                ) : (
                  ids.map((cid, i) => (
                    <View key={cid}>
                      {i > 0 && <View style={s.divider} />}
                      <View style={s.row}>
                        <View style={{ flex: 1 }}>
                          <Text style={s.label}>{coupleName(cid)}</Text>
                          {attributions[cid] ? (
                            <Text style={s.attribution}>Restricted by {attributions[cid]}</Text>
                          ) : null}
                          {!hiddenAll(cid) && (
                            <TouchableOpacity
                              onPress={() => { Haptics.selectionAsync(); hideCoupleFrom(cid, "all"); }}
                              activeOpacity={0.7}
                            >
                              <Text style={s.hideAllLink}>Restrict from all</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                        <TouchableOpacity
                          style={s.smallBtn}
                          onPress={() => { Haptics.selectionAsync(); unhideCoupleFrom(cid, sec.scope); }}
                          activeOpacity={0.8}
                        >
                          <Text style={s.smallBtnText}>Unrestrict</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </View>
          );
        })}

        {/* ── Blocked ── */}
        <Text style={[s.sectionTitle, { marginTop: 10 }]}>Blocked</Text>
        <Text style={s.intro}>
          Blocked accounts can't reach you and don't appear anywhere in the app.
        </Text>
        <View style={s.card}>
          {blocked.length === 0 ? (
            <Text style={s.emptyText}>You haven't blocked anyone</Text>
          ) : (
            blocked.map((cid, i) => (
              <View key={cid}>
                {i > 0 && <View style={s.divider} />}
                <View style={s.row}>
                  <View style={[s.icon, { backgroundColor: "rgba(217,45,32,0.10)" }]}>
                    <Feather name="slash" size={16} color="#D92D20" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.label}>{coupleName(cid)}</Text>
                    {attributions[cid] ? (
                      <Text style={s.attribution}>Blocked by {attributions[cid]}</Text>
                    ) : null}
                  </View>
                  <TouchableOpacity
                    style={s.smallBtn}
                    onPress={async () => {
                      Haptics.selectionAsync();
                      const saved = await unblockCouple(cid);
                      if (!saved) {
                        Alert.alert(
                          "Account still blocked",
                          "We couldn't update this setting. Check your connection and try again.",
                        );
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={s.smallBtnText}>Unblock</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>

        {/* ── Flagged ── */}
        <Text style={[s.sectionTitle, { marginTop: 10 }]}>Reported by you</Text>
        <Text style={s.intro}>
          Profiles you've flagged to our moderation team. Reporting also blocks
          the account.
        </Text>
        <View style={s.card}>
          {flaggedProfiles.length === 0 ? (
            <Text style={s.emptyText}>You haven't reported anyone</Text>
          ) : (
            flaggedProfiles.map((f, i) => (
              <View key={f.id}>
                {i > 0 && <View style={s.divider} />}
                <View style={s.row}>
                  <View style={[s.icon, { backgroundColor: "rgba(76,41,179,0.10)" }]}>
                    <Feather name="flag" size={16} color="#4C29B3" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.label}>{coupleName(f.coupleId)}</Text>
                    <Text style={s.sub}>
                      {f.reason} · {new Date(f.timestamp).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </Text>
                    {f.description ? (
                      <Text style={s.reportDescription}>{f.description}</Text>
                    ) : null}
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );

  function coupleName(cid: string) {
    const c = couples.find((x) => x.id === cid);
    if (!c) return "Unknown account";
    return c.names.filter(Boolean).join(" & ");
  }

  function hiddenAll(cid: string) {
    return (
      hiddenFrom.story.includes(cid) &&
      hiddenFrom.post.includes(cid) &&
      hiddenFrom.feed.includes(cid) &&
      hiddenFrom.discover.includes(cid) &&
      hiddenFrom.profile.includes(cid)
    );
  }
}

const HIDE_SECTIONS = [
  { scope: "story" as const, icon: "radio", title: "Stories hidden from you" },
  { scope: "post" as const, icon: "grid", title: "Posts hidden from you" },
  { scope: "feed" as const, icon: "list", title: "Feed content hidden from you" },
  { scope: "discover" as const, icon: "compass", title: "Hidden from your Discover" },
  { scope: "profile" as const, icon: "user-x", title: "Profiles hidden from you" },
];

const AUDIENCE_OPTIONS: {
  scope: AudienceRestrictionScope;
  label: string;
}[] = [
  { scope: "post", label: "Posts" },
  { scope: "story", label: "Stories" },
  { scope: "profile", label: "Profile" },
];

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  content: { padding: 16, gap: 10 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: c.text, paddingHorizontal: 4 },
  intro: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 19, paddingHorizontal: 4 },
  card: { backgroundColor: c.card, borderRadius: 20, paddingHorizontal: 16, borderWidth: 1, borderColor: c.border },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  premiumPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(76,41,179,0.10)",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  premiumPillText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: c.primary },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(76,41,179,0.34)" },
  note: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 18, paddingHorizontal: 4 },
  travelBody: { paddingBottom: 16, paddingTop: 4 },
  inputLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.mutedForeground, marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: c.text,
  },
  saveBtn: {
    backgroundColor: c.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 18,
  },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  subHeader: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 4, marginTop: 4 },
  subHeaderText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, flex: 1 },
  countPill: {
    fontSize: 11, fontFamily: "Inter_600SemiBold", color: c.primary,
    backgroundColor: "rgba(76,41,179,0.10)", borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2,
    overflow: "hidden",
  },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, paddingVertical: 14 },
  smallBtn: {
    borderWidth: 1, borderColor: c.primary, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  smallBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.primary },
  allowAllBtn: { borderColor: "#248B3E", backgroundColor: "rgba(36,139,62,0.08)" },
  allowAllBtnText: { color: "#248B3E" },
  audienceRow: { paddingVertical: 14, gap: 10 },
  audienceHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  restrictionChips: { flexDirection: "row", flexWrap: "wrap", gap: 7, paddingLeft: 46 },
  restrictionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 6,
    backgroundColor: c.card,
  },
  restrictionChipActive: {
    borderColor: "rgba(179,41,34,0.42)",
    backgroundColor: "rgba(179,41,34,0.08)",
  },
  restrictionChipText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: c.mutedForeground,
  },
  restrictionChipTextActive: { color: "#B32922", fontFamily: "Inter_600SemiBold" },
  hideAllLink: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.primary, marginTop: 3 },
  attribution: { fontSize: 11.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  reportDescription: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 3, lineHeight: 17 },
  memberRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  memberChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  memberChipActive: { backgroundColor: "#4C29B3", borderColor: "#4C29B3" },
  memberChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
}));
