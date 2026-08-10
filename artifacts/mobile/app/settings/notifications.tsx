import { themed } from "@/constants/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";

const STORAGE_KEY = "@duodate:notifPrefs";

interface Pref {
  key: string;
  label: string;
  sub: string;
  icon: string;
  color: string;
}

const PREFS: Pref[] = [
  { key: "matches", label: "New Matches", sub: "When a couple likes you back", icon: "heart", color: "#4C29B3" },
  { key: "messages", label: "Messages", sub: "New messages from your matches", icon: "message-circle", color: "#34659E" },
  { key: "bookings", label: "Experience Reminders", sub: "Upcoming bookings & confirmations", icon: "calendar", color: "#B3622E" },
  { key: "circles", label: "Circle Activity", sub: "Updates from couples in your circles", icon: "users", color: "#248B3E" },
  { key: "challenges", label: "Weekly Challenges", sub: "New challenges & completions", icon: "flag", color: "#4C29B3" },
  { key: "duoconnect", label: "Duo Connect", sub: "New private questions for your account", icon: "heart", color: "#4C29B3" },
  { key: "community", label: "Ask the Community", sub: "Answers & activity on community questions", icon: "message-square", color: "#2E7D6B" },
  { key: "nearby", label: "Nearby Activity", sub: "What duos around you are up to", icon: "map-pin", color: "#E85D9E" },
  { key: "weekend", label: "Weekend Availability", sub: "Duos free the same weekend as you", icon: "calendar", color: "#248B3E" },
  { key: "recommendations", label: "Local Recommendations", sub: "New spots shared near you", icon: "star", color: "#B3622E" },
  { key: "digest", label: "Weekly Digest", sub: "New couples & experiences near you", icon: "mail", color: "#B39600" },
  { key: "promos", label: "Promotions & Tips", sub: "Offers, news and product updates", icon: "tag", color: "#B32922" },
];

// Shown only to Business Badge accounts.
const BUSINESS_PREFS: Pref[] = [
  { key: "bizFeed", label: "Business Feed", sub: "Reactions & comments on your business posts", icon: "layout", color: "#4C29B3" },
  { key: "bizConnections", label: "Business Connections", sub: "New connection requests & matches", icon: "zap", color: "#B3622E" },
  { key: "bizCollabs", label: "Collaborations", sub: "Collab requests & marketplace activity", icon: "git-merge", color: "#34659E" },
  { key: "bizCommunity", label: "Business Q&A", sub: "Answers & upvotes in the Business Hub", icon: "message-square", color: "#2E7D6B" },
  { key: "bizDeals", label: "Deals & Offers", sub: "Activity on your DuoDate Deals", icon: "tag", color: "#248B3E" },
  { key: "bizCampaigns", label: "Featured Placements", sub: "Ad review results & campaign milestones", icon: "trending-up", color: "#4C29B3" },
];

// Shown only to approved Creator Badge accounts.
const CREATOR_PREFS: Pref[] = [
  { key: "creatorEngagement", label: "Post Engagement", sub: "Likes, comments & shares on creator posts", icon: "heart", color: "#E85D9E" },
  { key: "creatorFollowers", label: "New Followers", sub: "When duos start following you", icon: "user-plus", color: "#4C29B3" },
  { key: "creatorMilestones", label: "Milestones", sub: "Follower & performance milestones", icon: "award", color: "#B39600" },
];

const DEFAULTS: Record<string, boolean> = {
  matches: true, messages: true, bookings: true, circles: true,
  challenges: true, nearby: true, weekend: true, recommendations: true,
  duoconnect: true, community: true, digest: true, promos: false,
  bizFeed: true, bizConnections: true, bizCollabs: true, bizCommunity: true,
  bizDeals: true, bizCampaigns: true,
  creatorEngagement: true, creatorFollowers: true, creatorMilestones: true,
};

export default function NotificationsScreen() {
  const { profile } = useApp();
  const [prefs, setPrefs] = useState<Record<string, boolean>>(DEFAULTS);

  const isBusiness = profile?.accountType === "business";
  const isCreator = profile?.creator?.status === "approved";

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((str) => {
      if (!str) return;
      try {
        setPrefs({ ...DEFAULTS, ...JSON.parse(str) });
      } catch {
        // corrupted prefs — keep defaults
      }
    });
  }, []);

  function toggle(key: string) {
    Haptics.selectionAsync();
    setPrefs((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }

  function renderCard(items: Pref[]) {
    return (
      <View style={s.card}>
        {items.map((p, i) => (
          <View key={p.key}>
            {i > 0 && <View style={s.divider} />}
            <View style={s.row}>
              <View style={[s.icon, { backgroundColor: p.color + "20" }]}>
                <Feather name={p.icon as any} size={16} color={p.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>{p.label}</Text>
                <Text style={s.sub}>{p.sub}</Text>
              </View>
              <Switch
                value={prefs[p.key]}
                onValueChange={() => toggle(p.key)}
                trackColor={{ false: "rgba(76,41,179,0.22)", true: "#4C29B3" }}
                thumbColor="#fff"
                ios_backgroundColor="rgba(76,41,179,0.22)"
              />
            </View>
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={s.container}>
      <PageHeader title="Notifications" subtitle="Choose what you hear about" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {renderCard(PREFS)}

        {isBusiness && (
          <>
            <Text style={s.sectionHeader}>Business Hub</Text>
            {renderCard(BUSINESS_PREFS)}
          </>
        )}

        {isCreator && (
          <>
            <Text style={s.sectionHeader}>Creator Hub</Text>
            {renderCard(CREATOR_PREFS)}
          </>
        )}

        <Text style={s.note}>
          You can also manage system-level notification permissions in your device settings.
        </Text>
      </ScrollView>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  content: { padding: 16, paddingBottom: 60, gap: 14 },
  card: { backgroundColor: c.card, borderRadius: 20, paddingHorizontal: 16, borderWidth: 1, borderColor: c.border},
  sectionHeader: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.mutedForeground, textTransform: "uppercase", letterSpacing: 0.6, paddingHorizontal: 4, marginTop: 4, marginBottom: -6 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(76,41,179,0.34)" },
  note: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 18, paddingHorizontal: 4 },
}));
