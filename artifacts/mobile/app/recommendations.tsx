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
import {
  PRICE_OPTIONS,
  RECOMMEND_CATEGORIES,
  RECOMMEND_SORTS,
  recommendCategoryMeta,
  SUITABLE_OPTIONS,
  type PriceRange,
  type RecommendCategory,
  type Recommendation,
  type RecommendSort,
  type RecommendTags,
  type SuitableFor,
} from "@/data/recommendData";
import { getBusiness } from "@/data/businessData";
import { notify } from "@/utils/dialog";
import { captureMedia, pickMediaMulti, type PickedMedia } from "@/utils/media";

const PURPLE = "#4C29B3";
const BORDER = "#000000";

const TAG_META: { key: keyof RecommendTags; label: string; icon: React.ComponentProps<typeof Feather>["name"] }[] = [
  { key: "familyFriendly", label: "Family friendly", icon: "smile" },
  { key: "dogFriendly", label: "Dog friendly", icon: "github" },
  { key: "outdoor", label: "Outdoor", icon: "sun" },
  { key: "indoor", label: "Indoor", icon: "home" },
  { key: "accessible", label: "Accessible", icon: "check-circle" },
];

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d < 1) return "today";
  if (d === 1) return "yesterday";
  if (d < 7) return `${d}d ago`;
  return `${Math.floor(d / 7)}w ago`;
}

function toggle<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

