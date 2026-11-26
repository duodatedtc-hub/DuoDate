import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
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
import {
  isValidBusinessEmail,
  isValidBusinessPhone,
  isValidBusinessRegistration,
  normalizeBusinessRegistration,
} from "@/utils/businessVerification";
import { useApp } from "@/context/AppContext";
import type { AccountType } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { peekPendingSignupCredentials, clearPendingSignupCredentials } from "@/lib/signupCredentials";
import { LINK_PLATFORMS, linkMeta, type BusinessLink, type BusinessLinkType } from "@/constants/businessLinks";
import { ALL_INTERESTS, INTERESTS_PREVIEW_COUNT, VIBES } from "@/data/mockData";
import { useColors } from "@/hooks/useColors";
import { isValidPassword, passwordIssue, suggestPasswordVariations, PASSWORD_RULE_TEXT } from "@/utils/auth";
import { persistMedia } from "@/utils/media";
import { ageFromDob, isAdultDob } from "@/utils/age";
import { isAccountNameTaken, suggestAccountName } from "@/utils/accountNames";
import MonthYearPicker from "@/components/MonthYearPicker";
import {
  FAITHS,
  FAITH_PREVIEW_COUNT,
  KIDS_OPTIONS,
  RELATIONSHIP_STATUSES,
  faithMax,
  parseFaiths,
  toggleFaith,
} from "@/constants/profileDetails";

type StepKey =
  | "account" | "names" | "age" | "location" | "interests" | "vibe"
  | "matching" | "goals" | "photo" | "about" | "career" | "availability"
  | "details" | "emails" | "security" | "terms";

const STEP_LABELS: Record<StepKey, string> = {
  account: "Account", names: "Names", age: "Age", location: "Location",
  interests: "Interests", vibe: "Vibe", matching: "Matching", goals: "Goals",
  photo: "Photo", about: "About", career: "Career", availability: "Availability",
  details: "Details", emails: "Emails", security: "Security", terms: "Founder",
};

