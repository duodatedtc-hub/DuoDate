import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useScreenFocused } from "@/hooks/useScreenFocused";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Image as RNImage,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
  type ViewToken,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp, type SharedContentPreview } from "@/context/AppContext";
import ShareSheet from "@/components/ShareSheet";
import { useShare } from "@/context/ShareContext";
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
import HashtagSearch from "@/components/HashtagSearch";
import { mediaVideo, recommendImage } from "@/data/imageAssets";
import { notify } from "@/utils/dialog";
import { captureMedia, pickMediaMulti, type PickedMedia } from "@/utils/media";

const PURPLE = "#4C29B3";
const BORDER = "#000000";

const GAP = 2;

// Height the footer tab bar occupies above the bottom safe-area inset, so the
// full-screen reels overlays (rail, info, FAB) clear it.
const TAB_BAR_H = Platform.OS === "web" ? 64 : 49;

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

/** Resolve a video item to an expo-video source (asset key → require number, else file uri). */
function videoSource(uri: string): number | string {
  return mediaVideo(uri) ?? uri;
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
    updateRecommendation,
    toggleRecommendationLike,
    toggleRecommendationSave,
    toggleRecommendationFollow,
    commentOnRecommendation,
    recommendationToBucketList,
    profile,
  } = useApp();
  const { shareContent } = useShare();

  // Share sheet: send a recommendation into duo chats / Account Chat as an
  // interactive preview, or externally to other apps.
  const [shareRec, setShareRec] = useState<Recommendation | null>(null);

  function recPreview(r: Recommendation): SharedContentPreview {
    const photo = r.media?.find((m) => m.kind === "image");
    let imageUri: string | undefined;
    if (photo) {
      const mod = recommendImage(photo.uri);
      imageUri = mod ? RNImage.resolveAssetSource(mod as any)?.uri : photo.uri;
    }
    return {
      contentType: "recommendation",
      refId: r.id,
      title: `${r.venueName} · ${r.location}`,
      subtitle: r.description,
      imageUri,
      creator: r.author.name,
      route: "/recommendations",
    };
  }

  function shareRecommendationExternal(r: Recommendation) {
    const photo = r.media?.find((m) => m.kind === "image");
    shareContent({
      type: "recommendation",
      title: `${r.venueName} · ${r.location}`,
      body: r.description,
      creator: r.author.name,
      imageSource: photo
        ? recommendImage(photo.uri) ?? { uri: photo.uri }
        : null,
    });
  }

  const [catFilter, setCatFilter] = useState<"all" | RecommendCategory>("all");
  const [searchOpen, setSearchOpen] = useState(false);

  // Explore feed (full-screen vertical scroll of posts, opened from a tile)
  const [feedOrder, setFeedOrder] = useState<string[] | null>(null);

  // Add / edit modal (editId set = editing an existing recommendation)
  const [formOpen, setFormOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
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
    // Trending order, with sponsored floated to the top.
    const scored = [...filtered].sort((a, b) => b.likes + b.saves - (a.likes + a.saves));
    return scored.sort((a, b) => Number(!!b.sponsored) - Number(!!a.sponsored));
  }, [recommendations, catFilter]);

  // Open the explore feed at a tapped tile. Snapshot the current order (rotated so the
  // tapped post is first) so the feed order stays stable even if likes/saves re-sort `list`.
  function openFeed(id: string) {
    const ids = list.map((r) => r.id);
    const pos = ids.indexOf(id);
    setFeedOrder(pos <= 0 ? ids : [...ids.slice(pos), ...ids.slice(0, pos)]);
  }
  function closeFeed() {
    setFeedOrder(null);
  }

  // Resolve the snapshot order to live objects so social state updates in place.
  const feedData = useMemo(() => {
    if (!feedOrder) return [];
    const byId = new Map(recommendations.map((r) => [r.id, r]));
    return feedOrder.map((id) => byId.get(id)).filter((r): r is Recommendation => !!r);
  }, [feedOrder, recommendations]);

  const feedMediaH = Math.round(screenW * 0.82);

  // IDs of feed posts currently on screen — drives video autoplay while scrolling.
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const viewConfigRef = useRef({ itemVisiblePercentThreshold: 60 });
  const onViewRef = useRef((info: { viewableItems: ViewToken[] }) => {
    setVisibleIds(info.viewableItems.map((v) => (v.item as Recommendation).id));
  });

  // Full-screen reels feed (main view): one recommendation per page, up/down paging.
  const [activeId, setActiveId] = useState<string | null>(null);
  const screenFocused = useScreenFocused();
  const [listH, setListH] = useState(0);
  const [headerH, setHeaderH] = useState(72);
  const feedViewCfgRef = useRef({ itemVisiblePercentThreshold: 60 });
  const onFeedViewRef = useRef((info: { viewableItems: ViewToken[] }) => {
    const first = info.viewableItems[0];
    if (first) setActiveId((first.item as Recommendation).id);
  });

  function openForm() {
    setEditId(null);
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

  function openEdit(r: Recommendation) {
    setEditId(r.id);
    setFVenue(r.venueName);
    setFCategory(r.category);
    setFLocation(r.location);
    setFDesc(r.description);
    setFPrice(r.priceRange);
    setFSuitable(r.suitableFor);
    setFTags(r.tags ?? {});
    setFMedia((r.media ?? []).map((m) => ({ uri: m.uri, kind: m.kind, width: m.width, height: m.height })));
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditId(null);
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
    const payload = {
      venueName: fVenue,
      category: fCategory,
      location: fLocation,
      description: fDesc,
      media: fMedia.map((m) => ({ uri: m.uri, kind: m.kind, width: m.width, height: m.height })),
      priceRange: fPrice,
      suitableFor: fSuitable,
      tags: fTags,
    };
    if (editId) {
      updateRecommendation(editId, payload);
      closeForm();
      notify("Recommendation updated", "Your changes are now live.");
    } else {
      addRecommendation(payload);
      closeForm();
      notify("Recommendation shared 🎉", "Thanks for helping other duos discover great places.");
    }
  }

  function submitComment() {
    if (!commentOn) return;
    commentOnRecommendation(commentOn.id, commentText);
    setCommentText("");
    setCommentOn(null);
  }

  function openAuthor(author: Recommendation["author"]) {
    closeFeed();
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
        onPress={() => openFeed(item.id)}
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

  function renderPost({ item }: { item: Recommendation }) {
    const meta = recommendCategoryMeta(item.category);
    const media = item.media ?? [];
    const active = visibleIds.includes(item.id);
    return (
      <View style={styles.post}>
        {item.sponsored ? (
          <View style={styles.sponsorRow}>
            <Feather name="star" size={11} color="#B3622E" />
            <Text style={styles.sponsorText}>Sponsored · Business</Text>
          </View>
        ) : null}

        {media.length > 0 ? (
          <ScrollView
            horizontal
            pagingEnabled={media.length > 1}
            showsHorizontalScrollIndicator={false}
            style={{ width: screenW, height: feedMediaH }}
          >
            {media.map((m, i) => (
              <View key={i} style={{ width: screenW, height: feedMediaH }}>
                {m.kind === "video" ? (
                  <FeedVideo source={videoSource(m.uri)} active={active} />
                ) : (
                  <Image source={recommendImage(m.uri) ?? { uri: m.uri }} style={styles.heroImg} contentFit="cover" />
                )}
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.postPlaceholder, { height: feedMediaH, backgroundColor: meta.color }]}>
            <Feather name={meta.icon} size={44} color="rgba(255,255,255,0.92)" />
          </View>
        )}

        <View style={styles.cardBody}>
          <View style={styles.titleRow}>
            <View style={[styles.catIcon, { backgroundColor: meta.color }]}>
              <Feather name={meta.icon} size={15} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.venueName}>{item.venueName}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.metaText}>{item.category}</Text>
                {item.priceRange ? <Text style={styles.metaText}> · {item.priceRange}</Text> : null}
              </View>
            </View>
          </View>

          <View style={styles.locRow}>
            <Feather name="map-pin" size={13} color="rgba(0,0,0,0.5)" />
            <Text style={styles.locText}>{item.location}</Text>
          </View>

          <Text style={styles.desc}>{item.description}</Text>

          {item.suitableFor.length > 0 ? (
            <View style={styles.tagWrap}>
              {item.suitableFor.map((s) => (
                <View key={s} style={styles.suitChip}><Text style={styles.suitChipText}>{s}</Text></View>
              ))}
            </View>
          ) : null}

          {TAG_META.some((t) => item.tags[t.key]) ? (
            <View style={styles.featWrap}>
              {TAG_META.filter((t) => item.tags[t.key]).map((t) => (
                <View key={t.key} style={styles.featChip}>
                  <Feather name={t.icon} size={11} color="#248B3E" />
                  <Text style={styles.featChipText}>{t.label}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* Author */}
          <TouchableOpacity style={styles.authorRow} onPress={() => openAuthor(item.author)} activeOpacity={0.7}>
            <View style={[styles.avatar, item.author.business && { borderRadius: 9 }]}>
              <Text style={styles.avatarText}>{item.author.name.charAt(0)}</Text>
            </View>
            <Text style={styles.authorName} numberOfLines={1}>{item.author.name}</Text>
            {item.author.verified ? <Feather name="check-circle" size={12} color={PURPLE} /> : null}
            <Text style={styles.authorTime}>· {timeAgo(item.createdAt)}</Text>
            {item.author.id !== "me" ? (
              <TouchableOpacity
                style={[styles.followBtn, item.followingAuthor && styles.followingBtn]}
                onPress={() => toggleRecommendationFollow(item.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.followText, item.followingAuthor && { color: PURPLE }]}>
                  {item.followingAuthor ? "Following" : "Follow"}
                </Text>
              </TouchableOpacity>
            ) : null}
          </TouchableOpacity>

          {/* Social */}
          <View style={styles.socialRow}>
            <TouchableOpacity style={styles.socialBtn} onPress={() => toggleRecommendationLike(item.id)} activeOpacity={0.7}>
              <Feather name="heart" size={16} color={item.likedByMe ? "#B32922" : "rgba(0,0,0,0.55)"} />
              <Text style={[styles.socialText, item.likedByMe && { color: "#B32922" }]}>{item.likes}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.socialBtn}
              onPress={() => {
                setCommentText("");
                setCommentOn(item);
              }}
              activeOpacity={0.7}
            >
              <Feather name="message-circle" size={16} color="rgba(0,0,0,0.55)" />
              <Text style={styles.socialText}>{item.comments.length}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.socialBtn} onPress={() => toggleRecommendationSave(item.id)} activeOpacity={0.7}>
              <Feather name="bookmark" size={16} color={item.savedByMe ? PURPLE : "rgba(0,0,0,0.55)"} />
              <Text style={[styles.socialText, item.savedByMe && { color: PURPLE }]}>{item.saves}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bucketBtn}
              onPress={() => {
                recommendationToBucketList(item.id);
                notify("Added to bucket list", `"Visit ${item.venueName}" is now on your list.`);
              }}
              activeOpacity={0.8}
            >
              <Feather name="plus" size={13} color={PURPLE} />
              <Text style={styles.bucketText}>Bucket list</Text>
            </TouchableOpacity>
          </View>

          {item.comments.length > 0 ? (
            <View style={styles.comments}>
              {item.comments.map((cm) => (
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
  }

  return (
    <View style={styles.container}>
      {list.length === 0 ? (
        <View style={[styles.empty, StyleSheet.absoluteFill, { justifyContent: "center" }]}>
          <Feather name="search" size={26} color={PURPLE} />
          <Text style={styles.emptyText}>
            No recommendations here yet. Tap + to add the first one.
          </Text>
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(r) => r.id}
          style={StyleSheet.absoluteFill}
          onLayout={(e) => setListH(e.nativeEvent.layout.height)}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          extraData={`${activeId}:${listH}`}
          getItemLayout={(_, i) => ({ length: listH, offset: listH * i, index: i })}
          onViewableItemsChanged={onFeedViewRef.current}
          viewabilityConfig={feedViewCfgRef.current}
          windowSize={5}
          maxToRenderPerBatch={3}
          removeClippedSubviews
          renderItem={({ item: r }) => (
            <RecFeedCard
              r={r}
              height={listH}
              isActive={screenFocused && activeId === r.id}
              topInset={insets.top + 6 + headerH + 8}
              bottomInset={insets.bottom + TAB_BAR_H}
              onLike={() => toggleRecommendationLike(r.id)}
              onSave={() => toggleRecommendationSave(r.id)}
              onFollow={() => toggleRecommendationFollow(r.id)}
              onComment={() => {
                setCommentText("");
                setCommentOn(r);
              }}
              onBucket={() => {
                recommendationToBucketList(r.id);
                notify("Added to bucket list", `"Visit ${r.venueName}" is now on your list.`);
              }}
              onAuthor={() => openAuthor(r.author)}
              onEdit={() => openEdit(r)}
              onShare={() => setShareRec(r)}
            />
          )}
        />
      )}

      {/* Floating header + category filter */}
      <View
        style={[styles.floatHeader, { top: insets.top + 6 }]}
        pointerEvents="box-none"
        onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)}
      >
        <View style={styles.floatTitleRow}>
          <Text
            style={[styles.floatTitle, { flex: 1 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            Moments, Interests &amp; Recommendations
          </Text>
          <TouchableOpacity
            style={styles.floatSearchBtn}
            onPress={() => setSearchOpen(true)}
            activeOpacity={0.8}
          >
            <Feather name="search" size={18} color="#000" />
          </TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.floatChipRow}
          style={styles.floatChipScroll}
        >
          {catChips.map((c) => {
            const on = catFilter === c;
            const color = c === "all" ? PURPLE : recommendCategoryMeta(c).color;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.floatChip, on && { backgroundColor: color, borderColor: color }]}
                onPress={() => setCatFilter(c)}
                activeOpacity={0.8}
              >
                <Text style={[styles.floatChipText, on && { color: "#fff" }]}>{c === "all" ? "All" : c}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* FAB */}
      <TouchableOpacity style={[styles.fab, { bottom: insets.bottom + TAB_BAR_H + 24 }]} onPress={openForm} activeOpacity={0.9}>
        <Feather name="plus" size={24} color="#fff" />
      </TouchableOpacity>

      <HashtagSearch
        visible={searchOpen}
        onClose={() => setSearchOpen(false)}
        placeholder="Search hashtags #"
        posts={list.map((r) => ({
          id: r.id,
          title: r.venueName,
          text: `${r.description} ${r.location} ${r.author.name}`,
          tag: r.category,
        }))}
        onSelect={(id) => {
          setSearchOpen(false);
          openFeed(id);
        }}
      />

      {/* Add modal */}
      <Modal visible={formOpen} animationType="slide" transparent onRequestClose={closeForm}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>
              {editId ? "Edit recommendation" : "Moments, Interests & Recommendations"}
            </Text>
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

              <Text style={styles.inputLabel}>Caption</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={fDesc}
                onChangeText={setFDesc}
                placeholder=""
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
              <TouchableOpacity style={styles.cancelBtn} onPress={closeForm} activeOpacity={0.8}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={save} activeOpacity={0.9}>
                <Text style={styles.saveBtnText}>{editId ? "Save changes" : "Share"}</Text>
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

      {/* Share recommendation into chats / Account Chat / other apps */}
      <ShareSheet
        post={null}
        content={shareRec ? recPreview(shareRec) : null}
        onShareExternal={shareRec ? () => shareRecommendationExternal(shareRec) : undefined}
        onClose={() => setShareRec(null)}
      />
    </View>
  );
}

/** Full-screen reels card — one recommendation per page (media bg + overlaid info + rail). */
function RecFeedCard({
  r,
  height,
  isActive,
  topInset,
  bottomInset,
  onLike,
  onComment,
  onSave,
  onFollow,
  onBucket,
  onAuthor,
  onEdit,
  onShare,
}: {
  r: Recommendation;
  height: number;
  isActive: boolean;
  topInset: number;
  bottomInset: number;
  onLike: () => void;
  onComment: () => void;
  onSave: () => void;
  onFollow: () => void;
  onBucket: () => void;
  onAuthor: () => void;
  onEdit: () => void;
  onShare: () => void;
}) {
  const meta = recommendCategoryMeta(r.category);
  const media = r.media ?? [];
  const isMine = r.author.id === "me";
  const [mi, setMi] = useState(0);
  // Sound is controlled from the rail (next to Bucket), not a video overlay.
  // Resets to muted whenever the card scrolls out of view.
  const [soundOn, setSoundOn] = useState(false);
  useEffect(() => {
    if (!isActive) setSoundOn(false);
  }, [isActive]);
  useEffect(() => {
    if (!isActive) setMi(0);
  }, [isActive]);
  const idx = media.length ? Math.min(mi, media.length - 1) : 0;
  const current = media[idx];
  const featTags = TAG_META.filter((t) => r.tags[t.key]);

  return (
    <View style={[rf.card, { height }]}>
      {current ? (
        current.kind === "video" ? (
          <FeedVideo source={videoSource(current.uri)} active={isActive} mutedOverride={!soundOn} />
        ) : (
          <Image
            source={recommendImage(current.uri) ?? { uri: current.uri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={160}
          />
        )
      ) : (
        <View style={[StyleSheet.absoluteFill, rf.fallback, { backgroundColor: meta.color }]}>
          <Feather name={meta.icon} size={72} color="rgba(255,255,255,0.9)" />
        </View>
      )}

      <LinearGradient colors={["rgba(0,0,0,0.5)", "transparent"]} style={rf.topScrim} pointerEvents="none" />
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.4)", "rgba(0,0,0,0.9)"]}
        style={rf.bottomScrim}
        locations={[0, 0.5, 1]}
        pointerEvents="none"
      />

      {media.length > 1 && (
        <View style={[rf.tapZones, { top: topInset + 40, bottom: 300 }]} pointerEvents="box-none">
          <Pressable style={{ flex: 1 }} onPress={() => setMi((i) => Math.max(0, i - 1))} />
          <Pressable style={{ flex: 1 }} onPress={() => setMi((i) => Math.min(media.length - 1, i + 1))} />
        </View>
      )}

      {media.length > 1 && (
        <View style={[rf.progressRow, { top: topInset + 8 }]} pointerEvents="none">
          {media.map((m, i) => (
            <View key={`${m.uri}-${i}`} style={rf.progressTrack}>
              <View style={[rf.progressFill, { width: i <= idx ? "100%" : "0%" }]} />
            </View>
          ))}
        </View>
      )}

      {r.sponsored ? (
        <View style={[rf.sponsored, { top: topInset + (media.length > 1 ? 24 : 14) }]}>
          <Feather name="zap" size={11} color="#000" />
          <Text style={rf.sponsoredText}>Sponsored</Text>
        </View>
      ) : null}

      {/* Right rail */}
      <View style={[rf.rail, { bottom: bottomInset + 150 }]}>
        {isMine ? <FeedRailButton icon="edit-2" label="Edit" onPress={onEdit} /> : null}
        <FeedRailButton icon="heart" label={`${r.likes}`} active={r.likedByMe} activeColor="#FF4D6D" onPress={onLike} />
        <FeedRailButton icon="message-circle" label={`${r.comments.length}`} onPress={onComment} />
        <FeedRailButton icon="bookmark" label={`${r.saves}`} active={r.savedByMe} activeColor="#FFD36B" onPress={onSave} />
        <FeedRailButton icon="share-2" label="Share" onPress={onShare} />
        <FeedRailButton icon="plus-circle" label="Bucket" onPress={onBucket} />
        {current?.kind === "video" && (
          <FeedRailButton
            icon={soundOn ? "volume-2" : "volume-x"}
            label="Sound"
            active={soundOn}
            activeColor="#B9A6FF"
            onPress={() => setSoundOn((v) => !v)}
          />
        )}
      </View>

      {/* Bottom info */}
      <View style={[rf.info, { bottom: bottomInset + 24 }]} pointerEvents="box-none">
        <TouchableOpacity style={rf.actorRow} activeOpacity={0.85} onPress={onAuthor}>
          <View style={[rf.avatar, r.author.business && { borderRadius: 12 }]}>
            <Text style={rf.avatarText}>{r.author.name.charAt(0)}</Text>
          </View>
          <Text style={rf.actorName} numberOfLines={1}>{isMine ? "You" : r.author.name}</Text>
          {r.author.verified ? <Feather name="check-circle" size={14} color="#fff" /> : null}
          <Text style={rf.dot}>·</Text>
          <Text style={rf.time}>{timeAgo(r.createdAt)}</Text>
          {!isMine ? (
            <TouchableOpacity
              style={[rf.followBtn, r.followingAuthor && rf.followingBtn]}
              onPress={onFollow}
              activeOpacity={0.85}
            >
              <Text style={[rf.followText, r.followingAuthor && { color: "#fff" }]}>
                {r.followingAuthor ? "Following" : "Follow"}
              </Text>
            </TouchableOpacity>
          ) : null}
        </TouchableOpacity>

        <Text style={rf.title} numberOfLines={2}>{r.venueName}</Text>
        {r.description ? (
          <Text style={rf.desc} numberOfLines={2}>{r.description}</Text>
        ) : null}

        <View style={rf.metaRow}>
          <View style={[rf.kindPill, { backgroundColor: meta.color }]}>
            <Feather name={meta.icon} size={11} color="#fff" />
            <Text style={rf.kindPillText}>{r.category}</Text>
          </View>
          {r.location ? (
            <View style={rf.metaChip}>
              <Feather name="map-pin" size={11} color="#fff" />
              <Text style={rf.metaChipText} numberOfLines={1}>{r.location}</Text>
            </View>
          ) : null}
          {r.priceRange ? (
            <View style={rf.metaChip}>
              <Feather name="tag" size={11} color="#fff" />
              <Text style={rf.metaChipText}>{r.priceRange}</Text>
            </View>
          ) : null}
        </View>

        {r.suitableFor.length > 0 || featTags.length > 0 ? (
          <View style={rf.tagRow}>
            {r.suitableFor.map((s) => (
              <View key={s} style={rf.tagChip}>
                <Text style={rf.tagChipText}>{s}</Text>
              </View>
            ))}
            {featTags.map((t) => (
              <View key={t.key} style={rf.tagChip}>
                <Feather name={t.icon} size={10} color="#fff" />
                <Text style={rf.tagChipText}>{t.label}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** Round action-rail button used on the full-screen reels cards. */
function FeedRailButton({
  icon,
  label,
  active,
  activeColor,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  active?: boolean;
  activeColor?: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={rf.railItem} activeOpacity={0.8} onPress={onPress}>
      <View style={rf.railBtn}>
        <Feather name={icon} size={17} color={active ? activeColor ?? "#fff" : "#fff"} />
      </View>
      <Text style={rf.railLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const rf = StyleSheet.create({
  card: { width: "100%", backgroundColor: "#0A0020", overflow: "hidden" },
  fallback: { alignItems: "center", justifyContent: "center" },
  topScrim: { position: "absolute", top: 0, left: 0, right: 0, height: 110 },
  bottomScrim: { position: "absolute", left: 0, right: 0, bottom: 0, height: 280 },
  tapZones: { position: "absolute", left: 0, right: 0, flexDirection: "row", zIndex: 6 },
  progressRow: { position: "absolute", left: 12, right: 12, flexDirection: "row", gap: 4, zIndex: 12 },
  progressTrack: { flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.3)", overflow: "hidden" },
  progressFill: { height: 3, borderRadius: 2, backgroundColor: "#fff" },
  sponsored: {
    position: "absolute",
    left: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: "#FFD36B",
    borderWidth: 1,
    borderColor: BORDER,
    zIndex: 14,
  },
  sponsoredText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#000" },
  rail: { position: "absolute", right: 10, alignItems: "center", gap: 12, zIndex: 14 },
  railItem: { alignItems: "center", gap: 3 },
  railBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    borderWidth: 1,
    borderColor: BORDER,
  },
  railLabel: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  info: { position: "absolute", left: 18, right: 84, zIndex: 10 },
  actorRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: PURPLE,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
  },
  avatarText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 11 },
  actorName: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff", flexShrink: 1 },
  dot: { color: "rgba(255,255,255,0.7)", fontSize: 12 },
  time: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  followBtn: {
    marginLeft: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: PURPLE,
    borderWidth: 1,
    borderColor: BORDER,
  },
  followingBtn: { backgroundColor: "rgba(255,255,255,0.22)" },
  followText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  title: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: -0.3,
    marginTop: 6,
    lineHeight: 19,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  desc: { fontSize: 11, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.9)", marginTop: 3, lineHeight: 15 },
  metaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 7 },
  kindPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: BORDER,
  },
  kindPillText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#fff" },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 9,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: BORDER,
    maxWidth: 200,
  },
  metaChipText: { fontSize: 10, fontFamily: "Inter_500Medium", color: "#fff", flexShrink: 1 },
  tagRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 5, marginTop: 6 },
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  tagChipText: { fontSize: 10, fontFamily: "Inter_500Medium", color: "#fff" },
});

function FeedVideo({
  source,
  active,
  mutedOverride,
}: {
  source: number | string;
  active: boolean;
  /** When provided, mute is controlled by the parent (no overlay toggle). */
  mutedOverride?: boolean;
}) {
  // Autoplays muted with a speaker toggle so video sound is always reachable.
  const [internalMuted, setInternalMuted] = useState(true);
  const muted = mutedOverride ?? internalMuted;
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);
  return (
    <View style={StyleSheet.absoluteFill}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />
      {mutedOverride === undefined && (
        <TouchableOpacity
          style={fvSound.btn}
          onPress={() => setInternalMuted((m) => !m)}
          activeOpacity={0.8}
          accessibilityLabel={muted ? "Unmute video" : "Mute video"}
        >
          <Feather name={muted ? "volume-x" : "volume-2"} size={14} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const fvSound = StyleSheet.create({
  btn: {
    position: "absolute",
    top: 110,
    right: 14,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
});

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

  // Full-screen floating header over the feed
  floatHeader: { position: "absolute", left: 0, right: 0, zIndex: 20 },
  floatTitle: {
    marginHorizontal: 16,
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: -0.4,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  floatTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginRight: 16,
  },
  floatSearchBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  floatChipScroll: { flexGrow: 0, marginTop: 10 },
  floatChipRow: { paddingHorizontal: 16, gap: 8 },
  floatChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  floatChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000" },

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

  // Explore feed
  feedRoot: { flex: 1, backgroundColor: "#fff" },
  feedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.08)",
  },
  feedBack: { padding: 2 },
  feedTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#000" },
  post: { borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.08)", paddingBottom: 6 },
  postPlaceholder: { width: "100%", alignItems: "center", justifyContent: "center" },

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
