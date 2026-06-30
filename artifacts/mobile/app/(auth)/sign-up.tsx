import { useSignUp } from "@clerk/expo";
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
import { useGoogleAuth } from "@/hooks/useGoogleAuth";

export default function SignUpScreen() {
  const { signUp } = useSignUp();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signInWithGoogle, loading: googleLoading } = useGoogleAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSignUp() {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const { error: pwError } = await signUp.password({ emailAddress: email.trim(), password });
      if (pwError) {
        setError("Could not create account.");
        return;
      }
      await signUp.verifications.sendEmailCode();
      setPendingVerification(true);
    } catch (err: any) {
      setError(err?.errors?.[0]?.message ?? "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerify() {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await signUp.verifications.verifyEmailCode({ code: code.trim() });
      if (signUp.status === "complete") {
        await signUp.finalize({ navigate: () => router.replace("/") });
      } else {
        setError("Verification incomplete. Try again.");
      }
    } catch (err: any) {
      setError(err?.errors?.[0]?.message ?? "Invalid code. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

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
              colors={["#6C3BFF", "#4A90E2"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={ss.logoBadge}
            >
              <Feather name="heart" size={26} color="#fff" />
            </LinearGradient>
            <Text style={ss.brand}>DuoDate</Text>
            <Text style={ss.tagline}>
              {pendingVerification
                ? "Check your email for a verification code."
                : "Create your account to get started."}
            </Text>
          </View>

          {!pendingVerification ? (
            <View style={ss.form}>
              <Text style={ss.label}>Email</Text>
              <TextInput
                style={ss.input}
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor="rgba(0,0,0,0.3)"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />

              <Text style={ss.label}>Password</Text>
              <TextInput
                style={ss.input}
                value={password}
                onChangeText={setPassword}
                placeholder="At least 8 characters"
                placeholderTextColor="rgba(0,0,0,0.3)"
                secureTextEntry
                autoComplete="password-new"
              />

              {error && <Text style={ss.error}>{error}</Text>}

              <View nativeID="clerk-captcha" />

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleSignUp}
                disabled={submitting}
                style={ss.primaryBtn}
              >
                <LinearGradient
                  colors={["#6C3BFF", "#4A90E2"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={ss.primaryGrad}
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={ss.primaryText}>Create Account</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View style={ss.dividerRow}>
                <View style={ss.divider} />
                <Text style={ss.dividerText}>or</Text>
                <View style={ss.divider} />
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={signInWithGoogle}
                disabled={googleLoading}
                style={ss.googleBtn}
              >
                {googleLoading ? (
                  <ActivityIndicator color="#6C3BFF" />
                ) : (
                  <>
                    <Feather name="chrome" size={18} color="#000" />
                    <Text style={ss.googleText}>Continue with Google</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={ss.form}>
              <Text style={ss.label}>Verification code</Text>
              <TextInput
                style={ss.input}
                value={code}
                onChangeText={setCode}
                placeholder="123456"
                placeholderTextColor="rgba(0,0,0,0.3)"
                keyboardType="number-pad"
                autoComplete="one-time-code"
              />

              {error && <Text style={ss.error}>{error}</Text>}

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleVerify}
                disabled={submitting}
                style={ss.primaryBtn}
              >
                <LinearGradient
                  colors={["#6C3BFF", "#4A90E2"]}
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
            </View>
          )}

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

const ss = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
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
    color: "#000000",
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 14,
    color: "rgba(0,0,0,0.5)",
    marginTop: 6,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 20,
  },
  form: { width: "100%" },
  label: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(0,0,0,0.6)",
    marginBottom: 8,
    marginTop: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: "rgba(108,59,255,0.28)",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: "#000000",
    fontFamily: "Inter_400Regular",
    backgroundColor: "#FFFFFF",
  },
  error: {
    color: "#FF3B30",
    fontSize: 13,
    marginTop: 12,
    fontFamily: "Inter_400Regular",
  },
  primaryBtn: { marginTop: 24, borderRadius: 14, overflow: "hidden" },
  primaryGrad: { paddingVertical: 16, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  dividerRow: { flexDirection: "row", alignItems: "center", marginVertical: 22 },
  divider: { flex: 1, height: 1, backgroundColor: "rgba(0,0,0,0.08)" },
  dividerText: {
    marginHorizontal: 12,
    color: "rgba(0,0,0,0.4)",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.12)",
    borderRadius: 14,
    paddingVertical: 15,
  },
  googleText: { fontSize: 15, color: "#000", fontFamily: "Inter_600SemiBold" },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 32,
  },
  footerText: { color: "rgba(0,0,0,0.5)", fontSize: 14, fontFamily: "Inter_400Regular" },
  footerLink: { color: "#6C3BFF", fontSize: 14, fontFamily: "Inter_700Bold" },
});
