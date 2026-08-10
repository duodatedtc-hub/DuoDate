import PageHeader from "@/components/PageHeader";
import { activeColors, themed } from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface MemberOption {
  key: string;
  name: string;
  email?: string;
}

/**
 * Per-member password change. Each individual holder of a shared account
 * changes only their own password — credentials are stored per email, so no
 * other member's login is affected.
 */
export default function ChangePasswordScreen() {
  const router = useRouter();
  const { profile, verifyCredentials, saveCredentials, isPasswordRegistered } = useApp();

  const members = useMemo<MemberOption[]>(() => {
    if (!profile) return [];
    const list: MemberOption[] = [{ key: "m1", name: profile.name1 || "Member 1", email: profile.email1 }];
    if (profile.name2 || profile.email2) {
      list.push({ key: "m2", name: profile.name2 || "Member 2", email: profile.email2 });
    }
    // Additional group members (names only — their emails aren't stored on the
    // profile, so they type their login email themselves).
    (profile.groupMembers ?? []).forEach((n, i) => {
      list.push({ key: `g${i}`, name: n || `Member ${i + 3}` });
    });
    return list;
  }, [profile]);

  const [memberKey, setMemberKey] = useState(members[0]?.key ?? "m1");
  const member = members.find((m) => m.key === memberKey) ?? members[0];
  const [emailInput, setEmailInput] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const email = (member?.email ?? emailInput).trim().toLowerCase();

  function toggleShow(k: string) {
    setShow((p) => ({ ...p, [k]: !p[k] }));
  }

  async function handleSubmit() {
    if (submitting) return;
    if (!email) {
      Alert.alert("Email needed", "Enter the login email for this member.");
      return;
    }
    if (!current) {
      Alert.alert("Current password needed", "Enter your current password to confirm it's you.");
      return;
    }
    if (next.length < 8) {
      Alert.alert("Too short", "Your new password needs at least 8 characters.");
      return;
    }
    if (next !== confirm) {
      Alert.alert("Doesn't match", "Your new password and confirmation don't match.");
      return;
    }
    if (next === current) {
      Alert.alert("Same password", "Your new password must be different from your current one.");
      return;
    }
    setSubmitting(true);
    try {
      const ok = await verifyCredentials(email, current);
      if (!ok) {
        Alert.alert("Incorrect password", "That current password doesn't match this member's login.");
        return;
      }
      if (await isPasswordRegistered(next)) {
        Alert.alert(
          "Password in use",
          "That password is already used by an account holder on DuoDate. Choose something unique — try adding a word or number."
        );
        return;
      }
      await saveCredentials([{ email, password: next }]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Password updated", `${member?.name ?? "Your"} login password has been changed.`, [
        { text: "Done", onPress: () => router.back() },
      ]);
      setCurrent("");
      setNext("");
      setConfirm("");
    } finally {
      setSubmitting(false);
    }
  }

  function pwField(
    label: string,
    value: string,
    setValue: (t: string) => void,
    key: string,
    placeholder: string
  ) {
    return (
      <>
        <Text style={s.label}>{label}</Text>
        <View style={s.pwWrap}>
          <TextInput
            style={[s.input, { flex: 1, marginBottom: 0 }]}
            value={value}
            onChangeText={setValue}
            placeholder={placeholder}
            placeholderTextColor={activeColors().mutedForeground}
            secureTextEntry={!show[key]}
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={s.pwEye}
            onPress={() => toggleShow(key)}
            hitSlop={8}
            accessibilityLabel={show[key] ? "Hide password" : "Show password"}
          >
            <Feather name={show[key] ? "eye-off" : "eye"} size={18} color={activeColors().mutedForeground} />
          </TouchableOpacity>
        </View>
      </>
    );
  }

  return (
    <View style={s.container}>
      <PageHeader title="Change Password" subtitle="Each member updates their own login" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={s.intro}>
            Passwords are personal to each account holder. Changing yours doesn't affect anyone
            else on this shared account, and other members can't see or change your password.
          </Text>

          {members.length > 1 && (
            <>
              <Text style={s.label}>Who's changing their password?</Text>
              <View style={s.memberWrap}>
                {members.map((m) => {
                  const sel = m.key === memberKey;
                  return (
                    <TouchableOpacity
                      key={m.key}
                      style={[s.memberChip, sel && s.memberChipActive]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setMemberKey(m.key);
                        setEmailInput("");
                        setCurrent("");
                      }}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.memberChipText, sel && { color: "#fff" }]}>{m.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {member?.email ? (
            <>
              <Text style={s.label}>Login email</Text>
              <View style={s.readonlyField}>
                <Text style={s.readonlyValue}>{member.email}</Text>
                <Feather name="lock" size={15} color={activeColors().mutedForeground} />
              </View>
            </>
          ) : (
            <>
              <Text style={s.label}>Login email</Text>
              <TextInput
                style={s.input}
                value={emailInput}
                onChangeText={setEmailInput}
                placeholder="you@example.com"
                placeholderTextColor={activeColors().mutedForeground}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </>
          )}

          {pwField("Current password", current, setCurrent, "cur", "Your current password")}
          {pwField("New password", next, setNext, "new", "At least 8 characters")}
          {pwField("Confirm new password", confirm, setConfirm, "conf", "Repeat your new password")}

          <TouchableOpacity
            style={[s.submitBtn, submitting && { opacity: 0.6 }]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
          >
            <Feather name="check" size={16} color="#fff" />
            <Text style={s.submitText}>{submitting ? "Updating…" : "Update password"}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = themed((c) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.card },
    content: { padding: 16, paddingBottom: 60 },
    intro: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 19, marginBottom: 6 },
    label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 16, marginBottom: 8 },
    input: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: c.text,
      backgroundColor: c.card,
    },
    pwWrap: { flexDirection: "row", alignItems: "center", position: "relative" },
    pwEye: { position: "absolute", right: 12, top: 0, bottom: 0, justifyContent: "center" },
    memberWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    memberChip: {
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    memberChipActive: { backgroundColor: "#4C29B3", borderColor: "#4C29B3" },
    memberChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
    readonlyField: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      backgroundColor: c.muted,
    },
    readonlyValue: { fontSize: 15, fontFamily: "Inter_400Regular", color: c.text },
    submitBtn: {
      marginTop: 26,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: "#4C29B3",
      borderRadius: 16,
      paddingVertical: 14,
    },
    submitText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  })
);
