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
import { useAuth } from "@/context/LocalAuthContext";
import { passwordIssue } from "@/utils/auth";

export default function SignUpScreen() {
  const { saveCredentials, isEmailRegistered, isPasswordRegistered } = useApp();
  const { signIn } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
      await signIn(trimmedEmail);
      router.replace("/");
    } catch (_) {
      setError("Could not create account.");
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
              colors={["#4C29B3", "#34659E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={ss.logoBadge}
            >
              <Feather name="heart" size={26} color="#fff" />
            </LinearGradient>
            <Text style={ss.brand}>DuoDate</Text>
            <Text style={ss.tagline}>Create your account to get started.</Text>
          </View>

          <View style={ss.form}>
            <Text style={ss.label}>Email</Text>
            <TextInput
              style={ss.input}
              value={email}
              onChangeText={setEmail}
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
                value={password}
                onChangeText={setPassword}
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
                <Feather name={showPassword ? "eye-off" : "eye"} size={18} color={activeColors().mutedForeground} />
              </TouchableOpacity>
            </View>

            {error && <Text style={ss.error}>{error}</Text>}

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSignUp}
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
                  <Text style={ss.primaryText}>Create Account</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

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
