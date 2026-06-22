import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  Modal,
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
import { confirmDialog } from "@/utils/dialog";
import MediaLightbox, { type LightboxMedia } from "@/components/MediaLightbox";
import VibePickerSheet from "@/components/VibePickerSheet";
import FollowButton, { FollowCounts } from "@/components/FollowButton";
import Badge from "@/components/Badge";
import BadgeDetailModal from "@/components/BadgeDetailModal";
import { MOCK_COUPLES } from "@/data/mockData";
import { coupleImage, mediaImage } from "@/data/imageAssets";
import { coupleSocial, formatCount } from "@/data/followData";
import { CARD_STATUS_BADGES } from "@/data/badgeData";
import { useColors } from "@/hooks/useColors";
import {
  buildInsights,
  calcCompatibility,
  compatTier,
} from "@/hooks/useCompatibility";

const MATCH_TYPE_ICONS: Record<string, { icon: string; color: string; label: string }> = {
  "double-date": { icon: "coffee",    color: "#FF8C42", label: "Double Dates" },
  networking:    { icon: "briefcase", color: "#4A90E2", label: "Networking"   },
  friendship:    { icon: "heart",     color: "#FF3B30", label: "Friendship"   },
  social:        { icon: "star",      color: "#6C3BFF", label: "Social Fun"   },
};

const INTEREST_GRADIENTS = [
  ["#6C3BFF", "#8B5CF6"],
  ["#4A90E2", "#60A5FA"],
  ["#FF8C42", "#FB923C"],
  ["#34C759", "#4ADE80"],
  ["#FF3B30", "#F87171"],
  ["#9B59B6", "#8E44AD"],
  ["#F39C12", "#E67E22"],
  ["#2ECC71", "#1ABC9C"],
];

