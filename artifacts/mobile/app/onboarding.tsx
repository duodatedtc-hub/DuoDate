import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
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
import { useApp } from "@/context/AppContext";
import type { AccountType } from "@/context/AppContext";
import { ALL_INTERESTS, VIBES } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";
import { isValidPassword, passwordIssue } from "@/utils/auth";
import BackgroundDecor from "@/components/BackgroundDecor";

const TOTAL_STEPS = 12;

const AVAILABILITY_OPTIONS = [
  "Monday Morning", "Monday Afternoon", "Monday Evening",
  "Tuesday Morning", "Tuesday Afternoon", "Tuesday Evening",
  "Wednesday Morning", "Wednesday Afternoon", "Wednesday Evening",
  "Thursday Morning", "Thursday Afternoon", "Thursday Evening",
  "Friday Morning", "Friday Afternoon", "Friday Evening",
  "Saturday Morning", "Saturday Afternoon", "Saturday Evening",
  "Sunday Morning", "Sunday Brunch", "Sunday Afternoon", "Sunday Evening",
];

function isValidEmail(e: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
}

// Auto-format DOB as the user types: insert a slash after the day (2nd digit)
// and after the month (4th digit) → DD/MM/YYYY.
function formatDob(input: string): string {
  const digits = input.replace(/\D/g, "").slice(0, 8);
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean);
  return parts.join("/");
}

function parseDate(dob: string): Date | null {
  const parts = dob.replace(/[./]/g, "-").split("-");
  if (parts.length !== 3) return null;
  const [d, m, y] = parts.map(Number);
  if (!d || !m || !y) return null;
  const date = new Date(y, m - 1, d);
  if (isNaN(date.getTime())) return null;
  return date;
}

function isAdult(dob: string): boolean {
  const date = parseDate(dob);
  if (!date) return false;
  const today = new Date();
  const age = today.getFullYear() - date.getFullYear() -
    (today < new Date(today.getFullYear(), date.getMonth(), date.getDate()) ? 1 : 0);
  return age >= 18;
}

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setupProfile, saveCredentials } = useApp();

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<null | "social" | "business">(null);
  const [accountType, setAccountType] = useState<AccountType>("couple");
  const [accountName, setAccountName] = useState("");
  const [name1, setName1] = useState("");
  const [name2, setName2] = useState("");
  const [email1, setEmail1] = useState("");
  const [email2, setEmail2] = useState("");
  const [password1, setPassword1] = useState("");
  const [password2, setPassword2] = useState("");
  const [dob1, setDob1] = useState("");
  const [dob2, setDob2] = useState("");
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [selectedMatchTypes, setSelectedMatchTypes] = useState<string[]>([]);
  const [selectedAvailability, setSelectedAvailability] = useState<string[]>([]);
  const [location, setLocation] = useState("");
  const [selectedMatchingInterests, setSelectedMatchingInterests] = useState<string[]>([]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  function goNext() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (step === 2) {
      if (!name1.trim() || !name2.trim()) {
        Alert.alert("Missing Names", "Please enter both names to continue.");
        return;
      }
    }

    if (step === 3) {
      if (!isValidEmail(email1)) {
        Alert.alert("Invalid Email", `Please enter a valid email address for ${name1 || "Person 1"}.`);
        return;
      }
      if (!isValidEmail(email2)) {
        Alert.alert("Invalid Email", `Please enter a valid email address for ${name2 || "Person 2"}.`);
        return;
      }
      if (email1.trim().toLowerCase() === email2.trim().toLowerCase()) {
        Alert.alert("Duplicate Email", "Each member needs their own unique email address.");
        return;
      }
    }

    if (step === 4) {
      if (!isValidPassword(password1)) {
        Alert.alert("Weak Password", `${name1 || "Person 1"}'s password must be at least 8 characters and include letters and numbers.`);
        return;
      }
      if (!isValidPassword(password2)) {
        Alert.alert("Weak Password", `${name2 || "Person 2"}'s password must be at least 8 characters and include letters and numbers.`);
        return;
      }
      if (password1 === password2) {
        Alert.alert("Use Separate Passwords", "Each member must have their own unique password for security.");
        return;
      }
    }

    if (step === 5) {
      if (!dob1.trim()) {
        Alert.alert("Date of Birth Required", `Please enter ${name1 || "Person 1"}'s date of birth.`);
        return;
      }
      if (!dob2.trim()) {
        Alert.alert("Date of Birth Required", `Please enter ${name2 || "Person 2"}'s date of birth.`);
        return;
      }
      if (!isAdult(dob1)) {
        Alert.alert("Age Requirement", `DuoDate is strictly 18+. ${name1 || "Person 1"} must be 18 or older to join.`);
        return;
      }
      if (!isAdult(dob2)) {
        Alert.alert("Age Requirement", `DuoDate is strictly 18+. ${name2 || "Person 2"} must be 18 or older to join.`);
        return;
      }
    }

    if (step === 7 && !profilePhoto) {
      Alert.alert(
        "Profile Photo Required",
        "Profiles with photos receive significantly more engagement and create a safer community. Please add a photo to continue.",
        [
          { text: "Add Photo", onPress: () => {} },
          { text: "Skip for now", onPress: () => advanceStep(), style: "cancel" },
        ]
      );
      return;
    }

    if (step === 8 && selectedInterests.length < 3) {
      Alert.alert("Select Interests", "Please select at least 3 interests.");
      return;
    }

    if (step === 10 && selectedVibes.length === 0) {
      Alert.alert("Choose Your Vibe", "Please select at least one vibe (up to 3) that describes you.");
      return;
    }

    advanceStep();
  }

  function advanceStep() {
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
      email1: email1.trim() || undefined,
      email2: email2.trim() || undefined,
      dob1: dob1.trim() || undefined,
      dob2: dob2.trim() || undefined,
      accountName: accountName.trim() || undefined,
      profilePhoto: profilePhoto ?? undefined,
      interests: selectedInterests,
      vibe: selectedVibes.join(" · "),
      matchTypes: selectedMatchTypes,
      matchingInterests: selectedMatchingInterests,
      location: location.trim() || undefined,
      accountType,
      availability: selectedAvailability,
    });
    await saveCredentials([
      { email: email1.trim(), password: password1 },
      { email: email2.trim(), password: password2 },
    ]);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/(tabs)");
  }

  function toggleInterest(interest: string) {
    Haptics.selectionAsync();
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  }

  function toggleVibe(vibe: string) {
    Haptics.selectionAsync();
    setSelectedVibes((prev) => {
      if (prev.includes(vibe)) return prev.filter((v) => v !== vibe);
      if (prev.length >= 3) {
        Alert.alert("Up to 3 Vibes", "You can choose up to 3 vibes. Deselect one to pick another.");
        return prev;
      }
      return [...prev, vibe];
    });
  }

  function toggleMatchType(type: string) {
    Haptics.selectionAsync();
    setSelectedMatchTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  }

  function toggleMatchingInterest(interest: string) {
    Haptics.selectionAsync();
    setSelectedMatchingInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  }

  function toggleAvailability(slot: string) {
    Haptics.selectionAsync();
    setSelectedAvailability((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  }

  const stepLabels = [
    "Account", "Names", "Emails", "Security", "Age", "Location", "Photo",
    "Interests", "Matching", "Vibe", "Goals", "Availability"
  ];

  return (
    <>
    {category === null ? (
      <CategoryGate
        topPad={topPad}
        bottomPad={insets.bottom + 24}
        onSelect={(c) => { Haptics.selectionAsync(); setCategory(c); }}
      />
    ) : category === "business" ? (
      <BusinessOnboarding topPad={topPad} onBack={() => setCategory(null)} />
    ) : (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.container, { paddingTop: topPad }]}>
        <BackgroundDecor variant="default" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => (step > 1 ? goBack() : setCategory(null))}>
            <Feather name="arrow-left" size={20} color="#15101F" />
          </TouchableOpacity>
          {false && (
            <TouchableOpacity style={styles.backButton} onPress={goBack}>
              <Feather name="arrow-left" size={20} color="#15101F" />
            </TouchableOpacity>
          )}
          <View style={styles.progressContainer}>
            {Array.from({ length: TOTAL_STEPS }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.progressDot,
                  { backgroundColor: i + 1 <= step ? "#6C3BFF" : "rgba(108,59,255,0.34)" },
                  i + 1 === step && styles.progressDotActive,
                ]}
              />
            ))}
          </View>
          <View style={styles.stepLabelWrap}>
            <Text style={styles.stepLabel}>{stepLabels[step - 1]}</Text>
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
              accountName={accountName}
              name1={name1}
              name2={name2}
              onAccountName={setAccountName}
              onName1={setName1}
              onName2={setName2}
            />
          )}
          {step === 3 && (
            <StepEmails
              accountType={accountType}
              name1={name1}
              name2={name2}
              email1={email1}
              email2={email2}
              onEmail1={setEmail1}
              onEmail2={setEmail2}
            />
          )}
          {step === 4 && (
            <StepPasswords
              accountType={accountType}
              name1={name1}
              name2={name2}
              password1={password1}
              password2={password2}
              onPassword1={setPassword1}
              onPassword2={setPassword2}
            />
          )}
          {step === 5 && (
            <StepAgeVerification
              accountType={accountType}
              name1={name1}
              name2={name2}
              dob1={dob1}
              dob2={dob2}
              onDob1={setDob1}
              onDob2={setDob2}
            />
          )}
          {step === 6 && (
            <StepLocation
              location={location}
              onLocation={setLocation}
            />
          )}
          {step === 7 && (
            <StepProfilePhoto
              accountType={accountType}
              photo={profilePhoto}
              onPhoto={setProfilePhoto}
            />
          )}
          {step === 8 && (
            <StepInterests
              colors={colors}
              accountType={accountType}
              selected={selectedInterests}
              onToggle={toggleInterest}
            />
          )}
          {step === 9 && (
            <StepMatchingInterests
              accountType={accountType}
              selected={selectedMatchingInterests}
              onToggle={toggleMatchingInterest}
            />
          )}
          {step === 10 && (
            <StepVibe
              colors={colors}
              accountType={accountType}
              selected={selectedVibes}
              onToggle={toggleVibe}
            />
          )}
          {step === 11 && (
            <StepGoals
              colors={colors}
              accountType={accountType}
              selected={selectedMatchTypes}
              onToggle={toggleMatchType}
            />
          )}
          {step === 12 && (
            <StepAvailability
              selected={selectedAvailability}
              onToggle={toggleAvailability}
            />
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
          <TouchableOpacity style={styles.nextButton} onPress={goNext} activeOpacity={0.85}>
            <Text style={styles.nextText}>
              {step === TOTAL_STEPS ? "Let's Go" : "Continue"}
            </Text>
            <Feather name={step === TOTAL_STEPS ? "check" : "arrow-right"} size={18} color="#FFFFFF" />
          </TouchableOpacity>
          {step === TOTAL_STEPS && (
            <TouchableOpacity onPress={handleFinish} style={styles.skipLink}>
              <Text style={styles.skipText}>Skip for now</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
    )}
    </>
  );
}

