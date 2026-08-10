import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { mediaImage } from "@/data/imageAssets";
import {
  OBJECTIVES,
  campaignPhase,
  type Campaign,
  type SponsoredItem,
} from "@/data/promotionData";

/** Normalised ad unit rendered by every placement surface. */
export interface AdUnit {
  id: string;
  advertiserName: string;
  advertiserEmoji?: string;
  title: string;
  body?: string;
  imageUri?: string; // resolved URI (own campaigns)
  imageKey?: string; // asset key (platform inventory)
  cta: string;
  route?: string;
  websiteUrl?: string;
  /** True when this is the viewer's own campaign ("Your ad"). */
  own?: boolean;
}

export function adFromCampaign(c: Campaign): AdUnit {
  const obj = OBJECTIVES.find((o) => o.key === c.objective);
  return {
    id: "own:" + c.id,
    advertiserName: c.advertiserName,
    title: c.contentTitle,
    body: c.contentSubtitle,
    imageUri: c.contentImageUri,
    cta: obj?.cta ?? "Learn more",
    route: c.route,
    websiteUrl: c.websiteUrl,
    own: true,
  };
}

export function adFromSponsoredItem(s: SponsoredItem): AdUnit {
  const obj = OBJECTIVES.find((o) => o.key === s.objective);
  return {
    id: "inv:" + s.id,
    advertiserName: s.advertiserName,
    advertiserEmoji: s.advertiserEmoji,
    title: s.title,
    body: s.body,
    imageKey: s.imageKey,
    cta: obj?.cta ?? "Learn more",
    route: s.route,
  };
}

/**
 * Build the ad pool for a placement surface: platform inventory plus the
 * viewer's own live campaigns (so advertisers see their ads running).
 */
export function buildAdPool(campaigns: Campaign[], inventory: SponsoredItem[], now = Date.now()): AdUnit[] {
  const own = campaigns
    .filter((c) => campaignPhase(c, now) === "active")
    .map(adFromCampaign);
  return [...own, ...inventory.map(adFromSponsoredItem)];
}

interface SponsoredCardProps {
  ad: AdUnit;
  /** Compact row (search results) vs full feed card. */
  compact?: boolean;
  /** Dark styling for full-screen reels surfaces. */
  dark?: boolean;
}

/** Clearly-labelled sponsored placement card. */
export default function SponsoredCard({ ad, compact, dark }: SponsoredCardProps) {
  const router = useRouter();
  const colors = useColors();

  function handleCta() {
    Haptics.selectionAsync();
    if (ad.websiteUrl) {
      Linking.openURL(ad.websiteUrl).catch(() => {});
    } else if (ad.route) {
      router.push(ad.route as any);
    }
  }

  const imageSource = ad.imageUri
    ? { uri: ad.imageUri }
    : ad.imageKey
      ? mediaImage(ad.imageKey)
      : undefined;

  const fg = dark ? "#FFFFFF" : colors.foreground;
  const sub = dark ? "rgba(255,255,255,0.75)" : colors.mutedForeground;

  if (compact) {
    return (
      <TouchableOpacity style={[styles.compactRow, { borderColor: colors.border }]} activeOpacity={0.85} onPress={handleCta}>
        <View style={styles.sponsorTagSmall}>
          <Text style={styles.sponsorTagText}>Sponsored</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.compactTitle, { color: fg }]} numberOfLines={1}>
            {ad.advertiserEmoji ? `${ad.advertiserEmoji} ` : ""}{ad.title}
          </Text>
          <Text style={[styles.compactSub, { color: sub }]} numberOfLines={1}>{ad.advertiserName}</Text>
        </View>
        <Text style={[styles.ctaTextSmall, { color: colors.primary }]}>{ad.cta}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.card, dark ? styles.cardDark : { borderColor: colors.border, backgroundColor: colors.card }]}>
      <View style={styles.headRow}>
        <View style={[styles.avatar, { backgroundColor: colors.primary + "18" }]}>
          <Text style={{ fontSize: 16 }}>{ad.advertiserEmoji ?? "📣"}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.advertiser, { color: fg }]} numberOfLines={1}>{ad.advertiserName}</Text>
          <View style={styles.sponsorTag}>
            <Text style={styles.sponsorTagText}>{ad.own ? "Sponsored · Your ad" : "Sponsored"}</Text>
          </View>
        </View>
        <Feather name="info" size={14} color={sub} />
      </View>

      {imageSource && <Image source={imageSource as any} style={styles.media} resizeMode="cover" />}

      <View style={styles.body}>
        <Text style={[styles.title, { color: fg }]} numberOfLines={2}>{ad.title}</Text>
        {!!ad.body && <Text style={[styles.bodyText, { color: sub }]} numberOfLines={2}>{ad.body}</Text>}
        <TouchableOpacity style={[styles.ctaBtn, { backgroundColor: colors.primary }]} activeOpacity={0.9} onPress={handleCta}>
          <Text style={styles.ctaText}>{ad.cta}</Text>
          <Feather name="arrow-right" size={14} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16, marginTop: 14, borderRadius: 14, borderWidth: 1, overflow: "hidden",
  },
  cardDark: { borderColor: "rgba(255,255,255,0.25)", backgroundColor: "#15101F" },
  headRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  advertiser: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  sponsorTag: {
    alignSelf: "flex-start", backgroundColor: "rgba(76,41,179,0.1)",
    borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginTop: 2,
  },
  sponsorTagSmall: {
    backgroundColor: "rgba(76,41,179,0.1)", borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3,
  },
  sponsorTagText: { fontSize: 9.5, fontFamily: "Inter_600SemiBold", color: "#4C29B3", textTransform: "uppercase", letterSpacing: 0.5 },
  media: { width: "100%", height: 180 },
  body: { padding: 12, gap: 6 },
  title: { fontSize: 15.5, fontFamily: "Inter_600SemiBold", lineHeight: 21 },
  bodyText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  ctaBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    borderRadius: 12, paddingVertical: 11, marginTop: 6,
  },
  ctaText: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
  compactRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderRadius: 12, padding: 10, marginBottom: 8,
  },
  compactTitle: { fontSize: 13.5, fontFamily: "Inter_600SemiBold" },
  compactSub: { fontSize: 11.5, fontFamily: "Inter_400Regular", marginTop: 1 },
  ctaTextSmall: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
