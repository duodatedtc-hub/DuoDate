import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { coupleImage } from "@/data/imageAssets";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function ProfileViewsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 18 : insets.top;

  const { profileViews, couples, isPremium, promptUpgrade, profileViewHistoryEnabled } = useApp();

  const views = profileViews
    .map((v) => ({ view: v, couple: couples.find((c) => c.id === v.coupleId) }))
    .filter((x) => x.couple);

  if (!profileViewHistoryEnabled) {
    return (
      <View style={[ss.screen, { alignItems: "center", justifyContent: "center", padding: 28, gap: 12 }]}>
        <Feather name="eye-off" size={30} color={activeColors().mutedForeground} />
        <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 16, color: activeColors().text }}>
          Profile View History is off
        </Text>
        <Text style={{ fontFamily: "Inter_400Regular", fontSize: 13, color: activeColors().mutedForeground, textAlign: "center", lineHeight: 19 }}>
          While it's off you can't see who viewed your profile, and others can't
          see when you view theirs. Turn it back on in Settings → Visibility.
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.8}
          style={{ marginTop: 6, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: "#4C29B3" }}
        >
          <Text style={{ color: "#4C29B3", fontFamily: "Inter_600SemiBold", fontSize: 14 }}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  function openCouple(cid: string) {
    if (!isPremium) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      promptUpgrade({
        title: "See who viewed you ✦",
        message:
          "Upgrade to Premium to see exactly which duos have been checking out your profile.",
      });
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/couple/${cid}` as any);
  }

  return (
    <View style={ss.screen}>
      {/* Header */}
      <View style={[ss.header, { paddingTop: topPad }]}>
        <View style={ss.headerInner}>
          <TouchableOpacity style={ss.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
            <Feather name="arrow-left" size={20} color={activeColors().text} />
          </TouchableOpacity>
          <View>
            <Text style={ss.headerTitle}>Profile views</Text>
            <Text style={ss.headerSub}>
              {views.length} duo{views.length !== 1 ? "s" : ""} viewed you recently
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[ss.scroll, { paddingBottom: insets.bottom + 40 }]}
      >
        {!isPremium && (
          <TouchableOpacity
            style={ss.upsell}
            activeOpacity={0.9}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/premium" as any);
            }}
          >
            <View style={ss.upsellIcon}>
              <Feather name="eye" size={16} color="#4C29B3" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={ss.upsellTitle}>{views.length} duos viewed your profile</Text>
              <Text style={ss.upsellSub}>Upgrade to Premium to see who they are.</Text>
            </View>
            <Feather name="chevron-right" size={18} color="#4C29B3" />
          </TouchableOpacity>
        )}

        {views.length === 0 ? (
          <View style={ss.empty}>
            <View style={ss.emptyIcon}>
              <Feather name="eye" size={28} color={activeColors().text} />
            </View>
            <Text style={ss.emptyTitle}>No profile views yet</Text>
            <Text style={ss.emptySub}>
              When other duos check out your profile, they'll show up here.
            </Text>
          </View>
        ) : (
          <View style={ss.list}>
            {views.map(({ view, couple }) => {
              const c = couple!;
              const img = coupleImage(c.photoUrl);
              const initials = `${c.names[0][0] ?? ""}${c.names[1]?.[0] ?? ""}`.toUpperCase();
              return (
                <TouchableOpacity
                  key={view.id}
                  style={ss.row}
                  activeOpacity={0.85}
                  onPress={() => openCouple(c.id)}
                >
                  <View style={ss.avatarWrap}>
                    {img ? (
                      <Image
                        source={img}
                        style={[ss.avatar, !isPremium && ss.avatarBlurred]}
                        blurRadius={isPremium ? 0 : 18}
                      />
                    ) : (
                      <View style={[ss.avatar, ss.avatarFallback]}>
                        {isPremium ? (
                          <Text style={ss.avatarInitials}>{initials}</Text>
                        ) : (
                          <Feather name="user" size={20} color="rgba(0,0,0,0.4)" />
                        )}
                      </View>
                    )}
                    {!isPremium && (
                      <View style={ss.lockBadge}>
                        <Feather name="lock" size={10} color="#FFFFFF" />
                      </View>
                    )}
                  </View>

                  <View style={ss.rowMid}>
                    <Text style={ss.rowName} numberOfLines={1}>
                      {isPremium ? `${c.names[0]} & ${c.names[1]}` : "Hidden duo"}
                    </Text>
                    <Text style={ss.rowMeta}>
                      {isPremium ? `${c.location} · ` : ""}
                      {timeAgo(view.timestamp)}
                    </Text>
                  </View>

                  <Feather
                    name={isPremium ? "chevron-right" : "lock"}
                    size={16}
                    color={isPremium ? "rgba(0,0,0,0.4)" : "#4C29B3"}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const ss = themed((c) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.card },

  header: { paddingHorizontal: 20, paddingBottom: 8, backgroundColor: c.card },
  headerInner: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 2 },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 24, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.4 },
  headerSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },

  scroll: { padding: 20, gap: 14 },

  upsell: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(76,41,179,0.06)",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: c.border,
  },
  upsellIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(76,41,179,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  upsellTitle: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: c.text },
  upsellSub: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },

  list: { gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: c.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: c.border,
  },
  avatarWrap: { position: "relative" },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  avatarBlurred: { opacity: 0.9 },
  avatarFallback: { backgroundColor: c.muted, borderWidth: 1, borderColor: c.border },
  avatarInitials: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: c.text },
  lockBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  rowMid: { flex: 1, gap: 3 },
  rowName: { fontSize: 15.5, fontFamily: "Inter_600SemiBold", color: c.text },
  rowMeta: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground },

  empty: { alignItems: "center", gap: 12, paddingHorizontal: 30, paddingTop: 60 },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.muted,
    borderWidth: 1,
    borderColor: c.border,
  },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text },
  emptySub: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", lineHeight: 22 },
}));
