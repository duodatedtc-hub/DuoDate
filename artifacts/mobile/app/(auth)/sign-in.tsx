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

/** Real server auth (Clerk email + password). */
function ClerkSignInForm() {
  const clerk = clerkModule!;
  const { signIn, errors, fetchStatus } = clerk.useSignIn();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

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

  const fieldError =
    errors?.fields?.identifier?.message ?? errors?.fields?.password?.message ?? null;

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
      offlineNotice
    />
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
  offlineNotice?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[ss.container, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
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