const CAREERS = [
  "Accountant", "Architect", "Artist", "Banker", "Barista",
  "Business Analyst", "Chef", "Civil Engineer", "Consultant", "Data Scientist",
  "Dentist", "Designer", "Doctor", "Electrician", "Entrepreneur",
  "Event Planner", "Fashion Designer", "Financial Analyst", "Firefighter", "Graphic Designer",
  "Hairdresser", "HR Manager", "Interior Designer", "Investor", "Journalist",
  "Lawyer", "Marketing Manager", "Mechanical Engineer", "Musician", "Nurse",
  "Operations Manager", "Personal Trainer", "Pharmacist", "Photographer", "Physiotherapist",
  "Plumber", "Police Officer", "Product Manager", "Project Manager", "Psychologist",
  "Real Estate Agent", "Recruiter", "Sales Executive", "Social Worker", "Software Engineer",
  "Student", "Teacher", "UX Researcher", "Veterinarian", "Writer",
];
const CAREER_OTHER = "Other";
const CAREER_PREFER_NOT = "Prefer not to say";
const CAREER_OTHER_MAX = 30;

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

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    setupProfile, saveCredentials, isEmailRegistered, isPasswordRegistered, verifyCredentials,
    isAccountNameTakenOnServer,
    acceptTerms, founderCount, founderCap, founderRemaining, founderClosed,
  } = useApp();
  const [agreedTerms, setAgreedTerms] = useState(false);
  const { userEmail } = useAuth();
  const sessionEmail = (userEmail ?? "").trim().toLowerCase();
  const prefilledEmail1Ref = useRef(false);

  const [step, setStep] = useState(1);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [checkingEmails, setCheckingEmails] = useState(false);
  const checkingEmailsRef = useRef(false);
  // Clerk resolves the session user asynchronously — backfill person 1's
  // email once it arrives if the user hasn't typed one.
  useEffect(() => {
    if (sessionEmail) {
      setEmail1((prev) => (prev.trim() ? prev : sessionEmail));
      const pending = peekPendingSignupCredentials();
      if (pending?.email === sessionEmail && pending.firstName) {
        setName1((prev) => (prev.trim() ? prev : pending.firstName));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionEmail]);
  const [category, setCategory] = useState<null | "social" | "business">(null);
  const [businessVerified, setBusinessVerified] = useState(false);
  const [bizName, setBizName] = useState("");
  const [bizIndustry, setBizIndustry] = useState("");
  const [bizDescription, setBizDescription] = useState("");
  const [bizRegNumber, setBizRegNumber] = useState("");
  const [bizEmail, setBizEmail] = useState("");
  const [bizPhone, setBizPhone] = useState("");
  const [bizLinks, setBizLinks] = useState<BusinessLink[]>([]);
  const [bizLogo, setBizLogo] = useState<string | null>(null);
  const [accountType, setAccountType] = useState<AccountType>("couple");
  const [accountName, setAccountName] = useState("");
  const [name1, setName1] = useState(() => peekPendingSignupCredentials()?.firstName ?? "");
  const [name2, setName2] = useState("");
  const [name3, setName3] = useState("");
  const [name4, setName4] = useState("");
  const [name5, setName5] = useState("");
  // Under real auth the signed-in (Clerk) email IS person 1's email — prefill
  // it so the account's login identity is always reserved with the profile.
  const [email1, setEmail1] = useState(sessionEmail);
  const [email2, setEmail2] = useState("");
  const [email3, setEmail3] = useState("");
  const [email4, setEmail4] = useState("");
  const [email5, setEmail5] = useState("");
  const [password1, setPassword1] = useState("");
  const [password2, setPassword2] = useState("");
  const [password3, setPassword3] = useState("");
  const [password4, setPassword4] = useState("");
  const [password5, setPassword5] = useState("");
  const [dob1, setDob1] = useState("");
  const [dob2, setDob2] = useState("");
  const [dob3, setDob3] = useState("");
  const [dob4, setDob4] = useState("");
  const [dob5, setDob5] = useState("");
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [aboutUs, setAboutUs] = useState("");
  const [selectedMatchTypes, setSelectedMatchTypes] = useState<string[]>([]);
  const [selectedAvailability, setSelectedAvailability] = useState<string[]>([]);
  const [location, setLocation] = useState("");
  const [selectedMatchingInterests, setSelectedMatchingInterests] = useState<string[]>([]);
  const [careerSel, setCareerSel] = useState<string[]>(["", "", "", "", ""]);
  const [careerOther, setCareerOther] = useState<string[]>(["", "", "", "", ""]);
  const [relationshipStatus, setRelationshipStatus] = useState("");
  const [togetherSince, setTogetherSince] = useState("");
  const [kids, setKids] = useState("");
  const [faith, setFaith] = useState("");

  // The email used to create the account (sign-up) is the primary holder's
  // login. Pre-fill it as Person 1 so it carries into onboarding, and below we
  // exempt it from the "already registered" checks so it can be reused here.
  useEffect(() => {
    if (prefilledEmail1Ref.current) return;
    if (userEmail) {
      setEmail1((cur) => cur || userEmail);
      prefilledEmail1Ref.current = true;
    }
  }, [userEmail]);

  // Suggest the password created at sign-up for Person/Member 1 — held in
  // memory only (lib/signupCredentials), never persisted in plain text, and
  // only when it belongs to THIS signed-in session's email.
  const signupCreds = peekPendingSignupCredentials();
  useEffect(() => {
    const pending = peekPendingSignupCredentials();
    if (pending && sessionEmail && pending.email === sessionEmail) {
      setPassword1((cur) => cur || pending.password);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionEmail]);

  // Whether Person 1's email/password were carried over from account creation
  // (used to show a hint on the relevant steps).
  const email1FromSignup =
    !!email1.trim() && email1.trim().toLowerCase() === sessionEmail;
  const password1FromSignup =
    !!password1 &&
    !!signupCreds &&
    signupCreds.email === sessionEmail &&
    password1 === signupCreds.password;

  // An email/password only counts as "taken" when it belongs to a DIFFERENT
  // account. The account creator may reuse their own sign-up email + password.
  async function emailTakenByOther(email: string): Promise<boolean> {
    if (sessionEmail && email.trim().toLowerCase() === sessionEmail) return false;
    return isEmailRegistered(email);
  }
  async function passwordTakenByOther(email: string, password: string): Promise<boolean> {
    if (
      sessionEmail &&
      email.trim().toLowerCase() === sessionEmail &&
      (await verifyCredentials(sessionEmail, password))
    ) {
      return false;
    }
    return isPasswordRegistered(password);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const isDuoType = accountType === "couple" || accountType === "friends";
  const isGroupType = accountType === "group";
  const isDuoInviteFlow = category === "social" && isDuoType;
  const isSingleRegistrant = isDuoInviteFlow;
  const showDetails = isDuoType || isGroupType;
  // Onboarding is kept short: only the essentials to create an account and a
  // basic profile. The enrichment steps (vibe, matching interests, goals,
  // careers, availability, personal details) are intentionally NOT in the flow
  // — users fill those in afterwards via Edit Profile, and the ProfileReminder
  // nudges them to. Their Step* components below are retained for reuse.
  const stepKeys: StepKey[] =
    category === "business" || isGroupType
      ? ["account", "names", "age", "location", "photo", "emails", "security", "terms"]
      : ["account", "names", "age", "photo"];
  const totalSteps = stepKeys.length;
  const currentKey: StepKey = stepKeys[step - 1] ?? "account";

  const memberInputs = [
    { name: name1, email: email1, password: password1 },
    { name: name2, email: email2, password: password2 },
    { name: name3, email: email3, password: password3 },
    { name: name4, email: email4, password: password4 },
    { name: name5, email: email5, password: password5 },
  ];
  const passwordSetters = [setPassword1, setPassword2, setPassword3, setPassword4, setPassword5];

  // Reject a reused password and offer strong variations the user can adopt.
  function rejectPasswordReuse(label: string, password: string, setter: (s: string) => void) {
    const variations = suggestPasswordVariations(password);
    const suggestion = variations[0];
    const list = variations.map((v) => `• ${v}`).join("\n");
    Alert.alert(
      "Password Already in Use",
      `${label}'s password is already used by another member or account. Every person needs their own unique password.` +
        (list ? `\n\nTry a variation:\n${list}` : ""),
      suggestion
        ? [
            { text: "Edit", style: "cancel" },
            { text: `Use "${suggestion}"`, onPress: () => setter(suggestion) },
          ]
        : [{ text: "OK" }],
    );
  }

  async function goNext() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const namedMembers = memberInputs.filter((m) => m.name.trim());

    if (currentKey === "names") {
      if (accountType === "group") {
        const orphan = memberInputs.find((m) => !m.name.trim() && (m.email.trim() !== "" || m.password !== ""));
        if (orphan) {
          Alert.alert("Incomplete Member", "Please add a name for every member you've entered details for, or clear that member's email and password.");
          return;
        }
        if (namedMembers.length < 3) {
          Alert.alert("Add Members", "Group accounts need at least 3 members. Please enter at least 3 names.");
          return;
        }
      } else if (!name1.trim()) {
        Alert.alert("Your Name Is Required", "Please enter your name to continue.");
        return;
      } else if ((category === "business" || isGroupType) && !name2.trim()) {
        Alert.alert("Missing Names", "Please enter both representatives' names to continue.");
        return;
      }

      if (isDuoInviteFlow && !accountName.trim()) {
        Alert.alert("Shared Profile Name Required", "Choose a name for your shared profile.");
        return;
      }

      if (accountType !== "business" && accountName.trim()) {
        // Server check first (authoritative across real accounts); local
        // taken-pool as fallback when offline.
        const serverTaken = await isAccountNameTakenOnServer(accountName);
        const taken = serverTaken ?? isAccountNameTaken(accountName);
        if (taken) {
          const nameKind =
            accountType === "group" ? "group name" :
            accountType === "friends" ? "duo name" :
            "couple name";
          const suggestion = suggestAccountName(accountName);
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
      }
    }

    if (currentKey === "emails") {
      if (checkingEmailsRef.current) return;
      setEmailError(null);
      const members = accountType === "group" ? namedMembers : memberInputs.slice(0, 2);
      const seen = new Set<string>();
      for (const [index, member] of members.entries()) {
        const label = member.name.trim() || `Person ${index + 1}`;
        const email = member.email.trim().toLowerCase();
        if (!isValidEmail(email)) {
          setEmailError(`Please enter a valid email address for ${label}.`);
          return;
        }
        if (seen.has(email)) {
          setEmailError("Each member needs their own email address. Please use a different email for each person.");
          return;
        }
        seen.add(email);
      }
      checkingEmailsRef.current = true;
      setCheckingEmails(true);
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        const taken = await Promise.race([
          Promise.all(members.map((member) => emailTakenByOther(member.email))),
          new Promise<never>((_, reject) => {
            timeout = setTimeout(() => reject(new Error("Email check timed out")), 12000);
          }),
        ]);
        const index = taken.findIndex(Boolean);
        if (index !== -1) {
          const member = members[index];
          setEmailError(`That email is already linked to a DuoDate account. Please use a different email for ${member.name.trim() || `Person ${index + 1}`}.`);
          return;
        }
        advanceStep();
      } catch {
        setEmailError("We couldn't check your emails. Please check your connection and tap Continue to try again.");
      } finally {
        clearTimeout(timeout);
        checkingEmailsRef.current = false;
        setCheckingEmails(false);
      }
      return;
    }

    if (currentKey === "security") {
      if (accountType === "group") {
        for (const m of namedMembers) {
          if (!isValidPassword(m.password)) {
            Alert.alert("Weak Password", `${m.name.trim()}'s password must be ${PASSWORD_RULE_TEXT}.`);
            return;
          }
        }
        const seen = new Set<string>();
        for (let i = 0; i < memberInputs.length; i++) {
          const m = memberInputs[i];
          if (!m.name.trim()) continue;
          if (seen.has(m.password) || (await passwordTakenByOther(m.email, m.password))) {
            rejectPasswordReuse(m.name.trim(), m.password, passwordSetters[i]);
            return;
          }
          seen.add(m.password);
        }
      } else {
        if (!isValidPassword(password1)) {
          Alert.alert("Weak Password", `${name1 || "Person 1"}'s password must be ${PASSWORD_RULE_TEXT}.`);
          return;
        }
        if (!isValidPassword(password2)) {
          Alert.alert("Weak Password", `${name2 || "Person 2"}'s password must be ${PASSWORD_RULE_TEXT}.`);
          return;
        }
        if (password1 === password2) {
          rejectPasswordReuse(name2 || "Person 2", password2, setPassword2);
          return;
        }
        if (await passwordTakenByOther(email1, password1)) {
          rejectPasswordReuse(name1 || "Person 1", password1, setPassword1);
          return;
        }
        if (await passwordTakenByOther(email2, password2)) {
          rejectPasswordReuse(name2 || "Person 2", password2, setPassword2);
          return;
        }
      }
    }

    if (currentKey === "age") {
      const isGroup = accountType === "group";
      const dobMembers = [
        { name: name1.trim() || (isGroup ? "Member 1" : "Person 1"), dob: dob1, show: true },
        { name: name2.trim() || (isGroup ? "Member 2" : "Person 2"), dob: dob2, show: category === "business" || isGroup },
        { name: name3.trim(), dob: dob3, show: isGroup && name3.trim() !== "" },
        { name: name4.trim(), dob: dob4, show: isGroup && name4.trim() !== "" },
        { name: name5.trim(), dob: dob5, show: isGroup && name5.trim() !== "" },
      ].filter((m) => m.show);
      for (const m of dobMembers) {
        if (!m.dob.trim()) {
          Alert.alert("Date of Birth Required", `Please enter ${m.name}'s date of birth.`);
          return;
        }
        if (!isAdultDob(m.dob)) {
          Alert.alert("Age Requirement", `DuoDate is strictly 18+. ${m.name} must be 18 or older to join.`);
          return;
        }
      }
    }

    if (currentKey === "photo" && !profilePhoto) {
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

    if (currentKey === "vibe" && selectedVibes.length === 0) {
      Alert.alert("Choose Your Vibe", "Please select at least one vibe (up to 3) that describes you.");
      return;
    }

    if (currentKey === "career") {
      const isGroup = accountType === "group";
      const careerMembers = [
        { name: name1.trim() || (isGroup ? "Member 1" : "Person 1"), show: true, i: 0 },
        { name: name2.trim() || (isGroup ? "Member 2" : "Person 2"), show: true, i: 1 },
        { name: name3.trim(), show: isGroup && name3.trim() !== "", i: 2 },
        { name: name4.trim(), show: isGroup && name4.trim() !== "", i: 3 },
        { name: name5.trim(), show: isGroup && name5.trim() !== "", i: 4 },
      ].filter((m) => m.show);
      for (const m of careerMembers) {
        if (!careerSel[m.i]) {
          Alert.alert("Career Required", `Please choose a career for ${m.name}, or select "Prefer not to say".`);
          return;
        }
        if (careerSel[m.i] === CAREER_OTHER && !careerOther[m.i].trim()) {
          Alert.alert("Add a Career", `Please type ${m.name}'s career, or choose "Prefer not to say".`);
          return;
        }
      }
    }

    if (currentKey === "terms") {
      if (founderClosed) {
        // Programme is full — acceptance still required, but no founder award.
        if (!agreedTerms) {
          Alert.alert("Accept the Terms", "Please accept the Terms to create your account.");
          return;
        }
      } else if (!agreedTerms) {
        Alert.alert(
          "Accept the Terms",
          "Please accept the Terms & Founder Programme rules to continue.",
        );
        return;
      }
    }

    advanceStep();
  }

  function advanceStep() {
    if (step < totalSteps) {
      setStep((s) => s + 1);
    } else {
      handleFinish();
    }
  }

  function goBack() {
    if (checkingEmailsRef.current) return;
    setEmailError(null);
    if (step > 1) setStep((s) => s - 1);
  }

  async function handleFinish() {
    const isGroupAcc = accountType === "group";
    const careerNames = [
      { name: name1.trim(), show: true, i: 0 },
      { name: name2.trim(), show: true, i: 1 },
      { name: name3.trim(), show: isGroupAcc && name3.trim() !== "", i: 2 },
      { name: name4.trim(), show: isGroupAcc && name4.trim() !== "", i: 3 },
      { name: name5.trim(), show: isGroupAcc && name5.trim() !== "", i: 4 },
    ];
    const resolvedCareers = careerNames
      .filter((m) => m.show)
      .map((m) => (careerSel[m.i] === CAREER_OTHER ? careerOther[m.i].trim() : careerSel[m.i]))
      .filter(Boolean);
    // Record Terms acceptance first so the Founder Programme qualification check
    // (which requires accepted terms) can fire as soon as the profile is set.
    acceptTerms();
    await setupProfile({
      name1: name1.trim(),
      name2: isDuoInviteFlow ? "" : name2.trim(),
      email1: email1.trim() || undefined,
      email2: isDuoInviteFlow ? undefined : email2.trim() || undefined,
      dob1: dob1.trim() || undefined,
      dob2: isDuoInviteFlow ? undefined : dob2.trim() || undefined,
      accountName: accountName.trim() || undefined,
      groupMembers: accountType === "group"
        ? memberInputs.slice(2).map((m) => m.name.trim()).filter(Boolean)
        : undefined,
      groupEmails: accountType === "group"
        ? memberInputs
            .slice(2)
            .filter((m) => m.name.trim())
            .map((m) => m.email.trim())
            .filter(Boolean)
        : undefined,
      about: aboutUs.trim() || undefined,
      careers: resolvedCareers.length ? resolvedCareers : undefined,
      relationshipStatus:
        accountType === "couple" ? relationshipStatus || undefined : undefined,
      togetherSince: isDuoType ? togetherSince || undefined : undefined,
      kids: showDetails ? kids || undefined : undefined,
      faith: showDetails ? faith || undefined : undefined,
      profilePhoto: profilePhoto ?? undefined,
      interests: selectedInterests,
      vibe: selectedVibes.join(" · "),
      matchTypes: selectedMatchTypes,
      matchingInterests: selectedMatchingInterests,
      location: location.trim() || undefined,
      accountType,
      availability: selectedAvailability,
      business: accountType === "business" ? {
        name: bizName.trim() || accountName.trim(),
        description: bizDescription.trim(),
        industry: bizIndustry.trim(),
        location: location.trim() || undefined,
        website: bizLinks.find((l) => l.type === "website")?.url || undefined,
        links: bizLinks.length ? bizLinks : undefined,
        registrationNumber: bizRegNumber.trim() || undefined,
        email: bizEmail.trim() || undefined,
        phone: bizPhone.trim() || undefined,
        showEmail: false,
        showPhone: false,
        logo: bizLogo ?? undefined,
        verified: true,
      } : undefined,
    });
    await saveCredentials(
      isDuoInviteFlow
        ? [{ email: email1.trim(), password: password1 }]
        : accountType === "group"
        ? memberInputs
            .filter((m) => m.name.trim())
            .map((m) => ({ email: m.email.trim(), password: m.password }))
        : [
            { email: email1.trim(), password: password1 },
            { email: email2.trim(), password: password2 },
          ]
    );
    clearPendingSignupCredentials();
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


  return (
    <>
    {category === null ? (
      <CategoryGate
        topPad={topPad}
        bottomPad={insets.bottom + 24}
        onSelect={(c) => {
          Haptics.selectionAsync();
          setStep(1);
          setBusinessVerified(false);
          if (c === "social") setAccountType("couple");
          setCategory(c);
        }}
      />
    ) : category === "business" && !businessVerified ? (
      <BusinessVerification
        topPad={topPad}
        onBack={() => setCategory(null)}
        name={bizName} setName={setBizName}
        industry={bizIndustry} setIndustry={setBizIndustry}
        description={bizDescription} setDescription={setBizDescription}
        regNumber={bizRegNumber} setRegNumber={setBizRegNumber}
        email={bizEmail} setEmail={setBizEmail}
        phone={bizPhone} setPhone={setBizPhone}
        links={bizLinks} setLinks={setBizLinks}
        logo={bizLogo} setLogo={setBizLogo}
        onVerified={() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setAccountType("business");
          setAccountName(bizName.trim());
          setBusinessVerified(true);
          setStep(2);
        }}
      />
    ) : (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View style={[styles.container, { paddingTop: topPad }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => {
            if (accountType === "business" && step === 2) { setBusinessVerified(false); return; }
            if (step > 1) { goBack(); return; }
            setCategory(null);
          }}>
            <Feather name="arrow-left" size={20} color="#15101F" />
          </TouchableOpacity>
          {false && (
            <TouchableOpacity style={styles.backButton} onPress={goBack}>
              <Feather name="arrow-left" size={20} color="#15101F" />
            </TouchableOpacity>
          )}
          <View style={styles.progressContainer}>
            {Array.from({ length: totalSteps }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.progressDot,
                  { backgroundColor: i + 1 <= step ? "#4C29B3" : "rgba(76,41,179,0.34)" },
                  i + 1 === step && styles.progressDotActive,
                ]}
              />
            ))}
          </View>
          <View style={styles.stepLabelWrap}>
            <Text style={styles.stepLabel}>{STEP_LABELS[currentKey]}</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {currentKey === "account" && (
            <StepAccountType
              selected={accountType}
              onSelect={(t) => { Haptics.selectionAsync(); setAccountType(t); }}
            />
          )}
          {currentKey === "names" && (
            <StepNames
              colors={colors}
              accountType={accountType}
              accountName={accountName}
              singleRegistrant={isSingleRegistrant}
              name1={name1}
              name2={name2}
              name3={name3}
              name4={name4}
              name5={name5}
              onAccountName={setAccountName}
              onName1={setName1}
              onName2={setName2}
              onName3={setName3}
              onName4={setName4}
              onName5={setName5}
            />
          )}
          {currentKey === "emails" && (
            <StepEmails
              accountType={accountType}
              name1={name1}
              name2={name2}
              name3={name3}
              name4={name4}
              name5={name5}
              email1={email1}
              email2={email2}
              email3={email3}
              email4={email4}
              email5={email5}
              onEmail1={setEmail1}
              onEmail2={setEmail2}
              onEmail3={setEmail3}
              onEmail4={setEmail4}
              onEmail5={setEmail5}
              email1FromSignup={email1FromSignup}
            />
          )}
          {currentKey === "security" && (
            <StepPasswords
              accountType={accountType}
              name1={name1}
              name2={name2}
              name3={name3}
              name4={name4}
              name5={name5}
              password1={password1}
              password2={password2}
              password3={password3}
              password4={password4}
              password5={password5}
              onPassword1={setPassword1}
              onPassword2={setPassword2}
              onPassword3={setPassword3}
              onPassword4={setPassword4}
              onPassword5={setPassword5}
              password1FromSignup={password1FromSignup}
            />
          )}
          {currentKey === "terms" && (
            <StepTerms
              founderCount={founderCount}
              founderCap={founderCap}
              founderRemaining={founderRemaining}
              founderClosed={founderClosed}
              agreed={agreedTerms}
              onToggle={() => {
                Haptics.selectionAsync();
                setAgreedTerms((v) => !v);
              }}
            />
          )}
          {currentKey === "age" && (
            <StepAgeVerification
              accountType={accountType}
              singleRegistrant={isSingleRegistrant}
              name1={name1}
              name2={name2}
              name3={name3}
              name4={name4}
              name5={name5}
              dob1={dob1}
              dob2={dob2}
              dob3={dob3}
              dob4={dob4}
              dob5={dob5}
              onDob1={setDob1}
              onDob2={setDob2}
              onDob3={setDob3}
              onDob4={setDob4}
              onDob5={setDob5}
            />
          )}
          {currentKey === "location" && (
            <StepLocation
              location={location}
              onLocation={setLocation}
            />
          )}
          {currentKey === "photo" && (
            <StepProfilePhoto
              accountType={accountType}
              photo={profilePhoto}
              onPhoto={setProfilePhoto}
            />
          )}
          {currentKey === "interests" && (
            <StepInterests
              colors={colors}
              accountType={accountType}
              selected={selectedInterests}
              onToggle={toggleInterest}
            />
          )}
          {currentKey === "matching" && (
            <StepMatchingInterests
              accountType={accountType}
              selected={selectedMatchingInterests}
              onToggle={toggleMatchingInterest}
            />
          )}
          {currentKey === "vibe" && (
            <StepVibe
              colors={colors}
              accountType={accountType}
              selected={selectedVibes}
              onToggle={toggleVibe}
            />
          )}
          {currentKey === "goals" && (
            <StepGoals
              colors={colors}
              accountType={accountType}
              selected={selectedMatchTypes}
              onToggle={toggleMatchType}
            />
          )}
          {currentKey === "availability" && (
            <StepAvailability
              selected={selectedAvailability}
              onToggle={toggleAvailability}
            />
          )}
          {currentKey === "about" && (
            <StepAbout
              colors={colors}
              accountType={accountType}
              value={aboutUs}
              onChange={setAboutUs}
            />
          )}
          {currentKey === "career" && (
            <StepCareer
              accountType={accountType}
              name1={name1}
              name2={name2}
              name3={name3}
              name4={name4}
              name5={name5}
              careerSel={careerSel}
              careerOther={careerOther}
              onSelect={(i, v) => {
                Haptics.selectionAsync();
                setCareerSel((cur) => cur.map((c, idx) => (idx === i ? v : c)));
              }}
              onOther={(i, v) =>
                setCareerOther((cur) => cur.map((c, idx) => (idx === i ? v : c)))
              }
            />
          )}
          {currentKey === "details" && (
            <StepDetails
              accountType={accountType}
              relationshipStatus={relationshipStatus}
              togetherSince={togetherSince}
              kids={kids}
              faith={faith}
              onRelationship={(v) => {
                Haptics.selectionAsync();
                const next = v === relationshipStatus ? "" : v;
                setRelationshipStatus(next);
                if (next !== "Partners" && next !== "Married") setTogetherSince("");
              }}
              onTogether={setTogetherSince}
              onKids={(v) => {
                Haptics.selectionAsync();
                setKids((cur) => (cur === v ? "" : v));
              }}
              onFaith={(v) => {
                Haptics.selectionAsync();
                setFaith((cur) => toggleFaith(cur, v, faithMax(accountType)));
              }}
            />
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
          {currentKey === "emails" && emailError && (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: activeColors().destructive, marginBottom: 12 }}>
              {emailError}
            </Text>
          )}
          <TouchableOpacity style={[styles.nextButton, checkingEmails && { opacity: 0.65 }]} onPress={goNext} disabled={checkingEmails} activeOpacity={0.85}>
            <Text style={styles.nextText}>
              {checkingEmails ? "Checking emails…" : step === totalSteps ? "Let's Go" : "Continue"}
            </Text>
            <Feather name={step === totalSteps ? "check" : "arrow-right"} size={18} color="#FFFFFF" />
          </TouchableOpacity>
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
  const { founderRemaining, founderClosed } = useApp();
  const OPTIONS = [
    {
      type: "social" as const,
      icon: "users" as const,
      title: "Social Account",
      desc: "For couples, duos and groups looking to meet other people for double dates, social events, experiences and networking.",
      accent: "#4C29B3",
    },
    {
      type: "business" as const,
      icon: "briefcase" as const,
      title: "Business Account",
      desc: "Are you entrepreneurs? Create a verified business account.",
      accent: "#B3622E",
    },
  ];
  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.gateBadge}>
          <Feather name="heart" size={20} color="#4C29B3" />
        </View>
        <Text style={styles.gateTitle}>Welcome to DuoDate</Text>
        <Text style={styles.gateTagline}>The Social Network For Duos</Text>
        <Text style={styles.gateSubtitle}>How are you joining?</Text>
        {!founderClosed && (
          <LinearGradient
            colors={["#4C29B3", "#2E1873"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gateFounder}
          >
            <View style={styles.gateFounderIcon}>
              <Feather name="star" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.gateFounderText}>
              <Text style={styles.gateFounderTitle}>Founder offer</Text>
              <Text style={styles.gateFounderBody}>
                The first 500 members get 12 months of Premium free.
              </Text>
            </View>
          </LinearGradient>
        )}
        <View style={styles.gateGrid}>
          {OPTIONS.map(({ type, icon, title, desc, accent }) => (
            <TouchableOpacity
              key={type}
              style={styles.gateCard}
              onPress={() => onSelect(type)}
              activeOpacity={0.85}
            >
              <View style={[styles.gateIconWrap, { backgroundColor: accent + "1A", borderColor: activeColors().border}]}>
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

function BusinessVerification({
  topPad, onBack, onVerified,
  name, setName, industry, setIndustry, description, setDescription,
  regNumber, setRegNumber, email, setEmail, phone, setPhone,
  links, setLinks, logo, setLogo,
}: {
  topPad: number;
  onBack: () => void;
  onVerified: () => void;
  name: string; setName: (v: string) => void;
  industry: string; setIndustry: (v: string) => void;
  description: string; setDescription: (v: string) => void;
  regNumber: string; setRegNumber: (v: string) => void;
  email: string; setEmail: (v: string) => void;
  phone: string; setPhone: (v: string) => void;
  links: BusinessLink[]; setLinks: (v: BusinessLink[]) => void;
  logo: string | null; setLogo: (v: string | null) => void;
}) {
  const insets = useSafeAreaInsets();

  const [linkType, setLinkType] = useState<BusinessLinkType>("website");
  const [linkUrl, setLinkUrl] = useState("");
  const addLink = () => {
    const url = linkUrl.trim();
    if (!url) return;
    setLinks([...links, { type: linkType, url }]);
    setLinkUrl("");
    Haptics.selectionAsync();
  };
  const removeLink = (index: number) => {
    setLinks(links.filter((_, i) => i !== index));
    Haptics.selectionAsync();
  };

  const BIZ_STEPS = ["Details", "Verification"];
  const BIZ_TOTAL = BIZ_STEPS.length;

  const [bizStep, setBizStep] = useState(1);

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
      setLogo(persistMedia(result.assets[0].uri));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  function bizNext() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (bizStep === 1) {
      if (!name.trim()) { Alert.alert("Business Name Required", "Please enter your business name."); return; }
      if (!industry.trim()) { Alert.alert("Industry Required", "Please tell us your industry or category."); return; }
      if (description.trim().length < 10) { Alert.alert("Add a Description", "Please add a short description (at least 10 characters)."); return; }
    }
    if (bizStep === 2) {
      if (!isValidBusinessRegistration(regNumber)) {
        Alert.alert("Registration number required", "Enter the 8-character company registration number for your business.");
        return;
      }
      if (!isValidBusinessEmail(email)) {
        Alert.alert("Business email required", "Enter a valid email address for your business.");
        return;
      }
      if (!isValidBusinessPhone(phone)) {
        Alert.alert("Business phone required", "Enter a valid business phone number.");
        return;
      }
    }
    if (bizStep < BIZ_TOTAL) setBizStep((s) => s + 1);
    else onVerified();
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View style={[styles.container, { paddingTop: topPad }]}>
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
                  { backgroundColor: i + 1 <= bizStep ? "#4C29B3" : "rgba(76,41,179,0.34)" },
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
                <TextInput style={step.input} placeholder="e.g. The Clapham Grand" placeholderTextColor={activeColors().mutedForeground} value={name} onChangeText={setName} autoCapitalize="words" />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Industry / Category</Text>
                <TextInput style={step.input} placeholder="e.g. Bar & Live Music Venue" placeholderTextColor={activeColors().mutedForeground} value={industry} onChangeText={setIndustry} autoCapitalize="words" />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Description</Text>
                <TextInput style={[step.input, styles.bizTextArea]} placeholder="What does your business offer the DuoDate community?" placeholderTextColor={activeColors().mutedForeground} value={description} onChangeText={setDescription} multiline />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Business Logo (optional)</Text>
                <View style={styles.bizLogoArea}>
                  <TouchableOpacity style={styles.bizLogoPicker} onPress={pickLogo} activeOpacity={0.85}>
                    {logo ? (
                      <>
                        <Image source={{ uri: logo }} style={styles.bizLogoPreview} />
                        <View style={styles.bizLogoEditBadge}>
                          <Feather name="edit-2" size={14} color="#fff" />
                        </View>
                      </>
                    ) : (
                      <View style={styles.bizLogoPlaceholder}>
                        <Feather name="image" size={32} color="rgba(0,0,0,0.4)" />
                        <Text style={styles.bizLogoPickerText}>Add your logo</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {bizStep === 2 && (
            <View style={step.container}>
              <Text style={step.title}>Verification</Text>
              <Text style={step.subtitle}>Add the identity and contact details that verify your business. These details are locked after verification.</Text>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Company / Registration Number</Text>
                <TextInput
                  style={step.input}
                  placeholder="e.g. 12345678 or SC123456"
                  placeholderTextColor={activeColors().mutedForeground}
                  value={regNumber}
                  onChangeText={(t) => setRegNumber(normalizeBusinessRegistration(t))}
                  autoCapitalize="characters"
                  maxLength={8}
                />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Business Email</Text>
                <TextInput
                  style={step.input}
                  placeholder="hello@yourbusiness.com"
                  placeholderTextColor={activeColors().mutedForeground}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Business Phone</Text>
                <TextInput
                  style={step.input}
                  placeholder="+44 20 1234 5678"
                  placeholderTextColor={activeColors().mutedForeground}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>
              <View style={step.inputGroup}>
                <Text style={step.inputLabel}>Website / business links (optional)</Text>
                <Text style={styles.bizLinksHint}>Add your website, Instagram, LinkedIn, Amazon, Etsy and more so couples can find you.</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bizLinkChips}>
                  {LINK_PLATFORMS.map((p) => {
                    const active = linkType === p.type;
                    return (
                      <TouchableOpacity
                        key={p.type}
                        style={[styles.bizLinkChip, active && styles.bizLinkChipActive]}
                        onPress={() => { setLinkType(p.type); Haptics.selectionAsync(); }}
                        activeOpacity={0.85}
                      >
                        <Feather name={p.icon as any} size={13} color={active ? "#FFFFFF" : "#4C29B3"} />
                        <Text style={[styles.bizLinkChipText, active && styles.bizLinkChipTextActive]}>{p.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <View style={styles.bizLinkInputRow}>
                  <TextInput
                    style={[step.input, styles.bizLinkInput]}
                    placeholder={linkMeta(linkType).placeholder}
                    placeholderTextColor={activeColors().mutedForeground}
                    value={linkUrl}
                    onChangeText={setLinkUrl}
                    autoCapitalize="none"
                    keyboardType="url"
                    onSubmitEditing={addLink}
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    style={[styles.bizLinkAddBtn, !linkUrl.trim() && styles.bizLinkAddBtnDisabled]}
                    onPress={addLink}
                    disabled={!linkUrl.trim()}
                    activeOpacity={0.85}
                  >
                    <Feather name="plus" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
                {links.length > 0 && (
                  <View style={styles.bizLinkList}>
                    {links.map((l, i) => {
                      const meta = linkMeta(l.type);
                      return (
                        <View key={`${l.type}-${i}`} style={styles.bizLinkRow}>
                          <Feather name={meta.icon as any} size={15} color="#4C29B3" />
                          <View style={styles.bizLinkRowText}>
                            <Text style={styles.bizLinkRowLabel}>{meta.label}</Text>
                            <Text style={styles.bizLinkRowUrl} numberOfLines={1}>{l.url.replace(/^https?:\/\//, "")}</Text>
                          </View>
                          <TouchableOpacity onPress={() => removeLink(i)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <Feather name="x" size={18} color="rgba(0,0,0,0.4)" />
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
              <View style={styles.bizVerifyNote}>
                <Feather name="shield" size={14} color="#B3622E" />
                <Text style={styles.bizVerifyNoteText}>Your registration number always stays private. Business email and phone start hidden; you can choose to show either one in Edit Profile.</Text>
              </View>
            </View>
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
          <TouchableOpacity style={[styles.nextButton, styles.bizNextButton]} onPress={bizNext} activeOpacity={0.85}>
            <Text style={styles.nextText}>{bizStep === BIZ_TOTAL ? "Verify & Continue" : "Continue"}</Text>
            <Feather name={bizStep === BIZ_TOTAL ? "check" : "arrow-right"} size={18} color="#FFFFFF" />
          </TouchableOpacity>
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
      <Text style={step.tagline}>The Social Network For Duos</Text>
      <Text style={step.subtitle}>How are you joining?</Text>
      <View style={step.accountTypeGrid}>
        {([
          {
            type: "couple" as AccountType,
            icon: "heart",
            title: "Couple Account",
            desc: "Two partners joining together to meet other couples for double dates, social events and networking.",
            badge: null,
            locked: false,
          },
          {
            type: "friends" as AccountType,
            icon: "users",
            title: "Duo Account",
            desc: "Two friends, siblings, travel companions joining to build social connections together.",
            badge: null,
            locked: false,
          },
          {
            type: "group" as AccountType,
            icon: "layers",
            title: "Group Account",
            desc: "Up to 5 people. Perfect for friendship groups, entrepreneur networks, activity groups and more.",
            badge: "Coming Soon",
            locked: true,
          },
        ] as const).map(({ type, icon, title, desc, badge, locked }) => (
          <TouchableOpacity
            key={type}
            style={[
              step.accountCard,
              selected === type && step.accountCardActive,
              locked && step.accountCardLocked,
            ]}
            onPress={() => { if (!locked) onSelect(type); }}
            activeOpacity={locked ? 1 : 0.8}
            disabled={locked}
          >
            <View style={step.accountCardTop}>
              <Feather
                name={icon as any}
                size={22}
                color={locked ? "rgba(0,0,0,0.38)" : "#15101F"}
              />
              {badge && (
                <View style={[step.feeBadge, locked && step.comingSoonBadge]}>
                  <Text style={[step.feeBadgeText, locked && step.comingSoonBadgeText]}>
                    {badge}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[
                step.accountTitle,
                selected === type && step.accountTitleActive,
                locked && step.accountTextLocked,
              ]}
            >
              {title}
            </Text>
            <Text
              style={[
                step.accountDesc,
                selected === type && step.accountDescActive,
                locked && step.accountTextLocked,
              ]}
            >
              {desc}
            </Text>
            {locked ? (
              <View style={step.accountCheck}>
                <Feather name="lock" size={13} color="rgba(0,0,0,0.4)" />
              </View>
            ) : selected === type ? (
              <View style={step.accountCheck}>
                <Feather name="check" size={14} color="#4C29B3" />
              </View>
            ) : null}
          </TouchableOpacity>
        ))}

      </View>
    </View>
  );
}

function StepNames({ colors, accountType, accountName, singleRegistrant, name1, name2, name3, name4, name5, onAccountName, onName1, onName2, onName3, onName4, onName5 }: {
  colors: ReturnType<typeof useColors>;
  accountType: AccountType;
  accountName: string;
  singleRegistrant: boolean;
  name1: string;
  name2: string;
  name3: string;
  name4: string;
  name5: string;
  onAccountName: (v: string) => void;
  onName1: (v: string) => void;
  onName2: (v: string) => void;
  onName3: (v: string) => void;
  onName4: (v: string) => void;
  onName5: (v: string) => void;
}) {
  const isGroup = accountType === "group";
  const isSingleDuo = singleRegistrant && accountType !== "business" && !isGroup;
  const label1 = accountType === "friends" ? "Friend 1" : isGroup ? "Member 1" : accountType === "business" ? "Representative 1" : "Partner 1";
  const label2 = accountType === "friends" ? "Friend 2" : isGroup ? "Member 2" : accountType === "business" ? "Representative 2" : "Partner 2";
  const title = isGroup ? "Your Group" : accountType === "business" ? "Your Representatives" : isSingleDuo ? "Your Shared Profile" : "Your Names";
  const subtitle = isGroup
    ? "Give your group a name and add your members. At least 3 members are required (up to 5)."
    : isSingleDuo
    ? "Choose a name for your profile. You can invite the second person later from Edit Profile."
    : accountType === "friends"
    ? "Enter both your names — this is how you'll appear to others."
    : accountType === "business"
    ? "Enter the two people who'll represent your business on DuoDate."
    : "Enter both partner names — this is how you'll appear to other couples.";

  const accountNameLabel =
    isGroup ? "Group Name (optional)" :
    accountType === "friends" ? (isSingleDuo ? "Duo Profile Name" : "Duo Name (optional)") :
    accountType === "business" ? "Business Name" :
    (isSingleDuo ? "Couple Profile Name" : "Couple Name (optional)");
  const accountNamePlaceholder =
    isGroup ? "e.g. The Powerpuff Girls, Wu Tang Clan, The Avengers, Friends" :
    accountType === "friends" ? "e.g. OutKast, Wham, Mary Mary, Gilmore Girls" :
    accountType === "business" ? "e.g. The Clapham Grand" :
    "e.g. Mr & Mrs Smith, The Jetsons, Kimye";

  return (
    <View style={step.container}>
      <Text style={step.title}>{title}</Text>
      <Text style={step.subtitle}>{subtitle}</Text>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>{accountNameLabel}</Text>
        <TextInput
          style={[step.input, { fontSize: isGroup ? 9.5 : 11.5 }]}
          placeholder={accountNamePlaceholder}
          placeholderTextColor={activeColors().mutedForeground}
          value={accountName}
          onChangeText={onAccountName}
          autoCapitalize="words"
          returnKeyType="next"
        />
      </View>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>{isSingleDuo ? "Your name" : label1}</Text>
        <TextInput
          style={[step.input, { fontSize: 11.5 }]}
          placeholder={isSingleDuo ? "Name" : "First name"}
          placeholderTextColor={activeColors().mutedForeground}
          value={name1}
          onChangeText={onName1}
          autoCapitalize="words"
          returnKeyType="next"
        />
      </View>

      {!isSingleDuo && (
        <View style={step.inputGroup}>
          <Text style={step.inputLabel}>{label2}</Text>
          <TextInput
            style={[step.input, { fontSize: 11.5 }]}
            placeholder="First name"
            placeholderTextColor={activeColors().mutedForeground}
            value={name2}
            onChangeText={onName2}
            autoCapitalize="words"
            returnKeyType={isGroup ? "next" : "done"}
          />
        </View>
      )}

      {isGroup && (
        <>
          <View style={step.inputGroup}>
            <Text style={step.inputLabel}>Member 3</Text>
            <TextInput
              style={[step.input, { fontSize: 11.5 }]}
              placeholder="First name"
              placeholderTextColor={activeColors().mutedForeground}
              value={name3}
              onChangeText={onName3}
              autoCapitalize="words"
              returnKeyType="next"
            />
          </View>

          <View style={step.inputGroup}>
            <Text style={step.inputLabel}>Member 4 (optional)</Text>
            <TextInput
              style={[step.input, { fontSize: 11.5 }]}
              placeholder="First name"
              placeholderTextColor={activeColors().mutedForeground}
              value={name4}
              onChangeText={onName4}
              autoCapitalize="words"
              returnKeyType="next"
            />
          </View>

          <View style={step.inputGroup}>
            <Text style={step.inputLabel}>Member 5 (optional)</Text>
            <TextInput
              style={[step.input, { fontSize: 11.5 }]}
              placeholder="First name"
              placeholderTextColor={activeColors().mutedForeground}
              value={name5}
              onChangeText={onName5}
              autoCapitalize="words"
              returnKeyType="done"
            />
          </View>

          <View style={step.groupMemberNote}>
            <Feather name="users" size={13} color="rgba(0,0,0,0.56)" />
            <Text style={step.groupMemberNoteText}>Add 3 to 5 members. Each member needs their own email and password.</Text>
          </View>
        </>
      )}
    </View>
  );
}

function EmailField({ label, value, onChange, returnKeyType }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  returnKeyType: "next" | "done";
}) {
  return (
    <View style={step.inputGroup}>
      <Text style={step.inputLabel}>{label}'s Email</Text>
      <TextInput
        style={step.input}
        placeholder="email@example.com"
        placeholderTextColor={activeColors().mutedForeground}
        value={value}
        onChangeText={onChange}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType={returnKeyType}
      />
      {value.length > 0 && (
        <View style={step.emailValid}>
          <Feather
            name={isValidEmail(value) ? "check-circle" : "alert-circle"}
            size={13}
            color={isValidEmail(value) ? "#248B3E" : "#B3622E"}
          />
          <Text style={[step.emailValidText, { color: activeColors().text }]}>
            {isValidEmail(value) ? "Valid email" : "Enter a valid email"}
          </Text>
        </View>
      )}
    </View>
  );
}

function StepEmails({ accountType, name1, name2, name3, name4, name5, email1, email2, email3, email4, email5, onEmail1, onEmail2, onEmail3, onEmail4, onEmail5, email1FromSignup }: {
  accountType: AccountType;
  email1FromSignup?: boolean;
  name1: string;
  name2: string;
  name3: string;
  name4: string;
  name5: string;
  email1: string;
  email2: string;
  email3: string;
  email4: string;
  email5: string;
  onEmail1: (v: string) => void;
  onEmail2: (v: string) => void;
  onEmail3: (v: string) => void;
  onEmail4: (v: string) => void;
  onEmail5: (v: string) => void;
}) {
  const isGroup = accountType === "group";
  const label1 = name1.trim() || (isGroup ? "Member 1" : "Person 1");
  const label2 = name2.trim() || (isGroup ? "Member 2" : "Person 2");

  return (
    <View style={step.container}>
      <Text style={step.title}>Email Addresses</Text>
      <Text style={step.subtitle}>
        Each member needs their own email for account recovery, security, and personalised notifications.
      </Text>

      <View style={step.emailInfoCard}>
        <Feather name="shield" size={16} color="rgba(0,0,0,0.56)" />
        <Text style={step.emailInfoText}>
          Emails are stored securely and never shared with other users. Required for account recovery and future individual login access.
        </Text>
      </View>

      {email1FromSignup && (
        <View style={step.emailInfoCard}>
          <Feather name="check-circle" size={16} color="rgba(0,0,0,0.56)" />
          <Text style={step.emailInfoText}>
            {label1}'s email is pre-filled with the one used to create this account, so it stays connected to your login.
          </Text>
        </View>
      )}

      <EmailField label={label1} value={email1} onChange={onEmail1} returnKeyType="next" />
      <EmailField label={label2} value={email2} onChange={onEmail2} returnKeyType={isGroup ? "next" : "done"} />

      {isGroup && (
        <>
          {name3.trim() !== "" && (
            <EmailField label={name3.trim()} value={email3} onChange={onEmail3} returnKeyType="next" />
          )}
          {name4.trim() !== "" && (
            <EmailField label={name4.trim()} value={email4} onChange={onEmail4} returnKeyType="next" />
          )}
          {name5.trim() !== "" && (
            <EmailField label={name5.trim()} value={email5} onChange={onEmail5} returnKeyType="done" />
          )}
        </>
      )}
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
          placeholderTextColor={activeColors().mutedForeground}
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
          <Feather name={show ? "eye-off" : "eye"} size={18} color="rgba(0,0,0,0.55)" />
        </TouchableOpacity>
      </View>
      {value.length > 0 && (
        <View style={step.emailValid}>
          <Feather
            name={ok ? "check-circle" : "alert-circle"}
            size={13}
            color={ok ? "#248B3E" : "#B3622E"}
          />
          <Text style={[step.emailValidText, { color: activeColors().text }]}>
            {ok ? "Strong password" : issue}
          </Text>
        </View>
      )}
    </View>
  );
}

function StepPasswords({ accountType, name1, name2, name3, name4, name5, password1, password2, password3, password4, password5, onPassword1, onPassword2, onPassword3, onPassword4, onPassword5, password1FromSignup }: {
  accountType: AccountType;
  password1FromSignup?: boolean;
  name1: string;
  name2: string;
  name3: string;
  name4: string;
  name5: string;
  password1: string;
  password2: string;
  password3: string;
  password4: string;
  password5: string;
  onPassword1: (v: string) => void;
  onPassword2: (v: string) => void;
  onPassword3: (v: string) => void;
  onPassword4: (v: string) => void;
  onPassword5: (v: string) => void;
}) {
  const isGroup = accountType === "group";
  const label1 = name1.trim() || (isGroup ? "Member 1" : "Person 1");
  const label2 = name2.trim() || (isGroup ? "Member 2" : "Person 2");

  return (
    <View style={step.container}>
      <Text style={step.title}>Create Passwords</Text>
      <Text style={step.subtitle}>
        Each member sets their own private password. You'll use it with your email to sign in to your individual account.
      </Text>

      <View style={step.emailInfoCard}>
        <Feather name="shield" size={16} color="rgba(0,0,0,0.56)" />
        <Text style={step.emailInfoText}>
          Passwords are salted, hashed, and stored only on this device — never in plain text and never shared. Use {PASSWORD_RULE_TEXT}.
        </Text>
      </View>

      <View style={step.emailInfoCard}>
        <Feather name="lock" size={16} color="rgba(0,0,0,0.56)" />
        <Text style={step.emailInfoText}>
          Each member can change their own password later in Settings on their profile, for individual privacy.
        </Text>
      </View>

      {password1FromSignup && (
        <View style={step.emailInfoCard}>
          <Feather name="check-circle" size={16} color="rgba(0,0,0,0.56)" />
          <Text style={step.emailInfoText}>
            {label1}'s password is pre-filled with the one created at sign-up — keep it or type a new one.
          </Text>
        </View>
      )}

      <PasswordField label={label1} value={password1} onChange={onPassword1} returnKeyType={isGroup ? "next" : "done"} />
      <PasswordField label={label2} value={password2} onChange={onPassword2} returnKeyType={isGroup ? "next" : "done"} />

      {isGroup && (
        <>
          {name3.trim() !== "" && (
            <PasswordField label={name3.trim()} value={password3} onChange={onPassword3} returnKeyType="next" />
          )}
          {name4.trim() !== "" && (
            <PasswordField label={name4.trim()} value={password4} onChange={onPassword4} returnKeyType="next" />
          )}
          {name5.trim() !== "" && (
            <PasswordField label={name5.trim()} value={password5} onChange={onPassword5} returnKeyType="done" />
          )}
        </>
      )}
    </View>
  );
}

function StepAgeVerification({ accountType, singleRegistrant, name1, name2, name3, name4, name5, dob1, dob2, dob3, dob4, dob5, onDob1, onDob2, onDob3, onDob4, onDob5 }: {
  accountType: AccountType;
  singleRegistrant: boolean;
  name1: string;
  name2: string;
  name3: string;
  name4: string;
  name5: string;
  dob1: string;
  dob2: string;
  dob3: string;
  dob4: string;
  dob5: string;
  onDob1: (v: string) => void;
  onDob2: (v: string) => void;
  onDob3: (v: string) => void;
  onDob4: (v: string) => void;
  onDob5: (v: string) => void;
}) {
  const confirmedOlderDobs = useRef(new Set<string>());
  const isGroup = accountType === "group";
  const members = [
    { name: name1.trim() || (isGroup ? "Member 1" : "Person 1"), dob: dob1, onDob: onDob1, show: true },
    { name: name2.trim() || (isGroup ? "Member 2" : "Person 2"), dob: dob2, onDob: onDob2, show: !singleRegistrant },
    { name: name3.trim(), dob: dob3, onDob: onDob3, show: isGroup && name3.trim() !== "" },
    { name: name4.trim(), dob: dob4, onDob: onDob4, show: isGroup && name4.trim() !== "" },
    { name: name5.trim(), dob: dob5, onDob: onDob5, show: isGroup && name5.trim() !== "" },
  ].filter((m) => m.show);
  const allVerified = members.every((m) => m.dob.length >= 8 && isAdultDob(m.dob));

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
        DuoDate is strictly for adults 18 and over. Please enter {singleRegistrant ? "your date of birth" : isGroup ? "every member's date of birth" : "both people's dates of birth"} to confirm eligibility.
      </Text>

      <View style={step.ageNotice}>
        <Feather name="lock" size={14} color="rgba(255,255,255,0.6)" />
        <Text style={step.ageNoticeText}>
          Future-ready for Stripe Identity, Persona, and Veriff verification. Your data is encrypted and secure.
        </Text>
      </View>

      {members.map((m, i) => {
        const adult = m.dob.length >= 8 && isAdultDob(m.dob);
        const handleDobChange = (input: string) => {
          const formatted = formatDob(input);
          m.onDob(formatted);
          const confirmationKey = `${i}:${formatted}`;
          if (
            formatted.length === 10 &&
            ageFromDob(formatted) > 70 &&
            !confirmedOlderDobs.current.has(confirmationKey)
          ) {
            Alert.alert(
              "Check date of birth",
              `${m.name}'s age is over 70. Are you sure the date of birth is correct?`,
              [
                {
                  text: "Edit date",
                  style: "cancel",
                  onPress: () => m.onDob(""),
                },
                {
                  text: "Yes, continue",
                  onPress: () => confirmedOlderDobs.current.add(confirmationKey),
                },
              ],
              { cancelable: false },
            );
          }
        };
        return (
          <View key={i} style={step.inputGroup}>
            <Text style={step.inputLabel}>{m.name}'s Date of Birth</Text>
            <TextInput
              style={step.input}
              placeholder="DD/MM/YYYY"
              placeholderTextColor={activeColors().mutedForeground}
              value={m.dob}
              onChangeText={handleDobChange}
              keyboardType="number-pad"
              returnKeyType={i === members.length - 1 ? "done" : "next"}
              maxLength={10}
            />
            {m.dob.length >= 8 && (
              <View style={step.emailValid}>
                <Feather
                  name={adult ? "check-circle" : "alert-circle"}
                  size={13}
                  color={adult ? "#248B3E" : "#B32922"}
                />
                <Text style={[step.emailValidText, { color: activeColors().text }]}>
                  {adult ? "18+ Verified ✓" : "Must be 18 or older"}
                </Text>
              </View>
            )}
          </View>
        );
      })}

      {allVerified && (
        <View style={step.bothVerifiedCard}>
          <Text style={step.bothVerifiedEmoji}>✓</Text>
          <Text style={step.bothVerifiedText}>{isGroup ? "All members are 18+ verified" : "Both members are 18+ verified"}</Text>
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
          placeholderTextColor={activeColors().mutedForeground}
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
      onPhoto(persistMedia(result.assets[0].uri));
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
      onPhoto(persistMedia(result.assets[0].uri));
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
                style={[StyleSheet.absoluteFill, { backgroundColor: activeColors().card }]}
              />
              <Feather name="camera" size={38} color="rgba(0,0,0,0.4)" />
              <Text style={step.photoPlaceholderText}>
                {isGroup ? "Add group photo" : "Add your photo"}
              </Text>
              <Text style={step.photoPlaceholderSub}>Tap to choose from library</Text>
            </View>
          )}
        </TouchableOpacity>

        {photo && (
          <View style={step.photoSuccessRow}>
            <Feather name="check-circle" size={16} color="#248B3E" />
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
      <ExpandableInterestGrid selected={selected} onToggle={onToggle} />
    </View>
  );
}

/** Interests chip grid showing the popular set first, with a Show more toggle. */
function ExpandableInterestGrid({ selected, onToggle }: {
  selected: string[];
  onToggle: (i: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll
    ? ALL_INTERESTS
    : [
        ...ALL_INTERESTS.slice(0, INTERESTS_PREVIEW_COUNT),
        ...selected.filter((i) => !ALL_INTERESTS.slice(0, INTERESTS_PREVIEW_COUNT).includes(i)),
      ];
  return (
    <>
      <View style={step.grid}>
        {visible.map((interest) => {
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
      <TouchableOpacity onPress={() => setShowAll((v) => !v)} activeOpacity={0.7} style={{ alignSelf: "center", marginTop: 12, flexDirection: "row", alignItems: "center", gap: 5 }}>
        <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: "#4C29B3" }}>
          {showAll ? "Show less" : `Show more (${ALL_INTERESTS.length - INTERESTS_PREVIEW_COUNT})`}
        </Text>
        <Feather name={showAll ? "chevron-up" : "chevron-down"} size={15} color="#4C29B3" />
      </TouchableOpacity>
    </>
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
      <ExpandableInterestGrid selected={selected} onToggle={onToggle} />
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
                color={active ? "#4C29B3" : "rgba(0,0,0,0.45)"}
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
  { id: "double-date",  label: "Double Dates",        icon: "heart",     desc: "Dinner, drinks, and experiences for two" },
  { id: "friendship",   label: "Long-Term Friends",   icon: "smile",     desc: "Building your social circle" },
  { id: "networking",   label: "Networking",          icon: "briefcase", desc: "Professional connections and business" },
  { id: "social",       label: "Social Meetups",     icon: "users",     desc: "Group socials and community events" },
];

function StepAbout({ colors, accountType, value, onChange }: {
  colors: ReturnType<typeof useColors>;
  accountType: AccountType;
  value: string;
  onChange: (v: string) => void;
}) {
  const noun =
    accountType === "business" ? "your business"
    : accountType === "group" ? "your group"
    : accountType === "friends" ? "your duo"
    : "the two of you";
  return (
    <View style={step.container}>
      <Text style={step.title}>About Us</Text>
      <Text style={step.subtitle}>
        Share a little about {noun}. This appears on your profile so others get a feel for who you are.
      </Text>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>About us</Text>
        <TextInput
          style={[step.input, step.aboutInput]}
          placeholder="What should people know about you? Your story, what you love doing together, what you're looking for…"
          placeholderTextColor={activeColors().mutedForeground}
          value={value}
          onChangeText={onChange}
          multiline
          maxLength={200}
          textAlignVertical="top"
          returnKeyType="default"
        />
        <Text style={step.aboutCounter}>{value.length}/200</Text>
      </View>
    </View>
  );
}

function StepCareer({ accountType, name1, name2, name3, name4, name5, careerSel, careerOther, onSelect, onOther }: {
  accountType: AccountType;
  name1: string;
  name2: string;
  name3: string;
  name4: string;
  name5: string;
  careerSel: string[];
  careerOther: string[];
  onSelect: (i: number, v: string) => void;
  onOther: (i: number, v: string) => void;
}) {
  const isGroup = accountType === "group";
  const members = [
    { name: name1.trim() || (isGroup ? "Member 1" : "Person 1"), i: 0, show: true },
    { name: name2.trim() || (isGroup ? "Member 2" : "Person 2"), i: 1, show: true },
    { name: name3.trim(), i: 2, show: isGroup && name3.trim() !== "" },
    { name: name4.trim(), i: 3, show: isGroup && name4.trim() !== "" },
    { name: name5.trim(), i: 4, show: isGroup && name5.trim() !== "" },
  ].filter((m) => m.show);

  return (
    <View style={step.container}>
      <Text style={step.title}>Career</Text>
      <Text style={step.subtitle}>
        Let others know what {members.length > 1 ? "each of you does" : "you do"}. Pick the closest match, add your own, or keep it private.
      </Text>

      {members.map((m) => {
        const sel = careerSel[m.i];
        return (
          <View key={m.i} style={step.inputGroup}>
            <Text style={step.inputLabel}>{m.name}'s career</Text>
            <View style={careerStyles.grid}>
              {[...CAREERS, CAREER_OTHER, CAREER_PREFER_NOT].map((c) => {
                const active = sel === c;
                return (
                  <TouchableOpacity
                    key={c}
                    style={[step.chip, active && step.chipActive]}
                    onPress={() => onSelect(m.i, c)}
                    activeOpacity={0.8}
                  >
                    <Text style={[step.chipText, active && step.chipTextActive]}>{c}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {sel === CAREER_OTHER && (
              <View style={careerStyles.otherWrap}>
                <TextInput
                  style={step.input}
                  placeholder="Type a career"
                  placeholderTextColor={activeColors().mutedForeground}
                  value={careerOther[m.i]}
                  onChangeText={(t) => onOther(m.i, t.slice(0, CAREER_OTHER_MAX))}
                  maxLength={CAREER_OTHER_MAX}
                  autoCapitalize="words"
                  returnKeyType="done"
                />
                <Text style={step.aboutCounter}>{careerOther[m.i].length}/{CAREER_OTHER_MAX}</Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const careerStyles = themed((c) => StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  otherWrap: { gap: 6, marginTop: 4 },
}));

function DetailChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[step.chip, active && step.chipActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={[step.chipText, active && step.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function StepDetails({
  accountType,
  relationshipStatus,
  togetherSince,
  kids,
  faith,
  onRelationship,
  onTogether,
  onKids,
  onFaith,
}: {
  accountType: AccountType;
  relationshipStatus: string;
  togetherSince: string;
  kids: string;
  faith: string;
  onRelationship: (v: string) => void;
  onTogether: (v: string) => void;
  onKids: (v: string) => void;
  onFaith: (v: string) => void;
}) {
  const [showMoreFaiths, setShowMoreFaiths] = useState(false);
  const isCouple = accountType === "couple";
  const showTogether = isCouple
    ? relationshipStatus === "Partners" || relationshipStatus === "Married"
    : accountType !== "group";
  const togetherLabel = isCouple
    ? "Together for"
    : "How long have you been Duos for?";
  const selectedFaiths = parseFaiths(faith);
  const featuredFaiths = FAITHS.slice(0, FAITH_PREVIEW_COUNT);
  const additionalFaiths = FAITHS.slice(FAITH_PREVIEW_COUNT);
  const additionalSelected = additionalFaiths.filter((option) => selectedFaiths.includes(option)).length;

  return (
    <View style={step.container}>
      <Text style={step.title}>A little more about you</Text>
      <Text style={step.subtitle}>
        Share as much or as little as you like — every question is optional.
      </Text>

      {isCouple && (
        <View style={step.inputGroup}>
          <Text style={step.inputLabel}>Relationship status</Text>
          <View style={detailStyles.grid}>
            {RELATIONSHIP_STATUSES.map((opt) => (
              <DetailChip
                key={opt}
                label={opt}
                active={relationshipStatus === opt}
                onPress={() => onRelationship(opt)}
              />
            ))}
          </View>
        </View>
      )}

      {showTogether && (
        <View style={step.inputGroup}>
          <Text style={step.inputLabel}>{togetherLabel}</Text>
          <MonthYearPicker value={togetherSince} onChange={onTogether} />
        </View>
      )}

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>Children</Text>
        <View style={detailStyles.grid}>
          {KIDS_OPTIONS.map((opt) => (
            <DetailChip
              key={opt}
              label={opt}
              active={kids === opt}
              onPress={() => onKids(opt)}
            />
          ))}
        </View>
      </View>

      <View style={step.inputGroup}>
        <Text style={step.inputLabel}>Religion or belief (up to {faithMax(accountType)})</Text>
        <View style={detailStyles.grid}>
          {featuredFaiths.map((opt) => (
            <DetailChip
              key={opt}
              label={opt}
              active={selectedFaiths.includes(opt)}
              onPress={() => onFaith(opt)}
            />
          ))}
        </View>
        <TouchableOpacity
          style={detailStyles.showMoreButton}
          onPress={() => setShowMoreFaiths((current) => !current)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showMoreFaiths }}
          accessibilityLabel={showMoreFaiths ? "Show fewer religion options" : "Show more religion options"}
        >
          <Text style={detailStyles.showMoreText}>
            {showMoreFaiths
              ? "Show less"
              : `Show more${additionalSelected ? ` (${additionalSelected} selected)` : ""}`}
          </Text>
          <Feather
            name={showMoreFaiths ? "chevron-up" : "chevron-down"}
            size={16}
            color={activeColors().primary}
          />
        </TouchableOpacity>
        {showMoreFaiths ? (
          <View style={detailStyles.grid}>
            {additionalFaiths.map((opt) => (
              <DetailChip
                key={opt}
                label={opt}
                active={selectedFaiths.includes(opt)}
                onPress={() => onFaith(opt)}
              />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const detailStyles = themed((c) => StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  showMoreButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    marginTop: 10,
    paddingVertical: 7,
  },
  showMoreText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: c.primary,
  },
}));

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
              <Feather name={goal.icon as "users"} size={22} color={active ? "#4C29B3" : "rgba(255,255,255,0.8)"} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[step.goalLabel, active && step.goalLabelActive]}>{goal.label}</Text>
              <Text style={[step.goalDesc, active && step.goalDescActive]}>{goal.desc}</Text>
            </View>
            {active && <Feather name="check" size={18} color="#4C29B3" />}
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
                color={active ? "#4C29B3" : "rgba(255,255,255,0.6)"}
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

function StepTerms({
  founderCount,
  founderCap,
  founderRemaining,
  founderClosed,
  agreed,
  onToggle,
}: {
  founderCount: number;
  founderCap: number;
  founderRemaining: number;
  founderClosed: boolean;
  agreed: boolean;
  onToggle: () => void;
}) {
  const pct = Math.min(100, Math.round((founderCount / founderCap) * 100));
  const perks = [
    { icon: "award" as const, text: "Permanent Founding Duo badge" },
    { icon: "star" as const, text: "12 months of Premium, on us" },
    { icon: "zap" as const, text: "Early access to new features" },
  ];
  return (
    <View style={step.container}>
      <Text style={step.title}>{founderClosed ? "Founder Programme Closed" : "Join the Founders"}</Text>
      <Text style={step.subtitle}>
        {founderClosed
          ? "All 500 Founder Badges have now been claimed."
          : "The first 500 verified members become founding members — with perks that are theirs forever."}
      </Text>

      {!founderClosed && (
        <LinearGradient colors={["#4C29B3", "#2E1873"]} style={step.founderCard}>
          <View style={step.founderCardTop}>
            <Text style={step.founderMark}>✦</Text>
            <View style={step.founderPill}>
              <Text style={step.founderPillText}>{founderRemaining.toLocaleString()} left</Text>
            </View>
          </View>
          <Text style={step.founderCount}>
            {founderCount.toLocaleString()}
            <Text style={step.founderCountTotal}> / {founderCap.toLocaleString()} Founder Badges Claimed</Text>
          </Text>
          <View style={step.founderTrack}>
            <View style={[step.founderFill, { width: `${pct}%` }]} />
          </View>
          <View style={step.founderPerks}>
            {perks.map((p) => (
              <View key={p.text} style={step.founderPerkRow}>
                <Feather name={p.icon} size={15} color="#FFFFFF" />
                <Text style={step.founderPerkText}>{p.text}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>
      )}

      <TouchableOpacity
        style={step.termsRow}
        onPress={onToggle}
        activeOpacity={0.7}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: agreed }}
      >
        <View style={[step.checkbox, agreed && step.checkboxOn]}>
          {agreed && <Feather name="check" size={14} color="#FFFFFF" />}
        </View>
        <Text style={step.termsText}>
          I agree to the DuoDate{" "}
          <Text style={step.termsLink}>Terms of Service</Text> and{" "}
          <Text style={step.termsLink}>Privacy Policy</Text>
          {founderClosed ? "." : ", and the Founder Programme rules."}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const step = themed((c) => StyleSheet.create({
  container: { gap: 22 },
  title: { fontSize: 25, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.6 },
  tagline: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.primary, letterSpacing: -0.2, marginTop: 6 },
  subtitle: { fontSize: 14.5, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 22, marginTop: 4 },

  // Founder Programme
  founderCard: { borderRadius: 20, padding: 20, gap: 14 },
  founderCardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  founderMark: { fontSize: 30, color: "#FFFFFF" },
  founderPill: {
    backgroundColor: "rgba(255,255,255,0.18)", borderRadius: 999,
    paddingHorizontal: 12, paddingVertical: 5,
  },
  founderPillText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  founderCount: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#FFFFFF", letterSpacing: -0.5 },
  founderCountTotal: { fontSize: 14, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.72)" },
  founderTrack: { height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.2)", overflow: "hidden" },
  founderFill: { height: 6, borderRadius: 3, backgroundColor: c.card },
  founderPerks: { gap: 10, marginTop: 2 },
  founderPerkRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  founderPerkText: { fontSize: 13.5, fontFamily: "Inter_500Medium", color: "#FFFFFF", flex: 1 },
  termsRow: {
    flexDirection: "row", alignItems: "flex-start", gap: 12,
    backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 16,
  },
  checkbox: {
    width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: c.border,
    alignItems: "center", justifyContent: "center", backgroundColor: c.card,
  },
  checkboxOn: { backgroundColor: c.primary, borderColor: c.primary },
  termsText: { flex: 1, fontSize: 13.5, lineHeight: 20, fontFamily: "Inter_400Regular", color: c.text },
  termsLink: { fontFamily: "Inter_600SemiBold", color: c.primary },

  // Account type
  accountTypeGrid: { gap: 14 },
  accountCard: {
    backgroundColor: c.card, borderRadius: 20, padding: 20, gap: 8,
    borderWidth: 1, borderColor: c.border, position: "relative",
    shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  accountCardActive: { backgroundColor: "#EFE8FF", borderColor: c.primary, borderWidth: 2 },
  accountCardLocked: { backgroundColor: "#F5F4F7", borderColor: c.border, opacity: 0.85 },
  accountTextLocked: { color: c.mutedForeground },
  comingSoonBadge: { backgroundColor: "#15101F", borderColor: "#15101F" },
  comingSoonBadgeText: { color: "#FFFFFF" },
  accountCardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  accountEmoji: { fontSize: 36 },
  feeBadge: {
    backgroundColor: c.card, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: c.border,
  },
  feeBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: c.text },
  accountTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.3 },
  accountTitleActive: { color: c.text },
  accountDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 19 },
  accountDescActive: { color: c.text },
  accountCheck: {
    position: "absolute", top: 16, right: 16,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: "rgba(76,41,179,0.1)", alignItems: "center", justifyContent: "center",
  },

  // Names
  inputGroup: { gap: 8 },
  inputLabel: { fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: 0.5, textTransform: "uppercase" },
  input: {
    backgroundColor: c.card, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 15,
    fontSize: 15, fontFamily: "Inter_400Regular", color: c.text,
    borderWidth: 1, borderColor: c.border,
  },
  aboutInput: { minHeight: 130, paddingTop: 14, lineHeight: 21 },
  aboutCounter: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.text, alignSelf: "flex-end" },
  passwordRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: c.card, borderRadius: 14,
    borderWidth: 1, borderColor: c.border,
    paddingRight: 12,
  },
  passwordInput: {
    flex: 1, paddingHorizontal: 16, paddingVertical: 15,
    fontSize: 15, fontFamily: "Inter_400Regular", color: c.text,
  },
  passwordToggle: { padding: 4 },
  groupMemberNote: {
    flexDirection: "row", gap: 8, alignItems: "center",
    backgroundColor: c.card, borderRadius: 10, padding: 10,
  },
  groupMemberNoteText: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.text, flex: 1 },

  // Emails
  emailInfoCard: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    backgroundColor: "rgba(36,139,62,0.07)", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: c.border,
  },
  emailInfoText: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 19, flex: 1 },
  emailValid: { flexDirection: "row", alignItems: "center", gap: 6 },
  emailValidText: { fontSize: 12, fontFamily: "Inter_500Medium" },

  // Age verification
  ageHeaderRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: -8 },
  ageBadge: {
    backgroundColor: "rgba(76,41,179,0.08)", borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: c.border
  },
  ageBadgeText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  ageNotice: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    backgroundColor: "rgba(76,41,179,0.06)", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: c.border,
  },
  ageNoticeText: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 19, flex: 1 },
  bothVerifiedCard: {
    flexDirection: "row", gap: 10, alignItems: "center",
    backgroundColor: "rgba(36,139,62,0.07)", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: c.border,
  },
  bothVerifiedEmoji: { fontSize: 18, color: c.text, fontFamily: "Inter_600SemiBold" },
  bothVerifiedText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },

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
    backgroundColor: c.primary, alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: c.border,
  },
  photoPlaceholder: {
    flex: 1, alignItems: "center", justifyContent: "center", gap: 8,
    borderWidth: 1, borderColor: c.border, borderRadius: 70,
    backgroundColor: c.card, borderStyle: "dashed",
  },
  photoPlaceholderText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, textAlign: "center" },
  photoPlaceholderSub: { fontSize: 11, fontFamily: "Inter_400Regular", color: c.text, textAlign: "center" },
  photoSuccessRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  photoSuccessText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  photoWhyCard: { backgroundColor: c.card, borderRadius: 16, padding: 16, gap: 10, borderWidth: 1, borderColor: c.border},
  photoWhyRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  photoWhyText: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, flex: 1 },

  // Interests
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
    backgroundColor: c.card, borderWidth: 1, borderColor: c.border,
  },
  chipActive: { backgroundColor: "rgba(76,41,179,0.18)", borderColor: c.primary, borderWidth: 2 },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
  chipTextActive: { color: c.text },

  // Vibe
  vibeCount: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, marginBottom: 10 },
  vibeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  vibeCard: {
    width: "47%", backgroundColor: c.card, borderRadius: 16,
    paddingVertical: 20, paddingHorizontal: 16, alignItems: "center", gap: 10,
    borderWidth: 1, borderColor: c.border,
    shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1,
  },
  vibeCardActive: { backgroundColor: "rgba(76,41,179,0.14)", borderColor: c.primary, borderWidth: 2 },
  vibeLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, textAlign: "center" },
  vibeLabelActive: { color: c.text },

  // Goals
  goalRow: {
    flexDirection: "row", alignItems: "center", gap: 14, padding: 16,
    borderRadius: 16, backgroundColor: c.card,
    borderWidth: 1, borderColor: c.border,
    shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 1,
  },
  goalRowActive: { backgroundColor: "rgba(76,41,179,0.14)", borderColor: c.primary, borderWidth: 2 },
  goalIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.border},
  goalIconActive: { backgroundColor: "rgba(76,41,179,0.2)", borderColor: c.primary, borderWidth: 2 },
  goalLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  goalLabelActive: { color: c.text },
  goalDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, marginTop: 2 },
  goalDescActive: { color: c.text },

  // Availability
  availabilityGrid: { gap: 8 },
  availSlot: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14,
    borderRadius: 14, backgroundColor: c.card,
    borderWidth: 1, borderColor: c.border,
  },
  availSlotActive: { backgroundColor: "rgba(76,41,179,0.14)", borderColor: c.primary, borderWidth: 2 },
  availText: { fontSize: 14, fontFamily: "Inter_500Medium", color: c.text },
  availTextActive: { color: c.text },
  availSummary: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: c.card, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: c.border
  },
  availSummaryText: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text },
}));

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  header: {
    paddingHorizontal: 20, paddingBottom: 10, paddingTop: 10,
    flexDirection: "row", alignItems: "center", gap: 12,
  },
  backButton: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: c.card,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: c.border
  },
  progressContainer: { flex: 1, flexDirection: "row", gap: 3 },
  progressDot: { flex: 1, height: 4, borderRadius: 2 },
  progressDotActive: { flex: 2 },
  stepLabelWrap: {
    backgroundColor: c.card, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: c.border
  },
  stepLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: c.text, textTransform: "uppercase", letterSpacing: 0.5 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20 },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 8, backgroundColor: c.card },
  nextButton: {
    backgroundColor: c.primary, borderRadius: 14, paddingVertical: 14,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  nextText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  skipLink: { alignItems: "center", paddingVertical: 6 },
  skipText: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text },

  // Category gate
  gateBadge: {
    width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(76,41,179,0.08)", borderWidth: 1, borderColor: c.border, marginBottom: 16,
  },
  gateTitle: { fontSize: 28, fontFamily: "Inter_700Bold", color: c.text, letterSpacing: -0.6 },
  gateTagline: { fontSize: 15.5, fontFamily: "Inter_600SemiBold", color: c.primary, letterSpacing: -0.2, marginTop: 8 },
  gateSubtitle: { fontSize: 15, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 22, marginTop: 4, marginBottom: 20 },
  gateFounder: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderRadius: 16, padding: 14, marginBottom: 24, borderWidth: 1, borderColor: c.border,
  },
  gateFounderIcon: {
    width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  gateFounderText: { flex: 1 },
  gateFounderTitle: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#FFFFFF", letterSpacing: 0.2 },
  gateFounderBody: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.9)", lineHeight: 18, marginTop: 2 },
  gateFounderStrong: { fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  gateGrid: { gap: 14 },
  gateCard: {
    backgroundColor: c.card, borderRadius: 20, padding: 20, gap: 10,
    borderWidth: 1, borderColor: c.border,
    shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  gateIconWrap: {
    width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1,
  },
  gateCardTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.3 },
  gateCardDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 19 },
  gateCardArrow: { position: "absolute", top: 20, right: 20 },

  // Business onboarding
  bizLabelWrap: {
    backgroundColor: c.card, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: c.border,
  },
  bizLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: c.text, textTransform: "uppercase", letterSpacing: 0.5 },
  bizTextArea: { minHeight: 88, paddingTop: 12, textAlignVertical: "top" },
  bizLinksHint: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 18, marginTop: -4, marginBottom: 10 },
  bizLinkChips: { gap: 8, paddingVertical: 2, paddingRight: 8 },
  bizLinkChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
    backgroundColor: c.card, borderWidth: 1, borderColor: c.border,
  },
  bizLinkChipActive: { backgroundColor: c.primary, borderColor: c.border},
  bizLinkChipText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: c.text },
  bizLinkChipTextActive: { color: c.text },
  bizLinkInputRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  bizLinkInput: { flex: 1 },
  bizLinkAddBtn: {
    width: 48, height: 48, borderRadius: 14, backgroundColor: c.primary,
    alignItems: "center", justifyContent: "center",
  },
  bizLinkAddBtnDisabled: { backgroundColor: "rgba(76,41,179,0.35)" },
  bizLinkList: { gap: 8, marginTop: 12 },
  bizLinkRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: c.card, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    borderWidth: 1, borderColor: c.border,
  },
  bizLinkRowText: { flex: 1 },
  bizLinkRowLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.text },
  bizLinkRowUrl: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
  bizVerifyNote: {
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    backgroundColor: "#FFF4EC", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: c.border,
  },
  bizVerifyNoteText: { flex: 1, fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 18 },
  bizNextButton: { backgroundColor: c.primary },
  bizLogoArea: { alignItems: "center", marginTop: 4 },
  bizLogoPicker: {
    width: 140, height: 140, borderRadius: 70,
    alignItems: "center", justifyContent: "center",
    backgroundColor: c.card,
    borderWidth: 1, borderColor: c.border, borderStyle: "dashed",
    overflow: "hidden", position: "relative",
  },
  bizLogoPlaceholder: { alignItems: "center", justifyContent: "center", gap: 6 },
  bizLogoPickerText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
  bizLogoPreview: { width: 140, height: 140, borderRadius: 70 },
  bizLogoEditBadge: {
    position: "absolute", bottom: 8, right: 8,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: c.accent, alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: c.border,
  },
}));