export default function CoupleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile, matches, liked, likeCouple, passCouple, unmatch,
    isPremium, remaining, promptUpgrade,
    isFollowing, followCouple, unfollowCouple, sendVibe, blockCouple, reportCouple,
    hasVibed, removeVibe,
  } = useApp();
  const [vibeSheetVisible, setVibeSheetVisible] = useState(false);
  const [badgeModalId, setBadgeModalId] = useState<string | null>(null);
  const [reportVisible, setReportVisible] = useState(false);
  const [reportReason, setReportReason] = useState<string | null>(null);
  const [reportDescription, setReportDescription] = useState("");
  const [reportDone, setReportDone] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxMedia | null>(null);
  const reportTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (reportTimer.current) clearTimeout(reportTimer.current); }, []);

  const REPORT_REASONS = [
    "Inappropriate Content (Sexual)",
    "Harassment or Bullying",
    "Violent Behaviour",
    "Fake Account",
    "Spam",
    "Scam or Fraud",
    "Hate Speech",
    "Underage Account",
    "Dangerous Behaviour",
    "Other",
  ];

  const couple = MOCK_COUPLES.find((c) => c.id === id);
  const isMatch = matches.includes(id ?? "");
  const isLiked = liked.includes(id ?? "");

  const compatScore = profile && couple ? calcCompatibility(profile, couple) : null;
  const tier = compatScore != null ? compatTier(compatScore) : null;
  const insights = profile && couple ? buildInsights(profile, couple) : [];

  const galleryKeys = React.useMemo(() => {
    if (!couple) return [] as string[];
    const venues = ["venue_1", "venue_2", "venue_3", "venue_4", "venue_5"];
    const idx = MOCK_COUPLES.findIndex((c) => c.id === couple.id);
    const start = (idx >= 0 ? idx : 0) % venues.length;
    const rotated = [...venues.slice(start), ...venues.slice(0, start)];
    return [couple.photoUrl, ...rotated].filter(Boolean) as string[];
  }, [couple]);
  const resolveMedia = (k: string) =>
    k.startsWith("couple_") ? coupleImage(k) : mediaImage(k);

  // Deterministic, per-couple status badges (other duos — never "earned" dates).
  const coupleBadges = React.useMemo(() => {
    if (!couple) return [] as string[];
    const idx = MOCK_COUPLES.findIndex((c) => c.id === couple.id);
    const i = idx >= 0 ? idx : 0;
    const ids: string[] = [];
    if (couple.verified) ids.push("trusted");
    ids.push(CARD_STATUS_BADGES[i % CARD_STATUS_BADGES.length]);
    if (i % 2 === 0) ids.push(CARD_STATUS_BADGES[(i + 1) % CARD_STATUS_BADGES.length]);
    return Array.from(new Set(ids));
  }, [couple]);

  const social = couple ? coupleSocial(couple.id) : { followers: 0, following: 0 };
  const followingThem = isFollowing(id ?? "");

  const topPad = Platform.OS === "web" ? 20 : insets.top;

  if (!couple) {
    return (
      <View style={[ss.container, { backgroundColor: "#FFFFFF" }]}>
        <Text style={{ color: "#15101F", padding: 24 }}>Couple not found.</Text>
      </View>
    );
  }

  const initial1 = couple.names[0][0].toUpperCase();
  const initial2 = couple.names[1][0].toUpperCase();
  const coverSrc = (couple.photoUrl ? resolveMedia(couple.photoUrl) : undefined) ?? mediaImage("venue_1");

  const compatColor =
    compatScore == null ? "#6C3BFF"
    : tier === "high" ? "#6C3BFF"
    : tier === "mid" ? "#34C759"
    : "#FF8C42";

  function handleLike() {
    if (!isPremium && remaining.swipes <= 0) {
      promptUpgrade({
        title: "That's all for today",
        message:
          "You've reached your 25 daily Discover swipes. Upgrade to DuoDate Premium for unlimited swiping — or check back tomorrow.",
      });
      return;
    }
    if (!isPremium && remaining.likes <= 0) {
      promptUpgrade({
        title: "Out of likes for today",
        message:
          "Free members can send 10 likes a day. Upgrade to DuoDate Premium for unlimited likes.",
      });
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    likeCouple(id ?? "");
    router.back();
  }

  function handlePass() {
    if (!isPremium && remaining.swipes <= 0) {
      promptUpgrade({
        title: "That's all for today",
        message:
          "You've reached your 25 daily Discover swipes. Upgrade to DuoDate Premium for unlimited swiping — or check back tomorrow.",
      });
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    passCouple(id ?? "");
    router.back();
  }

  function handleUnmatch() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDialog({
      title: "Unmatch",
      message: `Unmatch with ${couple!.names[0]} & ${couple!.names[1]}?`,
      confirmText: "Unmatch",
      destructive: true,
      onConfirm: () => { unmatch(id ?? ""); router.back(); },
    });
  }

  function handleReport() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setReportReason(null);
    setReportDone(false);
    setReportVisible(true);
  }

  function submitReport() {
    if (!reportReason) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Reporting logs a moderation report, then blocks the duo so they no longer surface.
    reportCouple(id ?? "", reportReason, reportDescription);
    setReportDone(true);
    reportTimer.current = setTimeout(() => {
      setReportVisible(false);
      setReportDone(false);
      setReportReason(null);
      setReportDescription("");
      router.back();
    }, 1600);
  }

  function handleBlock() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDialog({
      title: "Block",
      message: `Block ${couple!.names[0]} & ${couple!.names[1]}? They won't be able to reach you and you'll stop seeing them.`,
      confirmText: "Block",
      destructive: true,
      onConfirm: () => { blockCouple(id ?? ""); router.back(); },
    });
  }

  function handleToggleFollow() {
    if (followingThem) unfollowCouple(id ?? "");
    else followCouple(id ?? "");
  }

  function handleVibeSend(vibeId: string) {
    sendVibe(id ?? "", vibeId);
    setVibeSheetVisible(false);
  }

  const vibed = hasVibed(id ?? "");

  function handleVibePress() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (vibed) {
      confirmDialog({
        title: "Remove Vibe",
        message: `Take back your vibe to ${couple!.names[0]} & ${couple!.names[1]}?`,
        confirmText: "Remove",
        destructive: true,
        onConfirm: () => removeVibe(id ?? ""),
      });
    } else {
      setVibeSheetVisible(true);
    }
  }

  return (
    <View style={[ss.container, { backgroundColor: "#FFFFFF" }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 }}
      >
        {/* ── HERO ── */}
        <View style={ss.heroWrap}>
          {coverSrc ? (
            <TouchableOpacity
              style={ss.heroCover}
              onPress={() => setLightbox({ source: coverSrc, kind: "image" })}
              activeOpacity={0.9}
            >
              <Image source={coverSrc} style={ss.heroCover} resizeMode="cover" />
            </TouchableOpacity>
          ) : null}
          <LinearGradient
            colors={[couple.gradientColors[0] + "B3", couple.gradientColors[1] + "8C", "#FFFFFF"]}
            style={[ss.hero, { paddingTop: topPad + 12 }]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
          >
            {/* Decorative rings */}
            <View style={ss.heroRing1} />
            <View style={ss.heroRing2} />

            {/* Nav bar */}
            <View style={ss.navBar}>
              <TouchableOpacity style={ss.navBtn} onPress={() => router.back()} activeOpacity={0.8}>
                <Feather name="arrow-left" size={20} color="#fff" />
              </TouchableOpacity>
              <View style={ss.navRight}>
                {isMatch && (
                  <TouchableOpacity style={ss.navBtn} onPress={handleUnmatch} activeOpacity={0.8}>
                    <Feather name="user-x" size={18} color="rgba(255,255,255,0.7)" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={ss.navBtn} onPress={handleReport} activeOpacity={0.8}>
                  <Feather name="flag" size={18} color="rgba(255,255,255,0.7)" />
                </TouchableOpacity>
                <TouchableOpacity style={ss.navBtn} onPress={handleBlock} activeOpacity={0.8}>
                  <Feather name="slash" size={18} color="rgba(255,255,255,0.7)" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Dual avatar circles */}
            <View style={ss.avatarsRow}>
              <View style={[ss.avatarOuter, ss.avatarL]}>
                <LinearGradient
                  colors={[couple.gradientColors[0], couple.gradientColors[1]]}
                  style={ss.avatarGrad}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={ss.avatarInit}>{initial1}</Text>
                </LinearGradient>
              </View>

              <View style={ss.avatarConnector}>
                <Text style={ss.avatarConnectorHeart}>♥</Text>
              </View>

              <View style={[ss.avatarOuter, ss.avatarR]}>
                <LinearGradient
                  colors={[couple.gradientColors[1], couple.gradientColors[0]]}
                  style={ss.avatarGrad}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={ss.avatarInit}>{initial2}</Text>
                </LinearGradient>
              </View>

              {couple.verified && (
                <View style={ss.verifiedBadge}>
                  <Feather name="check" size={11} color="#fff" />
                </View>
              )}
            </View>

            {/* Names */}
            <Text style={ss.heroNames} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>
              {couple.names[0]} & {couple.names[1]}
            </Text>

            {/* Ages row */}
            <View style={ss.heroAgesRow}>
              <View style={ss.heroBubble}>
                <Text style={ss.heroBubbleLabel}>{couple.names[0]}</Text>
                <Text style={ss.heroBubbleValue}>{couple.ages[0]}</Text>
              </View>
              <View style={ss.heroSep} />
              <View style={ss.heroBubble}>
                <Text style={ss.heroBubbleLabel}>{couple.names[1]}</Text>
                <Text style={ss.heroBubbleValue}>{couple.ages[1]}</Text>
              </View>
            </View>

            {/* Vibe + location */}
            <View style={ss.heroMeta}>
              <View style={ss.vibePill}>
                <Text style={ss.vibePillText}>✦ {couple.vibe}</Text>
              </View>
              <View style={ss.locPill}>
                <Feather name="map-pin" size={11} color="rgba(255,255,255,0.95)" />
                <Text style={ss.locPillText}>{couple.location} · {couple.distance}</Text>
              </View>
            </View>

            {/* Compat score bar */}
            {compatScore != null && (
              <View style={[ss.compatBar, { borderColor: compatColor + "40" }]}>
                <View style={[ss.compatDot, { backgroundColor: compatColor }]} />
                <Text style={[ss.compatBarText, { color: compatColor }]}>
                  {compatScore}% compatibility match
                </Text>
                <View style={ss.compatTrack}>
                  <View style={[ss.compatFill, { width: `${compatScore}%` as any, backgroundColor: compatColor }]} />
                </View>
              </View>
            )}
          </LinearGradient>
        </View>

        {/* ── SOCIAL: follow + counts + badges ── */}
        <View style={ss.socialBlock}>
          <View style={ss.followRow}>
            <FollowCounts
              followers={formatCount(social.followers)}
              following={formatCount(social.following)}
            />
            <FollowButton
              following={followingThem}
              onToggle={handleToggleFollow}
              size="sm"
            />
          </View>
          {coupleBadges.length > 0 && (
            <View style={ss.badgeRow}>
              {coupleBadges.map((bid) => (
                <Badge
                  key={bid}
                  id={bid}
                  size="md"
                  showLabel
                  onPress={() => setBadgeModalId(bid)}
                />
              ))}
            </View>
          )}
        </View>

        {/* ── CONTENT ── */}
        <View style={ss.content}>

          {/* Bio */}
          <View style={ss.card}>
            <View style={ss.cardHeader}>
              <Feather name="align-left" size={14} color="#9B7BFF" />
              <Text style={ss.cardLabel}>ABOUT US</Text>
            </View>
            <Text style={ss.bioText}>{couple.bio}</Text>
          </View>

          {/* Photos / uploads */}
          {galleryKeys.length > 0 && (
            <View style={ss.card}>
              <View style={ss.cardHeader}>
                <Feather name="image" size={14} color="#9B7BFF" />
                <Text style={ss.cardLabel}>PHOTOS</Text>
                <View style={ss.countBadge}>
                  <Text style={ss.countBadgeText}>{galleryKeys.length}</Text>
                </View>
              </View>
              <View style={ss.galleryGrid}>
                {galleryKeys.map((k, i) => {
                  const src = resolveMedia(k);
                  if (!src) return null;
                  return (
                    <TouchableOpacity
                      key={k + i}
                      style={ss.galleryTile}
                      onPress={() => setLightbox({ source: src, kind: "image" })}
                      activeOpacity={0.85}
                    >
                      <Image source={src} style={ss.galleryImg} resizeMode="cover" />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Why you'd get along */}
          {insights.length > 0 && (
            <View style={[ss.card, { borderColor: compatColor + "35", borderWidth: 1.5 }]}>
              <View style={ss.cardHeader}>
                <Feather name="zap" size={14} color={compatColor} />
                <Text style={[ss.cardLabel, { color: compatColor }]}>WHY YOU'D GET ALONG</Text>
              </View>
              <View style={ss.insightsList}>
                {insights.map((insight, i) => (
                  <View key={i} style={ss.insightRow}>
                    <View style={[ss.insightIcon, { backgroundColor: insight.highlight ? compatColor + "18" : "rgba(0,0,0,0.06)" }]}>
                      <Feather
                        name={insight.icon as "star"}
                        size={13}
                        color={insight.highlight ? compatColor : "rgba(0,0,0,0.35)"}
                      />
                    </View>
                    <Text style={[ss.insightText, { color: insight.highlight ? "#15101F" : "rgba(0,0,0,0.5)", fontFamily: insight.highlight ? "Inter_500Medium" : "Inter_400Regular" }]}>
                      {insight.text}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Interests */}
          <View style={ss.card}>
            <View style={ss.cardHeader}>
              <Feather name="tag" size={14} color="#9B7BFF" />
              <Text style={ss.cardLabel}>INTERESTS</Text>
              <View style={ss.countBadge}>
                <Text style={ss.countBadgeText}>{couple.interests.length}</Text>
              </View>
            </View>
            <View style={ss.interestsGrid}>
              {couple.interests.map((interest, i) => (
                <LinearGradient
                  key={interest}
                  colors={INTEREST_GRADIENTS[i % INTEREST_GRADIENTS.length] as [string, string]}
                  style={ss.interestChip}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={ss.interestChipText}>{interest}</Text>
                </LinearGradient>
              ))}
            </View>
          </View>

          {/* Looking for */}
          <View style={ss.card}>
            <View style={ss.cardHeader}>
              <Feather name="search" size={14} color="#9B7BFF" />
              <Text style={ss.cardLabel}>LOOKING FOR</Text>
            </View>
            <View style={ss.matchTypesGrid}>
              {couple.matchTypes.map((type) => {
                const meta = MATCH_TYPE_ICONS[type] ?? { icon: "star", color: "#6C3BFF", label: type };
                return (
                  <View key={type} style={[ss.matchTypeCard, { backgroundColor: meta.color + "12", borderColor: meta.color + "30" }]}>
                    <View style={[ss.matchTypeIcon, { backgroundColor: meta.color + "20" }]}>
                      <Feather name={meta.icon as "star"} size={18} color={meta.color} />
                    </View>
                    <Text style={[ss.matchTypeLabel, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Social proof */}
          <View style={ss.socialRow}>
            <View style={ss.socialCard}>
              <Text style={ss.socialValue}>{couple.interests.length}</Text>
              <Text style={ss.socialLabel}>Interests</Text>
            </View>
            <View style={ss.socialCard}>
              <Text style={ss.socialValue}>{couple.matchTypes.length}</Text>
              <Text style={ss.socialLabel}>Looking for</Text>
            </View>
          </View>

        </View>
      </ScrollView>

      {/* ── STICKY BOTTOM CTA ── */}
      <View style={[ss.stickyBottom, { paddingBottom: insets.bottom + 12 }]}>
        <LinearGradient
          colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.98)"]}
          style={ss.stickyFade}
          pointerEvents="none"
        />

        {isMatch ? (
          /* Matched: Send a Vibe + Open Chat */
          <View style={ss.ctaRow}>
            <TouchableOpacity
              style={ss.vibeBtn}
              onPress={handleVibePress}
              activeOpacity={0.85}
            >
              <View style={ss.vibeBtnInner}>
                <Text style={ss.vibeBtnEmoji}>{vibed ? "✓" : "✦"}</Text>
                <Text style={ss.vibeBtnText}>{vibed ? "Vibed" : "Send a Vibe"}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={ss.chatBtn}
              onPress={() => router.push(`/chat/${id}`)}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={["#6C3BFF", "#4A90E2"]}
                style={ss.chatBtnGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Feather name="message-circle" size={18} color="#fff" />
                <Text style={ss.chatBtnText}>Open Chat</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Send a Vibe + Follow — available for any duo */}
            <View style={[ss.ctaRow, { marginBottom: 10 }]}>
              <TouchableOpacity
                style={ss.vibeBtn}
                onPress={handleVibePress}
                activeOpacity={0.85}
              >
                <View style={ss.vibeBtnInner}>
                  <Text style={ss.vibeBtnEmoji}>{vibed ? "✓" : "✦"}</Text>
                  <Text style={ss.vibeBtnText}>{vibed ? "Vibed" : "Send a Vibe"}</Text>
                </View>
              </TouchableOpacity>
              <FollowButton
                following={followingThem}
                onToggle={handleToggleFollow}
                size="md"
              />
            </View>

            {isLiked ? (
              /* Already liked, waiting */
              <View style={ss.waitingCard}>
                <Text style={ss.waitingEmoji}>💜</Text>
                <View>
                  <Text style={ss.waitingTitle}>You already liked them!</Text>
                  <Text style={ss.waitingSub}>Waiting for {couple.names[0]} & {couple.names[1]} to match back.</Text>
                </View>
              </View>
            ) : (
              /* Not yet swiped: Like + Pass */
              <View style={ss.ctaRow}>
                <TouchableOpacity
                  style={ss.passBtn}
                  onPress={handlePass}
                  activeOpacity={0.85}
                >
                  <Feather name="x" size={22} color="#FF3B30" />
                  <Text style={ss.passBtnText}>Pass</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={ss.connectBtn}
                  onPress={handleLike}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={["#6C3BFF", "#4A90E2"]}
                    style={ss.connectBtnGrad}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    <Feather name="heart" size={18} color="#fff" />
                    <Text style={ss.connectBtnText}>💜 Connect</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}
      </View>

      {/* ── SEND A VIBE SHEET ── */}
      <VibePickerSheet
        visible={vibeSheetVisible}
        coupleName={`${couple.names[0]} & ${couple.names[1]}`}
        onClose={() => setVibeSheetVisible(false)}
        onSend={handleVibeSend}
      />

      {/* ── BADGE DETAIL ── */}
      <BadgeDetailModal
        badgeId={badgeModalId}
        earnedDate={null}
        onClose={() => setBadgeModalId(null)}
      />

      {/* ── Report modal ── */}
      <Modal visible={reportVisible} transparent animationType="slide">
        <View style={ss.modalOverlay}>
          <TouchableOpacity style={ss.modalBackdrop} onPress={() => setReportVisible(false)} />
          <View style={[ss.vibeSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={ss.sheetHandle} />

            {reportDone ? (
              <View style={ss.sentConfirmation}>
                <Text style={ss.sentEmoji}>🛡️</Text>
                <Text style={ss.sentTitle}>Report submitted. Thanks for keeping DuoDate safe.</Text>
              </View>
            ) : (
              <>
                <Text style={ss.sheetTitle}>Report {couple.names[0]} & {couple.names[1]}</Text>
                <Text style={ss.sheetSub}>
                  Reports are confidential. Our moderation team reviews every report within 24 hours.
                </Text>

                <View style={ss.reasonList}>
                  {REPORT_REASONS.map((reason) => (
                    <TouchableOpacity
                      key={reason}
                      style={[ss.reasonOption, reportReason === reason && ss.reasonOptionSelected]}
                      onPress={() => { Haptics.selectionAsync(); setReportReason(reason); }}
                      activeOpacity={0.8}
                    >
                      <Text style={[ss.reasonText, reportReason === reason && ss.reasonTextSelected]}>
                        {reason}
                      </Text>
                      {reportReason === reason && (
                        <View style={ss.reasonCheck}>
                          <Feather name="check" size={13} color="#fff" />
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={ss.reportInputLabel}>Add a description (optional)</Text>
                <TextInput
                  style={ss.reportInput}
                  value={reportDescription}
                  onChangeText={setReportDescription}
                  placeholder="Tell us what happened so we can review it faster…"
                  placeholderTextColor="rgba(0,0,0,0.35)"
                  multiline
                  maxLength={500}
                />

                <TouchableOpacity
                  style={[ss.reportSubmitBtn, !reportReason && { opacity: 0.4 }]}
                  onPress={submitReport}
                  disabled={!reportReason}
                  activeOpacity={0.85}
                >
                  <Feather name="flag" size={16} color="#fff" />
                  <Text style={ss.reportSubmitText}>Submit Report</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      <MediaLightbox media={lightbox} onClose={() => setLightbox(null)} />
    </View>
  );
}

const ss = StyleSheet.create({
  container: { flex: 1 },
  reasonList: { gap: 0, marginBottom: 8 },
  reasonOption: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 14, paddingHorizontal: 16,
    borderRadius: 14, borderWidth: 1.5, borderColor: "#ECE7F6",
    backgroundColor: "#FBFAFF", marginBottom: 8,
  },
  reasonOptionSelected: { borderColor: "#6C3BFF", backgroundColor: "#F1EAFF" },
  reportInputLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#2A2540", marginBottom: 8 },
  reportInput: {
    minHeight: 84, borderRadius: 14, borderWidth: 1.5, borderColor: "#ECE7F6",
    backgroundColor: "#FBFAFF", padding: 14, fontSize: 14, fontFamily: "Inter_400Regular",
    color: "#2A2540", textAlignVertical: "top", marginBottom: 14,
  },
  reasonText: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", color: "#2A2540" },
  reasonTextSelected: { color: "#6C3BFF", fontFamily: "Inter_600SemiBold" },
  reasonCheck: {
    width: 22, height: 22, borderRadius: 11, backgroundColor: "#6C3BFF",
    alignItems: "center", justifyContent: "center", marginLeft: 8,
  },
  reportSubmitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "#FF3B30", borderRadius: 16, paddingVertical: 15, marginTop: 8,
  },
  reportSubmitText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff" },

  // Hero
  heroWrap: { position: "relative", overflow: "hidden" },
  heroCover: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    overflow: "hidden",
    position: "relative",
  },
  heroRing1: {
    position: "absolute", width: 320, height: 320, borderRadius: 160,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
    top: -80, right: -80,
  },
  heroRing2: {
    position: "absolute", width: 180, height: 180, borderRadius: 90,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.18)",
    top: 60, left: -60,
  },
  navBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginBottom: 20,
  },
  navBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(0,0,0,0.05)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
  },
  navRight: { flexDirection: "row", gap: 8 },

  avatarsRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    marginBottom: 6, position: "relative",
  },
  avatarOuter: {
    width: 90, height: 90, borderRadius: 45,
    overflow: "hidden",
    borderWidth: 3, borderColor: "#FFFFFF",
  },
  avatarL: { zIndex: 2, marginRight: -14 },
  avatarR: { zIndex: 1, marginLeft: -14 },
  avatarGrad: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarInit: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#fff" },
  avatarConnector: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: "#FFFFFF",
    alignItems: "center", justifyContent: "center",
    zIndex: 3,
    borderWidth: 2, borderColor: "rgba(108,59,255,0.20)",
  },
  avatarConnectorHeart: { fontSize: 14, color: "#FF8C42" },
  verifiedBadge: {
    position: "absolute", bottom: 2, right: "30%",
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: "#4A90E2",
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#FFFFFF",
    zIndex: 10,
  },
  heroNames: {
    fontSize: 26, fontFamily: "Inter_700Bold", color: "#FFFFFF",
    textAlign: "center", letterSpacing: -0.3, marginTop: 14,
    textShadowColor: "rgba(0,0,0,0.35)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8,
  },
  heroAgesRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.04)", borderRadius: 16,
    marginTop: 12, paddingVertical: 12, paddingHorizontal: 8,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.22)",
  },
  heroBubble: { flex: 1, alignItems: "center", gap: 2 },
  heroBubbleLabel: { fontSize: 10, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  heroBubbleValue: {
    fontSize: 16, fontFamily: "Inter_700Bold", color: "#FFFFFF",
    textShadowColor: "rgba(0,0,0,0.3)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6,
  },
  heroSep: { width: 1, height: 28, backgroundColor: "rgba(255,255,255,0.3)" },
  heroMeta: {
    flexDirection: "row", gap: 8, justifyContent: "center",
    flexWrap: "wrap", marginTop: 12,
  },
  vibePill: {
    backgroundColor: "rgba(108,59,255,0.25)", borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 6,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.4)",
  },
  vibePillText: {
    fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#FFFFFF", fontStyle: "italic",
    textShadowColor: "rgba(0,0,0,0.25)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
  locPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(0,0,0,0.04)", borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.22)",
  },
  locPillText: {
    fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.95)",
    textShadowColor: "rgba(0,0,0,0.25)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
  compatBar: {
    marginTop: 14, flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "rgba(0,0,0,0.02)", borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1.5,
  },
  compatDot: { width: 8, height: 8, borderRadius: 4 },
  compatBarText: { fontSize: 12, fontFamily: "Inter_600SemiBold", flex: 1 },
  compatTrack: {
    width: 60, height: 4, backgroundColor: "rgba(0,0,0,0.08)",
    borderRadius: 2, overflow: "hidden",
  },
  compatFill: { height: "100%", borderRadius: 2 },

  // Social block (follow + counts + badges)
  socialBlock: {
    paddingHorizontal: 16, paddingTop: 16, gap: 14,
  },
  followRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    flexWrap: "wrap", gap: 12,
  },
  badgeRow: {
    flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 14,
  },

  // Content cards
  content: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  card: {
    backgroundColor: "#ECE7F6", borderRadius: 20, padding: 18, gap: 14,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
    shadowColor: "#2A0E63",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.20, shadowRadius: 8, elevation: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 7 },
  cardLabel: {
    fontSize: 11, fontFamily: "Inter_700Bold",
    letterSpacing: 1.2, textTransform: "uppercase", color: "#9B7BFF",
    flex: 1,
  },
  countBadge: {
    backgroundColor: "rgba(108,59,255,0.2)", borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  countBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#9B7BFF" },
  bioText: {
    fontSize: 15, fontFamily: "Inter_400Regular",
    color: "rgba(0,0,0,0.8)", lineHeight: 24,
  },

  galleryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  galleryTile: {
    width: "31.5%", aspectRatio: 1, borderRadius: 12, overflow: "hidden",
    backgroundColor: "rgba(108,59,255,0.06)",
  },
  galleryImg: { width: "100%", height: "100%" },

  insightsList: { gap: 10 },
  insightRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  insightIcon: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1,
  },
  insightText: { fontSize: 14, lineHeight: 20, flex: 1 },

  interestsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  interestChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
  },
  interestChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },

  matchTypesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  matchTypeCard: {
    flex: 1, minWidth: "44%", borderRadius: 16, borderWidth: 1.5,
    padding: 14, alignItems: "center", gap: 8,
  },
  matchTypeIcon: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: "center", justifyContent: "center",
  },
  matchTypeLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", textAlign: "center" },

  socialRow: { flexDirection: "row", gap: 10 },
  socialCard: {
    flex: 1, backgroundColor: "#ECE7F6", borderRadius: 16, padding: 16,
    alignItems: "center", gap: 4,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.20)",
  },
  socialValue: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#15101F" },
  socialLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)" },

  // Sticky bottom
  stickyBottom: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    paddingHorizontal: 16, paddingTop: 12,
  },
  stickyFade: {
    position: "absolute", top: -40, left: 0, right: 0, height: 52,
  },
  ctaRow: { flexDirection: "row", gap: 12, alignItems: "center" },

  vibeBtn: {
    flex: 1, borderRadius: 16,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.5)",
    backgroundColor: "rgba(108,59,255,0.12)",
    overflow: "hidden",
  },
  vibeBtnInner: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 7, paddingVertical: 15,
  },
  vibeBtnEmoji: { fontSize: 14, color: "#9B7BFF" },
  vibeBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#9B7BFF" },

  chatBtn: { flex: 1, borderRadius: 16, overflow: "hidden" },
  chatBtnGrad: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 15,
  },
  chatBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff" },

  passBtn: {
    flex: 0.45, borderRadius: 16, paddingVertical: 15,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
    backgroundColor: "rgba(255,59,48,0.1)",
    borderWidth: 1.5, borderColor: "rgba(255,59,48,0.4)",
  },
  passBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#FF3B30" },

  connectBtn: { flex: 1, borderRadius: 16, overflow: "hidden" },
  connectBtnGrad: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 15,
  },
  connectBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff" },

  waitingCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "rgba(108,59,255,0.12)", borderRadius: 16,
    paddingHorizontal: 18, paddingVertical: 14,
    borderWidth: 1.5, borderColor: "rgba(108,59,255,0.3)",
  },
  waitingEmoji: { fontSize: 24 },
  waitingTitle: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#15101F" },
  waitingSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", marginTop: 2 },

  // Vibe modal
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  vibeSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 20,
    borderTopWidth: 1, borderColor: "rgba(108,59,255,0.20)",
    gap: 16,
  },
  sheetHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.1)",
    alignSelf: "center", marginBottom: 4,
  },
  sheetTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#15101F" },
  sheetSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", marginTop: -8 },

  vibeList: { gap: 10 },
  vibeOption: {
    flexDirection: "row", alignItems: "flex-start", gap: 12,
    backgroundColor: "rgba(0,0,0,0.02)", borderRadius: 16,
    padding: 14, borderWidth: 1.5, borderColor: "rgba(108,59,255,0.22)",
  },
  vibeOptionSelected: {
    backgroundColor: "rgba(108,59,255,0.1)",
    borderColor: "rgba(108,59,255,0.3)",
  },
  vibeOptionEmoji: { fontSize: 22, lineHeight: 26 },
  vibeOptionText: {
    flex: 1, fontSize: 13, fontFamily: "Inter_400Regular",
    color: "rgba(0,0,0,0.6)", lineHeight: 19,
  },
  vibeOptionTextSelected: { color: "#15101F", fontFamily: "Inter_500Medium" },
  vibeCheckmark: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: "#6C3BFF",
    alignItems: "center", justifyContent: "center",
    flexShrink: 0, alignSelf: "center",
  },

  sendVibeBtn: { borderRadius: 16, overflow: "hidden" },
  sendVibeBtnGrad: { paddingVertical: 16, alignItems: "center" },
  sendVibeBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },

  sentConfirmation: {
    alignItems: "center", gap: 12, paddingVertical: 24,
  },
  sentEmoji: { fontSize: 40, color: "#6C3BFF" },
  sentTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#15101F" },
});
