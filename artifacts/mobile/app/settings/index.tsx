import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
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
import {
  isValidBusinessEmail,
  isValidBusinessPhone,
  isValidBusinessRegistration,
  normalizeBusinessRegistration,
} from "@/utils/businessVerification";


interface SettingRow {
  icon: string;
  label: string;
  sub: string;
  color: string;
  route: string;
}

const SETTINGS_ROWS: SettingRow[] = [
  { icon: "edit-2", label: "Edit Profile", sub: "Update names, interests & vibe", color: "#4C29B3", route: "/settings/edit-profile" },
  { icon: "eye", label: "Preview Profile", sub: "See how visitors view your profile", color: "#4C29B3", route: "/couple/me" },
  { icon: "activity", label: "Activity", sub: "Liked & saved posts, bucket list & passport", color: "#4C29B3", route: "/activity" },
  { icon: "eye", label: "Restrictions & Visibility", sub: "Control who can see your posts, stories & profile", color: "#248B3E", route: "/settings/visibility" },
  { icon: "bell", label: "Notifications", sub: "Alerts, reminders & updates", color: "#B3622E", route: "/settings/notifications" },
  { icon: "lock", label: "Change Password", sub: "Update your own login password", color: "#34659E", route: "/settings/change-password" },
  { icon: "moon", label: "Theme", sub: "Light, dark or match your phone", color: "#4C29B3", route: "/settings/theme" },
  { icon: "credit-card", label: "Plans & Premium", sub: "Compare free and Premium features", color: "#4C29B3", route: "/settings/plans" },
  { icon: "award", label: "Badges", sub: "What each badge means & how to earn it", color: "#B39600", route: "/settings/badges" },
  { icon: "calendar", label: "My Bookings", sub: "View your experience bookings", color: "#34659E", route: "/bookings" },
  { icon: "help-circle", label: "Help & Support", sub: "FAQ, contact us & feedback", color: "#B32922", route: "/help" },
  { icon: "shield", label: "Privacy & Data", sub: "Consent, data export & GDPR rights", color: "#248B3E", route: "/settings/privacy" },
  { icon: "flag", label: "Reports & Flags", sub: "Reports you've made, strikes & account standing", color: "#B32922", route: "/moderation" },
  { icon: "life-buoy", label: "Safety", sub: "Meeting & connecting safely", color: "#248B3E", route: "/legal/safety" },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { profile, updateProfile, isPremium, previewPremium, premiumUntil, setPreviewPremium } = useApp();
  const { serverAuth, isSignedIn } = useAuth();

  const founderPremiumActive =
    !previewPremium && !!premiumUntil && Date.now() < new Date(premiumUntil).getTime();
  const hasCompleteBusinessIdentity =
    !!profile?.business?.name.trim() &&
    isValidBusinessRegistration(profile.business.registrationNumber ?? "") &&
    isValidBusinessEmail(profile.business.email ?? "") &&
    isValidBusinessPhone(profile.business.phone ?? "");
  const needsBusinessVerification =
    profile?.accountType !== "business" ||
    !profile.business?.verified ||
    !hasCompleteBusinessIdentity;

  const [bizVerifyVisible, setBizVerifyVisible] = useState(false);
  const [bizRegInput, setBizRegInput] = useState("");
  const [bizNameInput, setBizNameInput] = useState("");
  const [bizEmailInput, setBizEmailInput] = useState("");
  const [bizPhoneInput, setBizPhoneInput] = useState("");

  function go(route: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(route as any);
  }

  function handleVerifyBusiness() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setBizRegInput(profile?.business?.registrationNumber ?? "");
    setBizNameInput(profile?.business?.name ?? "");
    setBizEmailInput(profile?.business?.email ?? "");
    setBizPhoneInput(profile?.business?.phone ?? "");
    setBizVerifyVisible(true);
  }

  function submitBusinessVerify() {
    if (!bizNameInput.trim()) {
      Alert.alert(
        "Company name required",
        "Please enter your company name so we can verify your business.",
      );
      return;
    }
    if (!isValidBusinessRegistration(bizRegInput)) {
      Alert.alert(
        "Registration number required",
        "Please enter your 8-character company registration number so we can verify your business.",
      );
      return;
    }
    if (!isValidBusinessEmail(bizEmailInput)) {
      Alert.alert("Business email required", "Please enter a valid email address for your business.");
      return;
    }
    if (!isValidBusinessPhone(bizPhoneInput)) {
      Alert.alert("Business phone required", "Please enter a valid phone number for your business.");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    updateProfile({
      accountType: "business",
      business: {
        ...profile?.business,
        name: bizNameInput.trim(),
        description: profile?.business?.description ?? "",
        industry: profile?.business?.industry ?? "",
        links: profile?.business?.links,
        logo: profile?.business?.logo,
        registrationNumber: bizRegInput.trim().toUpperCase(),
        email: bizEmailInput.trim(),
        phone: bizPhoneInput.trim(),
        showEmail: profile?.business?.showEmail ?? false,
        showPhone: profile?.business?.showPhone ?? false,
        verified: true,
      },
    });
    setBizVerifyVisible(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  return (
    <View style={s.container}>
      <PageHeader title="Settings" subtitle="Manage your account & preferences" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.card}>
          {SETTINGS_ROWS.map((row, i) => (
            <React.Fragment key={row.label}>
              {i > 0 && <View style={s.divider} />}
              <TouchableOpacity style={s.row} onPress={() => go(row.route)} activeOpacity={0.7}>
                <View style={s.icon}>
                  <Feather name={row.icon as any} size={15} color={row.color} />
                </View>
                <View style={s.text}>
                  <Text style={s.label}>{row.label}</Text>
                  <Text style={s.sub}>{row.sub}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>

        {/* ─────────── CREATOR VERIFICATION (free, application-based) ─────────── */}
        <TouchableOpacity
          style={s.verifyBizBtn}
          activeOpacity={0.85}
          onPress={() => go("/settings/creator")}
        >
          <View style={[s.verifyBizIcon, { backgroundColor: "#B3622E" }]}>
            <Feather name="award" size={15} color="#fff" />
          </View>
          <View style={s.verifyBizText}>
            <Text style={s.verifyBizTitle}>
              {profile?.creator?.status === "approved"
                ? "Creator Badge"
                : "Become a Creator"}
            </Text>
            <Text style={s.verifyBizSub}>
              {profile?.creator?.status === "approved"
                ? "Manage your creator profile & tools"
                : "Switch on your free Creator Badge"}
            </Text>
          </View>
          <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
        </TouchableOpacity>

        {/* ─────────── VERIFY BUSINESS ─────────── */}
        {needsBusinessVerification && (
          <TouchableOpacity
            style={s.verifyBizBtn}
            activeOpacity={0.85}
            onPress={handleVerifyBusiness}
          >
            <View style={s.verifyBizIcon}>
              <Feather name="briefcase" size={15} color="#fff" />
            </View>
            <View style={s.verifyBizText}>
              <Text style={s.verifyBizTitle}>
                {profile?.accountType === "business" ? "Complete Business Verification" : "Verify Business"}
              </Text>
              <Text style={s.verifyBizSub}>
                {profile?.accountType === "business"
                  ? "Add the required identity and contact details"
                  : "Turn your profile into a verified business account"}
              </Text>
            </View>
            <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
          </TouchableOpacity>
        )}

        {/* ─────────── UPGRADE TO GROUP (duo accounts only) ─────────── */}
        {profile?.accountType === "friends" && (
          <TouchableOpacity
            style={s.verifyBizBtn}
            activeOpacity={0.85}
            onPress={() => go("/settings/upgrade-to-group")}
          >
            <View style={[s.verifyBizIcon, { backgroundColor: "#4C29B3" }]}>
              <Feather name="users" size={15} color="#fff" />
            </View>
            <View style={s.verifyBizText}>
              <Text style={s.verifyBizTitle}>Upgrade to Group</Text>
              <Text style={s.verifyBizSub}>Add members and turn your duo into a group</Text>
            </View>
            <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
          </TouchableOpacity>
        )}

        {/* ─────────── PREVIEW PREMIUM (demo/dev toggle) ───────────
            Only rendered for local demo sessions: under real server auth the
            override has no effect (Premium is server-verified), so hiding it
            avoids a confusing do-nothing switch — and any tampering bypass. */}
        {!(serverAuth && isSignedIn) && (<>
        <View style={s.previewCard}>
          <View style={[s.verifyBizIcon, { backgroundColor: "#4C29B3" }]}>
            <Feather name="star" size={15} color="#fff" />
          </View>
          <View style={s.verifyBizText}>
            <Text style={s.verifyBizTitle}>Preview Premium</Text>
            <Text style={s.verifyBizSub}>Instantly unlock all premium features to preview them</Text>
          </View>
          <Switch
            value={previewPremium}
            onValueChange={(on) => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setPreviewPremium(on);
            }}
            trackColor={{ false: "rgba(0,0,0,0.15)", true: "#4C29B3" }}
            thumbColor="#fff"
          />
        </View>
        <Text style={s.previewNote}>
          {founderPremiumActive
            ? "Founder Premium is active, so premium stays unlocked even with this off. Flip on to force the preview override."
            : "Demo tool — flip on to see the app as a Premium member, off to see the free experience."}
        </Text>
        </>)}
      </ScrollView>

      {/* Business verification — identity fields are locked after completion. */}
      <Modal
        visible={bizVerifyVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBizVerifyVisible(false)}
      >
        <KeyboardAvoidingView style={s.vibesOverlay} behavior="padding">
          <TouchableOpacity style={s.vibesBackdrop} onPress={() => setBizVerifyVisible(false)} activeOpacity={1} />
          <View style={s.vibesSheet}>
            <View style={s.vibesHandle} />
            <Text style={s.vibesTitle}>Verify your business</Text>
            <Text style={s.vibesSub}>Verification is free and confirms the identity details for your business account. These four fields are locked after verification.</Text>
            <Text style={s.inputLabel}>Company name</Text>
            <TextInput
              style={s.input}
              value={bizNameInput}
              onChangeText={setBizNameInput}
              placeholder="e.g. Bloom Studios Ltd"
              placeholderTextColor={activeColors().mutedForeground}
              maxLength={60}
            />
            <Text style={s.inputLabel}>Company registration number</Text>
            <TextInput
              style={s.input}
              value={bizRegInput}
              onChangeText={(t) => setBizRegInput(normalizeBusinessRegistration(t))}
              placeholder="e.g. 12345678 or SC123456"
              placeholderTextColor={activeColors().mutedForeground}
              autoCapitalize="characters"
              maxLength={8}
            />
            <Text style={s.inputLabel}>Business email</Text>
            <TextInput
              style={s.input}
              value={bizEmailInput}
              onChangeText={setBizEmailInput}
              placeholder="hello@yourbusiness.com"
              placeholderTextColor={activeColors().mutedForeground}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <Text style={s.inputLabel}>Business phone</Text>
            <TextInput
              style={s.input}
              value={bizPhoneInput}
              onChangeText={setBizPhoneInput}
              placeholder="+44 20 1234 5678"
              placeholderTextColor={activeColors().mutedForeground}
              keyboardType="phone-pad"
            />
            <Text style={s.privacyNote}>Registration number stays private. Email and phone start hidden; public visibility is controlled separately in Edit Profile.</Text>
            <TouchableOpacity style={s.saveBtn} onPress={submitBusinessVerify} activeOpacity={0.85}>
              <View style={s.saveBtnGrad}>
                <Text style={s.saveBtnText}>Verify Business</Text>
              </View>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  content: { padding: 16, paddingBottom: 60 },
  card: {
    backgroundColor: c.card,
    borderRadius: 20,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: c.border,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  text: { flex: 1, gap: 2 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(76,41,179,0.34)" },

  // ── Verify Business ──
  verifyBizBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 20,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    padding: 14,
    marginTop: 16,
  },
  verifyBizIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1D4ED8",
  },
  verifyBizText: { flex: 1 },
  verifyBizTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  verifyBizSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground },

  // ── Preview Premium (demo toggle) ──
  previewCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 20,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    padding: 14,
    marginTop: 16,
  },
  previewNote: { fontSize: 11.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 8, paddingHorizontal: 4 },

  // ── Verify Business modal ──
  vibesOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  vibesBackdrop: { ...StyleSheet.absoluteFillObject },
  vibesSheet: { backgroundColor: c.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32 },
  vibesHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.15)", marginBottom: 14 },
  vibesTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: c.text },
  vibesSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2, marginBottom: 12 },
  inputLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground, marginTop: 12, marginBottom: 5 },
  input: {
    borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14,
    fontSize: 14, fontFamily: "Inter_400Regular", color: c.text, backgroundColor: c.card,
  },
  privacyNote: { fontSize: 11.5, lineHeight: 16, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 10 },
  saveBtn: { borderRadius: 14, overflow: "hidden", marginTop: 16, backgroundColor: c.primary },
  saveBtnGrad: { paddingVertical: 14, alignItems: "center", justifyContent: "center" },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));
