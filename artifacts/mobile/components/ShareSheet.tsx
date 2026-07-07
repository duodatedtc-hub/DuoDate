import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useShare } from "@/context/ShareContext";
import type { FeedPost } from "@/data/feedData";
import { coupleImage, mediaImage, mediaVideo } from "@/data/imageAssets";

interface ShareSheetProps {
  post: FeedPost | null;
  onClose: () => void;
}

/**
 * Reusable share sheet: repost a post to your Story (media OR branded quote
 * card for text/venue-only posts) or send it into an open chat. Every share is
 * tracked via recordPostShare so the feed can surface a share count.
 */
export default function ShareSheet({ post, onClose }: ShareSheetProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { matches, couples, addStorySegment, addStoryCard, sendMessage, recordPostShare } = useApp();
  const { shareContent } = useShare();
  const coupleById = React.useMemo(() => new Map(couples.map((c) => [c.id, c])), [couples]);

  // Share externally (native sheet) with a watermarked image + brand tagline.
  function shareExternally(p: FeedPost) {
    const creator = `${p.coupleNames[0]} & ${p.coupleNames[1]}`;
    const imageSource =
      p.mediaUrl && p.mediaKind === "image"
        ? mediaImage(p.mediaUrl)
        : !p.mediaUrl
          ? coupleImage(p.couplePhotoUrl)
          : undefined; // video → text-only share
    shareContent({
      type: "post",
      title: p.venue,
      body: p.content,
      creator,
      imageSource: imageSource ?? null,
    });
    recordPostShare(p.id);
    onClose();
    Haptics.selectionAsync();
  }

  function repostToStory(p: FeedPost) {
    const mention = `@${p.coupleNames[0]} & ${p.coupleNames[1]}`;
    const assetMod = p.mediaUrl
      ? (p.mediaKind === "video" ? mediaVideo(p.mediaUrl) : mediaImage(p.mediaUrl))
      : coupleImage(p.couplePhotoUrl);
    const resolved = assetMod ? Image.resolveAssetSource(assetMod as any) : null;
    if (resolved?.uri) {
      const kind: "image" | "video" = p.mediaUrl && p.mediaKind === "video" ? "video" : "image";
      addStorySegment({ uri: resolved.uri, kind }, `Reposted from ${mention}`);
    } else {
      // Text/venue-only post: generate a branded quote card instead of failing.
      addStoryCard(
        {
          quote: p.content,
          author: mention,
          ...(p.venue ? { venue: p.venue } : {}),
          colors: p.gradientColors,
        },
        `Reposted from ${mention}`,
      );
    }
    recordPostShare(p.id);
    onClose();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Reposted to your story", `Credited to ${mention}. Live for 24 hours.`);
  }

  // Share a community post into an open chat, auto-crediting the source duo.
  function shareToChat(p: FeedPost, coupleId: string) {
    const mention = `@${p.coupleNames[0]} & ${p.coupleNames[1]}`;
    const snippet = p.content.length > 90 ? p.content.slice(0, 90) + "…" : p.content;
    sendMessage(coupleId, `Shared a post from ${mention}: "${snippet}"`);
    recordPostShare(p.id);
    onClose();
    Haptics.selectionAsync();
    router.push(`/chat/${coupleId}` as any);
  }

  return (
    <Modal
      visible={post !== null}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.shareBackdrop} onPress={onClose}>
        <Pressable
          style={[styles.shareSheet, { paddingBottom: insets.bottom + 16 }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.shareHandle} />
          <Text style={styles.shareTitle}>Share post</Text>
          {post && (
            <Text style={styles.shareSub}>
              from {post.coupleNames[0]} & {post.coupleNames[1]}
            </Text>
          )}

          <TouchableOpacity
            style={styles.shareStoryRow}
            activeOpacity={0.8}
            onPress={() => post && repostToStory(post)}
          >
            <View style={styles.shareStoryIcon}>
              <Feather name="plus-circle" size={20} color="#4C29B3" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.shareStoryTitle}>Repost to your Story</Text>
              <Text style={styles.shareStoryDesc}>Auto-credits the original duo · live 24h</Text>
            </View>
            <Feather name="chevron-right" size={18} color={activeColors().text} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shareStoryRow}
            activeOpacity={0.8}
            onPress={() => post && shareExternally(post)}
          >
            <View style={styles.shareStoryIcon}>
              <Feather name="share-2" size={20} color="#4C29B3" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.shareStoryTitle}>Share to other apps</Text>
              <Text style={styles.shareStoryDesc}>Instagram, WhatsApp, X … · DuoDate watermark added</Text>
            </View>
            <Feather name="chevron-right" size={18} color={activeColors().text} />
          </TouchableOpacity>

          <Text style={styles.shareSectionLabel}>Send to a chat</Text>
          {matches.length === 0 ? (
            <Text style={styles.shareEmpty}>No open chats yet. Match with a duo to share directly.</Text>
          ) : (
            <ScrollView style={{ maxHeight: 260 }} keyboardShouldPersistTaps="handled">
              {matches.map((cid) => {
                const c = coupleById.get(cid);
                const label = c ? `${c.names[0]} & ${c.names[1]}` : cid;
                const initials = c ? (c.names[0][0] + c.names[1][0]).toUpperCase() : "?";
                return (
                  <TouchableOpacity
                    key={cid}
                    style={styles.shareChatRow}
                    activeOpacity={0.7}
                    onPress={() => post && shareToChat(post, cid)}
                  >
                    {c?.photoUrl ? (
                      <Image source={coupleImage(c.photoUrl)!} style={styles.shareChatAvatar} />
                    ) : (
                      <View style={styles.shareChatAvatarFallback}>
                        <Text style={styles.shareChatInitials}>{initials}</Text>
                      </View>
                    )}
                    <Text style={styles.shareChatName}>{label}</Text>
                    <Feather name="send" size={16} color="#4C29B3" />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = themed((c) => StyleSheet.create({
  shareBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  shareSheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    borderWidth: 1, borderColor: c.border,
    paddingTop: 10, paddingHorizontal: 20,
  },
  shareHandle: {
    alignSelf: "center", width: 40, height: 4, borderRadius: 2,
    backgroundColor: "#000000", opacity: 0.15, marginBottom: 14,
  },
  shareTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text },
  shareSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, opacity: 0.5, marginTop: 2 },
  shareStoryRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderColor: c.border, borderRadius: 14,
    padding: 14, marginTop: 16,
  },
  shareStoryIcon: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(76,41,179,0.08)",
  },
  shareStoryTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  shareStoryDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.text, opacity: 0.5, marginTop: 2 },
  shareSectionLabel: {
    fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.text, opacity: 0.5,
    textTransform: "uppercase", letterSpacing: 0.5, marginTop: 22, marginBottom: 6,
  },
  shareEmpty: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, opacity: 0.5, paddingVertical: 12 },
  shareChatRow: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: c.border,
  },
  shareChatAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: c.border },
  shareChatAvatarFallback: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: c.border, backgroundColor: "rgba(76,41,179,0.08)",
  },
  shareChatInitials: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.primary },
  shareChatName: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium", color: c.text },
}));
