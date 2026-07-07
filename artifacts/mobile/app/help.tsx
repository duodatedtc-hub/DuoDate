import { themed } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import PageHeader from "@/components/PageHeader";
import { LEGAL_DOCS } from "@/data/legalContent";

const SUPPORT_EMAIL = "support@duodate.app";

const FAQS: { q: string; a: string }[] = [
  {
    q: "How does matching work?",
    a: "Swipe through couples on the Discover tab. When you like a couple and they like you back, it's a match — and you can start chatting in Messages.",
  },
  {
    q: "What's the difference between Circles?",
    a: "Circles let you organise your connections. Social is for couples you love hanging out with, Business is for networking, and Activity is for couples you met through experiences.",
  },
  {
    q: "How do I book an experience?",
    a: "Browse curated South London venues on the Experiences tab, tap one you like, then request a booking. You'll find all your bookings under Profile › My Bookings.",
  },
  {
    q: "Is DuoDate a hookup app?",
    a: "No. DuoDate is a premium, safe space for double dates, friendships, social experiences and networking. Explicit content and solicitation are not allowed.",
  },
  {
    q: "How do I stay safe meeting other couples?",
    a: "Chat in the app first, meet in public, tell a friend your plans and trust your instincts. Read our full Safety guide for more.",
  },
  {
    q: "How do I block or report someone?",
    a: "Open the couple's profile and use the block or report option. Reports are confidential and reviewed by our team.",
  },
  {
    q: "How do I edit my profile?",
    a: "Go to Profile › Edit Profile to update your names, interests, vibe, what you're looking for and your availability.",
  },
];

function openEmail(subject: string) {
  const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
  Linking.openURL(url).catch(() =>
    Alert.alert("Contact us", `Email us at ${SUPPORT_EMAIL}`)
  );
}

export default function HelpScreen() {
  const router = useRouter();
  const [open, setOpen] = useState<number | null>(0);

  function toggle(i: number) {
    Haptics.selectionAsync();
    setOpen((prev) => (prev === i ? null : i));
  }

  const legalLinks = [
    { slug: "safety", label: "Safety", icon: "shield", color: LEGAL_DOCS.safety.accent },
    { slug: "guidelines", label: "Community Guidelines", icon: "heart", color: LEGAL_DOCS.guidelines.accent },
    { slug: "privacy", label: "Privacy Policy", icon: "lock", color: LEGAL_DOCS.privacy.accent },
    { slug: "terms", label: "Terms of Service", icon: "file-text", color: LEGAL_DOCS.terms.accent },
  ];

  return (
    <View style={s.container}>
      <PageHeader title="Help & Support" subtitle="FAQs, contact & policies" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {/* Contact card */}
        <View style={s.contactCard}>
          <Text style={s.blockTitle}>Get in touch</Text>
          <Text style={s.blockSub}>
            We're a small team in South London and we read every message.
          </Text>
          <TouchableOpacity
            style={s.contactBtn}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openEmail("DuoDate Support"); }}
            activeOpacity={0.85}
          >
            <View style={[s.contactIcon, { backgroundColor: "#4C29B326" }]}>
              <Feather name="mail" size={16} color="#9B7BFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.contactLabel}>Email support</Text>
              <Text style={s.contactValue}>{SUPPORT_EMAIL}</Text>
            </View>
            <Feather name="chevron-right" size={16} color="rgba(0,0,0,0.35)" />
          </TouchableOpacity>
          <TouchableOpacity
            style={s.contactBtn}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openEmail("DuoDate — Report a problem"); }}
            activeOpacity={0.85}
          >
            <View style={[s.contactIcon, { backgroundColor: "#B3292226" }]}>
              <Feather name="flag" size={16} color="#FF6B6B" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.contactLabel}>Report a problem</Text>
              <Text style={s.contactValue}>Safety, bugs or abuse</Text>
            </View>
            <Feather name="chevron-right" size={16} color="rgba(0,0,0,0.35)" />
          </TouchableOpacity>
          <TouchableOpacity
            style={s.contactBtn}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openEmail("DuoDate — Feedback & ideas"); }}
            activeOpacity={0.85}
          >
            <View style={[s.contactIcon, { backgroundColor: "#B3622E26" }]}>
              <Feather name="message-square" size={16} color="#B3622E" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.contactLabel}>Send feedback</Text>
              <Text style={s.contactValue}>Tell us what to build next</Text>
            </View>
            <Feather name="chevron-right" size={16} color="rgba(0,0,0,0.35)" />
          </TouchableOpacity>
        </View>

        {/* FAQ */}
        <Text style={s.sectionLabel}>Frequently asked</Text>
        <View style={s.faqCard}>
          {FAQS.map((faq, i) => {
            const isOpen = open === i;
            return (
              <View key={faq.q}>
                {i > 0 && <View style={s.divider} />}
                <TouchableOpacity style={s.faqRow} onPress={() => toggle(i)} activeOpacity={0.7}>
                  <Text style={s.faqQ}>{faq.q}</Text>
                  <Feather
                    name={isOpen ? "chevron-up" : "chevron-down"}
                    size={18}
                    color="rgba(0,0,0,0.35)"
                  />
                </TouchableOpacity>
                {isOpen && <Text style={s.faqA}>{faq.a}</Text>}
              </View>
            );
          })}
        </View>

        {/* Policies */}
        <Text style={s.sectionLabel}>Policies & safety</Text>
        <View style={s.faqCard}>
          {legalLinks.map((link, i) => (
            <View key={link.slug}>
              {i > 0 && <View style={s.divider} />}
              <TouchableOpacity
                style={s.legalRow}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push(`/legal/${link.slug}` as any); }}
                activeOpacity={0.7}
              >
                <View style={[s.legalIcon, { backgroundColor: link.color + "20" }]}>
                  <Feather name={link.icon as any} size={15} color={link.color} />
                </View>
                <Text style={s.legalLabel}>{link.label}</Text>
                <Feather name="chevron-right" size={16} color="rgba(0,0,0,0.35)" />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <Text style={s.version}>DuoDate v1.0 · South London Edition</Text>
      </ScrollView>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  content: { padding: 16, paddingBottom: 60, gap: 16 },

  contactCard: { backgroundColor: c.card, borderRadius: 20, padding: 16, gap: 10, borderWidth: 1, borderColor: c.border},
  blockTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: c.text },
  blockSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginBottom: 4, lineHeight: 19 },
  contactBtn: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(76,41,179,0.12)", borderRadius: 14, padding: 12 },
  contactIcon: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  contactLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  contactValue: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },

  sectionLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.mutedForeground, textTransform: "uppercase", letterSpacing: 0.5, marginTop: 4, marginLeft: 4 },

  faqCard: { backgroundColor: c.card, borderRadius: 20, paddingHorizontal: 16, borderWidth: 1, borderColor: c.border},
  faqRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 15 },
  faqQ: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  faqA: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 21, paddingBottom: 15 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(76,41,179,0.15)" },

  legalRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  legalIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  legalLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },

  version: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 8 },
}));
