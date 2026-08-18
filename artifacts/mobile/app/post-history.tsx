import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { recommendImage } from "@/data/imageAssets";
import { isImageUri } from "@/utils/businessUi";


type Cat = "profile" | "feed" | "recommendations" | "business";

interface Item {
  id: string;
  uri?: string;
  source?: any;
  isVideo: boolean;
  emoji?: string;
  bg?: string;
}

const ALL_CATS: { key: Cat; label: string; icon: React.ComponentProps<typeof Feather>["name"] }[] = [
  { key: "profile", label: "Profile", icon: "user" },
  { key: "feed", label: "Feed", icon: "layout" },
  { key: "recommendations", label: "Interests & Recommendations", icon: "map-pin" },
  { key: "business", label: "Business Feed", icon: "briefcase" },
];

export default function PostHistoryScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { photos, userPosts, recommendations, businessPosts, isBusiness } = useApp();
  const [cat, setCat] = useState<Cat>("profile");

  // Business Feed history is only relevant to business accounts.
  const cats = useMemo(
    () => ALL_CATS.filter((c) => c.key !== "business" || isBusiness),
    [isBusiness],
  );

  const profileItems = useMemo<Item[]>(
    () => photos.map((p, i) => ({ id: `photo-${i}-${p.uri}`, uri: p.uri, isVideo: p.kind === "video" })),
    [photos],
  );

  const feedItems = useMemo<Item[]>(
    () =>
      userPosts.map((p) => {
        const media = p.mediaItems?.[0] ?? p.media;
        return {
          id: p.id,
          uri: media?.uri,
          isVideo: media?.kind === "video",
        };
      }),
    [userPosts],
  );

  const recItems = useMemo<Item[]>(
    () =>
      recommendations
        .filter((r) => r.author.id === "me")
        .map((r) => {
          const m = r.media?.[0];
          return {
            id: r.id,
            uri: m?.uri,
            source: m ? recommendImage(m.uri) : undefined,
            isVideo: m?.kind === "video",
          };
        }),
    [recommendations],
  );

  const bizItems = useMemo<Item[]>(
    () =>
      businessPosts
        .filter((p) => p.businessId === "me")
        .map((p) => {
          const media = p.mediaItems?.[0];
          const uri = media?.uri ?? p.image ?? p.video;
          const isVideo = media ? media.kind === "video" : !!p.video && !p.image;
          return {
            id: p.id,
            uri: isImageUri(uri) ? uri : undefined,
            isVideo,
          };
        }),
    [businessPosts],
  );

  const items =
    cat === "profile"
      ? profileItems
      : cat === "feed"
        ? feedItems
        : cat === "recommendations"
          ? recItems
          : bizItems;

  const GAP = 3;
  const cell = (width - 40 - GAP * 2) / 3;

  return (
    <View style={s.container}>
      <PageHeader title="Post History" subtitle="Everything you've shared, by category" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.tabs}
        >
          {cats.map((c) => {
            const active = cat === c.key;
            return (
              <TouchableOpacity
                key={c.key}
                style={[s.tab, active && s.tabActive]}
                activeOpacity={0.8}
                onPress={() => setCat(c.key)}
              >
                <Feather name={c.icon} size={14} color={active ? "#FFFFFF" : activeColors().border} />
                <Text style={[s.tabText, active && s.tabTextActive]}>{c.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {items.length === 0 ? (
          <View style={s.empty}>
            <Feather name="image" size={26} color={activeColors().border} style={{ opacity: 0.25 }} />
            <Text style={s.emptyText}>
              Nothing here yet. Posts you share to {cats.find((c) => c.key === cat)?.label} will appear here.
            </Text>
          </View>
        ) : (
          <View style={s.grid}>
            {items.map((item) => {
              const src = item.source ?? (item.uri ? { uri: item.uri } : null);
              const showImage = !!src && !item.isVideo;
              return (
                <View key={item.id} style={[s.cell, { width: cell, height: cell }]}>
                  {showImage ? (
                    <Image source={src} style={s.cellImg} />
                  ) : (
                    <View style={[s.cellFallback, item.bg ? { backgroundColor: item.bg } : null]}>
                      <Text style={s.cellEmoji}>{item.emoji ?? (item.isVideo ? "🎬" : "🖼️")}</Text>
                    </View>
                  )}
                  {item.isVideo ? (
                    <View style={s.cellBadge}>
                      <Feather name="play" size={11} color="#fff" />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },

  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 16 },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  tabActive: { backgroundColor: activeColors().primary, borderColor: activeColors().primary },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: activeColors().border },
  tabTextActive: { color: "#FFFFFF" },

  empty: { alignItems: "center", gap: 12, paddingVertical: 50, paddingHorizontal: 34 },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: activeColors().border,
    opacity: 0.5,
    textAlign: "center",
    lineHeight: 19,
  },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 3, paddingHorizontal: 20 },
  cell: {
    borderRadius: 6,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.muted,
  },
  cellImg: { width: "100%", height: "100%" },
  cellFallback: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#EDE7FB" },
  cellEmoji: { fontSize: 26 },
  cellBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
}));
