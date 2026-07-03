import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { getBusiness } from "@/data/businessData";
import { nearbyImage } from "@/data/imageAssets";
import {
  distanceLabel,
  NEARBY_KINDS,
  nearbyKindMeta,
  type NearbyActivity,
  type NearbyKind,
  type NearbyVisibility,
} from "@/data/nearbyData";

const PURPLE = "#4C29B3";
const BORDER = "#000000";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const hrs = Math.floor(m / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const d = Math.floor(hrs / 24);
  return `${d}d ago`;
}

function shortDistance(km: number): string {
  if (km < 1) return "< 1 km";
  return `${Math.round(km)} km`;
}

function capitalize(s: string): string {
  return s.length ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

const VISIBILITY_OPTIONS: { key: NearbyVisibility; label: string; icon: React.ComponentProps<typeof Feather>["name"] }[] = [
  { key: "everyone", label: "Everyone", icon: "globe" },
  { key: "connections", label: "Connections", icon: "users" },
  { key: "hidden", label: "Hidden", icon: "eye-off" },
];

export default function NearbyScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const {
    nearbyActivity,
    nearbyVisibility,
    setNearbyVisibility,
    toggleNearbyLike,
    toggleNearbySave,
    commentOnNearby,
  } = useApp();

  const [filter, setFilter] = useState<"all" | NearbyKind>("all");
  const [savedOnly, setSavedOnly] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  const [actionsOn, setActionsOn] = useState<NearbyActivity | null>(null);
  const [commentOn, setCommentOn] = useState<NearbyActivity | null>(null);
  const [commentText, setCommentText] = useState("");

  const thumbH = Math.round(((width || 360) * 9) / 16);

  const list = useMemo(
    () =>
      nearbyActivity
        .filter((a) => filter === "all" || a.kind === filter)
        .filter((a) => !savedOnly || a.savedByMe)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [nearbyActivity, filter, savedOnly],
  );

  function openProfile(actor: NearbyActivity["actor"]) {
    if (actor.business) {
      const coupleId = getBusiness(actor.id)?.coupleId;
      if (coupleId) router.push(`/couple/${coupleId}` as never);
      return;
    }
    router.push(`/couple/${actor.id}` as never);
  }

  // Keep sheet targets in sync with live context state.
  const actionsLive = actionsOn ? nearbyActivity.find((a) => a.id === actionsOn.id) ?? null : null;
  const commentLive = commentOn ? nearbyActivity.find((a) => a.id === commentOn.id) ?? null : null;

  function submitComment() {
    if (!commentLive) return;
    commentOnNearby(commentLive.id, commentText);
    setCommentText("");
    setCommentOn(null);
  }

  const kindChips: ("all" | NearbyKind)[] = ["all", ...NEARBY_KINDS.map((k) => k.key)];

  return (
    <View style={styles.container}>
      <PageHeader title="Nearby" subtitle="What duos around you are up to" />

      {/* Category chips (YouTube-style) */}
      <View style={styles.chipBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <TouchableOpacity style={styles.privacyChip} onPress={() => setShowPrivacy(true)} activeOpacity={0.8}>
            <Feather name="shield" size={13} color="#000" />
          </TouchableOpacity>
          {kindChips.map((k) => {
            const on = filter === k && !savedOnly;
            const label = k === "all" ? "All" : nearbyKindMeta(k).label;
            return (
              <TouchableOpacity
                key={k}
                style={[styles.chip, on && styles.chipOn]}
                onPress={() => {
                  setSavedOnly(false);
                  setFilter(k);
                }}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={[styles.chip, savedOnly && styles.chipOn]}
            onPress={() => setSavedOnly((s) => !s)}
            activeOpacity={0.8}
          >
            <Feather name="bookmark" size={12} color={savedOnly ? "#fff" : "#000"} />
            <Text style={[styles.chipText, savedOnly && styles.chipTextOn]}>Saved</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {list.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="map-pin" size={26} color={PURPLE} />
            <Text style={styles.emptyText}>
              {savedOnly ? "You haven't saved any activity yet." : "No nearby activity to show right now."}
            </Text>
          </View>
        ) : (
          list.map((a) => {
            const meta = nearbyKindMeta(a.kind);
            const media = a.media && a.media.length > 0 ? a.media[0] : undefined;
            const isVideo = media?.kind === "video";
            return (
              <View key={a.id} style={styles.videoCard}>
                {/* Thumbnail */}
                <TouchableOpacity activeOpacity={0.92} onPress={() => setCommentOn(a)}>
                  {media ? (
                    <Image
                      source={nearbyImage(media.uri) ?? { uri: media.uri }}
                      style={[styles.thumb, { height: thumbH }]}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={[styles.thumbPlaceholder, { height: thumbH, backgroundColor: meta.color }]}>
                      <Feather name={meta.icon} size={40} color="rgba(255,255,255,0.9)" />
                    </View>
                  )}
                  {isVideo ? (
                    <View style={styles.playCircle}>
                      <Feather name="play" size={22} color="#fff" />
                    </View>
                  ) : null}
                  {a.venue ? (
                    <View style={styles.venueChip}>
                      <Feather name="map-pin" size={10} color="#fff" />
                      <Text style={styles.venueChipText} numberOfLines={1}>{a.venue}</Text>
                    </View>
                  ) : null}
                  <View style={styles.distBadge}>
                    <Text style={styles.distBadgeText}>{shortDistance(a.distanceKm)}</Text>
                  </View>
                </TouchableOpacity>

                {/* Info row */}
                <View style={styles.infoRow}>
                  <TouchableOpacity onPress={() => openProfile(a.actor)} activeOpacity={0.8}>
                    <View style={[styles.avatar, a.actor.business && { borderRadius: 12 }]}>
                      <Text style={styles.avatarText}>{a.actor.name.charAt(0)}</Text>
                    </View>
                  </TouchableOpacity>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.videoTitle} numberOfLines={2}>{capitalize(a.text)}</Text>
                    <View style={styles.metaLine}>
                      <Text style={styles.metaText} numberOfLines={1}>{a.actor.name}</Text>
                      {a.actor.verified ? <Feather name="check-circle" size={11} color={PURPLE} /> : null}
                      <Text style={styles.metaDot}>·</Text>
                      <Text style={styles.metaText}>{a.likes} likes</Text>
                      <Text style={styles.metaDot}>·</Text>
                      <Text style={styles.metaText}>{timeAgo(a.timestamp)}</Text>
                    </View>
                  </View>
                  <TouchableOpacity style={styles.menuBtn} onPress={() => setActionsOn(a)} activeOpacity={0.6} hitSlop={8}>
                    <Feather name="more-vertical" size={18} color="rgba(0,0,0,0.6)" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Actions sheet (3-dot menu) */}
      <Modal visible={!!actionsLive} animationType="slide" transparent onRequestClose={() => setActionsOn(null)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setActionsOn(null)}>
          <View style={[styles.actionSheet, { paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.sheetHandle} />
            {actionsLive ? (
              <>
                <Text style={styles.actionHeader} numberOfLines={1}>{capitalize(actionsLive.text)}</Text>
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => toggleNearbyLike(actionsLive.id)}
                  activeOpacity={0.7}
                >
                  <Feather name="heart" size={19} color={actionsLive.likedByMe ? "#B32922" : "#000"} />
                  <Text style={styles.actionLabel}>{actionsLive.likedByMe ? "Liked" : "Like"}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => toggleNearbySave(actionsLive.id)}
                  activeOpacity={0.7}
                >
                  <Feather name="bookmark" size={19} color={actionsLive.savedByMe ? PURPLE : "#000"} />
                  <Text style={styles.actionLabel}>{actionsLive.savedByMe ? "Saved" : "Save"}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    const target = actionsLive;
                    setActionsOn(null);
                    setCommentText("");
                    setCommentOn(target);
                  }}
                  activeOpacity={0.7}
                >
                  <Feather name="message-circle" size={19} color="#000" />
                  <Text style={styles.actionLabel}>Comments ({actionsLive.comments.length})</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => {
                    const actor = actionsLive.actor;
                    setActionsOn(null);
                    openProfile(actor);
                  }}
                  activeOpacity={0.7}
                >
                  <Feather name="user" size={19} color="#000" />
                  <Text style={styles.actionLabel}>View profile</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Privacy sheet */}
      <Modal visible={showPrivacy} animationType="slide" transparent onRequestClose={() => setShowPrivacy(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowPrivacy(false)}>
          <View style={[styles.actionSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Activity visibility</Text>
            <Text style={styles.privacySub}>Choose who can see your nearby activity. Locations are always approximate.</Text>
            <View style={styles.visRow}>
              {VISIBILITY_OPTIONS.map((v) => {
                const on = nearbyVisibility === v.key;
                return (
                  <TouchableOpacity
                    key={v.key}
                    style={[styles.visChip, on && { backgroundColor: PURPLE, borderColor: PURPLE }]}
                    onPress={() => setNearbyVisibility(v.key)}
                    activeOpacity={0.85}
                  >
                    <Feather name={v.icon} size={13} color={on ? "#fff" : PURPLE} />
                    <Text style={[styles.visChipText, on && { color: "#fff" }]}>{v.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Comment modal */}
      <Modal visible={!!commentLive} animationType="slide" transparent onRequestClose={() => setCommentOn(null)}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <View style={styles.modalBackdrop}>
            <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>Comments{commentLive ? ` (${commentLive.comments.length})` : ""}</Text>
              {commentLive && commentLive.comments.length > 0 ? (
                <ScrollView style={styles.commentScroll}>
                  {commentLive.comments.map((cm) => (
                    <View key={cm.id} style={styles.commentRow}>
                      <Text style={styles.commentAuthor}>{cm.author.name}</Text>
                      <Text style={styles.commentText}>{cm.text}</Text>
                    </View>
                  ))}
                </ScrollView>
              ) : (
                <Text style={styles.noComments}>No comments yet. Be the first.</Text>
              )}
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={commentText}
                onChangeText={setCommentText}
                placeholder="Say something…"
                placeholderTextColor="rgba(0,0,0,0.35)"
                multiline
              />
              <View style={styles.sheetActions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setCommentOn(null)} activeOpacity={0.8}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, !commentText.trim() && styles.saveBtnDisabled]}
                  onPress={submitComment}
                  disabled={!commentText.trim()}
                  activeOpacity={0.9}
                >
                  <Text style={styles.saveBtnText}>Post</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },

  chipBar: { borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.06)" },
  chipRow: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  privacyChip: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#F2F2F2",
    alignItems: "center",
    justifyContent: "center",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#F2F2F2",
  },
  chipOn: { backgroundColor: "#000" },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000" },
  chipTextOn: { color: "#fff" },

  empty: { alignItems: "center", gap: 8, paddingVertical: 40, paddingHorizontal: 30 },
  emptyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", textAlign: "center" },

  videoCard: { marginBottom: 20 },
  thumb: { width: "100%", backgroundColor: "#eee" },
  thumbPlaceholder: { width: "100%", alignItems: "center", justifyContent: "center" },
  playCircle: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  venueChip: {
    position: "absolute",
    left: 10,
    bottom: 10,
    maxWidth: "70%",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "rgba(0,0,0,0.72)",
  },
  venueChipText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#fff" },
  distBadge: {
    position: "absolute",
    right: 10,
    bottom: 10,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "rgba(0,0,0,0.82)",
  },
  distBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },

  infoRow: { flexDirection: "row", gap: 12, paddingHorizontal: 12, paddingTop: 12 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: PURPLE,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  videoTitle: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#000", lineHeight: 19 },
  metaLine: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3, flexWrap: "wrap" },
  metaText: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)" },
  metaDot: { fontSize: 12.5, color: "rgba(0,0,0,0.4)" },
  menuBtn: { width: 28, alignItems: "center", justifyContent: "flex-start", paddingTop: 2 },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  actionSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderWidth: 1,
    borderColor: BORDER,
  },
  actionHeader: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(0,0,0,0.5)",
    paddingHorizontal: 6,
    paddingBottom: 8,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.08)",
  },
  actionItem: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 14, paddingHorizontal: 6 },
  actionLabel: { fontSize: 15, fontFamily: "Inter_500Medium", color: "#000" },

  privacySub: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", marginTop: 4, lineHeight: 17 },
  visRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  visChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  visChipText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: PURPLE },

  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: BORDER,
  },
  sheetHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "#ddd", marginBottom: 12 },
  sheetTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#000", marginBottom: 4 },
  commentScroll: { maxHeight: 240, marginTop: 8 },
  commentRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingVertical: 6 },
  commentAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#000" },
  commentText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.75)", flex: 1 },
  noComments: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.45)", marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 9,
    fontSize: 14.5,
    fontFamily: "Inter_400Regular",
    color: "#000",
    backgroundColor: "#fff",
  },
  inputMultiline: { minHeight: 72, textAlignVertical: "top", marginTop: 12 },
  sheetActions: { flexDirection: "row", gap: 12, marginTop: 16 },
  cancelBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  cancelBtnText: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#000" },
  saveBtn: { flex: 1, alignItems: "center", paddingVertical: 13, borderRadius: 12, backgroundColor: PURPLE },
  saveBtnDisabled: { opacity: 0.4 },
  saveBtnText: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
