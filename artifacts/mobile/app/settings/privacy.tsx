import PageHeader from "@/components/PageHeader";
import { activeColors, themed } from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

/**
 * Privacy & Data (GDPR) hub — consent controls with a timestamped consent
 * log, privacy controls, data export ("Download my data") and secure
 * deletion info. All frontend-simulated; consent + prefs persist on-device.
 */

const CONSENT_KEY = "@duodate:privacyConsent";
const CONSENT_LOG_KEY = "@duodate:consentLog";
const CONTROLS_KEY = "@duodate:privacyControls";

interface ConsentPrefs {
  analytics: boolean;
  personalisation: boolean;
}
interface ControlPrefs {
  messagingMatchesOnly: boolean;
  allowExternalSharing: boolean;
  shareApproxLocation: boolean;
}
interface ConsentLogEntry {
  timestamp: number;
  change: string;
}

const CONSENT_DEFAULTS: ConsentPrefs = { analytics: true, personalisation: true };
const CONTROL_DEFAULTS: ControlPrefs = {
  messagingMatchesOnly: false,
  allowExternalSharing: true,
  shareApproxLocation: true,
};

export default function PrivacyDataScreen() {
  const router = useRouter();
  const { promptUpgrade } = useApp();
  const [consent, setConsent] = useState<ConsentPrefs>(CONSENT_DEFAULTS);
  const [controls, setControls] = useState<ControlPrefs>(CONTROL_DEFAULTS);
  const [log, setLog] = useState<ConsentLogEntry[]>([]);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    AsyncStorage.multiGet([CONSENT_KEY, CONTROLS_KEY, CONSENT_LOG_KEY]).then((pairs) => {
      for (const [k, v] of pairs) {
        if (!v) continue;
        try {
          if (k === CONSENT_KEY) setConsent({ ...CONSENT_DEFAULTS, ...JSON.parse(v) });
          if (k === CONTROLS_KEY) setControls({ ...CONTROL_DEFAULTS, ...JSON.parse(v) });
          if (k === CONSENT_LOG_KEY) setLog(JSON.parse(v));
        } catch {
          // corrupted prefs — keep defaults
        }
      }
    });
  }, []);

  async function record(change: string) {
    const entry = { timestamp: Date.now(), change };
    setLog((prev) => {
      const next = [entry, ...prev].slice(0, 30);
      AsyncStorage.setItem(CONSENT_LOG_KEY, JSON.stringify(next));
      return next;
    });
  }

  function toggleConsent(key: keyof ConsentPrefs, label: string) {
    Haptics.selectionAsync();
    setConsent((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      AsyncStorage.setItem(CONSENT_KEY, JSON.stringify(next));
      record(`${label} ${next[key] ? "enabled" : "disabled"}`);
      return next;
    });
  }

  function toggleControl(key: keyof ControlPrefs, label: string) {
    Haptics.selectionAsync();
    setControls((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      AsyncStorage.setItem(CONTROLS_KEY, JSON.stringify(next));
      record(`${label} ${next[key] ? "enabled" : "disabled"}`);
      return next;
    });
  }

  async function downloadMyData() {
    if (exporting) return;
    setExporting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith("@duodate:"));
      const pairs = await AsyncStorage.multiGet(keys);
      const data: Record<string, unknown> = {};
      for (const [k, v] of pairs) {
        if (k.toLowerCase().includes("credential") || k.toLowerCase().includes("password")) continue; // never export credential hashes
        try {
          data[k] = v ? JSON.parse(v) : null;
        } catch {
          data[k] = v;
        }
      }
      const json = JSON.stringify(
        { exportedAt: new Date().toISOString(), app: "DuoDate", data },
        null,
        2
      );
      if (Platform.OS === "web") {
        await Share.share({ message: json });
      } else {
        const path = FileSystem.documentDirectory + "duodate-data-export.json";
        await FileSystem.writeAsStringAsync(path, json);
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(path, { mimeType: "application/json", dialogTitle: "Your DuoDate data" });
        } else {
          await Share.share({ message: json });
        }
      }
      record("Data export downloaded");
    } catch (e) {
      Alert.alert("Export failed", "We couldn't prepare your data export. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  function renderToggle(
    label: string,
    sub: string,
    icon: string,
    color: string,
    value: boolean,
    onChange: () => void,
    locked?: boolean
  ) {
    return (
      <View style={s.row}>
        <View style={[s.icon, { backgroundColor: color + "20" }]}>
          <Feather name={icon as any} size={16} color={color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.label}>{label}</Text>
          <Text style={s.sub}>{sub}</Text>
        </View>
        {locked ? (
          <Feather name="lock" size={15} color={activeColors().mutedForeground} />
        ) : (
          <Switch
            value={value}
            onValueChange={onChange}
            trackColor={{ false: "rgba(76,41,179,0.22)", true: "#4C29B3" }}
            thumbColor="#fff"
            ios_backgroundColor="rgba(76,41,179,0.22)"
          />
        )}
      </View>
    );
  }

  return (
    <View style={s.container}>
      <PageHeader title="Privacy & Data" subtitle="Consent, controls & your GDPR rights" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {/* Consent */}
        <Text style={s.sectionTitle}>Cookies & consent</Text>
        <View style={s.card}>
          {renderToggle(
            "Strictly necessary",
            "Sign-in, security and core app storage — always on",
            "shield",
            "#248B3E",
            true,
            () => {},
            true
          )}
          <View style={s.divider} />
          {renderToggle(
            "Analytics",
            "Anonymous usage data that helps us improve DuoDate",
            "bar-chart-2",
            "#34659E",
            consent.analytics,
            () => toggleConsent("analytics", "Analytics consent")
          )}
          <View style={s.divider} />
          {renderToggle(
            "Personalisation",
            "Use your interests & activity to rank your feed",
            "sliders",
            "#B3622E",
            consent.personalisation,
            () => toggleConsent("personalisation", "Personalisation consent")
          )}
        </View>
        <Text style={s.note}>
          Your consent choices are recorded with a timestamp below and apply from the moment you change them.
        </Text>

        {/* Privacy controls */}
        <Text style={s.sectionTitle}>Privacy controls</Text>
        <View style={s.card}>
          {renderToggle(
            "Messages from matches only",
            "When on, only matched duos can start a chat with you",
            "message-circle",
            "#4C29B3",
            controls.messagingMatchesOnly,
            () => toggleControl("messagingMatchesOnly", "Matches-only messaging")
          )}
          <View style={s.divider} />
          {renderToggle(
            "Allow external sharing",
            "Let members share your public posts outside DuoDate",
            "share-2",
            "#248B3E",
            controls.allowExternalSharing,
            () => toggleControl("allowExternalSharing", "External sharing")
          )}
          <View style={s.divider} />
          {renderToggle(
            "Share approximate location",
            "Show your area (never your exact location) for nearby features",
            "map-pin",
            "#B3622E",
            controls.shareApproxLocation,
            () => toggleControl("shareApproxLocation", "Approximate location sharing")
          )}
        </View>
        <TouchableOpacity
          style={s.linkRow}
          onPress={() => { Haptics.selectionAsync(); router.push("/settings/visibility" as any); }}
          activeOpacity={0.7}
        >
          <Text style={s.linkRowText}>More visibility controls (matching, view history, travel)</Text>
          <Feather name="chevron-right" size={15} color="#4C29B3" />
        </TouchableOpacity>

        {/* Your data */}
        <Text style={s.sectionTitle}>Your data</Text>
        <View style={s.card}>
          <TouchableOpacity style={s.row} onPress={downloadMyData} activeOpacity={0.7} disabled={exporting}>
            <View style={[s.icon, { backgroundColor: "#4C29B320" }]}>
              <Feather name="download" size={16} color="#4C29B3" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>{exporting ? "Preparing export…" : "Download my data"}</Text>
              <Text style={s.sub}>Export everything DuoDate stores for you as JSON</Text>
            </View>
            <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
          </TouchableOpacity>
          <View style={s.divider} />
          <View style={s.row}>
            <View style={[s.icon, { backgroundColor: "#B3292220" }]}>
              <Feather name="trash-2" size={16} color="#B32922" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Secure deletion</Text>
              <Text style={s.sub}>
                Deleting your account (Profile → Delete account) permanently removes your profile,
                media, messages and stored data from this device, and your data is erased from our
                systems within 30 days.
              </Text>
            </View>
          </View>
        </View>

        {/* Consent log */}
        <Text style={s.sectionTitle}>Consent history</Text>
        {log.length === 0 ? (
          <Text style={s.note}>No consent changes recorded yet. Changes you make above appear here with a timestamp.</Text>
        ) : (
          <View style={s.card}>
            {log.map((e, i) => (
              <View key={e.timestamp + e.change}>
                {i > 0 && <View style={s.divider} />}
                <View style={s.row}>
                  <View style={[s.icon, { backgroundColor: "#34659E20" }]}>
                    <Feather name="clock" size={15} color="#34659E" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.label}>{e.change}</Text>
                    <Text style={s.sub}>{new Date(e.timestamp).toLocaleString()}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Policies */}
        <Text style={s.sectionTitle}>Policies</Text>
        <View style={s.card}>
          {[
            { slug: "privacy", label: "Privacy Policy", icon: "lock" },
            { slug: "cookies", label: "Cookie Policy", icon: "database" },
            { slug: "content", label: "Content Policy", icon: "film" },
            { slug: "terms", label: "Terms of Service", icon: "file-text" },
          ].map((d, i) => (
            <View key={d.slug}>
              {i > 0 && <View style={s.divider} />}
              <TouchableOpacity
                style={s.row}
                onPress={() => { Haptics.selectionAsync(); router.push(`/legal/${d.slug}` as any); }}
                activeOpacity={0.7}
              >
                <View style={[s.icon, { backgroundColor: "#4C29B320" }]}>
                  <Feather name={d.icon as any} size={16} color="#4C29B3" />
                </View>
                <Text style={[s.label, { flex: 1 }]}>{d.label}</Text>
                <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <Text style={s.note}>
          Under UK & EU GDPR you have the right to access, correct, export, delete and object to
          processing of your personal data. Contact support@duodate.app for any request.
        </Text>
      </ScrollView>
    </View>
  );
}

const s = themed((c) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.card },
    content: { padding: 16, paddingBottom: 60 },
    sectionTitle: { fontSize: 14, fontFamily: "Inter_700Bold", color: c.text, marginTop: 18, marginBottom: 10 },
    card: { borderWidth: 1, borderColor: c.border, borderRadius: 16, backgroundColor: c.card, paddingHorizontal: 14 },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13 },
    icon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
    label: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
    sub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2, lineHeight: 17 },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
    note: { fontSize: 11.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 8, lineHeight: 16 },
    linkRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, paddingHorizontal: 4 },
    linkRowText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },
  })
);
