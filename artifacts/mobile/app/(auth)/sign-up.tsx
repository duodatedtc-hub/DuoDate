import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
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
import { useAuth } from "@/context/AuthContext";
import { clerkAvailable, clerkModule } from "@/lib/clerk";
import { passwordIssue } from "@/utils/auth";
import { setPendingSignupCredentials, clearPendingSignupCredentials } from "@/lib/signupCredentials";

/** Real server auth (Clerk email + password with email code verification). */
function ClerkSignUpForm() {
  const clerk = clerkModule!;
  const { signUp, errors, fetchStatus } = clerk.useSignUp();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submitting = fetchStatus === "fetching";
  const verifying =
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address") &&
    signUp.missingFields.length === 0;

  async function handleSignUp() {
    if (submitting) return;
    setError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    const pwIssue = passwordIssue(password);
    if (pwIssue) {
      setError(pwIssue);
      return;
    }
    const { error: err } = await signUp.password({
      emailAddress: trimmedEmail,
      password,
    });
    if (err) {
      setError(
        errors?.fields?.emailAddress?.message ??
          errors?.fields?.password?.message ??
          "Could not create account.",
      );
      return;
    }
    await signUp.verifications.sendEmailCode();
  }

  async function handleVerify() {
    if (submitting) return;
    setError(null);
    await signUp.verifications.verifyEmailCode({ code: code.trim() });
    if (signUp.status === "complete") {
      // Only remember credentials (in memory only) once the account really
      // exists, so an abandoned sign-up can't leak into another session.
      setPendingSignupCredentials(email.trim(), password);
      await signUp.finalize({
        navigate: () => {
          router.replace("/");
        },
      });
    } else {
      setError("That code didn't work. Check it and try again.");
    }
  }

  if (verifying) {
    return (
      <AuthShell tagline="Check your email for a 6-digit code.">
        <View style={ss.form}>
          <Text style={ss.label}>Verification code</Text>
          <TextInput
            style={ss.input}
            value={code}
            onChangeText={setCode}
            placeholder="123456"
            placeholderTextColor={activeColors().mutedForeground}
            keyboardType="number-pad"
            autoComplete="one-time-code"
          />
          {(error ?? errors?.fields?.code?.message) && (
            <Text style={ss.error}>{error ?? errors?.fields?.code?.message}</Text>
          )}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleVerify}
            disabled={submitting}
            style={ss.primaryBtn}
          >
            <LinearGradient
              colors={["#4C29B3", "#34659E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={ss.primaryGrad}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={ss.primaryText}>Verify Email</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => signUp.verifications.sendEmailCode()}
            style={ss.resend}
          >
            <Text style={ss.footerLink}>Send a new code</Text>
          </TouchableOpacity>
        </View>
      </AuthShell>
    );
  }

  return (
    <AuthShell tagline="Create your account to get started.">
      <SignUpFields
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        error={error}
        submitting={submitting}
        onSubmit={handleSignUp}
      />
      {/* Clerk bot protection mount point (web) */}
      <View nativeID="clerk-captcha" />
    </AuthShell>
  );
}

/** Local fallback (Android Expo Go — Clerk needs a development build). */
function LocalSignUpForm() {
  const { saveCredentials, isEmailRegistered, isPasswordRegistered } = useApp();
  const { signInLocal } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSignUp() {
    if (submitting) return;
    setError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    const pwIssue = passwordIssue(password);
    if (pwIssue) {
      setError(pwIssue);
      return;
    }
    setSubmitting(true);
    try {
      if (await isEmailRegistered(trimmedEmail)) {
        setError("That email is already in use.");
        return;
      }
      if (await isPasswordRegistered(password)) {
        setError("That password is already in use. Please choose another.");
        return;
      }
      await saveCredentials([{ email: trimmedEmail, password }]);
      setPendingSignupCredentials(trimmedEmail, password);
      await signInLocal(trimmedEmail);
      router.replace("/");
    } catch (_) {
      clearPendingSignupCredentials();
      setError("Could not create account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell tagline="Create your account to get started.">
      <SignUpFields
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        error={error}
        submitting={submitting}
        onSubmit={handleSignUp}
      />
      <Text style={ss.notice}>
        You're using DuoDate in offline preview mode on this device. Your
        account lives on this phone only for now.
      </Text>
    </AuthShell>
  );
}

function SignUpFields(props: {
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  error: string | null;
  submitting: boolean;
  onSubmit: () => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <View style={ss.form}>
      <Text style={ss.label}>Email</Text>
      <TextInput
        style={ss.input}
        value={props.email}
        onChangeText={props.setEmail}
        placeholder="you@example.com"
        placeholderTextColor={activeColors().mutedForeground}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />

      <Text style={ss.label}>Password</Text>
      <View style={ss.pwWrap}>
        <TextInput
          style={[ss.input, { flex: 1, marginBottom: 0 }]}
          value={props.password}
          onChangeText={props.setPassword}
          placeholder="At least 8 characters"
          placeholderTextColor={activeColors().mutedForeground}
          secureTextEntry={!showPassword}
          autoComplete="password-new"
        />
        <TouchableOpacity
          style={ss.pwEye}
          onPress={() => setShowPassword((v) => !v)}
          hitSlop={8}
          accessibilityLabel={showPassword ? "Hide password" : "Show password"}
        >
          <Feather
            name={showPassword ? "eye-off" : "eye"}
            size={18}
            color={activeColors().mutedForeground}
          />
        </TouchableOpacity>
      </View>

      {props.error && <Text style={ss.error}>{props.error}</Text>}

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={props.onSubmit}
        disabled={props.submitting}
        style={ss.primaryBtn}
      >
        <LinearGradient
          colors={["#4C29B3", "#34659E"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={ss.primaryGrad}
        >
          {props.submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={ss.primaryText}>Create Account</Text>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

function AuthShell({
  tagline,
  children,
}: {
  tagline: string;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[ss.container, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        behavior="padding"
        style={ss.flex}
      >
        <ScrollView
          contentContainerStyle={[ss.scroll, { paddingBottom: insets.bottom + 32 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={ss.logoWrap}>
            <LinearGradient
              colors={["#4C29B3", "#34659E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={ss.logoBadge}
            >
              <Feather name="heart" size={26} color="#fff" />
            </LinearGradient>
            <Text style={ss.brand}>DuoDate</Text>
            <Text style={ss.tagline}>{tagline}</Text>
          </View>

          {children}

          <View style={ss.footer}>
            <Text style={ss.footerText}>Already have an account?</Text>
            <Link href="/(auth)/sign-in" asChild>
              <TouchableOpacity>
                <Text style={ss.footerLink}>Sign in</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

export default function SignUpScreen() {
  return clerkAvailable ? <ClerkSignUpForm /> : <LocalSignUpForm />;
}

const ss = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 28 },
  logoWrap: { alignItems: "center", marginBottom: 40 },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  brand: {
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    color: c.text,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 14,
    color: c.mutedForeground,
    marginTop: 6,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 20,
  },
  form: { width: "100%" },
  label: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: c.mutedForeground,
    marginBottom: 8,
    marginTop: 14,
  },
  pwWrap: { flexDirection: "row", alignItems: "center", position: "relative", marginBottom: 14 },
  pwEye: { position: "absolute", right: 12, top: 0, bottom: 0, justifyContent: "center" },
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
  error: {
    color: c.destructive,
    fontSize: 13,
    marginTop: 12,
    fontFamily: "Inter_400Regular",
  },
  notice: {
    color: c.mutedForeground,
    fontSize: 12,
    marginTop: 16,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
  resend: { alignItems: "center", marginTop: 18 },
  primaryBtn: { marginTop: 24, borderRadius: 14, overflow: "hidden" },
  primaryGrad: { paddingVertical: 16, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 32,
  },
  footerText: { color: c.mutedForeground, fontSize: 14, fontFamily: "Inter_400Regular" },
  footerLink: { color: c.primary, fontSize: 14, fontFamily: "Inter_700Bold" },
}));
