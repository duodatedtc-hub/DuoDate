import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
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
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { ALL_INTERESTS, VIBES } from "@/data/mockData";
import { isAccountNameTaken, suggestAccountName } from "@/utils/accountNames";

const MATCH_OPTIONS = [
  { id: "double-date", label: "Double Dates", icon: "coffee", color: "#FF8C42" },
  { id: "social", label: "Social Fun", icon: "star", color: "#6C3BFF" },
  { id: "friendship", label: "Friendship", icon: "heart", color: "#FF3B30" },
  { id: "networking", label: "Networking", icon: "briefcase", color: "#4A90E2" },
];

const AVAILABILITY_OPTIONS = [
  "Monday Morning", "Monday Afternoon", "Monday Evening",
  "Tuesday Morning", "Tuesday Afternoon", "Tuesday Evening",
  "Wednesday Morning", "Wednesday Afternoon", "Wednesday Evening",
  "Thursday Morning", "Thursday Afternoon", "Thursday Evening",
  "Friday Morning", "Friday Afternoon", "Friday Evening",
  "Saturday Morning", "Saturday Afternoon", "Saturday Evening",
  "Sunday Morning", "Sunday Brunch", "Sunday Afternoon", "Sunday Evening",
];

export default function EditProfileScreen() {
  const router = useRouter();
  const { profile, updateProfile } = useApp();

  const [accountName, setAccountName] = useState(profile?.accountName ?? "");
  const [name1, setName1] = useState(profile?.name1 ?? "");
  const [name2, setName2] = useState(profile?.name2 ?? "");
  const [vibe, setVibe] = useState(profile?.vibe ?? "");
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [matchTypes, setMatchTypes] = useState<string[]>(profile?.matchTypes ?? []);
  const [availability, setAvailability] = useState<string[]>(profile?.availability ?? []);

  if (!profile) return null;

  const showAccountName = profile.accountType !== "business";
  const accountNameLabel =
    profile.accountType === "group" ? "Group Name (optional)" :
    profile.accountType === "friends" ? "Duo Name (optional)" :
    "Couple Name (optional)";
  const accountNamePlaceholder =
    profile.accountType === "group" ? "e.g. The Powerpuff Girls, The Avengers" :
    profile.accountType === "friends" ? "e.g. OutKast, Gilmore Girls" :
    "e.g. Mr & Mrs Smith, The Jetsons";

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    Haptics.selectionAsync();
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  function handleSave() {
    if (!name1.trim() || !name2.trim()) {
      Alert.alert("Names required", "Please enter both names before saving.");
      return;
    }
    if (showAccountName && accountName.trim() && isAccountNameTaken(accountName, profile?.accountName)) {
      const nameKind =
        profile?.accountType === "group" ? "group name" :
        profile?.accountType === "friends" ? "duo name" :
        "couple name";
      const suggestion = suggestAccountName(accountName, profile?.accountName);
      Alert.alert(
        "Name Already Taken",
        `That ${nameKind} is already in use. How about "${suggestion}"?`,
        [
          { text: "Change it", style: "cancel" },
          { text: `Use "${suggestion}"`, onPress: () => setAccountName(suggestion) },
        ],
      );
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateProfile({
      accountName: accountName.trim() || undefined,
      name1: name1.trim(),
      name2: name2.trim(),
      vibe,
      interests,
      matchTypes,
      availability,
    });
    router.back();
  }

  return (
    <View style={s.container}>
      <PageHeader title="Edit Profile" subtitle="Update your details" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* Account name */}
          {showAccountName && (
            <>
              <Text style={s.label}>{accountNameLabel}</Text>
              <TextInput
                style={s.input}
                value={accountName}
                onChangeText={setAccountName}
                placeholder={accountNamePlaceholder}
                placeholderTextColor="rgba(0,0,0,0.35)"
                autoCapitalize="words"
              />
            </>
          )}

          {/* Names */}
          <Text style={s.label}>Your names</Text>
          <View style={s.nameStack}>
            <TextInput
              style={s.input}
              value={name1}
              onChangeText={setName1}
              placeholder="First name"
              placeholderTextColor="rgba(0,0,0,0.35)"
            />
            <TextInput
              style={s.input}
              value={name2}
              onChangeText={setName2}
              placeholder="Partner's name"
              placeholderTextColor="rgba(0,0,0,0.35)"
            />
          </View>

          {/* Vibe */}
          <Text style={s.label}>Your vibe</Text>
          <View style={s.wrap}>
            {VIBES.map((v) => {
              const sel = vibe === v.label;
              return (
                <TouchableOpacity
                  key={v.label}
                  style={[s.vibeChip, sel && s.vibeChipActive]}
                  onPress={() => { Haptics.selectionAsync(); setVibe(sel ? "" : v.label); }}
                  activeOpacity={0.8}
                >
                  <Text style={[s.vibeChipText, sel && { color: "#fff" }]}>{v.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Looking for */}
          <Text style={s.label}>What you're looking for</Text>
          <View style={s.matchGrid}>
            {MATCH_OPTIONS.map((m) => {
              const sel = matchTypes.includes(m.id);
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[
                    s.matchCard,
                    sel && { borderColor: "rgba(108,59,255,0.45)", backgroundColor: "rgba(108,59,255,0.1)" }
                  ]}
                  onPress={() => toggle(matchTypes, setMatchTypes, m.id)}
                  activeOpacity={0.8}
                >
                  <View style={[s.matchIcon, { backgroundColor: m.color + "20" }]}>
                    <Feather name={m.icon as any} size={16} color={m.color} />
                  </View>
                  <Text style={[s.matchLabel, { color: sel ? "#6C3BFF" : "rgba(0,0,0,0.56)" }]}>{m.label}</Text>
                  {sel && <Feather name="check-circle" size={15} color="#6C3BFF" />}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Interests */}
          <Text style={s.label}>Interests <Text style={s.labelCount}>({interests.length})</Text></Text>
          <View style={s.wrap}>
            {ALL_INTERESTS.map((interest) => {
              const sel = interests.includes(interest);
              return (
                <TouchableOpacity
                  key={interest}
                  style={[s.chip, sel && s.chipActive]}
                  onPress={() => toggle(interests, setInterests, interest)}
                  activeOpacity={0.8}
                >
                  <Text style={[s.chipText, sel && { color: "#fff" }]}>{interest}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Availability */}
          <Text style={s.label}>When you're free <Text style={s.labelCount}>({availability.length})</Text></Text>
          <View style={s.wrap}>
            {AVAILABILITY_OPTIONS.map((slot) => {
              const sel = availability.includes(slot);
              return (
                <TouchableOpacity
                  key={slot}
                  style={[s.chip, sel && { backgroundColor: "#34C759", borderColor: "#34C759" }]}
                  onPress={() => toggle(availability, setAvailability, slot)}
                  activeOpacity={0.8}
                >
                  <Text style={[s.chipText, sel && { color: "#fff" }]}>{slot}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={s.saveBtn} onPress={handleSave} activeOpacity={0.9}>
            <View style={s.saveBtnSolid}>
              <Feather name="check" size={18} color="#fff" />
              <Text style={s.saveBtnText}>Save Changes</Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  content: { padding: 16, paddingBottom: 60, gap: 10 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#000000", marginTop: 10 },
  labelCount: { color: "rgba(0,0,0,0.5)", fontFamily: "Inter_500Medium" },
  row: { flexDirection: "row", gap: 10 },
  nameStack: { gap: 10 },
  input: {
    flex: 1,
    backgroundColor: "#D3C4F2",
    borderWidth: 1,
    borderColor: "rgba(108,59,255,0.34)",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: "#000000",
  },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: "#D3C4F2",
    borderWidth: 1,
    borderColor: "rgba(108,59,255,0.34)",
  },
  chipActive: { backgroundColor: "#6C3BFF", borderColor: "#6C3BFF" },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.56)" },
  vibeChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 13, paddingVertical: 9, borderRadius: 10,
    backgroundColor: "#D3C4F2",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  vibeChipActive: { backgroundColor: "#6C3BFF", borderColor: "#6C3BFF" },
  vibeChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.56)" },
  matchGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  matchCard: {
    width: "47.5%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    backgroundColor: "#D3C4F2",
    borderColor: "rgba(108,59,255,0.34)",
  },
  matchIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  matchLabel: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold" },
  saveBtn: { marginTop: 24, borderRadius: 14, overflow: "hidden" },
  saveBtnSolid: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, backgroundColor: "#6C3BFF" },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
