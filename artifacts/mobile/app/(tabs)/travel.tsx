import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useScreenFocused } from "@/hooks/useScreenFocused";

import MediaEditor from "@/components/MediaEditor";
import MediaView from "@/components/MediaView";
import OwnershipCheckRow from "@/components/OwnershipCheckRow";
import VideoTrimSheet from "@/components/VideoTrimSheet";
import { activeColors, themed } from "@/constants/theme";
import { useApp, type TravelBudgetTier, type TravelPost } from "@/context/AppContext";
import { TRAVEL_SEED_POSTS, isSeedTravelPost, resolveTravelSource } from "@/data/travelData";
import { pickMediaMulti, type PickedMedia } from "@/utils/media";

// Legacy budget-tier labels — only used to render older posts that stored one.
const BUDGET_LABEL: Record<TravelBudgetTier, string> = {
  budget: "£ Budget",
  mid: "££ Mid-range",
  luxury: "£££ Luxury",
};
const BUDGET_SHORT: Record<TravelBudgetTier, string> = { budget: "£", mid: "££", luxury: "£££" };

// ─────────────────────────────────────────────────────────────── screen ──

export default function TravelScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { travelPosts, addTravelPost, removeTravelPost } = useApp();

  const [query, setQuery] = useState("");
  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const [composing, setComposing] = useState(false);

  // User uploads first, then seed inspiration — one list, newest first per group.
  const allPosts = useMemo(() => [...travelPosts, ...TRAVEL_SEED_POSTS], [travelPosts]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return allPosts.filter((p) => {
      if (!q) return true;
      const hay = [
        p.destination,
        p.hotel ?? "",
        p.activities.join(" "),
        p.priceNote ?? "",
        p.food ?? "",
        p.description ?? "",
        p.tips ?? "",
        p.budgetTier ? BUDGET_LABEL[p.budgetTier] : "",
      ]
        .join(" ")
        .toLowerCase();
      return q.split(/\s+/).every((w) => hay.includes(w));
    });
  }, [allPosts, q]);

  // Responsive grid: 2 columns on phones, 3 on wide screens.
  const numColumns = width >= 700 ? 3 : 2;
  const GAP = 8;
  const H_PAD = 16;
  const tileW = (width - H_PAD * 2 - GAP * (numColumns - 1)) / numColumns;

  const c = activeColors();

  return (
    <View style={[s.screen, { paddingTop: insets.top + 6 }]}>
      <View style={s.topBar}>
        <Text style={s.topBrand}>Travel & Holidays</Text>
        <TouchableOpacity
          style={s.uploadBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setComposing(true);
          }}
          activeOpacity={0.85}
          accessibilityLabel="Share a trip"
        >
          <Feather name="plus" size={16} color="#fff" />
          <Text style={s.uploadBtnText}>Share a trip</Text>
        </TouchableOpacity>
      </View>

      <View style={s.searchWrap}>
        <Feather name="search" size={16} color={c.mutedForeground} />
        <TextInput
          style={s.searchInput}
          placeholder="Destinations, hotels, activities, food…"
          placeholderTextColor={c.mutedForeground}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery("")} accessibilityLabel="Clear search">
            <Feather name="x" size={16} color={c.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        key={numColumns}
        data={filtered}
        keyExtractor={(p) => p.id}
        numColumns={numColumns}
        columnWrapperStyle={{ gap: GAP, paddingHorizontal: H_PAD }}
        contentContainerStyle={{ gap: GAP, paddingBottom: insets.bottom + 90 }}
        renderItem={({ item, index }) => (
          <TravelTile post={item} width={tileW} onPress={() => setViewIndex(index)} />
        )}
        ListEmptyComponent={
          <View style={s.empty}>
            <Feather name="map-pin" size={28} color={c.mutedForeground} />
            <Text style={s.emptyTitle}>No trips found</Text>
            <Text style={s.emptySub}>Try a different search or clear the filters.</Text>
          </View>
        }
      />

      <TravelDetail
        posts={filtered}
        initialIndex={viewIndex}
        onClose={() => setViewIndex(null)}
        onDelete={(id) => {
          removeTravelPost(id);
          setViewIndex(null);
        }}
      />
      <TravelComposer
        visible={composing}
        onClose={() => setComposing(false)}
        onSubmit={(post) => {
          addTravelPost(post);
          setComposing(false);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }}
      />
    </View>
  );
}