export default function RecommendationsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    recommendations,
    addRecommendation,
    toggleRecommendationLike,
    toggleRecommendationSave,
    toggleRecommendationFollow,
    commentOnRecommendation,
    recommendationToBucketList,
    profile,
  } = useApp();

  const [sort, setSort] = useState<RecommendSort>("Trending");
  const [catFilter, setCatFilter] = useState<"all" | RecommendCategory>("all");

  // Add modal
  const [formOpen, setFormOpen] = useState(false);
  const [fVenue, setFVenue] = useState("");
  const [fCategory, setFCategory] = useState<RecommendCategory>("Restaurants");
  const [fLocation, setFLocation] = useState("");
  const [fDesc, setFDesc] = useState("");
  const [fPrice, setFPrice] = useState<PriceRange | undefined>(undefined);
  const [fSuitable, setFSuitable] = useState<SuitableFor[]>([]);
  const [fTags, setFTags] = useState<RecommendTags>({});
  const [fMedia, setFMedia] = useState<PickedMedia[]>([]);

  // Comment modal
  const [commentOn, setCommentOn] = useState<Recommendation | null>(null);
  const [commentText, setCommentText] = useState("");

  const list = useMemo(() => {
    const filtered = recommendations.filter((r) => catFilter === "all" || r.category === catFilter);
    const scored = [...filtered];
    scored.sort((a, b) => {
      switch (sort) {
        case "Most Saved":
          return b.saves - a.saves;
        case "Most Liked":
          return b.likes - a.likes;
        case "Recently Added":
          return b.createdAt.localeCompare(a.createdAt);
        case "Trending":
        default:
          return b.likes + b.saves - (a.likes + a.saves);
      }
    });
    // Sponsored recommendations always float to the very top.
    return scored.sort((a, b) => Number(!!b.sponsored) - Number(!!a.sponsored));
  }, [recommendations, catFilter, sort]);

  function openForm() {
    setFVenue("");
    setFCategory("Restaurants");
    setFLocation("");
    setFDesc("");
    setFPrice(undefined);
    setFSuitable([]);
    setFTags({});
    setFMedia([]);
    setFormOpen(true);
  }

  async function addMedia(fromCamera: boolean) {
    if (fromCamera) {
      const m = await captureMedia();
      if (m) setFMedia((prev) => [...prev, m]);
    } else {
      const m = await pickMediaMulti(6);
      if (m.length) setFMedia((prev) => [...prev, ...m]);
    }
  }

  function save() {
    if (!fVenue.trim()) {
      notify("Add a name", "Give the place a name.");
      return;
    }
    if (!fLocation.trim()) {
      notify("Add a location", "Where is it?");
      return;
    }
    if (!fDesc.trim()) {
      notify("Add a description", "Tell others why you recommend it.");
      return;
    }
    addRecommendation({
      venueName: fVenue,
      category: fCategory,
      location: fLocation,
      description: fDesc,
      media: fMedia.map((m) => ({ uri: m.uri, kind: m.kind })),
      priceRange: fPrice,
      suitableFor: fSuitable,
      tags: fTags,
    });
    setFormOpen(false);
    notify("Recommendation shared 🎉", "Thanks for helping other duos discover great places.");
  }

  function submitComment() {
    if (!commentOn) return;
    commentOnRecommendation(commentOn.id, commentText);
    setCommentText("");
    setCommentOn(null);
  }

  function openAuthor(author: Recommendation["author"]) {
    if (author.business) {
      const coupleId = getBusiness(author.id)?.coupleId;
      if (coupleId) router.push(`/couple/${coupleId}` as never);
      return;
    }
    router.push(`/couple/${author.id}` as never);
  }

  const catChips: ("all" | RecommendCategory)[] = ["all", ...RECOMMEND_CATEGORIES.map((c) => c.key)];
  const isBusiness = profile?.accountType === "business";

  return (
    <View style={styles.container}>
      <PageHeader title="Local Recommendations" subtitle="Curated by the DuoDate community" />

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 120 }} showsVerticalScrollIndicator={false}>
        {/* Sort */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortRow}>
          {RECOMMEND_SORTS.map((s) => {
            const on = sort === s;
            return (
              <TouchableOpacity
                key={s}
                style={[styles.sortChip, on && { backgroundColor: "#15101F", borderColor: "#15101F" }]}
                onPress={() => setSort(s)}
                activeOpacity={0.8}
              >
                <Text style={[styles.sortChipText, on && { color: "#fff" }]}>{s}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Category filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {catChips.map((c) => {
            const on = catFilter === c;
            const color = c === "all" ? PURPLE : recommendCategoryMeta(c).color;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.filterChip, on && { backgroundColor: color, borderColor: color }]}
                onPress={() => setCatFilter(c)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterChipText, on && { color: "#fff" }]}>{c === "all" ? "All" : c}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {list.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="map" size={26} color={PURPLE} />
            <Text style={styles.emptyText}>No recommendations here yet. Tap + to add the first one.</Text>
          </View>
        ) : (
          list.map((r) => {
            const meta = recommendCategoryMeta(r.category);
            return (
              <View key={r.id} style={styles.card}>
                {r.sponsored ? (
                  <View style={styles.sponsorRow}>
                    <Feather name="star" size={11} color="#B3622E" />
                    <Text style={styles.sponsorText}>Sponsored · Business</Text>
                  </View>
                ) : null}

                {r.media && r.media.length > 0 ? (
                  <View style={styles.hero}>
                    <Image source={{ uri: r.media[0].uri }} style={styles.heroImg} contentFit="cover" />
                    {r.media[0].kind === "video" ? (
                      <View style={styles.playBadge}><Feather name="play" size={14} color="#fff" /></View>
                    ) : null}
                  </View>
                ) : null}

                <View style={styles.cardBody}>
                  <View style={styles.titleRow}>
                    <View style={[styles.catIcon, { backgroundColor: meta.color }]}>
                      <Feather name={meta.icon} size={15} color="#fff" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.venueName}>{r.venueName}</Text>
                      <View style={styles.metaRow}>
                        <Text style={styles.metaText}>{r.category}</Text>
                        {r.priceRange ? <Text style={styles.metaText}> · {r.priceRange}</Text> : null}
                      </View>
                    </View>
                  </View>

                  <View style={styles.locRow}>
                    <Feather name="map-pin" size={13} color="rgba(0,0,0,0.5)" />
                    <Text style={styles.locText}>{r.location}</Text>
                  </View>

                  <Text style={styles.desc}>{r.description}</Text>

                  {r.suitableFor.length > 0 ? (
                    <View style={styles.tagWrap}>
                      {r.suitableFor.map((s) => (
                        <View key={s} style={styles.suitChip}><Text style={styles.suitChipText}>{s}</Text></View>
                      ))}
                    </View>
                  ) : null}

                  {TAG_META.some((t) => r.tags[t.key]) ? (
                    <View style={styles.featWrap}>
                      {TAG_META.filter((t) => r.tags[t.key]).map((t) => (
                        <View key={t.key} style={styles.featChip}>
                          <Feather name={t.icon} size={11} color="#248B3E" />
                          <Text style={styles.featChipText}>{t.label}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {/* Author */}
                  <TouchableOpacity
                    style={styles.authorRow}
                    onPress={() => openAuthor(r.author)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.avatar, r.author.business && { borderRadius: 9 }]}>
                      <Text style={styles.avatarText}>{r.author.name.charAt(0)}</Text>
                    </View>
                    <Text style={styles.authorName} numberOfLines={1}>{r.author.name}</Text>
                    {r.author.verified ? <Feather name="check-circle" size={12} color={PURPLE} /> : null}
                    <Text style={styles.authorTime}>· {timeAgo(r.createdAt)}</Text>
                    {r.author.id !== "me" ? (
                      <TouchableOpacity
                        style={[styles.followBtn, r.followingAuthor && styles.followingBtn]}
                        onPress={() => toggleRecommendationFollow(r.id)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.followText, r.followingAuthor && { color: PURPLE }]}>
                          {r.followingAuthor ? "Following" : "Follow"}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </TouchableOpacity>

                  {/* Social */}
                  <View style={styles.socialRow}>
                    <TouchableOpacity style={styles.socialBtn} onPress={() => toggleRecommendationLike(r.id)} activeOpacity={0.7}>
                      <Feather name="heart" size={16} color={r.likedByMe ? "#B32922" : "rgba(0,0,0,0.55)"} />
                      <Text style={[styles.socialText, r.likedByMe && { color: "#B32922" }]}>{r.likes}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.socialBtn}
                      onPress={() => {
                        setCommentText("");
                        setCommentOn(r);
                      }}
                      activeOpacity={0.7}
                    >
                      <Feather name="message-circle" size={16} color="rgba(0,0,0,0.55)" />
                      <Text style={styles.socialText}>{r.comments.length}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.socialBtn} onPress={() => toggleRecommendationSave(r.id)} activeOpacity={0.7}>
                      <Feather name="bookmark" size={16} color={r.savedByMe ? PURPLE : "rgba(0,0,0,0.55)"} />
                      <Text style={[styles.socialText, r.savedByMe && { color: PURPLE }]}>{r.saves}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.bucketBtn}
                      onPress={() => {
                        recommendationToBucketList(r.id);
                        notify("Added to bucket list", `"Visit ${r.venueName}" is now on your list.`);
                      }}
                      activeOpacity={0.8}
                    >
                      <Feather name="plus" size={13} color={PURPLE} />
                      <Text style={styles.bucketText}>Bucket list</Text>
                    </TouchableOpacity>
                  </View>

                  {r.comments.length > 0 ? (
                    <View style={styles.comments}>
                      {r.comments.map((cm) => (
                        <View key={cm.id} style={styles.commentRow}>
                          <Text style={styles.commentAuthor}>{cm.author.name}</Text>
                          <Text style={styles.commentText}>{cm.text}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={[styles.fab, { bottom: insets.bottom + 24 }]} onPress={openForm} activeOpacity={0.9}>
        <Feather name="plus" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Add modal */}
      <Modal visible={formOpen} animationType="slide" transparent onRequestClose={() => setFormOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Recommend a place</Text>
            {isBusiness ? <Text style={styles.sheetSub}>Business posts appear as sponsored.</Text> : null}
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Name</Text>
              <TextInput
                style={styles.input}
                value={fVenue}
                onChangeText={setFVenue}
                placeholder="e.g. Skylight Rooftop"
                placeholderTextColor="rgba(0,0,0,0.35)"
              />

              <Text style={styles.inputLabel}>Category</Text>
              <View style={styles.pickWrap}>
                {RECOMMEND_CATEGORIES.map((c) => {
                  const on = fCategory === c.key;
                  return (
                    <TouchableOpacity
                      key={c.key}
                      style={[styles.pick, on && { backgroundColor: c.color, borderColor: c.color }]}
                      onPress={() => setFCategory(c.key)}
                      activeOpacity={0.8}
                    >
                      <Feather name={c.icon} size={12} color={on ? "#fff" : c.color} />
                      <Text style={[styles.pickText, on && { color: "#fff" }]}>{c.key}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Location</Text>
              <TextInput
                style={styles.input}
                value={fLocation}
                onChangeText={setFLocation}
                placeholder="e.g. Clapham, London"
                placeholderTextColor="rgba(0,0,0,0.35)"
              />

              <Text style={styles.inputLabel}>Why do you recommend it?</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={fDesc}
                onChangeText={setFDesc}
                placeholder="What makes it special?"
                placeholderTextColor="rgba(0,0,0,0.35)"
                multiline
              />

              <Text style={styles.inputLabel}>Photos or video (optional)</Text>
              <View style={styles.mediaBtnRow}>
                <TouchableOpacity style={styles.mediaBtn} onPress={() => addMedia(true)} activeOpacity={0.8}>
                  <Feather name="camera" size={15} color={PURPLE} />
                  <Text style={styles.mediaBtnText}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.mediaBtn} onPress={() => addMedia(false)} activeOpacity={0.8}>
                  <Feather name="image" size={15} color={PURPLE} />
                  <Text style={styles.mediaBtnText}>Gallery</Text>
                </TouchableOpacity>
              </View>
              {fMedia.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {fMedia.map((m, i) => (
                    <View key={i} style={styles.thumbWrap}>
                      <Image source={{ uri: m.uri }} style={styles.thumb} contentFit="cover" />
                      <TouchableOpacity style={styles.thumbRemove} onPress={() => setFMedia((prev) => prev.filter((_, j) => j !== i))}>
                        <Feather name="x" size={11} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              ) : null}

              <Text style={styles.inputLabel}>Price range (optional)</Text>
              <View style={styles.pickWrap}>
                {PRICE_OPTIONS.map((p) => {
                  const on = fPrice === p;
                  return (
                    <TouchableOpacity
                      key={p}
                      style={[styles.pick, on && { backgroundColor: PURPLE, borderColor: PURPLE }]}
                      onPress={() => setFPrice(on ? undefined : p)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.pickText, on && { color: "#fff" }]}>{p}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Suitable for</Text>
              <View style={styles.pickWrap}>
                {SUITABLE_OPTIONS.map((s) => {
                  const on = fSuitable.includes(s);
                  return (
                    <TouchableOpacity
                      key={s}
                      style={[styles.pick, on && { backgroundColor: PURPLE, borderColor: PURPLE }]}
                      onPress={() => setFSuitable((prev) => toggle(prev, s))}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.pickText, on && { color: "#fff" }]}>{s}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Features</Text>
              <View style={styles.pickWrap}>
                {TAG_META.map((t) => {
                  const on = !!fTags[t.key];
                  return (
                    <TouchableOpacity
                      key={t.key}
                      style={[styles.pick, on && { backgroundColor: "#248B3E", borderColor: "#248B3E" }]}
                      onPress={() => setFTags((prev) => ({ ...prev, [t.key]: !prev[t.key] }))}
                      activeOpacity={0.8}
                    >
                      <Feather name={t.icon} size={12} color={on ? "#fff" : "#248B3E"} />
                      <Text style={[styles.pickText, on && { color: "#fff" }]}>{t.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.sheetActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setFormOpen(false)} activeOpacity={0.8}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={save} activeOpacity={0.9}>
                <Text style={styles.saveBtnText}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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
                placeholder="Been here? Share your thoughts…"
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
  sortRow: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4, gap: 8 },
  sortChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  sortChipText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: "#000" },
  chipRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  filterChip: {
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
    marginBottom: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  sponsorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  sponsorText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: "#B3622E", letterSpacing: 0.3 },
  hero: { width: "100%", height: 180, marginTop: 10 },
  heroImg: { width: "100%", height: "100%" },
  playBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: { padding: 14 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  catIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  venueName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#000", letterSpacing: -0.2 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 2 },
  metaText: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)" },
  locRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 },
  locText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.7)" },
  desc: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.8)", lineHeight: 20, marginTop: 10 },
  tagWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  suitChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: "#F0EBFF" },
  suitChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: PURPLE },
  featWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  featChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: "#F0F8F1",
  },
  featChipText: { fontSize: 11.5, fontFamily: "Inter_500Medium", color: "#248B3E" },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.08)",
  },
  avatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: PURPLE, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 12.5, fontFamily: "Inter_600SemiBold" },
  authorName: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#000", maxWidth: 140 },
  authorTime: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.45)" },
  followBtn: {
    marginLeft: "auto",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PURPLE,
    backgroundColor: PURPLE,
  },
  followingBtn: { backgroundColor: "#fff" },
  followText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
  socialRow: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 14 },
  socialBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  socialText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.55)" },
  bucketBtn: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PURPLE,
    backgroundColor: "#fff",
  },
  bucketText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: PURPLE },
  comments: { marginTop: 12, gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: "rgba(0,0,0,0.08)" },
  commentRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  commentAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#000" },
  commentText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.75)", flex: 1 },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: PURPLE,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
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
  sheetSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#B3622E", marginBottom: 4 },
  inputLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#000", marginTop: 14, marginBottom: 8 },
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
  inputMultiline: { minHeight: 72, textAlignVertical: "top" },
  pickWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pick: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  pickText: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: "#000" },
  mediaBtnRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  mediaBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#F7F4FF",
  },
  mediaBtnText: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: PURPLE },
  thumbWrap: { width: 84, height: 84, borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: BORDER },
  thumb: { width: "100%", height: "100%" },
  thumbRemove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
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
