import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { clerkAvailable, clerkModule } from "@/lib/clerk";

/** Real server auth (Clerk email + password). */
function ClerkSignInForm() {
  const clerk = clerkModule!;
  const { signIn, errors, fetchStatus } = clerk.useSignIn();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [resetStep, setResetStep] = useState<"email" | "code" | "password" | null>(null);
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const submitting = fetchStatus === "fetching";

  async function handleSignIn() {
    if (submitting) return;
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    const { error: err } = await signIn.password({
      emailAddress: email.trim(),
      password,
    });
    if (err) {
      setError("Could not sign in. Check your details.");
      return;
    }
    if (signIn.status === "complete") {
      await signIn.finalize({
        navigate: () => {
          router.replace("/");
        },
      });
    } else {
      setError("Could not sign in. Check your details.");
    }
  }

  async function handleSendResetCode() {
    if (submitting) return;
    setError(null);
    if (!email.trim()) {
      setError("Enter the email address on your DuoDate account.");
      return;
    }

    try {
      await signIn.reset();
      const { error: resetError } = await signIn.create({ identifier: email.trim() });
      if (resetError) {
        setError("We couldn't start password recovery. Check the email address and try again.");
        return;
      }

      const { error: sendError } = await signIn.resetPasswordEmailCode.sendCode();
      if (sendError) {
        setError("We couldn't send a reset code. Check the email address and try again.");
        return;
      }
      setResetStep("code");
    } catch (_) {
      setError("Password recovery couldn't connect. Check your connection and try again.");
    }
  }

  async function handleVerifyResetCode() {
    if (submitting) return;
    setError(null);
    if (!resetCode.trim()) {
      setError("Enter the reset code from your email.");
      return;
    }
    try {
      const { error: verifyError } = await signIn.resetPasswordEmailCode.verifyCode({
        code: resetCode.trim(),
      });
      if (verifyError) {
        setError("That code didn't work. Check it and try again.");
        return;
      }
      if (signIn.status === "needs_new_password") {
        setResetStep("password");
        return;
      }
      setError("We couldn't verify that code. Request a new one and try again.");
    } catch (_) {
      setError("Code verification couldn't connect. Check your connection and try again.");
    }
  }

  async function handleSubmitNewPassword() {
    if (submitting) return;
    setError(null);
    if (!newPassword) {
      setError("Enter a new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The passwords don't match.");
      return;
    }

    try {
      const { error: passwordError } = await signIn.resetPasswordEmailCode.submitPassword({
        password: newPassword,
      });
      if (passwordError) {
        setError("We couldn't update that password. Check the password requirements and try again.");
        return;
      }

      if (signIn.status === "complete") {
        const { error: finalizeError } = await signIn.finalize({
          navigate: () => router.replace("/"),
        });
        if (!finalizeError) return;
      }

      setPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setResetCode("");
      setResetStep(null);
      setError(null);
      Alert.alert("Password updated", "You can now sign in with your new password.");
    } catch (_) {
      setError("Password update couldn't connect. Check your connection and try again.");
    }
  }

  const fieldError =
    errors?.fields?.identifier?.message ?? errors?.fields?.password?.message ?? null;

  if (resetStep) {
    return (
      <PasswordResetForm
        email={email}
        setEmail={setEmail}
        step={resetStep}
        code={resetCode}
        setCode={setResetCode}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
        confirmPassword={confirmPassword}
        setConfirmPassword={setConfirmPassword}
        error={error}
        submitting={submitting}
        onSendCode={handleSendResetCode}
        onVerifyCode={handleVerifyResetCode}
        onSubmitPassword={handleSubmitNewPassword}
        onResendCode={handleSendResetCode}
        onBack={() => {
          setError(null);
          setResetStep(null);
        }}
      />
    );
  }

  return (
    <SignInFormUI
      email={email}
      setEmail={setEmail}
      password={password}
      setPassword={setPassword}
      showPassword={showPassword}
      toggleShowPassword={() => setShowPassword((v) => !v)}
      error={error ?? fieldError}
      submitting={submitting}
      onSubmit={handleSignIn}
      onForgot={() => {
        setError(null);
        setResetStep("email");
      }}
    />
  );
}