function CategoryGate({ topPad, bottomPad, onSelect }: {
  topPad: number;
  bottomPad: number;
  onSelect: (c: "social" | "business") => void;
}) {
  const OPTIONS = [
    {
      type: "social" as const,
      icon: "users" as const,
      title: "Social Account",
      desc: "For couples, duos and groups looking to meet other people for double dates, social events and experiences.",
      accent: "#6C3BFF",
    },
    {
      type: "business" as const,
      icon: "briefcase" as const,
      title: "Business Account",
      desc: "For venues, brands and organisers. Get verified, host experiences and reach our community.",
      accent: "#FF8C42",
    },
  ];
  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <BackgroundDecor variant="default" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.gateBadge}>
          <Feather name="heart" size={20} color="#6C3BFF" />
        </View>
        <Text style={styles.gateTitle}>Welcome to DuoDate</Text>
        <Text style={styles.gateSubtitle}>
          The premium social platform for building real connections. How are you joining?
        </Text>
        <View style={styles.gateGrid}>
          {OPTIONS.map(({ type, icon, title, desc, accent }) => (
            <TouchableOpacity
              key={type}
              style={styles.gateCard}
              onPress={() => onSelect(type)}
              activeOpacity={0.85}
            >
              <View style={[styles.gateIconWrap, { backgroundColor: accent + "1A", borderColor: accent + "40" }]}>
                <Feather name={icon} size={22} color={accent} />
              </View>
              <Text style={styles.gateCardTitle}>{title}</Text>
              <Text style={styles.gateCardDesc}>{desc}</Text>
              <View style={styles.gateCardArrow}>
                <Feather name="arrow-right" size={16} color={accent} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function BusinessOnboarding({ topPad, onBack }: {
  topPad: number;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setupProfile, saveCredentials } = useApp();

  const BIZ_STEPS = ["Details", "Contact", "Verification", "Logo"];
  const BIZ_TOTAL = BIZ_STEPS.length;

  const [bizStep, setBizStep] = useState(1);
  const [bizName, setBizName] = useState("");
  const [industry, setIndustry] = useState("");
  const [description, setDescription] = useState("");
  const [contactName, setContactName] = useState("");
  const [bizEmail, setBizEmail] = useState("");
  const [bizPassword, setBizPassword] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [address, setAddress] = useState("");
  const [website, setWebsite] = useState("");
  const [logo, setLogo] = useState<string | null>(null);

  function bizBack() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (bizStep > 1) setBizStep((s) => s - 1);
    else onBack();
  }

  async function pickLogo() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setLogo(result.assets[0].uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  function bizNext() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (bizStep === 1) {
      if (!bizName.trim()) { Alert.alert("Business Name Required", "Please enter your business name."); return; }
      if (!industry.trim()) { Alert.alert("Industry Required", "Please tell us your industry or category."); return; }
      if (description.trim().length < 10) { Alert.alert("Add a Description", "Please add a short description (at least 10 characters)."); return; }
    }
    if (bizStep === 2) {
      if (!contactName.trim()) { Alert.alert("Contact Name Required", "Please enter a contact name."); return; }
      if (!isValidEmail(bizEmail)) { Alert.alert("Invalid Email", "Please enter a valid business email address."); return; }
      if (!isValidPassword(bizPassword)) { Alert.alert("Weak Password", "Password must be at least 8 characters and include letters and numbers."); return; }
    }
    if (bizStep === 3) {
      if (!regNumber.trim()) { Alert.alert("Verification Required", "Please enter your company or registration number so we can verify your business."); return; }
      if (!address.trim()) { Alert.alert("Address Required", "Please enter your registered business address."); return; }
    }
    if (bizStep < BIZ_TOTAL) setBizStep((s) => s + 1);
    else finishBusiness();
  }

  async function finishBusiness() {
    await setupProfile({
      name1: contactName.trim(),
      name2: "",
      email1: bizEmail.trim() || undefined,
      accountName: bizName.trim(),
      profilePhoto: logo ?? undefined,
      interests: [],
      vibe: "",
      matchTypes: ["networking"],
      matchingInterests: [],
      location: address.trim() || undefined,
      accountType: "business",
      availability: [],
      business: {
        name: bizName.trim(),
        description: description.trim(),
        industry: industry.trim(),
        location: address.trim() || undefined,
        website: website.trim() || undefined,
        registrationNumber: regNumber.trim() || undefined,
        logo: logo ?? undefined,
        verified: false,
      },
    });
    await saveCredentials([{ email: bizEmail.trim(), password: bizPassword }]);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace("/(tabs)");
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.container, { paddingTop: topPad }]}>
        <BackgroundDecor variant="warm" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={bizBack}>
            <Feather name="arrow-left" size={20} color="#15101F" />
          </TouchableOpacity>
          <View style={styles.progressContainer}>
            {Array.from({ length: BIZ_TOTAL }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.progressDot,
                  { backgroundColor: i + 1 <= bizStep ? "#FF8C42" : "rgba(255,140,66,0.2)" },
                  i + 1 === bizStep && styles.progressDotActive,
                ]}
              />
            ))}
          </View>
          <View style={styles.bizLabelWrap}>
            <Text style={styles.bizLabel}>{BIZ_STEPS[bizStep - 1]}</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {bizStep === 1 && (
            <View style={step.container}>
              <Text style={step.title}>Business Details</Text>
              <Text style={step.subtitle}>Tell us about your business. This is how you'll appear on DuoDate.</Text>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Business Name</Text>
                <TextInput style={step.input} placeholder="e.g. The Clapham Grand" placeholderTextColor="rgba(21,16,31,0.4)" value={bizName} onChangeText={setBizName} autoCapitalize="words" />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Industry / Category</Text>
                <TextInput style={step.input} placeholder="e.g. Bar & Live Music Venue" placeholderTextColor="rgba(21,16,31,0.4)" value={industry} onChangeText={setIndustry} autoCapitalize="words" />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Description</Text>
                <TextInput style={[step.input, styles.bizTextArea]} placeholder="What does your business offer the DuoDate community?" placeholderTextColor="rgba(21,16,31,0.4)" value={description} onChangeText={setDescription} multiline />
              </View>
            </View>
          )}

          {bizStep === 2 && (
            <View style={step.container}>
              <Text style={step.title}>Contact & Security</Text>
              <Text style={step.subtitle}>Your account login and primary contact details.</Text>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Contact Name</Text>
                <TextInput style={step.input} placeholder="Full name" placeholderTextColor="rgba(21,16,31,0.4)" value={contactName} onChangeText={setContactName} autoCapitalize="words" />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Business Email</Text>
                <TextInput style={step.input} placeholder="you@business.com" placeholderTextColor="rgba(21,16,31,0.4)" value={bizEmail} onChangeText={setBizEmail} autoCapitalize="none" keyboardType="email-address" />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Password</Text>
                <TextInput style={step.input} placeholder="At least 8 characters" placeholderTextColor="rgba(21,16,31,0.4)" value={bizPassword} onChangeText={setBizPassword} secureTextEntry />
              </View>
            </View>
          )}

          {bizStep === 3 && (
            <View style={step.container}>
              <Text style={step.title}>Verification</Text>
              <Text style={step.subtitle}>We verify every business to keep DuoDate safe and premium. Your details stay private.</Text>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Company / Registration Number</Text>
                <TextInput style={step.input} placeholder="e.g. 12345678" placeholderTextColor="rgba(21,16,31,0.4)" value={regNumber} onChangeText={setRegNumber} autoCapitalize="characters" />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Registered Address</Text>
                <TextInput style={[step.input, styles.bizTextArea]} placeholder="Street, city, postcode" placeholderTextColor="rgba(21,16,31,0.4)" value={address} onChangeText={setAddress} multiline />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Website (optional)</Text>
                <TextInput style={step.input} placeholder="https://" placeholderTextColor="rgba(21,16,31,0.4)" value={website} onChangeText={setWebsite} autoCapitalize="none" keyboardType="url" />
              </View>
              <View style={styles.bizVerifyNote}>
                <Feather name="shield" size={14} color="#FF8C42" />
                <Text style={styles.bizVerifyNoteText}>Our team reviews verification within 1–2 business days. You can start setting up right away.</Text>
              </View>
            </View>
          )}

          {bizStep === 4 && (
            <View style={step.container}>
              <Text style={step.title}>Business Logo</Text>
              <Text style={step.subtitle}>Add your logo so the community recognises you. You can change this anytime.</Text>
              <View style={step.photoUploadArea}>
                <TouchableOpacity style={step.photoPicker} onPress={pickLogo} activeOpacity={0.85}>
                  {logo ? (
                    <>
                      <Image source={{ uri: logo }} style={step.photoPreview} />
                      <View style={step.photoEditBadge}>
                        <Feather name="edit-2" size={14} color="#fff" />
                      </View>
                    </>
                  ) : (
                    <View style={step.photoPlaceholder}>
                      <View style={[StyleSheet.absoluteFill, { backgroundColor: "#FFE7D6" }]} />
                      <Feather name="image" size={38} color="rgba(21,16,31,0.4)" />
                      <Text style={step.photoPlaceholderText}>Add your logo</Text>
                      <Text style={step.photoPlaceholderSub}>Tap to choose from library</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
          <TouchableOpacity style={[styles.nextButton, styles.bizNextButton]} onPress={bizNext} activeOpacity={0.85}>
            <Text style={styles.nextText}>{bizStep === BIZ_TOTAL ? "Create Business Account" : "Continue"}</Text>
            <Feather name={bizStep === BIZ_TOTAL ? "check" : "arrow-right"} size={18} color="#FFFFFF" />
          </TouchableOpacity>
          {bizStep === BIZ_TOTAL && (
            <TouchableOpacity onPress={finishBusiness} style={styles.skipLink}>
              <Text style={styles.skipText}>Skip logo for now</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function StepAccountType({ selected, onSelect }: {
  selected: AccountType;
  onSelect: (t: AccountType) => void;
}) {
  return (
    <View style={step.container}>
      <Text style={step.title}>Welcome to DuoDate</Text>
      <Text style={step.subtitle}>
        The premium social platform for building real connections. How are you joining?
      </Text>
      <View style={step.accountTypeGrid}>
        {([
          {
            type: "couple" as AccountType,
            icon: "heart",
            title: "Couple Account",
            desc: "Two partners joining together to meet other couples for double dates, social events and experiences.",
            badge: null,
          },
          {
            type: "friends" as AccountType,
            icon: "users",
            title: "Duo Account",
            desc: "Two friends, business partners, or travel companions joining to build social connections together.",
            badge: null,
          },
          {
            type: "group" as AccountType,
            icon: "layers",
            title: "Group Account",
            desc: "Up to 5 people. Perfect for friendship groups, entrepreneur networks, activity groups and more.",
            badge: "£25 per month",
          },
        ] as const).map(({ type, icon, title, desc, badge }) => (
          <TouchableOpacity
            key={type}
            style={[step.accountCard, selected === type && step.accountCardActive]}
            onPress={() => onSelect(type)}
            activeOpacity={0.8}
          >
            <View style={step.accountCardTop}>
              <Feather name={icon as any} size={22} color="#15101F" />
              {badge && (
                <View style={step.feeBadge}>
                  <Text style={step.feeBadgeText}>{badge}</Text>
                </View>
              )}
            </View>
            <Text style={[step.accountTitle, selected === type && step.accountTitleActive]}>
              {title}
            </Text>
            <Text style={[step.accountDesc, selected === type && step.accountDescActive]}>
              {desc}
            </Text>
            {selected === type && (
              <View style={step.accountCheck}>
                <Feather name="check" size={14} color="#6C3BFF" />
              </View>
            )}
          </TouchableOpacity>
        ))}

        {selected === "group" && (
          <View style={step.groupInfoCard}>
            <Feather name="info" size={14} color="rgba(21,16,31,0.56)" />
            <Text style={step.groupInfoText}>
              Payment will be processed via Stripe after account creation. Your group receives verification eligibility and full social access.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

function StepNames({ colors, accountType, accountName, name1, name2, onAccountName, onName1, onName2 }: {
  colors: ReturnType<typeof useColors>;
  accountType: AccountType;
  accountName: string;
  name1: string;
  name2: string;
  onAccountName: (v: string) => void;
  onName1: (v: string) => void;
  onName2: (v: string) => void;
}) {
  const label1 = accountType === "friends" ? "Friend 1" : accountType === "group" ? "Group Leader" : "Partner 1";
  const label2 = accountType === "friends" ? "Friend 2" : accountType === "group" ? "Member 2" : "Partner 2";
  const title = accountType === "group" ? "Your Group" : "Your Names";
  const subtitle = accountType === "group"
    ? "Give your group a name and add your first two members. You can invite more after setup."
    : accountType === "friends"
    ? "Enter both your names — this is how you'll appear to others."
    : "Enter both partner names — this is how you'll appear to other couples.";

  const accountNameLabel =
    accountType === "group" ? "Group Name (optional)" :
    accountType === "friends" ? "Duo Name (optional)" :
    "Couple Name (optional)";
  const accountNamePlaceholder =
    accountType === "group" ? "e.g. The Powerpuff Girls" :
    accountType === "friends" ? "e.g. OutKast" :
    "e.g. Mr & Mrs Smith";

  return (
    <View style={step.container}>
      <Text style={step.title}>{title}</Text>
      <Text style={step.subtitle}>{subtitle}</Text>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>{accountNameLabel}</Text>
        <TextInput
          style={step.input}
          placeholder={accountNamePlaceholder}
          placeholderTextColor="rgba(21,16,31,0.4)"
          value={accountName}
          onChangeText={onAccountName}
          autoCapitalize="words"
          returnKeyType="next"
        />
      </View>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>{label1}</Text>
        <TextInput
          style={step.input}
          placeholder="First name"
          placeholderTextColor="rgba(21,16,31,0.4)"
          value={name1}
          onChangeText={onName1}
          autoCapitalize="words"
          returnKeyType="next"
        />
      </View>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>{label2}</Text>
        <TextInput
          style={step.input}
          placeholder="First name"
          placeholderTextColor="rgba(21,16,31,0.4)"
          value={name2}
          onChangeText={onName2}
          autoCapitalize="words"
          returnKeyType="done"
        />
      </View>

      {accountType === "group" && (
        <View style={step.groupMemberNote}>
          <Feather name="users" size={13} color="rgba(21,16,31,0.56)" />
          <Text style={step.groupMemberNoteText}>Members 3-5 can be added from your profile after setup.</Text>
        </View>
      )}
    </View>
  );
}

function StepEmails({ accountType, name1, name2, email1, email2, onEmail1, onEmail2 }: {
  accountType: AccountType;
  name1: string;
  name2: string;
  email1: string;
  email2: string;
  onEmail1: (v: string) => void;
  onEmail2: (v: string) => void;
}) {
  const label1 = name1.trim() || (accountType === "group" ? "Group Leader" : "Person 1");
  const label2 = name2.trim() || (accountType === "group" ? "Member 2" : "Person 2");

  return (
    <View style={step.container}>
      <Text style={step.title}>Email Addresses</Text>
      <Text style={step.subtitle}>
        Each member needs their own email for account recovery, security, and personalised notifications.
      </Text>

      <View style={step.emailInfoCard}>
        <Feather name="shield" size={16} color="rgba(21,16,31,0.56)" />
        <Text style={step.emailInfoText}>
          Emails are stored securely and never shared with other users. Required for account recovery and future individual login access.
        </Text>
      </View>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>{label1}'s Email</Text>
        <TextInput
          style={step.input}
          placeholder="email@example.com"
          placeholderTextColor="rgba(21,16,31,0.4)"
          value={email1}
          onChangeText={onEmail1}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
        />
        {email1.length > 0 && (
          <View style={step.emailValid}>
            <Feather
              name={isValidEmail(email1) ? "check-circle" : "alert-circle"}
              size={13}
              color={isValidEmail(email1) ? "#34C759" : "#FF8C42"}
            />
            <Text style={[step.emailValidText, { color: isValidEmail(email1) ? "#34C759" : "#FF8C42" }]}>
              {isValidEmail(email1) ? "Valid email" : "Enter a valid email"}
            </Text>
          </View>
        )}
      </View>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>{label2}'s Email</Text>
        <TextInput
          style={step.input}
          placeholder="email@example.com"
          placeholderTextColor="rgba(21,16,31,0.4)"
          value={email2}
          onChangeText={onEmail2}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
        />
        {email2.length > 0 && (
          <View style={step.emailValid}>
            <Feather
              name={isValidEmail(email2) ? "check-circle" : "alert-circle"}
              size={13}
              color={isValidEmail(email2) ? "#34C759" : "#FF8C42"}
            />
            <Text style={[step.emailValidText, { color: isValidEmail(email2) ? "#34C759" : "#FF8C42" }]}>
              {isValidEmail(email2) ? "Valid email" : "Enter a valid email"}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

function PasswordField({ label, value, onChange, returnKeyType }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  returnKeyType: "next" | "done";
}) {
  const [show, setShow] = useState(false);
  const issue = value.length > 0 ? passwordIssue(value) : null;
  const ok = value.length > 0 && issue === null;

  return (
    <View style={step.inputGroup}>
      <Text style={step.inputLabel}>{label}'s Password</Text>
      <View style={step.passwordRow}>
        <TextInput
          style={step.passwordInput}
          placeholder="Create a password"
          placeholderTextColor="rgba(21,16,31,0.4)"
          value={value}
          onChangeText={onChange}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
          returnKeyType={returnKeyType}
        />
        <TouchableOpacity
          onPress={() => setShow((s) => !s)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={step.passwordToggle}
        >
          <Feather name={show ? "eye-off" : "eye"} size={18} color="rgba(255,255,255,0.7)" />
        </TouchableOpacity>
      </View>
      {value.length > 0 && (
        <View style={step.emailValid}>
          <Feather
            name={ok ? "check-circle" : "alert-circle"}
            size={13}
            color={ok ? "#34C759" : "#FF8C42"}
          />
          <Text style={[step.emailValidText, { color: ok ? "#34C759" : "#FF8C42" }]}>
            {ok ? "Strong password" : issue}
          </Text>
        </View>
      )}
    </View>
  );
}

function StepPasswords({ accountType, name1, name2, password1, password2, onPassword1, onPassword2 }: {
  accountType: AccountType;
  name1: string;
  name2: string;
  password1: string;
  password2: string;
  onPassword1: (v: string) => void;
  onPassword2: (v: string) => void;
}) {
  const label1 = name1.trim() || (accountType === "group" ? "Group Leader" : "Person 1");
  const label2 = name2.trim() || (accountType === "group" ? "Member 2" : "Person 2");

  return (
    <View style={step.container}>
      <Text style={step.title}>Create Passwords</Text>
      <Text style={step.subtitle}>
        Each member sets their own private password. You'll use it with your email to sign in to your individual account.
      </Text>

      <View style={step.emailInfoCard}>
        <Feather name="shield" size={16} color="rgba(21,16,31,0.56)" />
        <Text style={step.emailInfoText}>
          Passwords are salted, hashed, and stored only on this device — never in plain text and never shared. Use at least 8 characters with letters and numbers.
        </Text>
      </View>

      <PasswordField label={label1} value={password1} onChange={onPassword1} returnKeyType="next" />
      <PasswordField label={label2} value={password2} onChange={onPassword2} returnKeyType="done" />
    </View>
  );
}

function StepAgeVerification({ accountType, name1, name2, dob1, dob2, onDob1, onDob2 }: {
  accountType: AccountType;
  name1: string;
  name2: string;
  dob1: string;
  dob2: string;
  onDob1: (v: string) => void;
  onDob2: (v: string) => void;
}) {
  const label1 = name1.trim() || "Person 1";
  const label2 = name2.trim() || "Person 2";
  const adult1 = dob1.length >= 8 && isAdult(dob1);
  const adult2 = dob2.length >= 8 && isAdult(dob2);
  const bothVerified = adult1 && adult2;

  return (
    <View style={step.container}>
      <View style={step.ageHeaderRow}>
        <View style={step.ageBadge}>
          <Text style={step.ageBadgeText}>18+</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={step.title}>Age Verification</Text>
        </View>
      </View>
      <Text style={step.subtitle}>
        DuoDate is strictly for adults 18 and over. Please enter both dates of birth to confirm eligibility.
      </Text>

      <View style={step.ageNotice}>
        <Feather name="lock" size={14} color="rgba(255,255,255,0.6)" />
        <Text style={step.ageNoticeText}>
          Future-ready for Stripe Identity, Persona, and Veriff verification. Your data is encrypted and secure.
        </Text>
      </View>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>{label1}'s Date of Birth</Text>
        <TextInput
          style={step.input}
          placeholder="DD/MM/YYYY"
          placeholderTextColor="rgba(21,16,31,0.4)"
          value={dob1}
          onChangeText={(t) => onDob1(formatDob(t))}
          keyboardType="number-pad"
          returnKeyType="next"
          maxLength={10}
        />
        {dob1.length >= 8 && (
          <View style={step.emailValid}>
            <Feather
              name={adult1 ? "check-circle" : "alert-circle"}
              size={13}
              color={adult1 ? "#34C759" : "#FF3B30"}
            />
            <Text style={[step.emailValidText, { color: adult1 ? "#34C759" : "#FF3B30" }]}>
              {adult1 ? "18+ Verified ✓" : "Must be 18 or older"}
            </Text>
          </View>
        )}
      </View>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>{label2}'s Date of Birth</Text>
        <TextInput
          style={step.input}
          placeholder="DD/MM/YYYY"
          placeholderTextColor="rgba(21,16,31,0.4)"
          value={dob2}
          onChangeText={(t) => onDob2(formatDob(t))}
          keyboardType="number-pad"
          returnKeyType="done"
          maxLength={10}
        />
        {dob2.length >= 8 && (
          <View style={step.emailValid}>
            <Feather
              name={adult2 ? "check-circle" : "alert-circle"}
              size={13}
              color={adult2 ? "#34C759" : "#FF3B30"}
            />
            <Text style={[step.emailValidText, { color: adult2 ? "#34C759" : "#FF3B30" }]}>
              {adult2 ? "18+ Verified ✓" : "Must be 18 or older"}
            </Text>
          </View>
        )}
      </View>

      {bothVerified && (
        <View style={step.bothVerifiedCard}>
          <Text style={step.bothVerifiedEmoji}>✓</Text>
          <Text style={step.bothVerifiedText}>Both members are 18+ verified</Text>
        </View>
      )}
    </View>
  );
}

function StepLocation({ location, onLocation }: {
  location: string;
  onLocation: (v: string) => void;
}) {
  return (
    <View style={step.container}>
      <Text style={step.title}>Where Are You Based?</Text>
      <Text style={step.subtitle}>
        This helps us suggest couples, experiences and circles near you. You can update or remove it anytime.
      </Text>

      <View style={step.emailInfoCard}>
        <Feather name="map-pin" size={16} color="rgba(255,255,255,0.7)" />
        <Text style={step.emailInfoText}>
          We only use the first part of your postcode or area — never your full address. This is optional.
        </Text>
      </View>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>Location (optional)</Text>
        <TextInput
          style={step.input}
          placeholder="First part of postcode (e.g. SW19) or area (e.g. Wimbledon)"
          placeholderTextColor="rgba(21,16,31,0.4)"
          value={location}
          onChangeText={onLocation}
          autoCapitalize="words"
          returnKeyType="done"
        />
      </View>
    </View>
  );
}

function StepProfilePhoto({ accountType, photo, onPhoto }: {
  accountType: AccountType;
  photo: string | null;
  onPhoto: (uri: string) => void;
}) {
  async function takePhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Camera access needed",
        "Enable camera access for DuoDate in your device settings to take a photo.",
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      onPhoto(result.assets[0].uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  async function choosePhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      onPhoto(result.assets[0].uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  function pickPhoto() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // On web there's no camera or action sheet — open the gallery/file picker.
    if (Platform.OS === "web") {
      choosePhoto();
      return;
    }
    Alert.alert("Add Photo", "Take a new photo with your camera, or choose one from your library.", [
      { text: "Take Photo", onPress: takePhoto },
      { text: "Choose from Library", onPress: choosePhoto },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  const isGroup = accountType === "group";

  return (
    <View style={step.container}>
      <Text style={step.title}>{isGroup ? "Group Photo" : "Profile Photo"}</Text>
      <Text style={step.subtitle}>
        Profiles with photos receive significantly more engagement and create a safer community.
      </Text>

      <View style={step.photoUploadArea}>
        <TouchableOpacity style={step.photoPicker} onPress={pickPhoto} activeOpacity={0.85}>
          {photo ? (
            <>
              <Image source={{ uri: photo }} style={step.photoPreview} />
              <View style={step.photoEditBadge}>
                <Feather name="edit-2" size={14} color="#fff" />
              </View>
            </>
          ) : (
            <View style={step.photoPlaceholder}>
              <View
                style={[StyleSheet.absoluteFill, { backgroundColor: "#D3C4F2" }]}
              />
              <Feather name="camera" size={38} color="rgba(21,16,31,0.4)" />
              <Text style={step.photoPlaceholderText}>
                {isGroup ? "Add group photo" : "Add your photo"}
              </Text>
              <Text style={step.photoPlaceholderSub}>Tap to choose from library</Text>
            </View>
          )}
        </TouchableOpacity>

        {photo && (
          <View style={step.photoSuccessRow}>
            <Feather name="check-circle" size={16} color="#34C759" />
            <Text style={step.photoSuccessText}>
              {isGroup ? "Group photo added!" : "Photo added!"} Looking great.
            </Text>
          </View>
        )}
      </View>

      <View style={step.photoWhyCard}>
        <View style={step.photoWhyRow}>
          <Feather name="trending-up" size={14} color="rgba(255,255,255,0.7)" />
          <Text style={step.photoWhyText}>
            <Text style={{ fontFamily: "Inter_700Bold" }}>3× more matches</Text> with a profile photo
          </Text>
        </View>
        <View style={step.photoWhyRow}>
          <Feather name="shield" size={14} color="rgba(255,255,255,0.7)" />
          <Text style={step.photoWhyText}>Helps verify you're a real person</Text>
        </View>
        <View style={step.photoWhyRow}>
          <Feather name="eye-off" size={14} color="rgba(255,255,255,0.7)" />
          <Text style={step.photoWhyText}>Only visible to matched couples</Text>
        </View>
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
    <View style={step.container}>
      <Text style={step.title}>Your Interests</Text>
      <Text style={step.subtitle}>
        Select at least 3 things you love{" "}
        {accountType === "group" ? "as a group" : accountType === "friends" ? "doing together" : "as a couple"}.
      </Text>
      <View style={step.grid}>
        {ALL_INTERESTS.map((interest) => {
          const active = selected.includes(interest);
          return (
            <TouchableOpacity
              key={interest}
              style={[step.chip, active && step.chipActive]}
              onPress={() => onToggle(interest)}
              activeOpacity={0.8}
            >
              <Text style={[step.chipText, active && step.chipTextActive]}>
                {interest}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function StepMatchingInterests({ accountType, selected, onToggle }: {
  accountType: AccountType;
  selected: string[];
  onToggle: (i: string) => void;
}) {
  return (
    <View style={step.container}>
      <Text style={step.title}>Who Do You Want to Connect With?</Text>
      <Text style={step.subtitle}>
        Pick the interests you'd love to share with other{" "}
        {accountType === "group" ? "groups" : accountType === "friends" ? "duos" : "couples"}.
        This is optional and helps us match you with the right people.
      </Text>
      <View style={step.grid}>
        {ALL_INTERESTS.map((interest) => {
          const active = selected.includes(interest);
          return (
            <TouchableOpacity
              key={interest}
              style={[step.chip, active && step.chipActive]}
              onPress={() => onToggle(interest)}
              activeOpacity={0.8}
            >
              <Text style={[step.chipText, active && step.chipTextActive]}>
                {interest}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function StepVibe({ colors, accountType, selected, onToggle }: {
  colors: ReturnType<typeof useColors>;
  accountType: AccountType;
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <View style={step.container}>
      <Text style={step.title}>Your Vibe</Text>
      <Text style={step.subtitle}>
        What best describes you{" "}
        {accountType === "group" ? "as a group" : accountType === "friends" ? "as a duo" : "as a couple"}? Choose up to 3.
      </Text>
      <Text style={step.vibeCount}>{selected.length}/3 selected</Text>
      <View style={step.vibeGrid}>
        {VIBES.map((vibe) => {
          const active = selected.includes(vibe.label);
          return (
            <TouchableOpacity
              key={vibe.label}
              style={[step.vibeCard, active && step.vibeCardActive]}
              onPress={() => onToggle(vibe.label)}
              activeOpacity={0.8}
            >
              <Feather
                name={vibe.icon as "compass"}
                size={28}
                color={active ? "#6C3BFF" : "rgba(21,16,31,0.45)"}
              />
              <Text style={[step.vibeLabel, active && step.vibeLabelActive]}>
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
  { id: "social",       label: "Social Meetups",     icon: "users",     desc: "Group socials and community events" },
  { id: "double-date",  label: "Double Dates",        icon: "heart",     desc: "Dinner, drinks, and experiences for two" },
  { id: "friendship",   label: "Long-Term Friends",   icon: "smile",     desc: "Building your social circle" },
  { id: "networking",   label: "Networking",          icon: "briefcase", desc: "Professional connections and business" },
];

function StepGoals({ colors, accountType, selected, onToggle }: {
  colors: ReturnType<typeof useColors>;
  accountType: AccountType;
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <View style={step.container}>
      <Text style={step.title}>What Are You Here For?</Text>
      <Text style={step.subtitle}>Select everything that applies — you can update this anytime.</Text>
      {GOAL_OPTIONS.map((goal) => {
        const active = selected.includes(goal.id);
        return (
          <TouchableOpacity
            key={goal.id}
            style={[step.goalRow, active && step.goalRowActive]}
            onPress={() => onToggle(goal.id)}
            activeOpacity={0.8}
          >
            <View style={[step.goalIcon, active && step.goalIconActive]}>
              <Feather name={goal.icon as "users"} size={22} color={active ? "#6C3BFF" : "rgba(255,255,255,0.8)"} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[step.goalLabel, active && step.goalLabelActive]}>{goal.label}</Text>
              <Text style={[step.goalDesc, active && step.goalDescActive]}>{goal.desc}</Text>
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
    <View style={step.container}>
      <Text style={step.title}>When Are You Free?</Text>
      <Text style={step.subtitle}>
        We'll prioritise matching you with couples who share your availability. Select all that apply.
      </Text>
      <View style={step.availabilityGrid}>
        {AVAILABILITY_OPTIONS.map((slot) => {
          const active = selected.includes(slot);
          return (
            <TouchableOpacity
              key={slot}
              style={[step.availSlot, active && step.availSlotActive]}
              onPress={() => onToggle(slot)}
              activeOpacity={0.8}
            >
              <Feather
                name={active ? "check-circle" : "circle"}
                size={16}
                color={active ? "#6C3BFF" : "rgba(255,255,255,0.6)"}
              />
              <Text style={[step.availText, active && step.availTextActive]}>
                {slot}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {selected.length > 0 && (
        <View style={step.availSummary}>
          <Feather name="clock" size={14} color="rgba(255,255,255,0.7)" />
          <Text style={step.availSummaryText}>
            {selected.length} slot{selected.length !== 1 ? "s" : ""} selected — great for matching!
          </Text>
        </View>
      )}
    </View>
  );
}

const step = StyleSheet.create({
  container: { gap: 20 },
  title: { fontSize: 24, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.5 },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", lineHeight: 21 },

  // Account type
  accountTypeGrid: { gap: 14 },
  accountCard: {
    backgroundColor: "#D3C4F2", borderRadius: 20, padding: 20, gap: 8,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)", position: "relative",
  },
  accountCardActive: { backgroundColor: "#FFFFFF", borderColor: "rgba(108,59,255,0.45)" },
  accountCardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  accountEmoji: { fontSize: 36 },
  feeBadge: {
    backgroundColor: "#D3C4F2", borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  feeBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#15101F" },
  accountTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#15101F" },
  accountTitleActive: { color: "#15101F" },
  accountDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", lineHeight: 19 },
  accountDescActive: { color: "rgba(21,16,31,0.56)" },
  accountCheck: {
    position: "absolute", top: 16, right: 16,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: "rgba(108,59,255,0.1)", alignItems: "center", justifyContent: "center",
  },
  groupInfoCard: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    backgroundColor: "#DDD0F7", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  groupInfoText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", lineHeight: 19, flex: 1 },

  // Names
  inputGroup: { gap: 8 },
  inputLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(21,16,31,0.56)", letterSpacing: 0.2, textTransform: "uppercase" },
  input: {
    backgroundColor: "#DDD0F7", borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, fontFamily: "Inter_400Regular", color: "#15101F",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  passwordRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#DDD0F7", borderRadius: 14,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
    paddingRight: 12,
  },
  passwordInput: {
    flex: 1, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, fontFamily: "Inter_400Regular", color: "#15101F",
  },
  passwordToggle: { padding: 4 },
  groupMemberNote: {
    flexDirection: "row", gap: 8, alignItems: "center",
    backgroundColor: "#DDD0F7", borderRadius: 10, padding: 10,
  },
  groupMemberNoteText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", flex: 1 },

  // Emails
  emailInfoCard: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    backgroundColor: "rgba(52,199,89,0.08)", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: "rgba(52,199,89,0.2)",
  },
  emailInfoText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", lineHeight: 19, flex: 1 },
  emailValid: { flexDirection: "row", alignItems: "center", gap: 6 },
  emailValidText: { fontSize: 12, fontFamily: "Inter_500Medium" },

  // Age verification
  ageHeaderRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: -8 },
  ageBadge: {
    backgroundColor: "#DDD0F7", borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)"
  },
  ageBadgeText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#15101F" },
  ageNotice: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    backgroundColor: "rgba(108,59,255,0.08)", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.28)",
  },
  ageNoticeText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", lineHeight: 19, flex: 1 },
  bothVerifiedCard: {
    flexDirection: "row", gap: 10, alignItems: "center",
    backgroundColor: "rgba(52,199,89,0.08)", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: "rgba(52,199,89,0.2)",
  },
  bothVerifiedEmoji: { fontSize: 18, color: "#34C759", fontFamily: "Inter_600SemiBold" },
  bothVerifiedText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#34C759" },

  // Profile photo
  photoUploadArea: { alignItems: "center", gap: 14 },
  photoPicker: {
    width: 140, height: 140, borderRadius: 70,
    overflow: "hidden", position: "relative",
  },
  photoPreview: { width: 140, height: 140, borderRadius: 70 },
  photoEditBadge: {
    position: "absolute", bottom: 8, right: 8,
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: "#6C3BFF", alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#FFFFFF",
  },
  photoPlaceholder: {
    flex: 1, alignItems: "center", justifyContent: "center", gap: 8,
    borderWidth: 1, borderColor: "rgba(0,0,0,0.15)", borderRadius: 70,
    backgroundColor: "#D3C4F2", borderStyle: "dashed",
  },
  photoPlaceholderText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#15101F", textAlign: "center" },
  photoPlaceholderSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", textAlign: "center" },
  photoSuccessRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  photoSuccessText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#34C759" },
  photoWhyCard: { backgroundColor: "#DDD0F7", borderRadius: 16, padding: 16, gap: 10, borderWidth: 1, borderColor: "rgba(108,59,255,0.34)" },
  photoWhyRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  photoWhyText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", flex: 1 },

  // Interests
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
    backgroundColor: "#D3C4F2", borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  chipActive: { backgroundColor: "rgba(108,59,255,0.1)", borderColor: "rgba(108,59,255,0.45)" },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(21,16,31,0.56)" },
  chipTextActive: { color: "#6C3BFF" },

  // Vibe
  vibeCount: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#6C3BFF", marginBottom: 10 },
  vibeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  vibeCard: {
    width: "47%", backgroundColor: "#DDD0F7", borderRadius: 16,
    paddingVertical: 20, paddingHorizontal: 16, alignItems: "center", gap: 10,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  vibeCardActive: { backgroundColor: "rgba(108,59,255,0.05)", borderColor: "rgba(108,59,255,0.45)" },
  vibeLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "rgba(21,16,31,0.56)", textAlign: "center" },
  vibeLabelActive: { color: "#6C3BFF" },

  // Goals
  goalRow: {
    flexDirection: "row", alignItems: "center", gap: 14, padding: 16,
    borderRadius: 16, backgroundColor: "#DDD0F7",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  goalRowActive: { backgroundColor: "rgba(108,59,255,0.05)", borderColor: "rgba(108,59,255,0.45)" },
  goalIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(108,59,255,0.34)" },
  goalIconActive: { backgroundColor: "rgba(108,59,255,0.1)", borderColor: "rgba(108,59,255,0.45)" },
  goalLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#15101F" },
  goalLabelActive: { color: "#15101F" },
  goalDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", marginTop: 2 },
  goalDescActive: { color: "rgba(21,16,31,0.56)" },

  // Availability
  availabilityGrid: { gap: 8 },
  availSlot: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14,
    borderRadius: 14, backgroundColor: "#DDD0F7",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)",
  },
  availSlotActive: { backgroundColor: "rgba(108,59,255,0.05)", borderColor: "rgba(108,59,255,0.45)" },
  availText: { fontSize: 14, fontFamily: "Inter_500Medium", color: "rgba(21,16,31,0.56)" },
  availTextActive: { color: "#15101F" },
  availSummary: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#DDD0F7", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)"
  },
  availSummaryText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)" },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    paddingHorizontal: 20, paddingBottom: 10, paddingTop: 10,
    flexDirection: "row", alignItems: "center", gap: 12,
  },
  backButton: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "#D3C4F2",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)"
  },
  progressContainer: { flex: 1, flexDirection: "row", gap: 3 },
  progressDot: { flex: 1, height: 4, borderRadius: 2 },
  progressDotActive: { flex: 2 },
  stepLabelWrap: {
    backgroundColor: "#D3C4F2", borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.34)"
  },
  stepLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "rgba(21,16,31,0.56)", textTransform: "uppercase", letterSpacing: 0.5 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20 },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 8, backgroundColor: "#FFFFFF" },
  nextButton: {
    backgroundColor: "#6C3BFF", borderRadius: 14, paddingVertical: 14,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  nextText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  skipLink: { alignItems: "center", paddingVertical: 6 },
  skipText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)" },

  // Category gate
  gateBadge: {
    width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center",
    backgroundColor: "#DDD0F7", borderWidth: 1, borderColor: "rgba(108,59,255,0.22)", marginBottom: 16,
  },
  gateTitle: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#15101F", letterSpacing: -0.6 },
  gateSubtitle: { fontSize: 15, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", lineHeight: 22, marginTop: 8, marginBottom: 24 },
  gateGrid: { gap: 14 },
  gateCard: {
    backgroundColor: "#DDD0F7", borderRadius: 20, padding: 20, gap: 10,
    borderWidth: 1, borderColor: "rgba(108,59,255,0.28)",
    shadowColor: "#6C3BFF", shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  gateIconWrap: {
    width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1,
  },
  gateCardTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#15101F" },
  gateCardDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.56)", lineHeight: 19 },
  gateCardArrow: { position: "absolute", top: 20, right: 20 },

  // Business onboarding
  bizLabelWrap: {
    backgroundColor: "#FFE7D6", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: "rgba(255,140,66,0.3)",
  },
  bizLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#C25A12", textTransform: "uppercase", letterSpacing: 0.5 },
  bizTextArea: { minHeight: 88, paddingTop: 12, textAlignVertical: "top" },
  bizVerifyNote: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    backgroundColor: "#FFF3EA", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: "rgba(255,140,66,0.28)",
  },
  bizVerifyNoteText: { flex: 1, fontSize: 12.5, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.62)", lineHeight: 18 },
  bizNextButton: { backgroundColor: "#FF8C42" },
});
