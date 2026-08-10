import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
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
import { confirmDialog, notify } from "@/utils/dialog";
import { isAccountNameTaken, suggestAccountName } from "@/utils/accountNames";
import { isValidPassword, PASSWORD_RULE_TEXT } from "@/utils/auth";

const UPGRADE_FEE = "£25";
const MAX_NEW_MEMBERS = 3; // duo (2) + up to 3 = group of 5

interface NewMember {
  key: string;
  name: string;
  email: string;
  password: string;
  idVerified: boolean;
}

function blankMember(): NewMember {
  return { key: Date.now().toString() + Math.random(), name: "", email: "", password: "", idVerified: false };
}

export default function UpgradeToGroupScreen() {
  const insets = useSafeAreaInsets();
  const { profile, updateProfile, saveCredentials, isEmailRegistered, isPasswordRegistered } = useApp();

  const existingName = profile?.accountName?.trim() ?? "";
  const [groupName, setGroupName] = useState(existingName);
  const [members, setMembers] = useState<NewMember[]>([blankMember()]);
  const [submitting, setSubmitting] = useState(false);
  const [shownPw, setShownPw] = useState<Record<string, boolean>>({});

  const isDuo = profile?.accountType === "friends";

  const existingNames = useMemo(
    () => [profile?.name1, profile?.name2].map((n) => n?.trim()).filter(Boolean) as string[],
    [profile?.name1, profile?.name2],
  );

  function setMember(key: string, patch: Partial<NewMember>) {
    setMembers((prev) => prev.map((m) => (m.key === key ? { ...m, ...patch } : m)));
  }

  function addMember() {
    if (members.length >= MAX_NEW_MEMBERS) return;
    Haptics.selectionAsync();
    setMembers((prev) => [...prev, blankMember()]);
  }

  function removeMember(key: string) {
    if (members.length <= 1) return;
    Haptics.selectionAsync();
    setMembers((prev) => prev.filter((m) => m.key !== key));
  }

  function verifyMemberId(key: string) {
    const m = members.find((x) => x.key === key);
    if (!m) return;
    if (m.idVerified) {
      setMember(key, { idVerified: false });
      return;
    }
    const label = m.name.trim() || "this member";
    confirmDialog({
      title: "Verify identity",
      message:
        `To join the group, ${label} must confirm their identity with a government-issued photo ID and a selfie. ` +
        `Confirm once their ID has been checked.`,
      confirmText: "ID verified",
      onConfirm: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setMember(key, { idVerified: true });
      },
    });
  }

  function applyNameSuggestion() {
    const suggestion = suggestAccountName(groupName.trim(), existingName);
    if (suggestion) {
      Haptics.selectionAsync();
      setGroupName(suggestion);
    }
  }

  const trimmedNewNames = members.map((m) => m.name.trim()).filter(Boolean);
  const nameClash = !!groupName.trim() && isAccountNameTaken(groupName.trim(), existingName);
  const allMembersComplete = members.every(
    (m) => !!m.name.trim() && !!m.email.trim() && !!m.password && m.idVerified,
  );
  const canSubmit = trimmedNewNames.length >= 1 && allMembersComplete && !nameClash && !submitting;

  async function handleUpgrade() {
    if (!profile || submitting) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // At least one new member is required to form a group (duo = 2 → group ≥ 3).
    if (trimmedNewNames.length < 1) {
      notify("Add a member", "Add at least one new member to form a group.");
      return;
    }
    if (nameClash) {
      notify("Group name taken", "That group name is already in use. Try the suggested one.");
      return;
    }

    // Every new member must supply a name, email and password. Validate & reserve.
    const credentialEntries: { email: string; password: string }[] = [];
    const seenEmails = new Set<string>();
    const seenPasswords = new Set<string>();
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      const name = m.name.trim();
      const email = m.email.trim();
      const password = m.password;
      const label = name || `Member ${existingNames.length + i + 1}`;
      if (!name || !email || !password) {
        notify("Details required", `Add a name, email and password for ${label}.`);
        return;
      }
      if (!isValidPassword(password)) {
        notify("Weak Password", `${label}'s password must be ${PASSWORD_RULE_TEXT}.`);
        return;
      }
      if (!m.idVerified) {
        notify("ID verification required", `${label} must complete identity verification before joining the group.`);
        return;
      }
      const emailKey = email.toLowerCase();
      if (seenEmails.has(emailKey)) {
        notify("Duplicate email", `${email} is used by more than one member. Each member needs a unique email.`);
        return;
      }
      if (seenPasswords.has(password)) {
        notify("Duplicate password", `Each member needs a unique password. Please give ${label} a different one.`);
        return;
      }
      if (await isEmailRegistered(email)) {
        notify("Email already in use", `${email} is already registered to another account.`);
        return;
      }
      if (await isPasswordRegistered(password)) {
        notify("Password already in use", `${label}'s password is already taken. Please choose a different one.`);
        return;
      }
      seenEmails.add(emailKey);
      seenPasswords.add(password);
      credentialEntries.push({ email, password });
    }

    confirmDialog({
      title: "Upgrade to a group",
      message:
        `Your duo will become a group with ${existingNames.length + trimmedNewNames.length} members. ` +
        `A one-time ${UPGRADE_FEE} upgrade fee applies, processed via your saved payment method. Continue?`,
      confirmText: `Upgrade — ${UPGRADE_FEE}`,
      onConfirm: async () => {
        setSubmitting(true);
        try {
          if (credentialEntries.length) await saveCredentials(credentialEntries);
          updateProfile({
            accountType: "group",
            groupMembers: [...(profile.groupMembers ?? []), ...trimmedNewNames],
            accountName: groupName.trim() || profile.accountName,
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          notify("You're now a group!", "Your account has been upgraded. Welcome to group life.");
          router.back();
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  if (!isDuo) {
    return (
      <View style={s.container}>
        <PageHeader title="Upgrade to Group" />
        <View style={s.blocked}>
          <View style={s.blockedIcon}>
            <Feather name="users" size={22} color="#4C29B3" />
          </View>
          <Text style={s.blockedTitle}>Duo accounts only</Text>
          <Text style={s.blockedSub}>
            {profile?.accountType === "group"
              ? "You're already a group account."
              : "Only duo accounts can be upgraded to a group."}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <PageHeader title="Upgrade to Group" subtitle="Add members and grow your duo" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={s.intro}>
            Turn your duo into a group by adding new members. Groups can have up to
            5 people in total and unlock group-wide matching and experiences. Every
            new member must verify their identity before they can join.
          </Text>

          {/* Current members */}
          <View style={s.card}>
            <Text style={s.cardLabel}>Current members</Text>
            <View style={s.chipRow}>
              {existingNames.map((n) => (
                <View key={n} style={s.chip}>
                  <Feather name="user" size={12} color="#4C29B3" />
                  <Text style={s.chipText}>{n}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Group name */}
          <View style={s.card}>
            <Text style={s.cardLabel}>Group Name (optional)</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. The Powerpuff Girls, Wu Tang Clan"
              placeholderTextColor={activeColors().mutedForeground}
              value={groupName}
              onChangeText={setGroupName}
              autoCapitalize="words"
            />
            {nameClash && (
              <View style={s.warnRow}>
                <Text style={s.warnText}>That name is taken.</Text>
                <TouchableOpacity onPress={applyNameSuggestion} hitSlop={8}>
                  <Text style={s.warnAction}>Use suggestion</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* New members */}
          <View style={s.card}>
            <View style={s.cardHeadRow}>
              <Text style={s.cardLabel}>New members</Text>
              <Text style={s.cardHint}>{existingNames.length + trimmedNewNames.length} / 5</Text>
            </View>
            {members.map((m, i) => (
              <View key={m.key} style={[s.memberBlock, i > 0 && s.memberBlockTop]}>
                <View style={s.memberHead}>
                  <Text style={s.memberTitle}>Member {existingNames.length + i + 1}</Text>
                  {members.length > 1 && (
                    <TouchableOpacity onPress={() => removeMember(m.key)} hitSlop={8}>
                      <Feather name="x" size={16} color="rgba(0,0,0,0.4)" />
                    </TouchableOpacity>
                  )}
                </View>
                <TextInput
                  style={s.input}
                  placeholder="First name"
                  placeholderTextColor={activeColors().mutedForeground}
                  value={m.name}
                  onChangeText={(t) => setMember(m.key, { name: t })}
                  autoCapitalize="words"
                />
                <TextInput
                  style={[s.input, s.inputSpaced]}
                  placeholder="Email (for their login)"
                  placeholderTextColor={activeColors().mutedForeground}
                  value={m.email}
                  onChangeText={(t) => setMember(m.key, { email: t })}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <TextInput
                    style={[s.input, s.inputSpaced, { flex: 1 }]}
                    placeholder="Password"
                    placeholderTextColor={activeColors().mutedForeground}
                    value={m.password}
                    onChangeText={(t) => setMember(m.key, { password: t })}
                    secureTextEntry={!shownPw[m.key]}
                  />
                  <TouchableOpacity
                    style={{ position: "absolute", right: 12, top: 0, bottom: 0, justifyContent: "center" }}
                    onPress={() => setShownPw((p) => ({ ...p, [m.key]: !p[m.key] }))}
                    hitSlop={8}
                    accessibilityLabel={shownPw[m.key] ? "Hide password" : "Show password"}
                  >
                    <Feather name={shownPw[m.key] ? "eye-off" : "eye"} size={17} color={activeColors().mutedForeground} />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  style={[s.verifyRow, m.idVerified && s.verifyRowDone]}
                  activeOpacity={0.85}
                  onPress={() => verifyMemberId(m.key)}
                >
                  <Feather
                    name={m.idVerified ? "check-circle" : "shield"}
                    size={15}
                    color={m.idVerified ? "#1E7A4C" : "#4C29B3"}
                  />
                  <Text style={[s.verifyRowText, m.idVerified && s.verifyRowTextDone]}>
                    {m.idVerified ? "Identity verified" : "Verify identity (ID required)"}
                  </Text>
                  {!m.idVerified && <Feather name="chevron-right" size={15} color="rgba(0,0,0,0.35)" />}
                </TouchableOpacity>
              </View>
            ))}
            {members.length < MAX_NEW_MEMBERS && (
              <TouchableOpacity style={s.addRow} onPress={addMember} activeOpacity={0.8}>
                <Feather name="plus" size={16} color="#4C29B3" />
                <Text style={s.addText}>Add another member</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Payment */}
          <View style={s.card}>
            <View style={s.payRow}>
              <View style={s.payIcon}>
                <Feather name="credit-card" size={16} color="#B3622E" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Group upgrade fee</Text>
                <Text style={s.sub}>One-time charge to your saved payment method</Text>
              </View>
              <Text style={s.payAmount}>{UPGRADE_FEE}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[s.cta, !canSubmit && s.ctaDisabled]}
            activeOpacity={0.9}
            disabled={!canSubmit}
            onPress={handleUpgrade}
          >
            <Feather name="users" size={16} color="#fff" />
            <Text style={s.ctaText}>Upgrade to Group — {UPGRADE_FEE}</Text>
          </TouchableOpacity>

          <Text style={[s.note, { marginBottom: insets.bottom + 12 }]}>
            Upgrading is permanent for this account. Your matches, posts and
            circles stay with you.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  content: { padding: 16, gap: 14 },
  intro: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 19, paddingHorizontal: 4 },
  card: { backgroundColor: c.card, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: c.border, gap: 10 },
  cardHeadRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  cardHint: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(76,41,179,0.18)",
    backgroundColor: "rgba(76,41,179,0.06)",
  },
  chipText: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: c.text },
  input: {
    borderWidth: 1, borderColor: c.border, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 13,
    fontFamily: "Inter_400Regular", color: c.text,
  },
  inputSpaced: { marginTop: 8 },
  memberBlock: { gap: 0 },
  memberBlockTop: { marginTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(76,41,179,0.34)", paddingTop: 14 },
  memberHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  memberTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  verifyRow: {
    flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8,
    paddingHorizontal: 12, paddingVertical: 11, borderRadius: 12,
    borderWidth: 1, borderColor: "rgba(76,41,179,0.28)", backgroundColor: "rgba(76,41,179,0.05)",
  },
  verifyRowDone: { borderColor: "rgba(30,122,76,0.3)", backgroundColor: "rgba(30,122,76,0.08)" },
  verifyRowText: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.primary },
  verifyRowTextDone: { color: "#1E7A4C" },
  addRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8 },
  addText: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: c.primary },
  warnRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 2 },
  warnText: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.destructive },
  warnAction: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.primary },
  payRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  payIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(179,98,46,0.12)" },
  label: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: c.text },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  payAmount: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: c.text },
  cta: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: c.primary, borderRadius: 16, paddingVertical: 15, marginTop: 2,
  },
  ctaDisabled: { opacity: 0.45 },
  ctaText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  note: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 18, paddingHorizontal: 4 },
  blocked: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 10 },
  blockedIcon: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(76,41,179,0.1)" },
  blockedTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text },
  blockedSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", lineHeight: 19 },
}));