/** Local fallback (Android Expo Go — Clerk needs a development build). */
function LocalSignInForm() {
  const { verifyCredentials } = useApp();
  const { signInLocal } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSignIn() {
    if (submitting) return;
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      const ok = await verifyCredentials(email, password);
      if (!ok) {
        setError("Could not sign in. Check your details.");
        return;
      }
      await signInLocal(email);
      router.replace("/");
    } catch (_) {
      setError("Could not sign in. Check your details.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SignInFormUI
      email={email}
      setEmail={setEmail}
      password={password}
      setPassword={setPassword}
      showPassword={showPassword}
      toggleShowPassword={() => setShowPassword((v) => !v)}
      error={error}
      submitting={submitting}
      onSubmit={handleSignIn}
      onForgot={() =>
        Alert.alert(
          "Email recovery unavailable offline",
          "This device is using local preview sign-in, which cannot verify your email. Open DuoDate in the web Preview to use secure email password recovery.",
        )
      }
      offlineNotice
    />
  );
}

function PasswordResetForm(props: {
  email: string;
  setEmail: (v: string) => void;
  step: "email" | "code" | "password";
  code: string;
  setCode: (v: string) => void;
  newPassword: string;
  setNewPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  error: string | null;
  submitting: boolean;
  onSendCode: () => void;
  onVerifyCode: () => void;
  onSubmitPassword: () => void;
  onResendCode: () => void;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const titles = {
    email: "Reset your password",
    code: "Check your email",
    password: "Choose a new password",
  };
  const subtitles = {
    email: "We'll email you a code to securely reset your password.",
    code: `Enter the code sent to ${props.email.trim()}.`,
    password: "Your new password will replace the one you forgot.",
  };
  const submitLabel = {
    email: "Send reset code",
    code: "Verify code",
    password: "Update password",
  };
  const submit = {
    email: props.onSendCode,
    code: props.onVerifyCode,
    password: props.onSubmitPassword,
  }[props.step];

  return (
    <View style={[ss.container, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView behavior="padding" style={ss.flex}>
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
            <Text style={ss.tagline}>{titles[props.step]}</Text>
            <Text style={ss.resetSubtitle}>{subtitles[props.step]}</Text>
          </View>

          <View style={ss.form}>
            {props.step === "email" && (
              <>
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
              </>
            )}

            {props.step === "code" && (
              <>
                <Text style={ss.label}>Reset code</Text>
                <TextInput
                  style={ss.input}
                  value={props.code}
                  onChangeText={props.setCode}
                  placeholder="Enter the code"
                  placeholderTextColor={activeColors().mutedForeground}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                />
              </>
            )}

            {props.step === "password" && (
              <>
                <Text style={ss.label}>New password</Text>
                <TextInput
                  style={ss.input}
                  value={props.newPassword}
                  onChangeText={props.setNewPassword}
                  placeholder="Create a new password"
                  placeholderTextColor={activeColors().mutedForeground}
                  secureTextEntry
                  autoComplete="new-password"
                />
                <Text style={ss.label}>Confirm new password</Text>
                <TextInput
                  style={ss.input}
                  value={props.confirmPassword}
                  onChangeText={props.setConfirmPassword}
                  placeholder="Enter it again"
                  placeholderTextColor={activeColors().mutedForeground}
                  secureTextEntry
                  autoComplete="new-password"
                />
              </>
            )}

            {props.error && <Text style={ss.error}>{props.error}</Text>}

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={submit}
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
                  <Text style={ss.primaryText}>{submitLabel[props.step]}</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {props.step === "code" && (
              <TouchableOpacity
                style={ss.resetLinkButton}
                onPress={props.onResendCode}
                disabled={props.submitting}
              >
                <Text style={ss.footerLink}>Send a new code</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={ss.footer}>
            <TouchableOpacity onPress={props.onBack}>
              <Text style={ss.footerLink}>Back to sign in</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function SignInFormUI(props: {
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  showPassword: boolean;
  toggleShowPassword: () => void;
  error: string | null;
  submitting: boolean;
  onSubmit: () => void;
  onForgot?: () => void;
  offlineNotice?: boolean;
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
            <Text style={ss.tagline}>Welcome back. Let's find your people.</Text>
          </View>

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
                placeholder="Your password"
                placeholderTextColor={activeColors().mutedForeground}
                secureTextEntry={!props.showPassword}
                autoComplete="password"
              />
              <TouchableOpacity
                style={ss.pwEye}
                onPress={props.toggleShowPassword}
                hitSlop={8}
                accessibilityLabel={props.showPassword ? "Hide password" : "Show password"}
              >
                <Feather
                  name={props.showPassword ? "eye-off" : "eye"}
                  size={18}
                  color={activeColors().mutedForeground}
                />
              </TouchableOpacity>
            </View>

            {props.onForgot && (
              <TouchableOpacity
                style={ss.forgotButton}
                onPress={props.onForgot}
                accessibilityRole="button"
              >
                <Text style={ss.footerLink}>Forgot password?</Text>
              </TouchableOpacity>
            )}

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
                  <Text style={ss.primaryText}>Sign In</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {props.offlineNotice && (
              <Text style={ss.notice}>
                You're using DuoDate in offline preview mode on this device.
                Your account lives on this phone only for now.
              </Text>
            )}
          </View>

          <View style={ss.footer}>
            <Text style={ss.footerText}>New to DuoDate?</Text>
            <Link href="/(auth)/sign-up" asChild>
              <TouchableOpacity>
                <Text style={ss.footerLink}>Create an account</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

export default function SignInScreen() {
  return clerkAvailable ? <ClerkSignInForm /> : <LocalSignInForm />;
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
  },
  resetSubtitle: {
    fontSize: 13,
    color: c.mutedForeground,
    marginTop: 10,
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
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
  forgotButton: { alignSelf: "flex-end", paddingVertical: 8 },
  resetLinkButton: { alignSelf: "center", paddingVertical: 16 },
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
