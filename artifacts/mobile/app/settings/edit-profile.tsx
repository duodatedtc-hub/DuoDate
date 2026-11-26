import { themed, activeColors } from "@/constants/theme";
import { BUSINESS_OWNERSHIP_CONFIRM_TEXT } from "@/utils/contentPolicy";
import { confirmDialog } from "@/utils/dialog";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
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
import { useAuth } from "@/context/AuthContext";
import type { AccountMembersResponse } from "@workspace/api-client-react";
import { ALL_INTERESTS, INTERESTS_PREVIEW_COUNT, VIBES } from "@/data/mockData";
import { CAREERS, CAREER_OTHER, CAREER_PREFER_NOT, CAREER_OTHER_MAX } from "@/constants/careers";
import { isImageUri } from "@/utils/businessUi";
import { persistMedia } from "@/utils/media";
import { isAccountNameTaken, suggestAccountName } from "@/utils/accountNames";
import {
  LINK_PLATFORMS,
  linkMeta,
  type BusinessLink,
  type BusinessLinkType,
} from "@/constants/businessLinks";
import MonthYearPicker from "@/components/MonthYearPicker";
import {
  DUO_MAX_ANSWER,
  DUO_QUESTION_COUNT,
  duoQuestions,
  FAITHS,
  FAITH_PREVIEW_COUNT,
  faithMax,
  parseFaiths,
  parseRelationships,
  relationshipIsMulti,
  relationshipStatusesFor,
  toggleFaith,
  toggleRelationship,
} from "@/constants/profileDetails";

const MATCH_OPTIONS = [
  { id: "double-date", label: "Double Dates", icon: "coffee", color: "#B3622E" },
  { id: "friendship", label: "Friendship", icon: "heart", color: "#B32922" },
  { id: "networking", label: "Networking", icon: "briefcase", color: "#34659E" },
  { id: "social", label: "Social Fun", icon: "star", color: "#4C29B3" },
];

