import { themed, activeColors } from "@/constants/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";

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
  const { profile, matchingEnabled, setMatchingEnabled, setTravelMode, isPremium, promptUpgrade } = useApp();
  const isBusiness = profile?.accountType === "business";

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

  return (
    <View style={s.container}>
      <PageHeader title="Visibility" subtitle="Control how and where you show up" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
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
      </ScrollView>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  content: { padding: 16, paddingBottom: 60, gap: 10 },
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
}));
