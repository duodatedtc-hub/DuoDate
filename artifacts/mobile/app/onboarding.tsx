import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import type { AccountType } from "@/context/AppContext";
import { ALL_INTERESTS, VIBES } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";

const TOTAL_STEPS = 6;

const AVAILABILITY_OPTIONS = [
  "Monday Evening",
  "Tuesday Evening",
  "Wednesday Evening",
  "Thursday Evening",
  "Friday Evening",
  "Saturday Morning",
  "Saturday Afternoon",
  "Saturday Evening",
  "Sunday Brunch",
  "Sunday Afternoon",
];

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setupProfile } = useApp();

  const [step, setStep] = useState(1);
  const [accountType, setAccountType] = useState<AccountType>("couple");
  const [name1, setName1] = useState("");
  const [name2, setName2] = useState("");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedVibe, setSelectedVibe] = useState("");
  const [selectedMatchTypes, setSelectedMatchTypes] = useState<string[]>([]);
  const [selectedAvailability, setSelectedAvailability] = useState<string[]>([]);

  function goNext() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step === 2) {
      if (!name1.trim() || !name2.trim()) {
        Alert.alert("Missing Names", "Please enter both names to continue.");
        return;
      }
    }
    if (step === 3 && selectedInterests.length < 3) {
      Alert.alert("Select Interests", "Please select at least 3 interests.");
      return;
    }
    if (step === 4 && !selectedVibe) {
      Alert.alert("Choose Your Vibe", "Please select a vibe that describes you.");
      return;
    }
    if (step < TOTAL_STEPS) {
      setStep((s) => s + 1);
    } else {
      handleFinish();
    }
  }

  function goBack() {
    if (step > 1) setStep((s) => s - 1);
  }

  async function handleFinish() {
    await setupProfile({
      name1: name1.trim(),
      name2: name2.trim(),
      interests: selectedInterests,
      vibe: selectedVibe,
      matchTypes: selectedMatchTypes,
      accountType,
      availability: selectedAvailability,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/(tabs)");
  }

  function toggleInterest(interest: string) {
    Haptics.selectionAsync();
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  }

  function toggleMatchType(type: string) {
    Haptics.selectionAsync();
    setSelectedMatchTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  }

  function toggleAvailability(slot: string) {
    Haptics.selectionAsync();
    setSelectedAvailability((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <LinearGradient
        colors={["#4A1FBF", "#6C3BFF", "#4A90E2"]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <View style={styles.header}>
        {step > 1 && (
          <TouchableOpacity style={styles.backButton} onPress={goBack}>
            <Feather name="arrow-left" size={22} color="#fff" />
          </TouchableOpacity>
        )}
        <View style={styles.progressContainer}>
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <View
              key={i}
              style={[
                styles.progressDot,
                { backgroundColor: i + 1 <= step ? "#fff" : "rgba(255,255,255,0.3)" },
                i + 1 === step && styles.progressDotActive,
              ]}
            />
          ))}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && (
          <StepAccountType
            selected={accountType}
            onSelect={(t) => { Haptics.selectionAsync(); setAccountType(t); }}
          />
        )}
        {step === 2 && (
          <StepNames
            colors={colors}
            accountType={accountType}
            name1={name1}
            name2={name2}
            onName1={setName1}
            onName2={setName2}
          />
        )}
        {step === 3 && (
          <StepInterests
            colors={colors}
            accountType={accountType}
            selected={selectedInterests}
            onToggle={toggleInterest}
          />
        )}
        {step === 4 && (
          <StepVibe
            colors={colors}
            accountType={accountType}
            selected={selectedVibe}
            onSelect={(v) => { Haptics.selectionAsync(); setSelectedVibe(v); }}
          />
        )}
        {step === 5 && (
          <StepGoals
            colors={colors}
            accountType={accountType}
            selected={selectedMatchTypes}
            onToggle={toggleMatchType}
          />
        )}
        {step === 6 && (
          <StepAvailability
            selected={selectedAvailability}
            onToggle={toggleAvailability}
          />
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
        <TouchableOpacity style={styles.nextButton} onPress={goNext} activeOpacity={0.85}>
          <Text style={styles.nextText}>
            {step === TOTAL_STEPS ? "Let's Go 🎉" : "Continue"}
          </Text>
          <Feather name={step === TOTAL_STEPS ? "check" : "arrow-right"} size={20} color="#6C3BFF" />
        </TouchableOpacity>
        {step === 6 && (
          <TouchableOpacity onPress={handleFinish} style={styles.skipLink}>
            <Text style={styles.skipText}>Skip for now</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

function StepAccountType({ selected, onSelect }: {
  selected: AccountType;
  onSelect: (t: AccountType) => void;
}) {
  return (
    <View style={stepStyles.container}>
      <Text style={stepStyles.title}>Welcome to DuoDate ✦</Text>
      <Text style={stepStyles.subtitle}>
        The premium social platform for building real connections. How are you joining?
      </Text>
      <View style={stepStyles.accountTypeGrid}>
        <TouchableOpacity
          style={[stepStyles.accountCard, selected === "couple" && stepStyles.accountCardActive]}
          onPress={() => onSelect("couple")}
          activeOpacity={0.8}
        >
          <Text style={stepStyles.accountEmoji}>💑</Text>
          <Text style={[stepStyles.accountTitle, selected === "couple" && stepStyles.accountTitleActive]}>
            Couple Account
          </Text>
          <Text style={[stepStyles.accountDesc, selected === "couple" && stepStyles.accountDescActive]}>
            Two partners joining together to meet other couples for double dates, social events and experiences.
          </Text>
          {selected === "couple" && (
            <View style={stepStyles.accountCheck}>
              <Feather name="check" size={14} color="#6C3BFF" />
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[stepStyles.accountCard, selected === "friends" && stepStyles.accountCardActive]}
          onPress={() => onSelect("friends")}
          activeOpacity={0.8}
        >
          <Text style={stepStyles.accountEmoji}>👯</Text>
          <Text style={[stepStyles.accountTitle, selected === "friends" && stepStyles.accountTitleActive]}>
            Friends Account
          </Text>
          <Text style={[stepStyles.accountDesc, selected === "friends" && stepStyles.accountDescActive]}>
            Two friends, business partners, or travel companions joining to build social connections together.
          </Text>
          {selected === "friends" && (
            <View style={stepStyles.accountCheck}>
              <Feather name="check" size={14} color="#6C3BFF" />
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

function StepNames({ colors, accountType, name1, name2, onName1, onName2 }: {
  colors: ReturnType<typeof useColors>;
  accountType: AccountType;
  name1: string;
  name2: string;
  onName1: (v: string) => void;
  onName2: (v: string) => void;
}) {
  const label1 = accountType === "friends" ? "Friend 1" : "Partner 1";
  const label2 = accountType === "friends" ? "Friend 2" : "Partner 2";
  const title = accountType === "friends" ? "Your Names" : "Your Names";
  const subtitle = accountType === "friends"
    ? "Enter both your names — this is how you'll appear to others."
    : "Enter both partner names — this is how you'll appear to other couples.";

  return (
    <View style={stepStyles.container}>
      <Text style={stepStyles.title}>{title}</Text>
      <Text style={stepStyles.subtitle}>{subtitle}</Text>

      <View style={stepStyles.inputGroup}>
        <Text style={stepStyles.inputLabel}>{label1}</Text>
        <TextInput
          style={stepStyles.input}
          placeholder="First name"
          placeholderTextColor="rgba(255,255,255,0.5)"
          value={name1}
          onChangeText={onName1}
          autoCapitalize="words"
          returnKeyType="next"
        />
      </View>

      <View style={stepStyles.inputGroup}>
        <Text style={stepStyles.inputLabel}>{label2}</Text>
        <TextInput
          style={stepStyles.input}
          placeholder="First name"
          placeholderTextColor="rgba(255,255,255,0.5)"
          value={name2}
          onChangeText={onName2}
          autoCapitalize="words"
          returnKeyType="done"
        />
      </View>
    </View>
  );
}

function StepInterests({ colors, accountType, selected, onToggle }: {
  colors: ReturnType<typeof useColors>;
  accountType: AccountType;
  selected: string[];
  onToggle: (i: string) => void;
}) {
  return (
    <View style={stepStyles.container}>
      <Text style={stepStyles.title}>Your Interests</Text>
      <Text style={stepStyles.subtitle}>
        Select at least 3 things you love {accountType === "friends" ? "doing together" : "as a couple"}.
      </Text>
      <View style={stepStyles.grid}>
        {ALL_INTERESTS.map((interest) => {
          const active = selected.includes(interest);
          return (
            <TouchableOpacity
              key={interest}
              style={[stepStyles.chip, active && stepStyles.chipActive]}
              onPress={() => onToggle(interest)}
              activeOpacity={0.8}
            >
              <Text style={[stepStyles.chipText, active && stepStyles.chipTextActive]}>
                {interest}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function StepVibe({ colors, accountType, selected, onSelect }: {
  colors: ReturnType<typeof useColors>;
  accountType: AccountType;
  selected: string;
  onSelect: (v: string) => void;
}) {
  return (
    <View style={stepStyles.container}>
      <Text style={stepStyles.title}>Your Vibe</Text>
      <Text style={stepStyles.subtitle}>
        What best describes you {accountType === "friends" ? "as a duo" : "as a couple"}?
      </Text>
      <View style={stepStyles.vibeGrid}>
        {VIBES.map((vibe) => {
          const active = selected === vibe.label;
          return (
            <TouchableOpacity
              key={vibe.label}
              style={[stepStyles.vibeCard, active && stepStyles.vibeCardActive]}
              onPress={() => onSelect(vibe.label)}
              activeOpacity={0.8}
            >
              <Feather
                name={vibe.icon as "compass"}
                size={28}
                color={active ? "#6C3BFF" : "rgba(255,255,255,0.7)"}
              />
              <Text style={[stepStyles.vibeLabel, active && stepStyles.vibeLabelActive]}>
                {vibe.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const GOAL_OPTIONS = [
  { id: "social", label: "Social Meetups", icon: "users", desc: "Group socials and community events" },
  { id: "double-date", label: "Double Dates", icon: "heart", desc: "Dinner, drinks, and experiences for two" },
  { id: "friendship", label: "Long-Term Friends", icon: "smile", desc: "Building your social circle" },
  { id: "networking", label: "Networking", icon: "briefcase", desc: "Professional connections and business" },
];

function StepGoals({ colors, accountType, selected, onToggle }: {
  colors: ReturnType<typeof useColors>;
  accountType: AccountType;
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <View style={stepStyles.container}>
      <Text style={stepStyles.title}>What Are You Here For?</Text>
      <Text style={stepStyles.subtitle}>Select everything that applies — you can update this anytime.</Text>
      {GOAL_OPTIONS.map((goal) => {
        const active = selected.includes(goal.id);
        return (
          <TouchableOpacity
            key={goal.id}
            style={[stepStyles.goalRow, active && stepStyles.goalRowActive]}
            onPress={() => onToggle(goal.id)}
            activeOpacity={0.8}
          >
            <View style={[stepStyles.goalIcon, active && stepStyles.goalIconActive]}>
              <Feather name={goal.icon as "users"} size={22} color={active ? "#6C3BFF" : "rgba(255,255,255,0.8)"} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[stepStyles.goalLabel, active && stepStyles.goalLabelActive]}>{goal.label}</Text>
              <Text style={[stepStyles.goalDesc, active && stepStyles.goalDescActive]}>{goal.desc}</Text>
            </View>
            {active && <Feather name="check" size={18} color="#6C3BFF" />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function StepAvailability({ selected, onToggle }: {
  selected: string[];
  onToggle: (slot: string) => void;
}) {
  return (
    <View style={stepStyles.container}>
      <Text style={stepStyles.title}>When Are You Free? 📅</Text>
      <Text style={stepStyles.subtitle}>
        We'll prioritise matching you with couples who share your availability. Select all that apply.
      </Text>
      <View style={stepStyles.availabilityGrid}>
        {AVAILABILITY_OPTIONS.map((slot) => {
          const active = selected.includes(slot);
          return (
            <TouchableOpacity
              key={slot}
              style={[stepStyles.availSlot, active && stepStyles.availSlotActive]}
              onPress={() => onToggle(slot)}
              activeOpacity={0.8}
            >
              <Feather
                name={active ? "check-circle" : "circle"}
                size={16}
                color={active ? "#6C3BFF" : "rgba(255,255,255,0.6)"}
              />
              <Text style={[stepStyles.availText, active && stepStyles.availTextActive]}>
                {slot}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {selected.length > 0 && (
        <View style={stepStyles.availSummary}>
          <Feather name="clock" size={14} color="rgba(255,255,255,0.7)" />
          <Text style={stepStyles.availSummaryText}>
            {selected.length} slot{selected.length !== 1 ? "s" : ""} selected — great for matching!
          </Text>
        </View>
      )}
    </View>
  );
}

const stepStyles = StyleSheet.create({
  container: { gap: 20 },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
    lineHeight: 22,
  },

  // Account type
  accountTypeGrid: { gap: 14 },
  accountCard: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 20,
    padding: 20,
    gap: 8,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.2)",
    position: "relative",
  },
  accountCardActive: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderColor: "#ffffff",
  },
  accountEmoji: { fontSize: 36 },
  accountTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  accountTitleActive: { color: "#2D1B7A" },
  accountDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
    lineHeight: 19,
  },
  accountDescActive: { color: "#4A3D8A" },
  accountCheck: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(108,59,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },

  // Names
  inputGroup: { gap: 8 },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.7)",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: "#ffffff",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },

  // Interests
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  chipActive: { backgroundColor: "#ffffff", borderColor: "#ffffff" },
  chipText: { fontSize: 14, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.85)" },
  chipTextActive: { color: "#6C3BFF" },

  // Vibe
  vibeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  vibeCard: {
    width: "47%",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  vibeCardActive: { backgroundColor: "#ffffff", borderColor: "#ffffff" },
  vibeLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.85)", textAlign: "center" },
  vibeLabelActive: { color: "#6C3BFF" },

  // Goals
  goalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  goalRowActive: { backgroundColor: "rgba(255,255,255,0.9)", borderColor: "#ffffff" },
  goalIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  goalIconActive: { backgroundColor: "rgba(108,59,255,0.15)" },
  goalLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "rgba(255,255,255,0.9)" },
  goalLabelActive: { color: "#0A0A0A" },
  goalDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.6)", marginTop: 2 },
  goalDescActive: { color: "#4A3D8A" },

  // Availability
  availabilityGrid: { gap: 8 },
  availSlot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  availSlotActive: { backgroundColor: "rgba(255,255,255,0.9)", borderColor: "#ffffff" },
  availText: { fontSize: 15, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.85)" },
  availTextActive: { color: "#2D1B7A" },
  availSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  availSummaryText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)" },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  progressContainer: {
    flex: 1,
    flexDirection: "row",
    gap: 5,
  },
  progressDot: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  progressDotActive: { flex: 2 },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 20,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 8,
  },
  nextButton: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  nextText: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: "#6C3BFF",
  },
  skipLink: {
    alignItems: "center",
    paddingVertical: 6,
  },
  skipText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.55)",
  },
});
