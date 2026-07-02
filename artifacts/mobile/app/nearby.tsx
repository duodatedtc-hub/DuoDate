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
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { getBusiness } from "@/data/businessData";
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

const VISIBILITY_OPTIONS: { key: NearbyVisibility; label: string; icon: React.ComponentProps<typeof Feather>["name"] }[] = [
  { key: "everyone", label: "Everyone", icon: "globe" },
  { key: "connections", label: "Connections", icon: "users" },
  { key: "hidden", label: "Hidden", icon: "eye-off" },
];

export default function NearbyScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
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

  const [commentOn, setCommentOn] = useState<NearbyActivity | null>(null);
  const [commentText, setCommentText] = useState("");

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

  function submitComment() {
    if (!commentOn) return;
    commentOnNearby(commentOn.id, commentText);
    setCommentText("");
    setCommentOn(null);
  }

  const kindChips: ("all" | NearbyKind)[] = ["all", ...NEARBY_KINDS.map((k) => k.key)];

  return (
    <View style={styles.container}>
      <PageHeader title="Nearby Activity" subtitle="What duos around you are up to" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Privacy control */}
        <View style={styles.privacyCard}>
          <View style={styles.privacyTop}>
            <Feather name="shield" size={15} color={PURPLE} />
            <Text style={styles.privacyTitle}>Your activity visibility</Text>
          </View>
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

        {/* Kind filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <TouchableOpacity
            style={[styles.filterChip, savedOnly && { backgroundColor: "#B32922", borderColor: "#B32922" }]}
            onPress={() => setSavedOnly((s) => !s)}
            activeOpacity={0.8}
          >
            <Feather name="bookmark" size={12} color={savedOnly ? "#fff" : "#000"} />
            <Text style={[styles.filterChipText, savedOnly && { color: "#fff" }]}>Saved</Text>
          </TouchableOpacity>
          {kindChips.map((k) => {
            const on = filter === k;
            const label = k === "all" ? "All" : nearbyKindMeta(k).label;
            const color = k === "all" ? PURPLE : nearbyKindMeta(k).color;
            return (
              <TouchableOpacity
                key={k}
                style={[styles.filterChip, on && { backgroundColor: color, borderColor: color }]}
                onPress={() => setFilter(k)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterChipText, on && { color: "#fff" }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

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
            return (
              <View key={a.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <TouchableOpacity onPress={() => openProfile(a.actor)} activeOpacity={0.8}>
                    <View style={[styles.avatar, a.actor.business && { borderRadius: 12 }]}>
                      <Text style={styles.avatarText}>{a.actor.name.charAt(0)}</Text>
                    </View>
                  </TouchableOpacity>
                  <View style={{ flex: 1 }}>
                    <TouchableOpacity onPress={() => openProfile(a.actor)} activeOpacity={0.7}>
                      <View style={styles.nameRow}>
                        <Text style={styles.authorName} numberOfLines={1}>{a.actor.name}</Text>
                        {a.actor.verified ? <Feather name="check-circle" size={13} color={PURPLE} /> : null}
                      </View>
                    </TouchableOpacity>
                    <Text style={styles.actionText}>{a.text}</Text>
                  </View>
                  <View style={[styles.kindIcon, { backgroundColor: meta.color }]}>
                    <Feather name={meta.icon} size={14} color="#fff" />
                  </View>
                </View>

                {a.venue ? (
                  <View style={styles.venueRow}>
                    <Feather name="map-pin" size={13} color="rgba(0,0,0,0.5)" />
                    <Text style={styles.venueText}>{a.venue}</Text>
                  </View>
                ) : null}

                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>{distanceLabel(a.distanceKm)}</Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.metaText}>{timeAgo(a.timestamp)}</Text>
                </View>

                {a.media && a.media.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 10 }}>
                    {a.media.map((m, i) => (
                      <View key={i} style={styles.thumbWrap}>
                        <Image source={{ uri: m.uri }} style={styles.thumb} contentFit="cover" />
                        {m.kind === "video" ? (
                          <View style={styles.playBadge}>
                            <Feather name="play" size={12} color="#fff" />
                          </View>
                        ) : null}
                      </View>
                    ))}
                  </ScrollView>
                ) : null}

                <View style={styles.socialRow}>
                  <TouchableOpacity style={styles.socialBtn} onPress={() => toggleNearbyLike(a.id)} activeOpacity={0.7}>
                    <Feather name="heart" size={16} color={a.likedByMe ? "#B32922" : "rgba(0,0,0,0.55)"} />
                    <Text style={[styles.socialText, a.likedByMe && { color: "#B32922" }]}>{a.likes}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.socialBtn}
                    onPress={() => {
                      setCommentText("");
                      setCommentOn(a);
                    }}
                    activeOpacity={0.7}
                  >
                    <Feather name="message-circle" size={16} color="rgba(0,0,0,0.55)" />
                    <Text style={styles.socialText}>{a.comments.length}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.socialBtn} onPress={() => toggleNearbySave(a.id)} activeOpacity={0.7}>
                    <Feather name="bookmark" size={16} color={a.savedByMe ? PURPLE : "rgba(0,0,0,0.55)"} />
                    <Text style={[styles.socialText, a.savedByMe && { color: PURPLE }]}>Save</Text>
                  </TouchableOpacity>
                </View>

                {a.comments.length > 0 ? (
                  <View style={styles.comments}>
                    {a.comments.map((cm) => (
                      <View key={cm.id} style={styles.commentRow}>
                        <Text style={styles.commentAuthor}>{cm.author.name}</Text>
                        <Text style={styles.commentText}>{cm.text}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Comment modal */}
      <Modal visible={!!commentOn} animationType="slide" transparent onRequestClose={() => setCommentOn(null)}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <View style={styles.modalBackdrop}>
            <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>Add a comment</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={commentText}
                onChangeText={setCommentText}
                placeholder="Say something…"
                placeholderTextColor="rgba(0,0,0,0.35)"
                multiline
                autoFocus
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
  privacyCard: {
    margin: 16,
    marginBottom: 6,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#F7F4FF",
  },
  privacyTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  privacyTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#000" },
  privacySub: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", marginTop: 4, lineHeight: 17 },
  visRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  visChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  visChipText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: PURPLE },
  chipRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  filterChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000" },
  empty: { alignItems: "center", gap: 8, paddingVertical: 30, paddingHorizontal: 30 },
  emptyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", textAlign: "center" },
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PURPLE,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  authorName: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#000" },
  actionText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.65)", marginTop: 1 },
  kindIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  venueRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 },
  venueText: { fontSize: 13.5, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.75)" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)" },
  metaDot: { fontSize: 12, color: "rgba(0,0,0,0.4)" },
  thumbWrap: { width: 84, height: 84, borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: BORDER },
  thumb: { width: "100%", height: "100%" },
  playBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  socialRow: { flexDirection: "row", gap: 18, marginTop: 14 },
  socialBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  socialText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.55)" },
  comments: { marginTop: 12, gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: "rgba(0,0,0,0.08)" },
  commentRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  commentAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#000" },
  commentText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.75)", flex: 1 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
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
  inputMultiline: { minHeight: 72, textAlignVertical: "top", marginTop: 10 },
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
