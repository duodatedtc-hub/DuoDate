import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

interface QuickLink {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  sub: string;
  route: string;
}

const LINKS: QuickLink[] = [
  { icon: "home", title: "Feed", sub: "See what other duos are up to", route: "/" },
  { icon: "compass", title: "Discover", sub: "Meet new couples & duos near you", route: "/discover" },
  { icon: "star", title: "For You", sub: "Recommendations picked for your duo", route: "/recommendations" },
  { icon: "message-circle", title: "Messages", sub: "Chat with your connections", route: "/messages" },
];

export default function ExperiencesComingSoon() {
  const c = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  function go(route: string) {
    Haptics.selectionAsync();
    router.push(route as any);
  }

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={["#4C29B3", "#2E1873"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroIcon}>
            <Feather name="star" size={26} color="#FFFFFF" />
          </View>
          <View style={styles.heroPill}>
            <Text style={styles.heroPillText}>COMING SOON</Text>
          </View>
          <Text style={styles.heroTitle}>Experiences are on the way</Text>
          <Text style={styles.heroBody}>
            We're hand-picking the best venues and double-date experiences across South London.
            They'll be worth the wait — promise.
          </Text>
        </LinearGradient>

        <Text style={[styles.sectionTitle, { color: c.text }]}>In the meantime…</Text>
        <Text style={[styles.sectionSub, { color: c.mutedForeground }]}>
          There's plenty to explore while we put the finishing touches on Experiences.
        </Text>

        <View style={styles.linkList}>
          {LINKS.map((l) => (
            <TouchableOpacity
              key={l.route}
              style={[styles.linkCard, { backgroundColor: c.card, borderColor: c.border }]}
              onPress={() => go(l.route)}
              activeOpacity={0.8}
            >
              <View style={[styles.linkIcon, { backgroundColor: c.primary + "1A" }]}>
                <Feather name={l.icon} size={17} color={c.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.linkTitle, { color: c.text }]}>{l.title}</Text>
                <Text style={[styles.linkSub, { color: c.mutedForeground }]}>{l.sub}</Text>
              </View>
              <Feather name="chevron-right" size={17} color={c.mutedForeground} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 80, gap: 12 },
  hero: { borderRadius: 24, padding: 24, alignItems: "center" },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroPill: {
    marginTop: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  heroPillText: {
    color: "#FFFFFF",
    fontSize: 10.5,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.4,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontFamily: "Inter_700Bold",
    marginTop: 12,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  heroBody: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 13.5,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    textAlign: "center",
    marginTop: 8,
  },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", marginTop: 10 },
  sectionSub: { fontSize: 12.5, fontFamily: "Inter_400Regular", lineHeight: 18, marginTop: -6 },
  linkList: { gap: 10 },
  linkCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  linkIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  linkTitle: { fontSize: 14.5, fontFamily: "Inter_600SemiBold" },
  linkSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
});
