import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  PanResponder,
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
import {
  PRICE_OPTIONS,
  RECOMMEND_CATEGORIES,
  recommendCategoryMeta,
  SUITABLE_OPTIONS,
  type PriceRange,
  type RecommendCategory,
  type Recommendation,
  type RecommendTags,
  type SuitableFor,
} from "@/data/recommendData";
import { getBusiness } from "@/data/businessData";
import { recommendImage } from "@/data/imageAssets";
import { notify } from "@/utils/dialog";
import { captureMedia, pickMediaMulti, type PickedMedia } from "@/utils/media";

const PURPLE = "#4C29B3";
const BORDER = "#000000";

const GAP = 2;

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
  const { width: screenW } = useWindowDimensions();
  const TILE = (screenW - GAP * 2) / 3;
  const BIG = TILE * 2 + GAP;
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

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | RecommendCategory>("all");

  // Detail sheet
  const [detailId, setDetailId] = useState<string | null>(null);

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
    const q = query.trim().toLowerCase();
    const filtered = recommendations.filter((r) => {
      if (catFilter !== "all" && r.category !== catFilter) return false;
      if (!q) return true;
      return (
        r.venueName.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    });
    // Trending order, with sponsored floated to the top.
    const scored = [...filtered].sort((a, b) => b.likes + b.saves - (a.likes + a.saves));
    return scored.sort((a, b) => Number(!!b.sponsored) - Number(!!a.sponsored));
  }, [recommendations, catFilter, query]);

  const detail = detailId ? recommendations.find((r) => r.id === detailId) ?? null : null;

  // Vertical swipe navigation through the filtered list while a recommendation is open.
  const detailPos = detailId ? list.findIndex((r) => r.id === detailId) : -1;
  const hasPrevDetail = detailPos > 0;
  const hasNextDetail = detailPos >= 0 && detailPos < list.length - 1;

  const detailIdRef = useRef(detailId);
  detailIdRef.current = detailId;
  const stepDetail = useCallback(
    (dir: 1 | -1) => {
      const cur = detailIdRef.current;
      if (!cur) return;
      const i = list.findIndex((r) => r.id === cur);
      if (i < 0) return;
      const j = i + dir;
      if (j < 0 || j >= list.length) return;
      setDetailId(list[j].id);
    },
    [list],
  );

  const detailPan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) =>
          Math.abs(g.dy) > 12 && Math.abs(g.dy) > Math.abs(g.dx) * 1.3,
        onPanResponderRelease: (_e, g) => {
          if (g.dy <= -55) stepDetail(1);
          else if (g.dy >= 55) stepDetail(-1);
        },
      }),
    [stepDetail],
  );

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
    setDetailId(null);
    if (author.business) {
      const coupleId = getBusiness(author.id)?.coupleId;
      if (coupleId) router.push(`/couple/${coupleId}` as never);
      return;
    }
    router.push(`/couple/${author.id}` as never);
  }

  const catChips: ("all" | RecommendCategory)[] = ["all", ...RECOMMEND_CATEGORIES.map((c) => c.key)];
  const isBusiness = profile?.accountType === "business";

  // Instagram-explore mosaic: groups of 3 → one 2×2 feature + two stacked squares,
  // with the feature tile alternating sides each row.
  const groups: Recommendation[][] = [];
  for (let i = 0; i < list.length; i += 3) groups.push(list.slice(i, i + 3));

  function renderTile(item: Recommendation, w: number, h: number) {
    const meta = recommendCategoryMeta(item.category);
    const media = item.media ?? [];
    const hasImg = media.length > 0;
    const isVideo = hasImg && media[0].kind === "video";
    const multi = media.length > 1;
    return (
      <TouchableOpacity
        key={item.id}
        style={[styles.tile, { width: w, height: h }]}
        activeOpacity={0.85}
        onPress={() => setDetailId(item.id)}
      >
        {hasImg ? (
          <Image source={recommendImage(media[0].uri) ?? { uri: media[0].uri }} style={styles.tileImg} contentFit="cover" />
        ) : (
          <View style={[styles.tilePlaceholder, { backgroundColor: meta.color }]}>
            <Feather name={meta.icon} size={w === BIG ? 26 : 18} color="#fff" />
            <Text style={styles.tilePlaceholderText} numberOfLines={2}>{item.venueName}</Text>
          </View>
        )}
        {item.sponsored ? (
          <View style={styles.tileSponsor}>
            <Feather name="star" size={9} color="#fff" />
          </View>
        ) : null}
        {isVideo ? (
          <View style={styles.tileBadge}><Feather name="play" size={11} color="#fff" /></View>
        ) : multi ? (
          <View style={styles.tileBadge}><Feather name="copy" size={11} color="#fff" /></View>
        ) : null}
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <PageHeader title="Local Recommendations" subtitle="Curated by the DuoDate community" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Search */}
        <View style={styles.searchBar}>
          <Feather name="search" size={16} color="rgba(0,0,0,0.4)" />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Search places, areas or vibes"
            placeholderTextColor="rgba(0,0,0,0.4)"
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={() => setQuery("")} hitSlop={8}>
              <Feather name="x" size={16} color="rgba(0,0,0,0.4)" />
            </TouchableOpacity>
          ) : null}
        </View>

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
            <Feather name="search" size={26} color={PURPLE} />
            <Text style={styles.emptyText}>
              {query.trim() ? "No places match your search yet." : "No recommendations here yet. Tap + to add the first one."}
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {groups.map((g, gi) => {
              if (g.length < 3) {
                return (
                  <View key={gi} style={styles.gridRow}>
                    {g.map((item) => renderTile(item, TILE, TILE))}
                  </View>
                );
              }
              const bigLeft = gi % 2 === 0;
              const big = renderTile(g[0], BIG, BIG);
              const col = (
                <View key="col" style={{ gap: GAP }}>
                  {renderTile(g[1], TILE, TILE)}
                  {renderTile(g[2], TILE, TILE)}
                </View>
              );
              return (
                <View key={gi} style={styles.gridRow}>
                  {bigLeft ? [big, col] : [col, big]}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={[styles.fab, { bottom: insets.bottom + 24 }]} onPress={openForm} activeOpacity={0.9}>
        <Feather name="plus" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Detail sheet */}
      <Modal visible={!!detail} animationType="slide" transparent onRequestClose={() => setDetailId(null)}>
        <View style={styles.detailBackdrop}>
          <View style={[styles.detailSheet, { paddingBottom: insets.bottom + 8 }]}>
            <View {...detailPan.panHandlers}>
              <View style={styles.detailHandleRow}>
                <View style={styles.sheetHandle} />
                {list.length > 1 && detailPos >= 0 ? (
                  <View style={styles.detailPager}>
                    {hasPrevDetail ? <Feather name="chevron-down" size={13} color="rgba(0,0,0,0.4)" /> : null}
                    <Text style={styles.detailPagerText}>{detailPos + 1} / {list.length}</Text>
                    {hasNextDetail ? <Feather name="chevron-up" size={13} color="rgba(0,0,0,0.4)" /> : null}
                  </View>
                ) : null}
                <TouchableOpacity style={styles.detailClose} onPress={() => setDetailId(null)} hitSlop={8}>
                  <Feather name="x" size={20} color="#000" />
                </TouchableOpacity>
              </View>
              {detail?.sponsored ? (
                <View style={styles.sponsorRow}>
                  <Feather name="star" size={11} color="#B3622E" />
                  <Text style={styles.sponsorText}>Sponsored · Business</Text>
                </View>
              ) : null}

              {detail?.media && detail.media.length > 0 ? (
                <ScrollView
                  key={detail.id}
                  horizontal
                  pagingEnabled={detail.media.length > 1}
                  showsHorizontalScrollIndicator={false}
                  style={styles.detailHero}
                >
                  {detail.media.map((m, i) => (
                    <View key={i} style={[styles.detailHeroItem, { width: screenW }]}>
                      <Image source={recommendImage(m.uri) ?? { uri: m.uri }} style={styles.heroImg} contentFit="cover" />
                      {m.kind === "video" ? (
                        <View style={styles.playBadge}><Feather name="play" size={14} color="#fff" /></View>
                      ) : null}
                    </View>
                  ))}
                </ScrollView>
              ) : null}
            </View>
            {detail ? (
              <ScrollView key={detail.id} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
                <View style={styles.cardBody}>
                  {(() => {
                    const meta = recommendCategoryMeta(detail.category);
                    return (
                      <View style={styles.titleRow}>
                        <View style={[styles.catIcon, { backgroundColor: meta.color }]}>
                          <Feather name={meta.icon} size={15} color="#fff" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.venueName}>{detail.venueName}</Text>
                          <View style={styles.metaRow}>
                            <Text style={styles.metaText}>{detail.category}</Text>
                            {detail.priceRange ? <Text style={styles.metaText}> · {detail.priceRange}</Text> : null}
                          </View>
                        </View>
                      </View>
                    );
                  })()}

                  <View style={styles.locRow}>
                    <Feather name="map-pin" size={13} color="rgba(0,0,0,0.5)" />
                    <Text style={styles.locText}>{detail.location}</Text>
                  </View>

                  <Text style={styles.desc}>{detail.description}</Text>

                  {detail.suitableFor.length > 0 ? (
                    <View style={styles.tagWrap}>
                      {detail.suitableFor.map((s) => (
                        <View key={s} style={styles.suitChip}><Text style={styles.suitChipText}>{s}</Text></View>
                      ))}
                    </View>
                  ) : null}

                  {TAG_META.some((t) => detail.tags[t.key]) ? (
                    <View style={styles.featWrap}>
                      {TAG_META.filter((t) => detail.tags[t.key]).map((t) => (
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
                    onPress={() => openAuthor(detail.author)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.avatar, detail.author.business && { borderRadius: 9 }]}>
                      <Text style={styles.avatarText}>{detail.author.name.charAt(0)}</Text>
                    </View>
                    <Text style={styles.authorName} numberOfLines={1}>{detail.author.name}</Text>
                    {detail.author.verified ? <Feather name="check-circle" size={12} color={PURPLE} /> : null}
                    <Text style={styles.authorTime}>· {timeAgo(detail.createdAt)}</Text>
                    {detail.author.id !== "me" ? (
                      <TouchableOpacity
                        style={[styles.followBtn, detail.followingAuthor && styles.followingBtn]}
                        onPress={() => toggleRecommendationFollow(detail.id)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.followText, detail.followingAuthor && { color: PURPLE }]}>
                          {detail.followingAuthor ? "Following" : "Follow"}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </TouchableOpacity>

                  {/* Social */}
                  <View style={styles.socialRow}>
                    <TouchableOpacity style={styles.socialBtn} onPress={() => toggleRecommendationLike(detail.id)} activeOpacity={0.7}>
                      <Feather name="heart" size={16} color={detail.likedByMe ? "#B32922" : "rgba(0,0,0,0.55)"} />
                      <Text style={[styles.socialText, detail.likedByMe && { color: "#B32922" }]}>{detail.likes}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.socialBtn}
                      onPress={() => {
                        setCommentText("");
                        setCommentOn(detail);
                      }}
                      activeOpacity={0.7}
                    >
                      <Feather name="message-circle" size={16} color="rgba(0,0,0,0.55)" />
                      <Text style={styles.socialText}>{detail.comments.length}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.socialBtn} onPress={() => toggleRecommendationSave(detail.id)} activeOpacity={0.7}>
                      <Feather name="bookmark" size={16} color={detail.savedByMe ? PURPLE : "rgba(0,0,0,0.55)"} />
                      <Text style={[styles.socialText, detail.savedByMe && { color: PURPLE }]}>{detail.saves}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.bucketBtn}
                      onPress={() => {
                        recommendationToBucketList(detail.id);
                        notify("Added to bucket list", `"Visit ${detail.venueName}" is now on your list.`);
                      }}
                      activeOpacity={0.8}
                    >
                      <Feather name="plus" size={13} color={PURPLE} />
                      <Text style={styles.bucketText}>Bucket list</Text>
                    </TouchableOpacity>
                  </View>

                  {detail.comments.length > 0 ? (
                    <View style={styles.comments}>
                      {detail.comments.map((cm) => (
                        <View key={cm.id} style={styles.commentRow}>
                          <Text style={styles.commentAuthor}>{cm.author.name}</Text>
                          <Text style={styles.commentText}>{cm.text}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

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

  // Search
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 6,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#F5F4F7",
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    fontFamily: "Inter_400Regular",
    color: "#000",
    paddingVertical: 0,
  },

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

  empty: { alignItems: "center", gap: 8, paddingVertical: 40, paddingHorizontal: 30 },
  emptyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", textAlign: "center" },

  // Mosaic grid
  grid: { marginTop: 4 },
  gridRow: { flexDirection: "row", gap: GAP, marginBottom: GAP },
  tile: { backgroundColor: "#ECEAF1", overflow: "hidden" },
  tileImg: { width: "100%", height: "100%" },
  tilePlaceholder: { flex: 1, alignItems: "center", justifyContent: "center", padding: 10, gap: 6 },
  tilePlaceholderText: { color: "#fff", fontSize: 11.5, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  tileBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  tileSponsor: {
    position: "absolute",
    top: 6,
    left: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#B3622E",
    alignItems: "center",
    justifyContent: "center",
  },

  // Detail sheet
  detailBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  detailSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    maxHeight: "92%",
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
  },
  detailHandleRow: { alignItems: "center", justifyContent: "center", paddingBottom: 6 },
  detailPager: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
  detailPagerText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.45)" },
  detailClose: { position: "absolute", right: 16, top: -2, padding: 4 },
  detailHero: { width: "100%", height: 220 },
  detailHeroItem: { height: 220 },

  sponsorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  sponsorText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: "#B3622E", letterSpacing: 0.3 },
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
  cardBody: { padding: 16 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  catIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  venueName: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#000", letterSpacing: -0.2 },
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