const DATE_BUDGETS = [
  "£50 - £100",
  "£100 - £200",
  "£300 - £400",
  "£400 - £500",
  "£500+",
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

function CollapsibleSection({
  title,
  subtitle,
  defaultOpen = false,
  children,
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={s.section}>
      <TouchableOpacity
        style={s.sectionHeader}
        onPress={() => { Haptics.selectionAsync(); setOpen((o) => !o); }}
        activeOpacity={0.7}
      >
        <View style={{ flex: 1 }}>
          <Text style={s.sectionTitle}>{title}</Text>
          {subtitle ? <Text style={s.sectionSubtitle}>{subtitle}</Text> : null}
        </View>
        <Feather name={open ? "chevron-up" : "chevron-down"} size={20} color="rgba(0,0,0,0.4)" />
      </TouchableOpacity>
      {open && <View style={s.sectionBody}>{children}</View>}
    </View>
  );
}

export default function EditProfileScreen() {
  const router = useRouter();
  const {
    profile,
    updateProfile,
    isAccountNameTakenOnServer,
    getSharedAccountMembers,
    sendSecondPersonInvite,
  } = useApp();
  const { serverAuth } = useAuth();

  const [accountName, setAccountName] = useState(profile?.accountName ?? "");
  const [name1, setName1] = useState(profile?.name1 ?? "");
  const [name2, setName2] = useState(profile?.name2 ?? "");
  const [groupMembers, setGroupMembers] = useState<string[]>(profile?.groupMembers ?? []);
  const [vibes, setVibes] = useState<string[]>(
    profile?.vibe ? profile.vibe.split(" · ").map((v) => v.trim()).filter(Boolean) : [],
  );
  const [aboutUs, setAboutUs] = useState(profile?.about ?? "");
  const [dateBudget, setDateBudget] = useState(profile?.dateBudget ?? "");
  const [showDateBudget, setShowDateBudget] = useState(profile?.showDateBudget ?? false);
  const [relationshipStatus, setRelationshipStatus] = useState(profile?.relationshipStatus ?? "");
  const [togetherSince, setTogetherSince] = useState(profile?.togetherSince ?? "");
  const [kids, setKids] = useState(profile?.kids ?? "");
  const [faith, setFaith] = useState(profile?.faith ?? "");
  const [showMoreFaiths, setShowMoreFaiths] = useState(false);
  const [duoAnswers, setDuoAnswers] = useState<string[]>(() =>
    Array.from({ length: DUO_QUESTION_COUNT }, (_, i) => profile?.duoAnswers?.[i] ?? ""),
  );
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [showAllInterests, setShowAllInterests] = useState(false);
  const [showAllMatchingInterests, setShowAllMatchingInterests] = useState(false);
  const [matchingInterests, setMatchingInterests] = useState<string[]>(profile?.matchingInterests ?? []);
  const initialCareers = profile?.careers ?? [];
  const [careerSel, setCareerSel] = useState<string[]>(
    initialCareers.map((c) => (CAREERS.includes(c) ? c : CAREER_OTHER)),
  );
  const [careerOther, setCareerOther] = useState<string[]>(
    initialCareers.map((c) => (CAREERS.includes(c) ? "" : c)),
  );
  const [matchTypes, setMatchTypes] = useState<string[]>(profile?.matchTypes ?? []);
  const [availability, setAvailability] = useState<string[]>(profile?.availability ?? []);
  const [location, setLocation] = useState(profile?.location ?? "");
  const [bizName] = useState(profile?.business?.name ?? "");
  const [bizIndustry, setBizIndustry] = useState(profile?.business?.industry ?? "");
  const [bizDescription, setBizDescription] = useState(profile?.business?.description ?? "");
  // Registration number is set at sign-up and is read-only here. Keep the value
  // in state so handleSave persists it unchanged; there is intentionally no setter.
  const [bizRegNumber] = useState(profile?.business?.registrationNumber ?? "");
  const [bizLogo, setBizLogo] = useState<string | null>(profile?.business?.logo ?? null);
  const [bizEmail] = useState(profile?.business?.email ?? "");
  const [bizPhone] = useState(profile?.business?.phone ?? "");
  const [showBizEmail, setShowBizEmail] = useState(profile?.business?.showEmail ?? false);
  const [showBizPhone, setShowBizPhone] = useState(profile?.business?.showPhone ?? false);
  const [bizLinks, setBizLinks] = useState<BusinessLink[]>(profile?.business?.links ?? []);
  const [linkType, setLinkType] = useState<BusinessLinkType>("website");
  const [linkUrl, setLinkUrl] = useState("");
  const [memberInfo, setMemberInfo] = useState<AccountMembersResponse | null>(null);
  const [secondPersonName, setSecondPersonName] = useState("");
  const [secondPersonEmail, setSecondPersonEmail] = useState("");
  const [sendingInvite, setSendingInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  useEffect(() => {
    if (!serverAuth || !["couple", "friends"].includes(profile?.accountType ?? "")) return;
    let active = true;
    getSharedAccountMembers()
      .then((result) => {
        if (active && result) setMemberInfo(result);
      })
      .catch(() => {
        if (active) setInviteError("Could not load invitation status. Check your connection.");
      });
    return () => {
      active = false;
    };
  }, [serverAuth, profile?.accountType]);

  useEffect(() => {
    if (!memberInfo?.invitation) return;
    setSecondPersonName(memberInfo.invitation.name);
    setSecondPersonEmail(memberInfo.invitation.email);
  }, [memberInfo?.invitation?.email, memberInfo?.invitation?.name]);

  if (!profile) return null;

  const isBusiness = profile.accountType === "business";
  const isGroup = profile.accountType === "group";
  const isCouple = profile.accountType === "couple";
  const isDuoType = profile.accountType === "couple" || profile.accountType === "friends";
  // Business reps can also describe their relationship & family, like a couple.
  const isCoupleLike = isCouple || isBusiness;
  const showRelationship = isDuoType || isBusiness || isGroup;
  const showAccountName = profile.accountType !== "business";
  const showTogether = isCoupleLike || isDuoType;

  const memberNoun = isGroup ? "Member" : isBusiness ? "Representative" : "Person";
  const careerMembers = [
    { name: name1.trim() || `${memberNoun} 1`, i: 0 },
    { name: name2.trim() || `${memberNoun} 2`, i: 1 },
    ...(isGroup
      ? groupMembers.map((m, idx) => ({ name: m.trim() || `Member ${idx + 3}`, i: idx + 2 }))
      : []),
  ];

  function selectCareer(i: number, value: string) {
    Haptics.selectionAsync();
    setCareerSel((cur) => {
      const next = [...cur];
      while (next.length <= i) next.push("");
      next[i] = next[i] === value ? "" : value;
      return next;
    });
  }
  function setCareerOtherText(i: number, value: string) {
    setCareerOther((cur) => {
      const next = [...cur];
      while (next.length <= i) next.push("");
      next[i] = value.slice(0, CAREER_OTHER_MAX);
      return next;
    });
  }

  function addLink() {
    const url = linkUrl.trim();
    if (!url) return;
    setBizLinks([...bizLinks, { type: linkType, url }]);
    setLinkUrl("");
    Haptics.selectionAsync();
  }
  function removeLink(index: number) {
    setBizLinks(bizLinks.filter((_, i) => i !== index));
    Haptics.selectionAsync();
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
      const uri = result.assets[0].uri;
      // Businesses must confirm ownership/licence of branding (Content Policy).
      confirmDialog({
        title: "Confirm ownership",
        message: BUSINESS_OWNERSHIP_CONFIRM_TEXT + ".",
        confirmText: "I confirm",
        onConfirm: () => {
          setBizLogo(persistMedia(uri));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      });
    }
  }
  const isCreator = profile.creator?.status === "approved";
  const accountNameLabel =
    isCreator ? "Creator Name (optional)" :
    profile.accountType === "group" ? "Group Name (optional)" :
    profile.accountType === "friends" ? "Duo Name (optional)" :
    "Couple Name (optional)";
  const accountNamePlaceholder =
    isCreator ? "e.g. The Adventure Duo, London Foodies" :
    profile.accountType === "group" ? "e.g. The Powerpuff Girls, The Avengers" :
    profile.accountType === "friends" ? "e.g. OutKast, Gilmore Girls" :
    "e.g. Mr & Mrs Smith, The Jetsons";

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    Haptics.selectionAsync();
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  async function handleSave() {
    if (!profile) return;
    const unpairedDuo =
      ["couple", "friends"].includes(profile.accountType) &&
      !profile.name2.trim() &&
      !memberInfo?.members.some((member) => member.role === "member");
    if (!name1.trim() || (!name2.trim() && !unpairedDuo)) {
      Alert.alert(
        isBusiness ? "Representatives required" : "Names required",
        isBusiness
          ? "Please enter both representatives' names before saving."
          : "Please enter both names before saving. A second person can be added through an invitation.",
      );
      return;
    }
    // Server check first (authoritative across real accounts, excludes self);
    // local taken-pool as offline fallback.
    const changedName =
      accountName.trim() &&
      accountName.trim().toLowerCase() !== (profile?.accountName ?? "").trim().toLowerCase();
    const serverTaken = showAccountName && changedName
      ? await isAccountNameTakenOnServer(accountName)
      : null;
    const nameTaken =
      serverTaken ??
      (showAccountName && !!accountName.trim() && isAccountNameTaken(accountName, profile?.accountName));
    if (nameTaken) {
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
      ...(isGroup ? { groupMembers: groupMembers.map((m) => m.trim()).filter(Boolean) } : {}),
      about: aboutUs.trim() || undefined,
      dateBudget: dateBudget || undefined,
      showDateBudget,
      ...(showRelationship
        ? {
            relationshipStatus: relationshipStatus || undefined,
            togetherSince: showTogether ? togetherSince || undefined : undefined,
            kids: kids || undefined,
            faith: faith || undefined,
          }
        : {}),
      ...(isBusiness
        ? {}
        : { duoAnswers: duoAnswers.map((a) => a.trim().slice(0, DUO_MAX_ANSWER)) }),
      vibe: vibes.join(" · "),
      interests,
      matchingInterests,
      careers: careerMembers
        .map((m) =>
          careerSel[m.i] === CAREER_OTHER
            ? (careerOther[m.i] ?? "").trim()
            : (careerSel[m.i] ?? ""),
        )
        .filter((c) => c && c !== CAREER_PREFER_NOT),
      matchTypes,
      availability,
      location: location.trim() || undefined,
      ...(isBusiness && profile.business
        ? {
            business: {
              ...profile.business,
              name: bizName.trim() || profile.business.name,
              industry: bizIndustry.trim(),
              description: bizDescription.trim(),
              registrationNumber: bizRegNumber.trim() || undefined,
              logo: bizLogo ?? undefined,
              location: location.trim() || undefined,
              links: bizLinks.length ? bizLinks : undefined,
              // Keep the legacy single website field in sync with the links list.
              website: bizLinks.find((l) => l.type === "website")?.url || undefined,
              email: bizEmail.trim() || undefined,
              phone: bizPhone.trim() || undefined,
              showEmail: showBizEmail,
              showPhone: showBizPhone,
            },
          }
        : {}),
    });
    router.back();
  }

  async function handleSendInvite() {
    if (!secondPersonName.trim() || !secondPersonEmail.trim()) {
      setInviteError("Enter the person's name and email address.");
      return;
    }
    setSendingInvite(true);
    setInviteError(null);
    try {
      const updated = await sendSecondPersonInvite(
        secondPersonName.trim(),
        secondPersonEmail.trim(),
      );
      setMemberInfo(updated);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      setInviteError(
        error instanceof Error
          ? error.message
          : "The invitation could not be sent. Please try again.",
      );
    } finally {
      setSendingInvite(false);
    }
  }

  return (
    <View style={s.container}>
      <PageHeader title="Edit Profile" subtitle="Update your details" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
      >
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {["couple", "friends"].includes(profile.accountType) && (
            <View style={s.inviteSection}>
              <Text style={s.inviteTitle}>Add a second person</Text>
              <Text style={s.inviteSubtitle}>
                They will create their own login and join this shared profile. Your password stays private.
              </Text>
              {!serverAuth ? (
                <Text style={s.inviteHint}>
                  Invitations need an internet-connected app sign-in; they are not available in offline preview mode.
                </Text>
              ) : !memberInfo ? (
                <Text style={s.inviteHint}>Checking invitation status…</Text>
              ) : !memberInfo.canManageInvitations ? (
                <Text style={s.inviteHint}>
                  The account owner manages invitations for this profile.
                </Text>
              ) : memberInfo.members.some((member) => member.role === "member") ? (
                <View style={s.inviteStatus}>
                  <Feather name="check-circle" size={17} color="#248B3E" />
                  <Text style={s.inviteStatusText}>The second person has joined this profile.</Text>
                </View>
              ) : (
                <>
                  {memberInfo.invitation && (
                    <View style={s.inviteStatus}>
                      <Feather
                        name={memberInfo.invitation.status === "pending" ? "mail" : "info"}
                        size={16}
                        color="#4C29B3"
                      />
                      <Text style={s.inviteStatusText}>
                        {memberInfo.invitation.status === "pending"
                          ? `Invitation sent to ${memberInfo.invitation.email}. Expires ${new Date(memberInfo.invitation.expiresAt).toLocaleDateString()}.`
                          : memberInfo.invitation.status === "accepted"
                            ? "The invitation was accepted."
                            : memberInfo.invitation.status === "expired"
                              ? "The invitation expired. You can send another."
                              : memberInfo.invitation.status === "failed"
                                ? "The last invitation was not sent. Try again."
                                : "The previous invitation was replaced."}
                      </Text>
                    </View>
                  )}
                  <Text style={s.label}>Their name</Text>
                  <TextInput
                    style={s.input}
                    value={secondPersonName}
                    onChangeText={setSecondPersonName}
                    placeholder="Name"
                    placeholderTextColor={activeColors().mutedForeground}
                    autoCapitalize="words"
                  />
                  <Text style={s.label}>Their email address</Text>
                  <TextInput
                    style={s.input}
                    value={secondPersonEmail}
                    onChangeText={setSecondPersonEmail}
                    placeholder="name@example.com"
                    placeholderTextColor={activeColors().mutedForeground}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                  />
                  {inviteError && <Text style={s.inviteError}>{inviteError}</Text>}
                  <TouchableOpacity
                    style={[s.inviteButton, sendingInvite && s.inviteButtonDisabled]}
                    onPress={handleSendInvite}
                    disabled={sendingInvite}
                    activeOpacity={0.85}
                  >
                    <Feather
                      name={sendingInvite ? "clock" : "send"}
                      size={16}
                      color="#FFFFFF"
                    />
                    <Text style={s.inviteButtonText}>
                      {sendingInvite
                        ? "Sending…"
                        : memberInfo.invitation?.status === "pending"
                          ? "Resend invitation"
                          : "Send invitation"}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {/* Account name */}
          {showAccountName && (
            <>
              <Text style={s.label}>{accountNameLabel}</Text>
              <TextInput
                style={s.input}
                value={accountName}
                onChangeText={setAccountName}
                placeholder={accountNamePlaceholder}
                placeholderTextColor={activeColors().mutedForeground}
                autoCapitalize="words"
              />
            </>
          )}

          {/* Names */}
          <Text style={s.label}>{isBusiness ? "Your representatives" : "Your names"}</Text>
          <View style={s.nameStack}>
            <TextInput
              style={s.input}
              value={name1}
              onChangeText={setName1}
              placeholder={isBusiness ? "First representative's name" : "First name"}
              placeholderTextColor={activeColors().mutedForeground}
            />
            <TextInput
              style={s.input}
              value={name2}
              onChangeText={setName2}
              placeholder={
                isBusiness ? "Second representative's name" : isGroup ? "Second member's name" : "Partner's name"
              }
              placeholderTextColor={activeColors().mutedForeground}
            />
            {isGroup && groupMembers.map((m, i) => (
              <View key={`gm-${i}`} style={s.memberRow}>
                <TextInput
                  style={[s.input, s.memberInput]}
                  value={m}
                  onChangeText={(t) =>
                    setGroupMembers((arr) => arr.map((v, idx) => (idx === i ? t : v)))
                  }
                  placeholder={`Member ${i + 3}'s name`}
                  placeholderTextColor={activeColors().mutedForeground}
                />
                <TouchableOpacity
                  style={s.memberRemove}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setGroupMembers((arr) => arr.filter((_, idx) => idx !== i));
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="x" size={18} color="rgba(0,0,0,0.4)" />
                </TouchableOpacity>
              </View>
            ))}
            {isGroup && (
              <TouchableOpacity
                style={s.addMemberBtn}
                onPress={() => {
                  Haptics.selectionAsync();
                  setGroupMembers((arr) => [...arr, ""]);
                }}
                activeOpacity={0.85}
              >
                <Feather name="plus" size={16} color="#4C29B3" />
                <Text style={s.addMemberText}>Add member</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* About us — highlighted */}
          <Text style={s.label}>About us</Text>
          <TextInput
            style={[s.input, s.aboutInput]}
            value={aboutUs}
            onChangeText={setAboutUs}
            placeholder="What should people know about you? Your story, what you love doing together, what you're looking for…"
            placeholderTextColor={activeColors().mutedForeground}
            multiline
            maxLength={200}
            textAlignVertical="top"
          />
          <Text style={s.aboutCounter}>{aboutUs.length}/200</Text>

          {/* Business details */}
          {isBusiness && (
            <CollapsibleSection title="Business details" subtitle="Industry, description, links and more">
              <Text style={s.label}>Business logo</Text>
              <View style={s.logoRow}>
                <TouchableOpacity style={s.logoPicker} onPress={pickLogo} activeOpacity={0.85}>
                  {bizLogo && isImageUri(bizLogo) ? (
                    <Image source={{ uri: bizLogo }} style={s.logoPreview} />
                  ) : bizLogo ? (
                    <Text style={s.logoEmoji}>{bizLogo}</Text>
                  ) : (
                    <Feather name="camera" size={22} color="#4C29B3" />
                  )}
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text style={s.logoHint}>Tap to upload your business logo.</Text>
                  {bizLogo ? (
                    <TouchableOpacity onPress={() => { Haptics.selectionAsync(); setBizLogo(null); }}>
                      <Text style={s.logoRemove}>Remove logo</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <Text style={s.label}>Business name</Text>
              <View style={s.readonlyField}>
                <Text style={bizName ? s.readonlyValue : s.readonlyPlaceholder}>
                  {bizName || "Not provided"}
                </Text>
                <Feather name="lock" size={15} color="rgba(0,0,0,0.35)" />
              </View>

              <Text style={s.label}>Industry</Text>
              <TextInput
                style={s.input}
                value={bizIndustry}
                onChangeText={setBizIndustry}
                placeholder="e.g. Hospitality, Events, Wellness"
                placeholderTextColor={activeColors().mutedForeground}
                autoCapitalize="words"
              />

              <Text style={s.label}>Business description</Text>
              <TextInput
                style={[s.input, s.aboutInput]}
                value={bizDescription}
                onChangeText={setBizDescription}
                placeholder="What does your business offer couples and groups?"
                placeholderTextColor={activeColors().mutedForeground}
                multiline
                maxLength={200}
                textAlignVertical="top"
              />
              <Text style={s.aboutCounter}>{bizDescription.length}/200</Text>

              <Text style={s.label}>Business email</Text>
              <View style={s.readonlyField}>
                <Text style={bizEmail ? s.readonlyValue : s.readonlyPlaceholder}>
                  {bizEmail || "Not provided"}
                </Text>
                <Feather name="lock" size={15} color="rgba(0,0,0,0.35)" />
              </View>
              <View style={s.contactToggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.budgetToggleLabel}>Show email publicly</Text>
                  <Text style={s.budgetToggleHint}>When off, only account owners can see this email.</Text>
                </View>
                <Switch
                  value={showBizEmail}
                  onValueChange={(value) => {
                    Haptics.selectionAsync();
                    setShowBizEmail(value);
                  }}
                  disabled={!bizEmail}
                  trackColor={{ false: "rgba(0,0,0,0.12)", true: "#4C29B3" }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <Text style={s.label}>Business phone number</Text>
              <View style={s.readonlyField}>
                <Text style={bizPhone ? s.readonlyValue : s.readonlyPlaceholder}>
                  {bizPhone || "Not provided"}
                </Text>
                <Feather name="lock" size={15} color="rgba(0,0,0,0.35)" />
              </View>
              <View style={s.contactToggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.budgetToggleLabel}>Show phone publicly</Text>
                  <Text style={s.budgetToggleHint}>When off, only account owners can see this number.</Text>
                </View>
                <Switch
                  value={showBizPhone}
                  onValueChange={(value) => {
                    Haptics.selectionAsync();
                    setShowBizPhone(value);
                  }}
                  disabled={!bizPhone}
                  trackColor={{ false: "rgba(0,0,0,0.12)", true: "#4C29B3" }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <Text style={s.label}>Registration number</Text>
              <View style={s.readonlyField}>
                <Text style={bizRegNumber ? s.readonlyValue : s.readonlyPlaceholder}>
                  {bizRegNumber || "Not provided"}
                </Text>
                <Feather name="lock" size={15} color="rgba(0,0,0,0.35)" />
              </View>
              <Text style={s.linksHint}>Verified identity details are locked. Contact support if your legal business details change.</Text>

              <Text style={s.label}>Business links</Text>
              <Text style={s.linksHint}>Add your website, Instagram, LinkedIn, Amazon, Etsy and more so couples can find you.</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.linkChips}>
                {LINK_PLATFORMS.map((p) => {
                  const active = linkType === p.type;
                  return (
                    <TouchableOpacity
                      key={p.type}
                      style={[s.linkChip, active && s.linkChipActive]}
                      onPress={() => { setLinkType(p.type); Haptics.selectionAsync(); }}
                      activeOpacity={0.85}
                    >
                      <Feather name={p.icon as any} size={13} color={active ? "#FFFFFF" : "#4C29B3"} />
                      <Text style={[s.linkChipText, active && s.linkChipTextActive]}>{p.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <View style={s.linkInputRow}>
                <TextInput
                  style={[s.input, s.linkInput]}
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
                  style={[s.linkAddBtn, !linkUrl.trim() && s.linkAddBtnDisabled]}
                  onPress={addLink}
                  disabled={!linkUrl.trim()}
                  activeOpacity={0.85}
                >
                  <Feather name="plus" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              {bizLinks.length > 0 && (
                <View style={s.linkList}>
                  {bizLinks.map((l, i) => {
                    const meta = linkMeta(l.type);
                    return (
                      <View key={`${l.type}-${i}`} style={s.linkRow}>
                        <Feather name={meta.icon as any} size={15} color="#4C29B3" />
                        <View style={s.linkRowText}>
                          <Text style={s.linkRowLabel}>{meta.label}</Text>
                          <Text style={s.linkRowUrl} numberOfLines={1}>{l.url.replace(/^https?:\/\//, "")}</Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => removeLink(i)}
                          style={s.linkRemoveBtn}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          activeOpacity={0.85}
                        >
                          <Feather name="trash-2" size={14} color="#E0533D" />
                          <Text style={s.linkRemoveText}>Remove</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              )}
            </CollapsibleSection>
          )}

          {/* Date budget */}
          <CollapsibleSection title="Date budget" subtitle="The spend you're comfortable with">
          <Text style={s.label}>Date budget</Text>
          <Text style={s.vibeHint}>Give people a sense of the spend you're comfortable with.</Text>
          <View style={s.wrap}>
            {DATE_BUDGETS.map((b) => {
              const sel = dateBudget === b;
              return (
                <TouchableOpacity
                  key={b}
                  style={[s.vibeChip, sel && s.vibeChipActive]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setDateBudget((cur) => (cur === b ? "" : b));
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[s.vibeChipText, sel && { color: "#fff" }]}>{b}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={s.budgetToggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.budgetToggleLabel}>Show on profile</Text>
              <Text style={s.budgetToggleHint}>
                When on, your budget is visible to people who find you.
              </Text>
            </View>
            <Switch
              value={showDateBudget}
              onValueChange={(v) => {
                Haptics.selectionAsync();
                setShowDateBudget(v);
              }}
              trackColor={{ false: "rgba(0,0,0,0.12)", true: "#4C29B3" }}
              thumbColor="#FFFFFF"
            />
          </View>
          </CollapsibleSection>

          {/* Relationship, family & faith — duo & business accounts */}
          {showRelationship && (
            <CollapsibleSection title="Relationship & family" subtitle="Status, children and faith">
              <Text style={s.label}>
                {relationshipIsMulti(profile.accountType)
                  ? "Relationships (choose any)"
                  : "Relationship status"}
              </Text>
              <View style={s.wrap}>
                {relationshipStatusesFor(profile.accountType).map((opt) => {
                  const multi = relationshipIsMulti(profile.accountType);
                  const sel = multi
                    ? parseRelationships(relationshipStatus).includes(opt)
                    : relationshipStatus === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[s.vibeChip, sel && s.vibeChipActive]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        if (multi) {
                          setRelationshipStatus((cur) => toggleRelationship(cur, opt));
                          return;
                        }
                        setRelationshipStatus((cur) => (cur === opt ? "" : opt));
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.vibeChipText, sel && { color: "#fff" }]}>{opt}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {showTogether && (
                <>
                  <Text style={s.label}>
                    {isCoupleLike ? "Together for" : "How long have you been Duos for?"}
                  </Text>
                  <MonthYearPicker value={togetherSince} onChange={setTogetherSince} />
                </>
              )}

              <Text style={s.label}>Children</Text>
              <TextInput
                style={s.input}
                value={kids}
                onChangeText={setKids}
                placeholder="e.g. 2 kids, expecting, no kids"
                placeholderTextColor="#9a9a9a"
                maxLength={60}
              />

              <Text style={s.label}>Religion or belief (up to {faithMax(profile.accountType)})</Text>
              <View style={s.wrap}>
                {FAITHS.slice(0, FAITH_PREVIEW_COUNT).map((opt) => {
                  const sel = parseFaiths(faith).includes(opt);
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[s.vibeChip, sel && s.vibeChipActive]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setFaith((cur) => toggleFaith(cur, opt, faithMax(profile.accountType)));
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.vibeChipText, sel && { color: "#fff" }]}>{opt}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TouchableOpacity
                style={s.faithMoreButton}
                onPress={() => setShowMoreFaiths((current) => !current)}
                accessibilityRole="button"
                accessibilityState={{ expanded: showMoreFaiths }}
                accessibilityLabel={showMoreFaiths ? "Show fewer religion options" : "Show more religion options"}
              >
                <Text style={s.faithMoreText}>
                  {showMoreFaiths
                    ? "Show less"
                    : `Show more${
                        FAITHS.slice(FAITH_PREVIEW_COUNT).filter((option) =>
                          parseFaiths(faith).includes(option),
                        ).length
                          ? ` (${
                              FAITHS.slice(FAITH_PREVIEW_COUNT).filter((option) =>
                                parseFaiths(faith).includes(option),
                              ).length
                            } selected)`
                          : ""
                      }`}
                </Text>
                <Feather
                  name={showMoreFaiths ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={activeColors().primary}
                />
              </TouchableOpacity>
              {showMoreFaiths ? (
                <View style={s.wrap}>
                  {FAITHS.slice(FAITH_PREVIEW_COUNT).map((opt) => {
                    const sel = parseFaiths(faith).includes(opt);
                    return (
                      <TouchableOpacity
                        key={opt}
                        style={[s.vibeChip, sel && s.vibeChipActive]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setFaith((cur) => toggleFaith(cur, opt, faithMax(profile.accountType)));
                        }}
                        activeOpacity={0.8}
                      >
                        <Text style={[s.vibeChipText, sel && { color: "#fff" }]}>{opt}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}
            </CollapsibleSection>
          )}

          {/* Our Story Q&A — couple / duo / group accounts */}
          {!isBusiness && (
            <CollapsibleSection title="Our Story" subtitle="A few prompts about your story">
              <Text style={[s.label, { marginTop: 18 }]}>Our Story</Text>
              <Text style={s.qaHint}>
                Share a little about your story. Up to {DUO_MAX_ANSWER} characters each — all optional.
              </Text>
              {duoQuestions(profile.accountType).map((q, i) => (
                <View key={i} style={s.qaItem}>
                  <Text style={s.qaQuestion}>{q}</Text>
                  <TextInput
                    style={s.input}
                    value={duoAnswers[i]}
                    onChangeText={(t) =>
                      setDuoAnswers((cur) => {
                        const next = [...cur];
                        next[i] = t;
                        return next;
                      })
                    }
                    placeholder="Your answer…"
                    placeholderTextColor={activeColors().mutedForeground}
                    maxLength={DUO_MAX_ANSWER}
                  />
                  <Text style={s.aboutCounter}>
                    {duoAnswers[i].length}/{DUO_MAX_ANSWER}
                  </Text>
                </View>
              ))}
            </CollapsibleSection>
          )}

          {/* Vibe & looking for */}
          <CollapsibleSection title="Vibe & what you're looking for" subtitle="Your vibe and the connections you want">
          {/* Vibe */}
          <Text style={s.label}>Your vibe</Text>
          <Text style={s.vibeHint}>Pick up to 3 that fit you.</Text>
          <View style={s.wrap}>
            {VIBES.map((v) => {
              const sel = vibes.includes(v.label);
              return (
                <TouchableOpacity
                  key={v.label}
                  style={[s.vibeChip, sel && s.vibeChipActive]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setVibes((cur) =>
                      cur.includes(v.label)
                        ? cur.filter((x) => x !== v.label)
                        : cur.length >= 3
                          ? cur
                          : [...cur, v.label],
                    );
                  }}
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
                    sel && { borderColor: activeColors().border, backgroundColor: "rgba(76,41,179,0.1)" }
                  ]}
                  onPress={() => toggle(matchTypes, setMatchTypes, m.id)}
                  activeOpacity={0.8}
                >
                  <View style={[s.matchIcon, { backgroundColor: m.color + "20" }]}>
                    <Feather name={m.icon as any} size={16} color={m.color} />
                  </View>
                  <Text style={[s.matchLabel, { color: sel ? "#4C29B3" : "rgba(0,0,0,0.56)" }]}>{m.label}</Text>
                  {sel && <Feather name="check-circle" size={15} color="#4C29B3" />}
                </TouchableOpacity>
              );
            })}
          </View>

          </CollapsibleSection>

          {/* Interests */}
          <CollapsibleSection title="Interests" subtitle="What you love and what you want to share">
          <Text style={s.label}>Interests <Text style={s.labelCount}>({interests.length})</Text></Text>
          <View style={s.wrap}>
            {(showAllInterests
              ? ALL_INTERESTS
              : [
                  ...ALL_INTERESTS.slice(0, INTERESTS_PREVIEW_COUNT),
                  ...interests.filter((i) => !ALL_INTERESTS.slice(0, INTERESTS_PREVIEW_COUNT).includes(i)),
                ]
            ).map((interest) => {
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
          <TouchableOpacity onPress={() => setShowAllInterests((v) => !v)} activeOpacity={0.7} style={s.showMoreBtn}>
            <Text style={s.showMoreText}>
              {showAllInterests ? "Show less" : `Show more (${ALL_INTERESTS.length - INTERESTS_PREVIEW_COUNT})`}
            </Text>
            <Feather name={showAllInterests ? "chevron-up" : "chevron-down"} size={15} color="#4C29B3" />
          </TouchableOpacity>

          {/* Matching interests */}
          <Text style={s.label}>
            Looking to match on <Text style={s.labelCount}>({matchingInterests.length})</Text>
          </Text>
          <Text style={s.qaHint}>Interests you most want to share with the couples you meet.</Text>
          <View style={s.wrap}>
            {(showAllMatchingInterests
              ? ALL_INTERESTS
              : [
                  ...ALL_INTERESTS.slice(0, INTERESTS_PREVIEW_COUNT),
                  ...matchingInterests.filter((i) => !ALL_INTERESTS.slice(0, INTERESTS_PREVIEW_COUNT).includes(i)),
                ]
            ).map((interest) => {
              const sel = matchingInterests.includes(interest);
              return (
                <TouchableOpacity
                  key={`mi-${interest}`}
                  style={[s.chip, sel && s.chipActive]}
                  onPress={() => toggle(matchingInterests, setMatchingInterests, interest)}
                  activeOpacity={0.8}
                >
                  <Text style={[s.chipText, sel && { color: "#fff" }]}>{interest}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity onPress={() => setShowAllMatchingInterests((v) => !v)} activeOpacity={0.7} style={s.showMoreBtn}>
            <Text style={s.showMoreText}>
              {showAllMatchingInterests ? "Show less" : `Show more (${ALL_INTERESTS.length - INTERESTS_PREVIEW_COUNT})`}
            </Text>
            <Feather name={showAllMatchingInterests ? "chevron-up" : "chevron-down"} size={15} color="#4C29B3" />
          </TouchableOpacity>

          </CollapsibleSection>

          {/* Location, careers & availability */}
          <CollapsibleSection title="Location, work & availability" subtitle="Where you are, what you do and when you're free">
          {/* Location */}
          <Text style={s.label}>Location</Text>
          <Text style={s.qaHint}>Your neighbourhood or area, shown on your profile.</Text>
          <TextInput
            style={s.input}
            value={location}
            onChangeText={setLocation}
            placeholder="e.g. Clapham, South London"
            placeholderTextColor={activeColors().mutedForeground}
            autoCapitalize="words"
          />

          {/* Careers — one per person */}
          <Text style={s.label}>Careers</Text>
          <Text style={s.qaHint}>
            {careerMembers.length > 1
              ? "Let others know what each of you does. Pick the closest match, add your own, or keep it private."
              : "Let others know what you do. Pick the closest match, add your own, or keep it private."}
          </Text>
          {careerMembers.map((m) => {
            const sel = careerSel[m.i] ?? "";
            return (
              <View key={m.i} style={s.careerMember}>
                <Text style={s.careerMemberLabel}>{m.name}'s career</Text>
                <View style={s.wrap}>
                  {[...CAREERS, CAREER_OTHER, CAREER_PREFER_NOT].map((career) => {
                    const active = sel === career;
                    return (
                      <TouchableOpacity
                        key={career}
                        style={[s.chip, active && s.chipActive]}
                        onPress={() => selectCareer(m.i, career)}
                        activeOpacity={0.8}
                      >
                        <Text style={[s.chipText, active && { color: "#fff" }]}>{career}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {sel === CAREER_OTHER && (
                  <View style={s.careerOtherWrap}>
                    <TextInput
                      style={s.input}
                      placeholder="Type a career"
                      placeholderTextColor={activeColors().mutedForeground}
                      value={careerOther[m.i] ?? ""}
                      onChangeText={(t) => setCareerOtherText(m.i, t)}
                      maxLength={CAREER_OTHER_MAX}
                      autoCapitalize="words"
                      returnKeyType="done"
                    />
                    <Text style={s.aboutCounter}>{(careerOther[m.i] ?? "").length}/{CAREER_OTHER_MAX}</Text>
                  </View>
                )}
              </View>
            );
          })}

          {/* Availability */}
          <Text style={s.label}>When you're free <Text style={s.labelCount}>({availability.length})</Text></Text>
          <View style={s.wrap}>
            {AVAILABILITY_OPTIONS.map((slot) => {
              const sel = availability.includes(slot);
              return (
                <TouchableOpacity
                  key={slot}
                  style={[s.chip, sel && { backgroundColor: "#248B3E", borderColor: activeColors().border}]}
                  onPress={() => toggle(availability, setAvailability, slot)}
                  activeOpacity={0.8}
                >
                  <Text style={[s.chipText, sel && { color: "#fff" }]}>{slot}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          </CollapsibleSection>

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

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  content: { padding: 16, paddingBottom: 60, gap: 10 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 10 },
  inviteSection: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    backgroundColor: c.card,
    padding: 16,
    marginBottom: 8,
  },
  inviteTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: c.text },
  inviteSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
    marginTop: 5,
  },
  inviteHint: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
    marginTop: 12,
  },
  inviteStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 11,
    borderRadius: 12,
    backgroundColor: "rgba(76,41,179,0.07)",
    marginTop: 12,
  },
  inviteStatusText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: "Inter_500Medium",
    color: c.text,
  },
  inviteError: {
    color: c.destructive,
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: "Inter_500Medium",
    marginTop: 8,
  },
  inviteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: c.primary,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 14,
  },
  inviteButtonDisabled: { opacity: 0.6 },
  inviteButtonText: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  labelCount: { color: c.mutedForeground, fontFamily: "Inter_500Medium" },
  row: { flexDirection: "row", gap: 10 },
  nameStack: { gap: 10 },
  careerMember: { marginTop: 14 },
  careerMemberLabel: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: c.mutedForeground, marginBottom: 8 },
  careerOtherWrap: { gap: 6, marginTop: 10 },
  readonlyField: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(0,0,0,0.04)",
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  readonlyValue: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  readonlyPlaceholder: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  contactToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  linkRemoveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: "rgba(224,83,61,0.1)",
  },
  linkRemoveText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: "#E0533D" },
  section: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    marginTop: 14,
    overflow: "hidden",
    backgroundColor: c.card,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  sectionSubtitle: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  sectionBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 2,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  input: {
    flex: 1,
    backgroundColor: c.muted,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: c.text,
  },
  aboutInput: { minHeight: 110, paddingTop: 13, lineHeight: 21 },
  aboutCounter: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground, alignSelf: "flex-end", marginTop: 6 },
  qaHint: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 4, marginBottom: 4 },
  showMoreBtn: { alignSelf: "center", marginTop: 10, flexDirection: "row", alignItems: "center", gap: 5 },
  showMoreText: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: "#4C29B3" },
  qaItem: { marginTop: 12 },
  qaQuestion: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text, marginBottom: 7 },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 4 },
  logoPicker: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#F4F4F7",
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoPreview: { width: 84, height: 84, borderRadius: 42 },
  logoEmoji: { fontSize: 38 },
  logoHint: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  logoRemove: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.destructive, marginTop: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  faithMoreButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingVertical: 8,
  },
  faithMoreText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: c.primary,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: c.muted,
    borderWidth: 1,
    borderColor: c.border,
  },
  chipActive: { backgroundColor: c.primary, borderColor: c.border},
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  memberInput: { flex: 1 },
  memberRemove: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.04)",
  },
  addMemberBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10,
    borderWidth: 1, borderColor: c.border,
    backgroundColor: "#F3EEFE",
  },
  addMemberText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.primary },
  vibeHint: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: -4, marginBottom: 10 },
  vibeChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 13, paddingVertical: 9, borderRadius: 10,
    backgroundColor: c.muted,
    borderWidth: 1, borderColor: c.border,
  },
  vibeChipActive: { backgroundColor: c.primary, borderColor: c.border},
  vibeChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  budgetToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
  },
  budgetToggleLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
  budgetToggleHint: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  matchGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  matchCard: {
    width: "47.5%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    backgroundColor: c.muted,
    borderColor: c.border,
  },
  matchIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  matchLabel: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold" },
  linksHint: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground, marginTop: -2 },
  linkChips: { gap: 8, paddingVertical: 4 },
  linkChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
    backgroundColor: c.muted,
    borderWidth: 1, borderColor: c.border,
  },
  linkChipActive: { backgroundColor: c.primary, borderColor: c.border},
  linkChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.primary },
  linkChipTextActive: { color: "#FFFFFF" },
  linkInputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  linkInput: { flex: 1 },
  linkAddBtn: {
    width: 48, height: 48, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
    backgroundColor: c.primary,
  },
  linkAddBtnDisabled: { backgroundColor: "rgba(76,41,179,0.4)" },
  linkList: { gap: 8, marginTop: 4 },
  linkRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 12, paddingVertical: 11, borderRadius: 12,
    backgroundColor: "#F4F0FF",
    borderWidth: 1, borderColor: c.border,
  },
  linkRowText: { flex: 1 },
  linkRowLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  linkRowUrl: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  saveBtn: { marginTop: 24, borderRadius: 14, overflow: "hidden" },
  saveBtnSolid: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, backgroundColor: c.primary },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));
