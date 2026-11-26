import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { clerkAvailable, clerkModule } from "@/lib/clerk";
import { passwordIssue } from "@/utils/auth";

function ClerkAcceptInvite() {
  const clerk = clerkModule!;
  const { signUp, errors, fetchStatus } = clerk.useSignUp();
  const { acceptTerms } = useApp();
  const router = useRouter();
  const params = useLocalSearchParams<{ ticket?: string; __clerk_ticket?: string }>();
  const rawTicket = params.ticket ?? params.__clerk_ticket;
  const ticket = Array.isArray(rawTicket) ? rawTicket[0] : rawTicket;

  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const submitting = fetchStatus === "fetching";
  const verifying =
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address") &&
    signUp.missingFields.length === 0;

  async function finishJoin() {
    acceptTerms();
    await signUp.finalize({ navigate: () => router.replace("/") });
  }

  async function handleJoin() {
    if (submitting) return;
    setError(null);
    if (!ticket) {
      setError("This invitation link is missing its secure code. Ask the account owner to resend it.");
      return;
    }
    const passwordError = passwordIssue(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (!acceptedTerms) {
      setError("Please accept the Terms & Conditions and Privacy Policy.");
      return;
    }

    const { error: createError } = await signUp.create({
      strategy: "ticket",
      ticket,
      password,
      legalAccepted: true,
    });
    if (createError) {
      setError(createError.message || "This invitation is no longer valid. Ask the owner to resend it.");
      return;
    }
    if (signUp.status === "complete") {
      await finishJoin();
      return;
    }
    if (signUp.unverifiedFields.includes("email_address")) {
      const { error: codeError } = await signUp.verifications.sendEmailCode();
      if (codeError) {
        setError(codeError.message || "Could not send a verification code.");
      }
      return;
    }
    setError("The invitation could not be completed. Ask the account owner to send a new one.");
  }

  async function handleVerify() {
    if (submitting) return;
    setError(null);
    const { error: verifyError } = await signUp.verifications.verifyEmailCode({
      code: code.trim(),
    });
    if (verifyError) {
      setError(verifyError.message || "That verification code did not work.");
      return;
    }
    if (signUp.status === "complete") await finishJoin();
  }

  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? Math.max(67, insets.top) : insets.top;
  const bottomInset = Platform.OS === "web" ? Math.max(34, insets.bottom) : insets.bottom;

  return (
    <View style={[s.container, { paddingTop: topInset }]}>
      <KeyboardAvoidingView behavior="padding" style={s.flex}>
        <ScrollView
          contentContainerStyle={[s.content, { paddingBottom: bottomInset + 32 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.brand}>
            <LinearGradient
              colors={["#4C29B3", "#34659E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.logo}
            >
              <Feather name="heart" size={25} color="#FFFFFF" />
            </LinearGradient>
            <Text style={s.brandName}>DuoDate</Text>
            <Text style={s.subtitle}>
              Create your own login to join the shared profile.
            </Text>
          </View>

          {verifying ? (
            <View style={s.form}>
              <Text style={s.title}>Verify your email</Text>
              <Text style={s.helper}>Enter the code sent to the invited email address.</Text>
              <Text style={s.label}>Verification code</Text>
              <TextInput
                style={s.input}
                value={code}
                onChangeText={setCode}
                placeholder="123456"
                placeholderTextColor={activeColors().mutedForeground}
                keyboardType="number-pad"
                autoComplete="one-time-code"
              />
              {(error ?? errors?.fields?.code?.message) && (
                <Text style={s.error}>{error ?? errors?.fields?.code?.message}</Text>
              )}
              <TouchableOpacity
                style={s.primaryButton}
                onPress={handleVerify}
                disabled={submitting}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={["#4C29B3", "#34659E"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={s.primaryGradient}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={s.primaryText}>Verify and join</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => signUp.verifications.sendEmailCode()}
                style={s.secondaryButton}
              >
                <Text style={s.link}>Send a new code</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={s.form}>
              <Text style={s.title}>Accept your invitation</Text>
              <Text style={s.helper}>
                Set a password for your individual DuoDate login. It will not be shared with the profile owner.
              </Text>
              <Text style={s.label}>Password</Text>
              <View style={s.passwordWrap}>
                <TextInput
                  style={[s.input, s.passwordInput]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="At least 8 characters"
                  placeholderTextColor={activeColors().mutedForeground}
                  secureTextEntry={!showPassword}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={s.eye}
                  onPress={() => setShowPassword((value) => !value)}
                  accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                >
                  <Feather
                    name={showPassword ? "eye-off" : "eye"}
                    size={18}
                    color={activeColors().mutedForeground}
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={s.termsRow}
                onPress={() => setAcceptedTerms((value) => !value)}
                activeOpacity={0.8}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: acceptedTerms }}
              >
                <View style={[s.checkbox, acceptedTerms && s.checkboxChecked]}>
                  {acceptedTerms && <Feather name="check" size={13} color="#FFFFFF" />}
                </View>
                <Text style={s.termsText}>
                  I agree to the{" "}
                  <Text style={s.link} onPress={() => router.push("/legal/terms")}>
                    Terms & Conditions
                  </Text>
                  {" "}and{" "}
                  <Text style={s.link} onPress={() => router.push("/legal/privacy")}>
                    Privacy Policy
                  </Text>
                  .
                </Text>
              </TouchableOpacity>

              {error && <Text style={s.error}>{error}</Text>}
              {!ticket && (
                <Text style={s.error}>
                  This link does not include an invitation. Ask the account owner to resend it.
                </Text>
              )}
              <TouchableOpacity
                style={s.primaryButton}
                onPress={handleJoin}
                disabled={submitting || !ticket}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={["#4C29B3", "#34659E"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={s.primaryGradient}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={s.primaryText}>Create login and join</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}

          <View nativeID="clerk-captcha" />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function OfflineInvitation() {
  return (
    <View style={s.container}>
      <View style={s.offlineContent}>
        <Feather name="wifi-off" size={30} color={activeColors().mutedForeground} />
        <Text style={s.title}>Open this invitation in DuoDate</Text>
        <Text style={s.helper}>
          Invitations require an internet-connected app sign-in. Offline preview accounts cannot accept invitations.
        </Text>
      </View>
    </View>
  );
}

export default function AcceptInviteScreen() {
  return clerkAvailable ? <ClerkAcceptInvite /> : <OfflineInvitation />;
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 28 },
  brand: { alignItems: "center", marginBottom: 34 },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  brandName: { fontSize: 29, fontFamily: "Inter_700Bold", color: c.text },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: c.mutedForeground,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 6,
    maxWidth: 290,
  },
  form: { width: "100%" },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", color: c.text },
  helper: {
    fontSize: 14,
    lineHeight: 21,
    color: c.mutedForeground,
    fontFamily: "Inter_400Regular",
    marginTop: 8,
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: c.mutedForeground,
    marginBottom: 8,
    marginTop: 18,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: c.text,
    fontFamily: "Inter_400Regular",
    backgroundColor: c.card,
  },
  passwordWrap: { flexDirection: "row", alignItems: "center", position: "relative" },
  passwordInput: { flex: 1, paddingRight: 48 },
  eye: { position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" },
  termsRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 18 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: { backgroundColor: c.primary, borderColor: c.primary },
  termsText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: c.mutedForeground,
    fontFamily: "Inter_400Regular",
  },
  link: { color: c.primary, fontFamily: "Inter_600SemiBold" },
  error: {
    color: c.destructive,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 12,
    fontFamily: "Inter_400Regular",
  },
  primaryButton: { marginTop: 23, borderRadius: 14, overflow: "hidden" },
  primaryGradient: { paddingVertical: 16, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_700Bold" },
  secondaryButton: { alignItems: "center", paddingVertical: 15 },
  offlineContent: { flex: 1, justifyContent: "center", alignItems: "center", padding: 32, gap: 12 },
}));