// ───────────────────────────────────────────────────────────── grid tile ──

function TravelTile({ post, width, onPress }: { post: TravelPost; width: number; onPress: () => void }) {
  const media = post.media[0];
  const source = media ? resolveTravelSource(media.uri) : undefined;
  const h = width * (4 / 3);

  return (
    <TouchableOpacity style={[s.tile, { width, height: h }]} onPress={onPress} activeOpacity={0.9}>
      {source != null ? (
        media.kind === "video" ? (
          typeof source === "number" ? (
            <TileVideoThumb source={source} />
          ) : (
            // Uploaded videos: MediaView shows the editor-chosen cover frame
            // (coverTime seek happens when not autoplaying).
            <MediaView
              uri={media.uri}
              kind="video"
              style={StyleSheet.absoluteFill}
              paused
              controls={false}
              width={media.width}
              height={media.height}
              trimStart={media.trimStart}
              trimEnd={media.trimEnd}
              muted
              coverTime={media.coverTime}
              altText={media.altText}
            />
          )
        ) : (
          <Image source={source as any} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} />
        )
      ) : (
        <View style={[StyleSheet.absoluteFill, s.tileFallback]} />
      )}
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.72)"]}
        style={s.tileShade}
        pointerEvents="none"
      />
      {media?.kind === "video" && (
        <View style={s.tilePlay} pointerEvents="none">
          <Feather name="play" size={12} color="#fff" />
        </View>
      )}
      <View style={s.tileInfo} pointerEvents="none">
        <Text style={s.tileDest} numberOfLines={1}>{post.destination}</Text>
        <View style={s.tileMetaRow}>
          {post.budgetTier ? (
            <View style={s.tileBadge}>
              <Text style={s.tileBadgeText}>{BUDGET_SHORT[post.budgetTier]}</Text>
            </View>
          ) : null}
          {post.hotel ? (
            <Text style={s.tileActivity} numberOfLines={1}>{post.hotel}</Text>
          ) : post.activities[0] ? (
            <Text style={s.tileActivity} numberOfLines={1}>{post.activities[0]}</Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

/** Static (paused, muted) first frame of a video for grid thumbnails. */
function TileVideoThumb({ source }: { source: number | { uri: string } }) {
  const player = useVideoPlayer(source, (p) => {
    p.muted = true;
    p.pause();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

// ────────────────────────────────────────────────────────── detail modal ──

/** A page counts as active once most of it is on screen. */
const VIEWABILITY = { itemVisiblePercentThreshold: 60 };

function TravelDetail({
  posts,
  initialIndex,
  onClose,
  onDelete,
}: {
  posts: TravelPost[];
  initialIndex: number | null;
  onClose: () => void;
  onDelete: (id: string) => void;
}) {
  const { height: pageH } = useWindowDimensions();
  const [activeIdx, setActiveIdx] = useState(0);
  // Stops playback (and sound) if the user navigates away with the viewer open.
  const screenFocused = useScreenFocused();
  const onViewable = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => {
      const idx = viewableItems[0]?.index;
      if (idx != null) setActiveIdx(idx);
    },
  );
  // Synchronous render-time reset so the opened page is active on FIRST
  // render (an effect would gate playback with the previous index briefly).
  const [lastInitial, setLastInitial] = useState<number | null>(null);
  if (initialIndex !== lastInitial) {
    setLastInitial(initialIndex);
    if (initialIndex != null) setActiveIdx(Math.min(initialIndex, Math.max(0, posts.length - 1)));
  }
  if (initialIndex == null || posts.length === 0) return null;
  const startIdx = Math.min(initialIndex, posts.length - 1);

  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <FlatList
        style={StyleSheet.absoluteFill}
        data={posts}
        keyExtractor={(p) => p.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        decelerationRate="fast"
        initialScrollIndex={startIdx}
        getItemLayout={(_, index) => ({ length: pageH, offset: pageH * index, index })}
        // Viewability (not momentum-end) drives playback so the video of the
        // incoming page starts as soon as the swipe settles on it.
        viewabilityConfig={VIEWABILITY}
        onViewableItemsChanged={onViewable.current}
        removeClippedSubviews
        extraData={activeIdx}
        windowSize={5}
        maxToRenderPerBatch={3}
        renderItem={({ item, index }) => (
          <TravelDetailPage
            post={item}
            height={pageH}
            active={screenFocused && index === activeIdx}
            onClose={onClose}
            onDelete={onDelete}
          />
        )}
      />
    </Modal>
  );
}

/** One full-screen post page inside the vertical swipe viewer. */
function TravelDetailPage({
  post,
  height,
  active,
  onClose,
  onDelete,
}: {
  post: TravelPost;
  height: number;
  active: boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [mi, setMi] = useState(0);
  // Only let the info body claim vertical drags when it actually overflows —
  // otherwise the whole page swipes to the next/previous post from anywhere.
  const [bodyH, setBodyH] = useState(0);
  const [bodyContentH, setBodyContentH] = useState(0);
  const bodyScrollable = bodyContentH > bodyH + 1;

  const c = activeColors();
  const mine = !isSeedTravelPost(post);

  return (
      <View style={[s.detailScreen, { height }]}>
        <View style={{ height: width * (4 / 3), maxHeight: 460 }}>
          <FlatList
              style={StyleSheet.absoluteFill}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
            data={post.media}
            keyExtractor={(m, i) => `${m.uri}-${i}`}
              getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
              removeClippedSubviews
              extraData={`${mi}:${active}`}
            onMomentumScrollEnd={(e) => setMi(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item, index }) => {
              const source = resolveTravelSource(item.uri);
              return (
                <View style={{ width, height: "100%" }}>
                  {source == null ? (
                    <View style={[StyleSheet.absoluteFill, s.tileFallback]} />
                  ) : item.kind === "video" ? (
                    <DetailVideo item={item} active={active && index === mi} />
                  ) : (
                    <Image source={source as any} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
                  )}
                </View>
              );
            }}
          />
          <LinearGradient
            colors={["rgba(0,0,0,0.5)", "transparent"]}
            style={s.detailTopScrim}
            pointerEvents="none"
          />
          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.35)", "rgba(0,0,0,0.76)"]}
            locations={[0, 0.48, 1]}
            style={s.detailBottomScrim}
            pointerEvents="none"
          />
          {post.media.length > 1 && (
            <View style={[s.detailProgressRow, { top: insets.top + 9 }]} pointerEvents="none">
              {post.media.map((_, i) => (
                <View key={i} style={s.detailProgressTrack}>
                  <View style={[s.detailProgressFill, { width: i <= mi ? "100%" : "0%" }]} />
                </View>
              ))}
            </View>
          )}
          <TouchableOpacity
            style={[s.detailClose, { top: insets.top + 8 }]}
            onPress={onClose}
            activeOpacity={0.8}
            accessibilityLabel="Close"
          >
            <Feather name="x" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={s.detailBody}
          contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32 }}
          scrollEnabled={bodyScrollable}
          nestedScrollEnabled
          onLayout={(e) => setBodyH(e.nativeEvent.layout.height)}
          onContentSizeChange={(_, h) => setBodyContentH(h)}
        >
          <View style={s.detailHeadRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.detailDest}>{post.destination}</Text>
              {post.hotel ? (
                <View style={s.detailHotelRow}>
                  <Feather name="home" size={13} color={c.mutedForeground} />
                  <Text style={s.detailHotel}>{post.hotel}</Text>
                </View>
              ) : null}
              {post.priceNote ? <Text style={s.detailPrice}>{post.priceNote}</Text> : null}
            </View>
            {post.budgetTier ? (
              <View style={s.detailBudget}>
                <Text style={s.detailBudgetText}>{BUDGET_LABEL[post.budgetTier]}</Text>
              </View>
            ) : null}
          </View>

          {post.activities.length > 0 && (
            <View style={s.detailSection}>
              <Text style={s.detailLabel}>Activities</Text>
              <View style={s.activityWrap}>
                {post.activities.map((a) => (
                  <View key={a} style={s.activityChip}>
                    <Text style={s.activityChipText}>{a}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {post.food ? (
            <View style={s.detailSection}>
              <Text style={s.detailLabel}>Food & restaurants</Text>
              <Text style={s.detailText}>{post.food}</Text>
            </View>
          ) : null}

          {post.description ? (
            <View style={s.detailSection}>
              <Text style={s.detailLabel}>About this trip</Text>
              <Text style={s.detailText}>{post.description}</Text>
            </View>
          ) : null}

          {post.tips ? (
            <View style={s.detailSection}>
              <Text style={s.detailLabel}>Travel tips</Text>
              <Text style={s.detailText}>{post.tips}</Text>
            </View>
          ) : null}

          {mine && (
            <TouchableOpacity
              style={s.deleteBtn}
              onPress={() =>
                Alert.alert("Delete this trip?", "This removes it from Travel & Holidays.", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Delete", style: "destructive", onPress: () => onDelete(post.id) },
                ])
              }
              activeOpacity={0.8}
            >
              <Feather name="trash-2" size={15} color="#C0392B" />
              <Text style={s.deleteBtnText}>Delete post</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>
  );
}

/**
 * Full-screen reel video — autoplay is muted, has a familiar tap-to-pause
 * interaction and lets the viewer opt into sound. Uses the shared MediaView
 * so trims, speed and creator mute made in the editor are
 * honored at playback (seed "seed:" URIs never carry edits, so plain {uri}
 * handling inside MediaView is fine for uploads; seeds resolve upstream).
 */
function DetailVideo({ item, active }: { item: TravelPost["media"][number]; active: boolean }) {
  const [soundOn, setSoundOn] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  // Moving away always returns a reel to its default, quiet autoplay state.
  useEffect(() => {
    if (!active) {
      setUserPaused(false);
      setSoundOn(false);
    }
  }, [active]);
  const source = resolveTravelSource(item.uri);
  const isSeedAsset = typeof source === "number";
  const playing = active && !userPaused;
  const muted = !!item.muted || !soundOn;
  return (
    <View style={StyleSheet.absoluteFill}>
      {isSeedAsset ? (
        <SeedDetailVideo source={source as number} active={playing} muted={muted} />
      ) : (
        <MediaView
          uri={item.uri}
          kind="video"
          style={StyleSheet.absoluteFill}
          autoPlay
          autoPlaySound={soundOn}
          paused={!playing}
          controls={false}
          width={item.width}
          height={item.height}
          trimStart={item.trimStart}
          trimEnd={item.trimEnd}
          speed={item.speed}
          muted={item.muted}
          coverTime={item.coverTime}
          altText={item.altText}
        />
      )}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => setUserPaused((paused) => !paused)}
        accessibilityRole="button"
        accessibilityLabel={userPaused ? "Resume video" : "Pause video"}
      />
      {userPaused && (
        <View style={s.pauseOverlay} pointerEvents="none">
          <View style={s.pauseBadge}>
            <Feather name="play" size={26} color="#fff" />
          </View>
        </View>
      )}
      {!item.muted && (
        <TouchableOpacity
          style={[s.detailSoundBtn, soundOn && s.detailSoundBtnOn]}
          onPress={() => setSoundOn((on) => !on)}
          activeOpacity={0.8}
          accessibilityLabel={soundOn ? "Mute video" : "Unmute video"}
        >
          <Feather name={soundOn ? "volume-2" : "volume-x"} size={17} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  );
}

/** Bundled seed clips can't go through MediaView (it takes string URIs). */
function SeedDetailVideo({ source, active, muted }: { source: number; active: boolean; muted: boolean }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = muted;
  });
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

// ──────────────────────────────────────────────────────── upload composer ──

function TravelComposer({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (post: Omit<TravelPost, "id" | "timestamp">) => void;
}) {
  const insets = useSafeAreaInsets();
  const [media, setMedia] = useState<PickedMedia[]>([]);
  const [destination, setDestination] = useState("");
  const [hotel, setHotel] = useState("");
  const [activities, setActivities] = useState("");
  const [priceNote, setPriceNote] = useState("");
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [trimIndex, setTrimIndex] = useState<number | null>(null);
  const [food, setFood] = useState("");
  const [description, setDescription] = useState("");
  const [tips, setTips] = useState("");
  const [ownershipOk, setOwnershipOk] = useState(false);

  const c = activeColors();

  function reset() {
    setMedia([]);
    setDestination("");
    setHotel("");
    setActivities("");
    setPriceNote("");
    setEditIndex(null);
    setTrimIndex(null);
    setFood("");
    setDescription("");
    setTips("");
    setOwnershipOk(false);
  }

  async function handlePick() {
    Haptics.selectionAsync();
    const picked = await pickMediaMulti(5);
    if (picked.length) setMedia((prev) => [...prev, ...picked].slice(0, 5));
  }

  const canPost = media.length > 0 && destination.trim().length > 0 && ownershipOk;

  // Every close path (X button, Android back / swipe-down) resets the form.
  function handleClose() {
    reset();
    onClose();
  }

  function handleSubmit() {
    if (!canPost) return;
    onSubmit({
      media: media.map((m) => ({
        uri: m.uri,
        kind: m.kind,
        width: m.width,
        height: m.height,
        trimStart: m.trimStart,
        trimEnd: m.trimEnd,
        speed: m.speed,
        muted: m.muted,
        coverTime: m.coverTime,
        altText: m.altText,
      })),
      destination: destination.trim(),
      hotel: hotel.trim() || undefined,
      activities: activities
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
      priceNote: priceNote.trim() || undefined,
      food: food.trim() || undefined,
      description: description.trim() || undefined,
      tips: tips.trim() || undefined,
    });
    reset();
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView style={s.composerScreen} behavior="padding">
        <View style={[s.composerTop, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity onPress={handleClose} accessibilityLabel="Close">
            <Feather name="x" size={22} color={c.text} />
          </TouchableOpacity>
          <Text style={s.composerTitle}>Share a trip</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={!canPost} activeOpacity={0.8}>
            <Text style={[s.composerPost, !canPost && s.composerPostOff]}>Post</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.mediaRow}>
            {media.map((m, i) => (
              <View key={`${m.uri}-${i}`} style={s.mediaThumbWrap}>
                {m.kind === "video" ? (
                  <View style={[s.mediaThumb, s.mediaThumbVideo]}>
                    <Feather name="video" size={18} color="#fff" />
                  </View>
                ) : (
                  <Image source={{ uri: m.uri }} style={s.mediaThumb} contentFit="cover" />
                )}
                <View style={s.mediaTools}>
                  <TouchableOpacity
                    style={s.mediaToolBtn}
                    onPress={() => setEditIndex(i)}
                    accessibilityLabel="Edit media"
                  >
                    <Feather name="edit-2" size={12} color="#fff" />
                  </TouchableOpacity>
                  {m.kind === "video" && (
                    <TouchableOpacity
                      style={s.mediaToolBtn}
                      onPress={() => setTrimIndex(i)}
                      accessibilityLabel="Trim video"
                    >
                      <Feather name="scissors" size={12} color="#fff" />
                    </TouchableOpacity>
                  )}
                </View>
                <TouchableOpacity
                  style={s.mediaRemove}
                  onPress={() => setMedia((prev) => prev.filter((_, j) => j !== i))}
                  accessibilityLabel="Remove media"
                >
                  <Feather name="x" size={11} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
            {media.length < 5 && (
              <TouchableOpacity style={s.mediaAdd} onPress={handlePick} activeOpacity={0.8}>
                <Feather name="plus" size={20} color={c.mutedForeground} />
                <Text style={s.mediaAddText}>{media.length ? "Add more" : "Photos & videos"}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          <Text style={s.fieldLabel}>Destination *</Text>
          <TextInput
            style={s.field}
            placeholder="e.g. Santorini, Greece"
            placeholderTextColor={c.mutedForeground}
            value={destination}
            onChangeText={setDestination}
          />

          <Text style={s.fieldLabel}>Hotel</Text>
          <TextInput
            style={s.field}
            placeholder="Where did you stay? e.g. Grace Hotel"
            placeholderTextColor={c.mutedForeground}
            value={hotel}
            onChangeText={setHotel}
          />

          <Text style={s.fieldLabel}>Activities</Text>
          <TextInput
            style={s.field}
            placeholder="Comma-separated, e.g. Hiking, Wine tasting"
            placeholderTextColor={c.mutedForeground}
            value={activities}
            onChangeText={setActivities}
          />

          <Text style={s.fieldLabel}>Price / budget details</Text>
          <TextInput
            style={s.field}
            placeholder="e.g. £850pp for 5 nights incl. flights"
            placeholderTextColor={c.mutedForeground}
            value={priceNote}
            onChangeText={setPriceNote}
          />

          <Text style={s.fieldLabel}>Food & restaurants</Text>
          <TextInput
            style={[s.field, s.fieldMulti]}
            placeholder="Where should other couples eat?"
            placeholderTextColor={c.mutedForeground}
            value={food}
            onChangeText={setFood}
            multiline
          />

          <Text style={s.fieldLabel}>Description (optional)</Text>
          <TextInput
            style={[s.field, s.fieldMulti]}
            placeholder="Tell the story of the trip…"
            placeholderTextColor={c.mutedForeground}
            value={description}
            onChangeText={setDescription}
            multiline
          />

          <Text style={s.fieldLabel}>Travel tips (optional)</Text>
          <TextInput
            style={[s.field, s.fieldMulti]}
            placeholder="What do you wish you'd known?"
            placeholderTextColor={c.mutedForeground}
            value={tips}
            onChangeText={setTips}
            multiline
          />

          <OwnershipCheckRow checked={ownershipOk} onToggle={setOwnershipOk} />
        </ScrollView>

        {editIndex !== null && media[editIndex] && (
          <MediaEditor
            visible
            media={media[editIndex]}
            onClose={() => setEditIndex(null)}
            onSave={(updated) => {
              setMedia((prev) => prev.map((m, i) => (i === editIndex ? updated : m)));
              setEditIndex(null);
            }}
          />
        )}

        {trimIndex !== null && media[trimIndex]?.kind === "video" && (
          <VideoTrimSheet
            visible
            uri={media[trimIndex].uri}
            initialStart={media[trimIndex].trimStart}
            initialEnd={media[trimIndex].trimEnd}
            onClose={() => setTrimIndex(null)}
            onSave={(start, end) => {
              setMedia((prev) =>
                prev.map((m, i) =>
                  i === trimIndex
                    ? { ...m, trimStart: start > 0.05 ? start : undefined, trimEnd: end }
                    : m,
                ),
              );
              setTrimIndex(null);
            }}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ──────────────────────────────────────────────────────────────── styles ──

const s = themed((c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingBottom: 10,
    },
    topBrand: { fontSize: 22, fontFamily: "Inter_700Bold", color: c.text },
    uploadBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: c.primary,
      borderRadius: 999,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    uploadBtnText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },

    searchWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginHorizontal: 16,
      marginBottom: 10,
      paddingHorizontal: 12,
      height: 42,
      borderRadius: 14,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", color: c.text, paddingVertical: 0 },

    tile: { borderRadius: 14, overflow: "hidden", backgroundColor: c.card },
    tileFallback: { backgroundColor: c.muted },
    tileShade: { position: "absolute", left: 0, right: 0, bottom: 0, height: "45%" },
    tilePlay: {
      position: "absolute",
      top: 8,
      right: 8,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: "rgba(0,0,0,0.5)",
      alignItems: "center",
      justifyContent: "center",
    },
    tileInfo: { position: "absolute", left: 10, right: 10, bottom: 10 },
    tileDest: { color: "#fff", fontSize: 13, fontFamily: "Inter_700Bold" },
    tileMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 },
    tileBadge: {
      backgroundColor: "rgba(255,255,255,0.25)",
      borderRadius: 6,
      paddingHorizontal: 5,
      paddingVertical: 1,
    },
    tileBadgeText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold" },
    tileActivity: { flex: 1, color: "rgba(255,255,255,0.9)", fontSize: 11, fontFamily: "Inter_400Regular" },

    empty: { alignItems: "center", paddingTop: 70, gap: 8 },
    emptyTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
    emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground },

    detailScreen: { flex: 1, backgroundColor: c.background },
    detailClose: {
      position: "absolute",
      right: 16,
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: "rgba(0,0,0,0.45)",
      alignItems: "center",
      justifyContent: "center",
    },
    detailTopScrim: { ...StyleSheet.absoluteFillObject, bottom: "55%" },
    detailBottomScrim: { ...StyleSheet.absoluteFillObject, top: "36%" },
    detailProgressRow: {
      position: "absolute",
      left: 14,
      right: 58,
      flexDirection: "row",
      gap: 4,
    },
    detailProgressTrack: {
      flex: 1,
      height: 3,
      borderRadius: 2,
      overflow: "hidden",
      backgroundColor: "rgba(255,255,255,0.4)",
    },
    detailProgressFill: { height: "100%", borderRadius: 2, backgroundColor: "#fff" },
    pauseOverlay: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
    pauseBadge: {
      width: 62,
      height: 62,
      borderRadius: 31,
      backgroundColor: "rgba(0,0,0,0.45)",
      alignItems: "center",
      justifyContent: "center",
      paddingLeft: 4,
    },
    detailSoundBtn: {
      position: "absolute",
      bottom: 16,
      right: 14,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(0,0,0,0.45)",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.4)",
    },
    detailSoundBtnOn: { backgroundColor: "rgba(119,79,255,0.88)", borderColor: "#D6CAFF" },
    detailBody: { flex: 1 },
    detailHeadRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 6 },
    detailDest: { fontSize: 20, fontFamily: "Inter_700Bold", color: c.text },
    detailHotelRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 },
    detailHotel: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.mutedForeground },
    detailPrice: { marginTop: 3, fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.primary },
    detailBudget: {
      backgroundColor: c.primary + "15",
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    detailBudgetText: { fontSize: 12, fontFamily: "Inter_700Bold", color: c.primary },
    detailSection: { marginTop: 16 },
    detailLabel: {
      fontSize: 11,
      fontFamily: "Inter_700Bold",
      color: c.mutedForeground,
      textTransform: "uppercase",
      letterSpacing: 0.6,
      marginBottom: 6,
    },
    detailText: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.text, lineHeight: 21 },
    activityWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    activityChip: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 999,
      paddingHorizontal: 11,
      paddingVertical: 6,
    },
    activityChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.text },
    deleteBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      marginTop: 28,
      paddingVertical: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: "#C0392B40",
    },
    deleteBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#C0392B" },

    composerScreen: { flex: 1, backgroundColor: c.background },
    composerTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingBottom: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    composerTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: c.text },
    composerPost: { fontSize: 15, fontFamily: "Inter_700Bold", color: c.primary },
    composerPostOff: { color: c.mutedForeground },
    mediaRow: { gap: 10, paddingBottom: 4 },
    mediaThumbWrap: { position: "relative" },
    mediaThumb: { width: 84, height: 112, borderRadius: 12, backgroundColor: c.muted },
    mediaThumbVideo: { alignItems: "center", justifyContent: "center", backgroundColor: "#1a1a2e" },
    mediaRemove: {
      position: "absolute",
      top: -6,
      right: -6,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: "rgba(0,0,0,0.7)",
      alignItems: "center",
      justifyContent: "center",
    },
    mediaAdd: {
      width: 84,
      height: 112,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      borderStyle: "dashed",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: 6,
    },
    mediaAddText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: c.mutedForeground, textAlign: "center" },
    mediaTools: { position: "absolute", bottom: 6, left: 6, right: 6, flexDirection: "row", gap: 6 },
    mediaToolBtn: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: "rgba(0,0,0,0.6)",
      alignItems: "center",
      justifyContent: "center",
    },
    fieldLabel: {
      marginTop: 16,
      marginBottom: 6,
      fontSize: 12,
      fontFamily: "Inter_700Bold",
      color: c.text,
    },
    field: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: c.text,
    },
    fieldMulti: { minHeight: 76, textAlignVertical: "top" },
  }),
);
