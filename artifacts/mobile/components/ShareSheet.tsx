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
import type { SharedContentPreview } from "@/data/mockData";
import { coupleImage, mediaImage, mediaVideo } from "@/data/imageAssets";

interface ShareSheetProps {
  /** Feed post being shared (full options: story, external, chats). */
  post: FeedPost | null;
  /**
   * Any other DuoDate content (photo, video, recommendation, creator content,
   * business post, memory…) as a pre-built preview. Chat + Account Chat only.
   */
  content?: SharedContentPreview | null;
  /** Optional external-share action for generic content (native OS sheet). */
  onShareExternal?: () => void;
  /** Records a completed generic-content share (external or to a chat). */
  onShared?: () => void;
  /** Called before a generic share opens a chat route. */
  onNavigateAway?: () => void;
  onClose: () => void;
}

/**
 * Reusable share sheet: repost a post to your Story (media OR branded quote
 * card for text/venue-only posts), send it to other apps, or share it into a
 * duo-to-duo chat or your private Account Chat as an interactive preview card
 * that members can open, react to, and discuss without leaving the chat.
 */
export default function ShareSheet({
  post,
  content,
  onShareExternal,
  onShared,
  onNavigateAway,
  onClose,
}: ShareSheetProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    matches, couples, addStorySegment, addStoryCard, sendMessage, sendHouseMessage,
    circleRooms, sendCircleMessage, recordPostShare, profile,
  } = useApp();
  const { shareContent } = useShare();
  const coupleById = React.useMemo(() => new Map(couples.map((c) => [c.id, c])), [couples]);

  const visible = post !== null || !!content;

  // Build an interactive preview snapshot from a feed post, resolving any
  // bundled asset to a real URI so chat screens can render it directly.
  function previewFromPost(p: FeedPost): SharedContentPreview {
    const creator = `${p.coupleNames[0]} & ${p.coupleNames[1]}`;
    let imageUri: string | undefined;
    let mediaKind: "image" | "video" | undefined;
    if (p.mediaUrl) {
      mediaKind = p.mediaKind === "video" ? "video" : "image";
      const mod = p.mediaKind === "video" ? mediaVideo(p.mediaUrl) : mediaImage(p.mediaUrl);
      if (p.mediaKind !== "video") {
        const resolved = mod ? Image.resolveAssetSource(mod as any) : null;
        imageUri = resolved?.uri;
      }
    } else {
      const resolved = coupleImage(p.couplePhotoUrl)
        ? Image.resolveAssetSource(coupleImage(p.couplePhotoUrl) as any)
        : null;
      imageUri = resolved?.uri ?? undefined;
    }
    return {
      contentType: "post",
      refId: p.id,
      title: p.venue || creator,
      subtitle: p.content.length > 120 ? p.content.slice(0, 120) + "…" : p.content,
      imageUri,
      mediaKind,
      creator,
    };
  }

  function activePreview(): SharedContentPreview | null {
    if (post) return previewFromPost(post);
    return content ?? null;
  }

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

  // Share into a duo-to-duo chat as an interactive preview card.
  function shareToChat(coupleId: string) {
    const preview = activePreview();
    if (!preview) return;
    sendMessage(coupleId, preview.creator ? `Shared from ${preview.creator}` : "Shared content", {
      kind: "shared-content",
      meta: { shared: preview },
    });
    if (post) recordPostShare(post.id);
    else onShared?.();
    onClose();
    Haptics.selectionAsync();
    onNavigateAway?.();
    router.push(`/chat/${coupleId}` as any);
  }

  // Share into the private Account Chat (couple/duo/group members only).
  function shareToAccountChat() {
    const preview = activePreview();
    if (!preview) return;
    const sender = profile?.name1?.trim() || "You";
    sendHouseMessage("", sender, preview);
    if (post) recordPostShare(post.id);
    else onShared?.();
    onClose();
    Haptics.selectionAsync();
    onNavigateAway?.();
    router.push("/house-chat" as any);
  }

  // Share into one of the Circle chats this account has joined.
  async function shareToCircle(circleId: string) {
    const preview = activePreview();
    if (!preview) return;
    await sendCircleMessage(circleId, {
      text: preview.creator ? `Shared from ${preview.creator}` : "Shared content",
      shared: preview,
    });
    if (post) recordPostShare(post.id);
    else onShared?.();
    Haptics.selectionAsync();
    onNavigateAway?.();
    onClose();
    setTimeout(() => router.push(`/circle/${circleId}` as any), 0);
  }

  return (
    <Modal
      visible={visible}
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
          <Text style={styles.shareTitle}>{post ? "Share post" : "Share to a chat"}</Text>
          {post ? (
            <Text style={styles.shareSub}>
              from {post.coupleNames[0]} & {post.coupleNames[1]}
            </Text>
          ) : content ? (
            <Text style={styles.shareSub} numberOfLines={1}>{content.title}</Text>
          ) : null}

          <ScrollView
            style={styles.shareOptions}
            contentContainerStyle={styles.shareOptionsContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {post && (
              <>
              <TouchableOpacity
                style={styles.shareStoryRow}
                activeOpacity={0.8}
                onPress={() => repostToStory(post)}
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
                onPress={() => shareExternally(post)}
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
              </>
            )}

            {!post && content && onShareExternal && (
              <TouchableOpacity
                style={styles.shareStoryRow}
                activeOpacity={0.8}
                onPress={() => {
                  onShared?.();
                  onClose();
                  onShareExternal();
                }}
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
            )}

            {/* Private chat between the members of this account. */}
            <TouchableOpacity
              style={styles.shareStoryRow}
              activeOpacity={0.8}
              onPress={shareToAccountChat}
            >
              <View style={styles.shareStoryIcon}>
                <Feather name="home" size={20} color="#4C29B3" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.shareStoryTitle}>Send to Account Chat</Text>
                <Text style={styles.shareStoryDesc}>Private — only your account members can see it</Text>
              </View>
              <Feather name="send" size={16} color="#4C29B3" />
            </TouchableOpacity>

            <Text style={styles.shareSectionLabel}>Send to a Circle chat</Text>
            {circleRooms.length === 0 ? (
              <Text style={styles.shareEmpty}>Join or create a Circle to share with the whole chat.</Text>
            ) : (
              circleRooms.map((circle) => (
                <TouchableOpacity
                  key={circle.id}
                  style={styles.shareChatRow}
                  activeOpacity={0.7}
                  onPress={() => shareToCircle(circle.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Send to ${circle.name} Circle chat`}
                >
                  <View style={styles.shareChatAvatarFallback}>
                    <Feather
                      name={circle.type === "business" ? "briefcase" : "users"}
                      size={17}
                      color="#4C29B3"
                    />
                  </View>
                  <View style={styles.shareChatText}>
                    <Text style={styles.shareChatName}>{circle.name}</Text>
                    <Text style={styles.shareChatMeta}>
                      {circle.memberCount} member{circle.memberCount !== 1 ? "s" : ""}
                    </Text>
                  </View>
                  <Feather name="send" size={16} color="#4C29B3" />
                </TouchableOpacity>
              ))
            )}

            <Text style={styles.shareSectionLabel}>Send to a chat</Text>
            {matches.length === 0 ? (
              <Text style={styles.shareEmpty}>No open chats yet. Match with a duo to share directly.</Text>
            ) : (
              matches.map((cid) => {
                const c = coupleById.get(cid);
                const label = c ? `${c.names[0]} & ${c.names[1]}` : cid;
                const initials = c ? (c.names[0][0] + c.names[1][0]).toUpperCase() : "?";
                return (
                  <TouchableOpacity
                    key={cid}
                    style={styles.shareChatRow}
                    activeOpacity={0.7}
                    onPress={() => shareToChat(cid)}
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
              })
            )}
          </ScrollView>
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
    maxHeight: "94%",
  },
  shareHandle: {
    alignSelf: "center", width: 40, height: 4, borderRadius: 2,
    backgroundColor: "#000000", opacity: 0.15, marginBottom: 14,
  },
  shareTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text },
  shareSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, opacity: 0.5, marginTop: 2 },
  shareOptions: { flexShrink: 1 },
  shareOptionsContent: { paddingBottom: 4 },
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
  shareChatText: { flex: 1 },
  shareChatMeta: { marginTop: 2, fontSize: 11.5, fontFamily: "Inter_400Regular", color: c.mutedForeground },
}));
