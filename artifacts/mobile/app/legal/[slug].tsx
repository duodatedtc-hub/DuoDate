import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import PageHeader from "@/components/PageHeader";
import { LEGAL_DOCS } from "@/data/legalContent";

export default function LegalScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const doc = slug ? LEGAL_DOCS[slug] : undefined;

  if (!doc) {
    return (
      <View style={s.container}>
        <PageHeader title="Not found" />
        <View style={s.missing}>
          <Feather name="alert-circle" size={40} color="rgba(255,255,255,0.3)" />
          <Text style={s.missingText}>This document could not be found.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <PageHeader title={doc.title} subtitle={`Updated ${doc.lastUpdated}`} />
      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={[s.introCard, { backgroundColor: doc.accent + "14", borderColor: doc.accent + "33" }]}>
          <View style={[s.introIcon, { backgroundColor: doc.accent + "26" }]}>
            <Feather name={doc.icon as any} size={18} color={doc.accent} />
          </View>
          <Text style={s.introText}>{doc.intro}</Text>
        </View>

        {doc.sections.map((section, i) => (
          <View key={section.heading} style={s.section}>
            <View style={s.sectionHeadingRow}>
              <Text style={[s.sectionNum, { color: doc.accent }]}>{String(i + 1).padStart(2, "0")}</Text>
              <Text style={s.sectionHeading}>{section.heading}</Text>
            </View>
            <Text style={s.sectionBody}>{section.body}</Text>
          </View>
        ))}

        <Text style={s.footer}>DuoDate · South London Edition</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0D0020" },
  content: { padding: 16, paddingBottom: 60, gap: 18 },
  introCard: {
    flexDirection: "row",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  introIcon: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center", flexShrink: 0,
  },
  introText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.78)",
    lineHeight: 20,
  },
  section: { gap: 8 },
  sectionHeadingRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  sectionNum: { fontSize: 13, fontFamily: "Inter_700Bold" },
  sectionHeading: { flex: 1, fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  sectionBody: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.65)",
    lineHeight: 22,
    paddingLeft: 33,
  },
  footer: {
    textAlign: "center",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.25)",
    marginTop: 8,
  },
  missing: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  missingText: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.4)" },
});
