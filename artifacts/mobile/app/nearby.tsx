import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useScreenFocused } from "@/hooks/useScreenFocused";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
  type ViewToken,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Line,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import { useApp } from "@/context/AppContext";
import { getBusiness } from "@/data/businessData";
import type { BucketMedia } from "@/data/bucketData";
import { mediaVideo, nearbyImage } from "@/data/imageAssets";
import {
  NEARBY_KINDS,
  nearbyKindMeta,
  type NearbyActivity,
  type NearbyActor,
  type NearbyKind,
  type NearbyVisibility,
} from "@/data/nearbyData";

const PURPLE = "#4C29B3";
const BORDER = "#000000";
const GAP = 2;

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

/** Small deterministic string hash — used to place map pins consistently per id. */
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Resolve a media item to an expo-image source (asset key → require, else file uri). */
function imageSource(m: BucketMedia): ImageSourcePropType {
  return nearbyImage(m.uri) ?? { uri: m.uri };
}

/** Resolve a video item to an expo-video source (asset key → require number, else file uri string). */
function videoSource(m: BucketMedia): number | string {
  return mediaVideo(m.uri) ?? m.uri;
}

const VISIBILITY_OPTIONS: { key: NearbyVisibility; label: string; icon: React.ComponentProps<typeof Feather>["name"] }[] = [
  { key: "everyone", label: "Everyone", icon: "globe" },
  { key: "connections", label: "Connections", icon: "users" },
  { key: "hidden", label: "Hidden", icon: "eye-off" },
];

function visibilityLabel(v: NearbyVisibility): string {
  if (v === "everyone") return "Visible to everyone";
  if (v === "connections") return "Visible to connections";
  return "Hidden from Nearby";
}

export default function NearbyScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const {
    nearbyActivity,
    nearbyVisibility,
    setNearbyVisibility,
    toggleNearbyLike,
    toggleNearbySave,
    commentOnNearby,
    userPosts,
    profile,
  } = useApp();

  const [filter, setFilter] = useState<"all" | NearbyKind>("all");
  const [savedOnly, setSavedOnly] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  // Primary view — a stylized map of nearby activity, with the reels feed a tap away.
  const [view, setView] = useState<"map" | "feed">("map");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [actionsOn, setActionsOn] = useState<NearbyActivity | null>(null);
  const [commentOn, setCommentOn] = useState<NearbyActivity | null>(null);
  const [commentText, setCommentText] = useState("");
  // Full-screen media viewer (like Discover): opens on media tap, pages up/down
  // through every nearby media item. `lbIndex` is the active index into `mediaFeed`.
  const [lightbox, setLightbox] = useState(false);
  const [lbIndex, setLbIndex] = useState(0);
  const lbViewConfigRef = useRef({ itemVisiblePercentThreshold: 80 });
  const onLbViewRef = useRef((info: { viewableItems: ViewToken[] }) => {
    const first = info.viewableItems[0];
    if (first && typeof first.index === "number") setLbIndex(first.index);
  });

  // Full-screen reels feed (main view): one activity per page, up/down paging.
  const [activeId, setActiveId] = useState<string | null>(null);
  const screenFocused = useScreenFocused();
  const [listH, setListH] = useState(0);
  const [headerH, setHeaderH] = useState(140);
  const feedViewCfgRef = useRef({ itemVisiblePercentThreshold: 60 });
  const onFeedViewRef = useRef((info: { viewableItems: ViewToken[] }) => {
    const first = info.viewableItems[0];
    if (first) setActiveId((first.item as NearbyActivity).id);
  });

  // Explore feed (full-screen vertical scroll of posts, opened from a tile).
  const [feedOrder, setFeedOrder] = useState<string[] | null>(null);

  // Grid layout — matches the recommendations mosaic (one big + two stacked, alternating).
  const TILE = (width - GAP * 2) / 3;
  const BIG = TILE * 2 + GAP;

  // IDs of feed posts currently on screen — drives video autoplay while scrolling.
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const viewConfigRef = useRef({ itemVisiblePercentThreshold: 60 });
  const onViewRef = useRef((info: { viewableItems: ViewToken[] }) => {
    setVisibleIds(info.viewableItems.map((v) => (v.item as NearbyActivity).id));
  });

  // Cards sit inside 16px side margins; thumbnail is 16:9 of the inner width.
  const cardInner = (width || 360) - 32;
  const thumbH = Math.round((cardInner * 9) / 16);

  // Your own uploads surface on Nearby depending on the visibility setting.
  const myUploads = useMemo<NearbyActivity[]>(() => {
    if (nearbyVisibility === "hidden") return [];
    const name =
      profile?.accountName?.trim() ||
      (profile ? `${profile.name1}${profile.name2 ? ` & ${profile.name2}` : ""}` : "You");
    const me: NearbyActor = {
      id: "me",
      name,
      accountType: profile?.accountType,
      verified: !!(profile?.email1 && profile?.dob1),
      business: profile?.accountType === "business",
    };
    return userPosts.map((p) => {
      const items = p.mediaItems && p.mediaItems.length ? p.mediaItems : [p.media];
      return {
        id: `mine:${p.id}`,
        actor: me,
        kind: "checkin" as NearbyKind,
        text: p.caption?.trim() || "shared a new moment",
        distanceKm: 0,
        timestamp: p.timestamp,
        media: items,
        likes: 0,
        likedByMe: false,
        savedByMe: false,
        comments: [],
      };
    });
  }, [userPosts, nearbyVisibility, profile]);

  const list = useMemo(() => {
    return [...myUploads, ...nearbyActivity]
      .filter((a) => filter === "all" || a.kind === filter)
      .filter((a) => !savedOnly || a.savedByMe)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [myUploads, nearbyActivity, filter, savedOnly]);

  // Groups of 3 for the uniform 3-column grid.
  const groups: NearbyActivity[][] = [];
  for (let i = 0; i < list.length; i += 3) groups.push(list.slice(i, i + 3));

  // Flattened media across every nearby item — powers the full-screen vertical
  // (up/down) media viewer. Each entry is one image/video page.
  const mediaFeed = useMemo(() => {
    const out: { act: NearbyActivity; media: BucketMedia; key: string }[] = [];
    for (const a of list) {
      (a.media ?? []).forEach((m, i) => out.push({ act: a, media: m, key: `${a.id}:${i}` }));
    }
    return out;
  }, [list]);

  // Open the explore feed at a tapped tile. Snapshot the order (rotated so the tapped
  // post is first) so the feed stays stable even if likes/saves re-sort `list`.
  function openFeed(id: string) {
    const ids = list.map((a) => a.id);
    const pos = ids.indexOf(id);
    setFeedOrder(pos <= 0 ? ids : [...ids.slice(pos), ...ids.slice(0, pos)]);
  }
  function closeFeed() {
    setFeedOrder(null);
    setVisibleIds([]);
  }

  // Resolve the snapshot order to live objects so social state updates in place.
  const feedData = useMemo(() => {
    if (!feedOrder) return [];
    const byId = new Map([...myUploads, ...nearbyActivity].map((a) => [a.id, a]));
    return feedOrder.map((id) => byId.get(id)).filter((a): a is NearbyActivity => !!a);
  }, [feedOrder, myUploads, nearbyActivity]);

  function openProfile(actor: NearbyActivity["actor"]) {
    if (actor.id === "me") {
      router.push("/couple/me" as never);
      return;
    }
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

  // Open the full-screen viewer at a tapped post's media (defaults to its first).
  function openLightbox(act: NearbyActivity, index: number) {
    if (mediaFeed.length === 0) return;
    const pos = mediaFeed.findIndex((e) => e.key === `${act.id}:${index}`);
    const start = pos < 0 ? 0 : pos;
    setLbIndex(start);
    setLightbox(true);
  }

  function closeLightbox() {
    setLightbox(false);
  }

  const kindChips: ("all" | NearbyKind)[] = ["all", ...NEARBY_KINDS.map((k) => k.key)];
  const lbActive = mediaFeed[lbIndex];

  // Grid tile — a single tappable thumbnail into the explore feed.
  function renderTile(a: NearbyActivity, w: number, h: number) {
    const meta = nearbyKindMeta(a.kind);
    const media = a.media && a.media.length > 0 ? a.media[0] : undefined;
    const isVideo = media?.kind === "video";
    const multi = (a.media?.length ?? 0) > 1;
    const isMine = a.actor.id === "me";
    return (
      <TouchableOpacity
        key={a.id}
        style={[styles.tile, { width: w, height: h }]}
        activeOpacity={0.85}
        onPress={() => openFeed(a.id)}
      >
        {media ? (
          isVideo ? (
            <View style={styles.tileImg} pointerEvents="none">
              <FeedVideo source={videoSource(media)} active={false} />
            </View>
          ) : (
            <Image source={imageSource(media)} style={styles.tileImg} contentFit="cover" />
          )
        ) : (
          <View style={[styles.tilePlaceholder, { backgroundColor: meta.color }]}>
            <Feather name={meta.icon} size={w === BIG ? 26 : 18} color="#fff" />
          </View>
        )}
        <View style={[styles.tileKind, { backgroundColor: meta.color }]}>
          <Feather name={meta.icon} size={9} color="#fff" />
        </View>
        {isVideo ? (
          <View style={styles.tileBadge}><Feather name="play" size={11} color="#fff" /></View>
        ) : multi ? (
          <View style={styles.tileBadge}><Feather name="copy" size={11} color="#fff" /></View>
        ) : null}
        {!isMine ? (
          <View style={styles.tileDist}>
            <Text style={styles.tileDistText}>{shortDistance(a.distanceKm)}</Text>
          </View>
        ) : null}
      </TouchableOpacity>
    );
  }

  function renderCard({ item: a }: { item: NearbyActivity }) {
    const meta = nearbyKindMeta(a.kind);
    const media = a.media && a.media.length > 0 ? a.media[0] : undefined;
    const isVideo = media?.kind === "video";
    const isMine = a.actor.id === "me";
    const active = screenFocused && visibleIds.includes(a.id);
    return (
      <View style={styles.card}>
        {/* Media */}
        <TouchableOpacity
          activeOpacity={media ? 0.92 : 1}
          onPress={() => media && openLightbox(a, 0)}
        >
          {media ? (
            isVideo ? (
              <View style={[styles.thumb, { height: thumbH }]} pointerEvents="none">
                <FeedVideo source={videoSource(media)} active={active} />
              </View>
            ) : (
              <Image
                source={imageSource(media)}
                style={[styles.thumb, { height: thumbH }]}
                contentFit="cover"
              />
            )
          ) : (
            <View style={[styles.thumbPlaceholder, { height: thumbH, backgroundColor: meta.color }]}>
              <Feather name={meta.icon} size={40} color="rgba(255,255,255,0.9)" />
            </View>
          )}
          {/* Kind pill (brand colour) */}
          <View style={[styles.kindPill, { backgroundColor: meta.color }]}>
            <Feather name={meta.icon} size={11} color="#fff" />
            <Text style={styles.kindPillText}>{meta.label}</Text>
          </View>
          {media ? (
            <View style={styles.expandBadge}>
              <Feather name={isVideo ? "play" : "maximize-2"} size={13} color="#fff" />
            </View>
          ) : null}
          {a.media && a.media.length > 1 ? (
            <View style={styles.countPill}>
              <Feather name="copy" size={11} color="#fff" />
              <Text style={styles.countPillText}>{a.media.length}</Text>
            </View>
          ) : null}
          {a.venue ? (
            <View style={styles.venueChip}>
              <Feather name="map-pin" size={10} color="#fff" />
              <Text style={styles.venueChipText} numberOfLines={1}>{a.venue}</Text>
            </View>
          ) : null}
          {!isMine ? (
            <View style={styles.distBadge}>
              <Text style={styles.distBadgeText}>{shortDistance(a.distanceKm)}</Text>
            </View>
          ) : null}
        </TouchableOpacity>

        {/* Info row */}
        <View style={styles.infoRow}>
          <TouchableOpacity onPress={() => openProfile(a.actor)} activeOpacity={0.8}>
            <View style={[styles.avatar, a.actor.business && { borderRadius: 12 }]}>
              <Text style={styles.avatarText}>{a.actor.name.charAt(0)}</Text>
            </View>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={2}>{capitalize(a.text)}</Text>
            <View style={styles.metaLine}>
              <Text style={styles.metaText} numberOfLines={1}>{isMine ? "You" : a.actor.name}</Text>
              {a.actor.verified ? <Feather name="check-circle" size={11} color={PURPLE} /> : null}
              <Text style={styles.metaDot}>·</Text>
              <Text style={styles.metaText}>{timeAgo(a.timestamp)}</Text>
            </View>
          </View>
          {!isMine ? (
            <TouchableOpacity style={styles.menuBtn} onPress={() => setActionsOn(a)} activeOpacity={0.6} hitSlop={8}>
              <Feather name="more-vertical" size={18} color="rgba(0,0,0,0.6)" />
            </TouchableOpacity>
          ) : null}
        </View>

        {isMine ? (
          /* Own upload — show how it's shared, not social actions */
          <View style={styles.mineFooter}>
            <Feather
              name={nearbyVisibility === "connections" ? "users" : "globe"}
              size={13}
              color={PURPLE}
            />
            <Text style={styles.mineFooterText}>Your upload · {visibilityLabel(nearbyVisibility)}</Text>
          </View>
        ) : (
          /* Social row (DuoDate touch) */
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
        )}
      </View>
    );
  }

  const onMedia = view === "feed" && list.length > 0;

  return (
    <View style={styles.container}>
      {view === "map" ? (
        <NearbyMap
          list={list}
          selectedId={selectedId}
          onSelect={setSelectedId}
          topInset={insets.top + 6 + headerH}
          bottomInset={insets.bottom}
          onProfile={openProfile}
          onLike={toggleNearbyLike}
          onSave={toggleNearbySave}
          onComment={(act) => {
            setCommentText("");
            setCommentOn(act);
          }}
        />
      ) : list.length === 0 ? (
        <View style={[styles.empty, StyleSheet.absoluteFill, { justifyContent: "center" }]}>
          <Feather name="map-pin" size={26} color={PURPLE} />
          <Text style={styles.emptyText}>
            {savedOnly
              ? "You haven't saved any activity yet."
              : "No nearby activity to show right now."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(a) => a.id}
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
          renderItem={({ item: a }) => (
            <NearbyFeedCard
              a={a}
              height={listH}
              isActive={screenFocused && activeId === a.id}
              topInset={insets.top + 6 + headerH}
              bottomInset={insets.bottom}
              nearbyVisibility={nearbyVisibility}
              onLike={() => toggleNearbyLike(a.id)}
              onSave={() => toggleNearbySave(a.id)}
              onComment={() => {
                setCommentText("");
                setCommentOn(a);
              }}
              onProfile={() => openProfile(a.actor)}
              onMenu={() => setActionsOn(a)}
            />
          )}
        />
      )}

      {/* Floating header: title + view toggle + category chips */}
      <View
        style={[styles.floatHeader, { top: insets.top + 6 }]}
        pointerEvents="box-none"
        onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)}
      >
        <Text style={[styles.floatTitle, onMedia && styles.floatTitleOnMedia]}>Nearby</Text>

        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.viewTab, view === "map" && styles.viewTabOn]}
            onPress={() => setView("map")}
            activeOpacity={0.85}
          >
            <Feather name="map" size={14} color={view === "map" ? "#fff" : PURPLE} />
            <Text style={[styles.viewTabText, view === "map" && styles.viewTabTextOn]}>Map</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewTab, view === "feed" && styles.viewTabOn]}
            onPress={() => setView("feed")}
            activeOpacity={0.85}
          >
            <Feather name="film" size={14} color={view === "feed" ? "#fff" : PURPLE} />
            <Text style={[styles.viewTabText, view === "feed" && styles.viewTabTextOn]}>Feed</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          style={styles.chipScroll}
        >
          <TouchableOpacity style={styles.privacyChip} onPress={() => setShowPrivacy(true)} activeOpacity={0.8}>
            <Feather name="shield" size={13} color={PURPLE} />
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
            <Text style={styles.privacySub}>Choose who can see your nearby activity and uploads. Locations are always approximate.</Text>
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

/** Full-screen reels card — one nearby activity per page (media bg + overlaid info + rail). */
function NearbyFeedCard({
  a,
  height,
  isActive,
  topInset,
  bottomInset,
  nearbyVisibility,
  onLike,
  onComment,
  onSave,
  onProfile,
  onMenu,
}: {
  a: NearbyActivity;
  height: number;
  isActive: boolean;
  topInset: number;
  bottomInset: number;
  nearbyVisibility: NearbyVisibility;
  onLike: () => void;
  onComment: () => void;
  onSave: () => void;
  onProfile: () => void;
  onMenu: () => void;
}) {
  const meta = nearbyKindMeta(a.kind);
  const media = a.media ?? [];
  const isMine = a.actor.id === "me";
  const [mi, setMi] = useState(0);
  // Sound is rail-controlled and always resets to muted when scrolled away.
  const [soundOn, setSoundOn] = useState(false);
  useEffect(() => {
    if (!isActive) {
      setMi(0);
      setSoundOn(false);
    }
  }, [isActive]);
  const idx = media.length ? Math.min(mi, media.length - 1) : 0;
  const current = media[idx];
  const hasVideo = current?.kind === "video";

  return (
    <View style={[nf.card, { height }]}>
      {current ? (
        current.kind === "video" ? (
          <FeedVideo source={videoSource(current)} active={isActive} mutedOverride={!soundOn} />
        ) : (
          <Image source={imageSource(current)} style={StyleSheet.absoluteFill} contentFit="cover" transition={160} />
        )
      ) : (
        <View style={[StyleSheet.absoluteFill, nf.fallback, { backgroundColor: meta.color }]}>
          <Feather name={meta.icon} size={72} color="rgba(255,255,255,0.9)" />
        </View>
      )}

      <LinearGradient colors={["rgba(0,0,0,0.5)", "transparent"]} style={nf.topScrim} pointerEvents="none" />
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.4)", "rgba(0,0,0,0.88)"]}
        style={nf.bottomScrim}
        locations={[0, 0.5, 1]}
        pointerEvents="none"
      />

      {media.length > 1 && (
        <View style={[nf.tapZones, { top: topInset + 40, bottom: 280 }]} pointerEvents="box-none">
          <Pressable style={{ flex: 1 }} onPress={() => setMi((i) => Math.max(0, i - 1))} />
          <Pressable style={{ flex: 1 }} onPress={() => setMi((i) => Math.min(media.length - 1, i + 1))} />
        </View>
      )}

      {media.length > 1 && (
        <View style={[nf.progressRow, { top: topInset + 8 }]} pointerEvents="none">
          {media.map((m, i) => (
            <View key={`${m.uri}-${i}`} style={nf.progressTrack}>
              <View style={[nf.progressFill, { width: i <= idx ? "100%" : "0%" }]} />
            </View>
          ))}
        </View>
      )}

      {!isMine && (
        <TouchableOpacity
          style={[nf.menuBtn, { top: topInset + (media.length > 1 ? 24 : 14) }]}
          onPress={onMenu}
          hitSlop={8}
          activeOpacity={0.8}
        >
          <Feather name="more-horizontal" size={20} color="#fff" />
        </TouchableOpacity>
      )}

      {(!isMine || hasVideo) && (
        <View style={[nf.rail, { bottom: bottomInset + 150 }]}>
          {!isMine && (
            <>
              <FeedRailButton
                icon="heart"
                label={`${a.likes}`}
                onPress={onLike}
                bg={a.likedByMe ? "rgba(255,77,109,0.9)" : "rgba(0,0,0,0.4)"}
                color="#FFFFFF"
              />
              <FeedRailButton
                icon="message-circle"
                label={`${a.comments.length}`}
                onPress={onComment}
                bg="rgba(0,0,0,0.4)"
                color="#FFFFFF"
              />
              <FeedRailButton
                icon="bookmark"
                label="Save"
                onPress={onSave}
                bg={a.savedByMe ? "rgba(255,211,107,0.9)" : "rgba(0,0,0,0.4)"}
                color="#FFFFFF"
              />
            </>
          )}
          {hasVideo && (
            <FeedRailButton
              icon={soundOn ? "volume-2" : "volume-x"}
              label="Sound"
              onPress={() => setSoundOn((v) => !v)}
              bg={soundOn ? "rgba(76,41,179,0.9)" : "rgba(0,0,0,0.4)"}
              color="#FFFFFF"
            />
          )}
        </View>
      )}

      <View style={[nf.info, { bottom: bottomInset + 24 }]} pointerEvents="box-none">
        <TouchableOpacity style={nf.actorRow} activeOpacity={0.85} onPress={onProfile}>
          <View style={[nf.avatar, a.actor.business && { borderRadius: 12 }]}>
            <Text style={nf.avatarText}>{a.actor.name.charAt(0)}</Text>
          </View>
          <Text style={nf.actorName} numberOfLines={1}>{isMine ? "You" : a.actor.name}</Text>
          {a.actor.verified ? <Feather name="check-circle" size={14} color="#fff" /> : null}
          <Text style={nf.dot}>·</Text>
          <Text style={nf.time}>{timeAgo(a.timestamp)}</Text>
        </TouchableOpacity>

        <Text style={nf.title} numberOfLines={3}>{capitalize(a.text)}</Text>

        <View style={nf.metaRow}>
          <View style={[nf.kindPill, { backgroundColor: meta.color }]}>
            <Feather name={meta.icon} size={11} color="#fff" />
            <Text style={nf.kindPillText}>{meta.label}</Text>
          </View>
          {a.venue ? (
            <View style={nf.metaChip}>
              <Feather name="map-pin" size={11} color="#fff" />
              <Text style={nf.metaChipText} numberOfLines={1}>{a.venue}</Text>
            </View>
          ) : null}
          {!isMine ? (
            <View style={nf.metaChip}>
              <Feather name="navigation" size={11} color="#fff" />
              <Text style={nf.metaChipText}>{shortDistance(a.distanceKm)}</Text>
            </View>
          ) : null}
        </View>

        {isMine ? (
          <View style={nf.mineRow}>
            <Feather name={nearbyVisibility === "connections" ? "users" : "globe"} size={12} color="#fff" />
            <Text style={nf.mineText}>Your upload · {visibilityLabel(nearbyVisibility)}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** Round action-rail button — mirrors the Discover page's rail styling. */
function FeedRailButton({
  icon,
  label,
  onPress,
  bg,
  color,
  big,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  bg: string;
  color: string;
  big?: boolean;
}) {
  return (
    <View style={nf.railItem}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        style={[nf.railBtn, big && nf.railBtnBig, { backgroundColor: bg }]}
      >
        <Feather name={icon} size={big ? 22 : 18} color={color} />
      </TouchableOpacity>
      <Text style={nf.railLabel}>{label}</Text>
    </View>
  );
}

const nf = StyleSheet.create({
  card: { width: "100%", backgroundColor: "#0A0020", overflow: "hidden" },
  fallback: { alignItems: "center", justifyContent: "center" },
  topScrim: { position: "absolute", top: 0, left: 0, right: 0, height: 140 },
  bottomScrim: { position: "absolute", left: 0, right: 0, bottom: 0, height: 360 },
  tapZones: { position: "absolute", left: 0, right: 0, flexDirection: "row", zIndex: 6 },
  progressRow: { position: "absolute", left: 12, right: 12, flexDirection: "row", gap: 4, zIndex: 12 },
  progressTrack: { flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.3)", overflow: "hidden" },
  progressFill: { height: 3, borderRadius: 2, backgroundColor: "#fff" },
  menuBtn: {
    position: "absolute",
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    borderWidth: 1,
    borderColor: BORDER,
    zIndex: 14,
  },
  rail: { position: "absolute", right: 12, alignItems: "center", gap: 14, zIndex: 14 },
  railItem: { alignItems: "center", gap: 5 },
  railBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#000000",
  },
  railBtnBig: { width: 50, height: 50, borderRadius: 25 },
  railLabel: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  info: { position: "absolute", left: 18, right: 84, zIndex: 10 },
  actorRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: PURPLE,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
  },
  avatarText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
  actorName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff", flexShrink: 1 },
  dot: { color: "rgba(255,255,255,0.7)", fontSize: 13 },
  time: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.75)" },
  title: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: -0.3,
    marginTop: 10,
    lineHeight: 26,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  metaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 12 },
  kindPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: BORDER,
  },
  kindPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 11,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: BORDER,
    maxWidth: 200,
  },
  metaChipText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#fff", flexShrink: 1 },
  mineRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 },
  mineText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.9)" },
});

/** Feed thumbnail video — autoplays muted & looping, with a speaker toggle. */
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

/** Fullscreen lightbox video — plays with sound & controls when it's the active page. */
function LightboxVideo({ source, active }: { source: number | string; active: boolean }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
  });
  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);
  return <VideoView player={player} style={styles.lightboxImg} contentFit="contain" nativeControls />;
}

// Deterministic building footprints (fractions of the map) — pure texture.
const BUILDINGS: { x: number; y: number; w: number; h: number }[] = [
  { x: 0.4, y: 0.07, w: 0.12, h: 0.07 },
  { x: 0.55, y: 0.11, w: 0.1, h: 0.06 },
  { x: 0.08, y: 0.5, w: 0.13, h: 0.08 },
  { x: 0.24, y: 0.57, w: 0.1, h: 0.07 },
  { x: 0.7, y: 0.28, w: 0.14, h: 0.09 },
  { x: 0.84, y: 0.17, w: 0.1, h: 0.07 },
  { x: 0.44, y: 0.79, w: 0.12, h: 0.08 },
  { x: 0.12, y: 0.79, w: 0.1, h: 0.06 },
];

// Tree dots dotted inside the two parks (fractions of the map).
const PARK_TREES: { x: number; y: number; r: number }[] = [
  { x: 0.11, y: 0.15, r: 5 },
  { x: 0.17, y: 0.2, r: 4 },
  { x: 0.24, y: 0.16, r: 5 },
  { x: 0.28, y: 0.24, r: 4 },
  { x: 0.14, y: 0.26, r: 4 },
  { x: 0.68, y: 0.68, r: 5 },
  { x: 0.76, y: 0.72, r: 4 },
  { x: 0.84, y: 0.68, r: 5 },
  { x: 0.72, y: 0.78, r: 4 },
  { x: 0.88, y: 0.78, r: 4 },
];

// South London neighbourhood labels sprinkled across the map.
const NEIGHBOURHOODS: { name: string; x: number; y: number }[] = [
  { name: "Brixton", x: 0.22, y: 0.4 },
  { name: "Peckham", x: 0.74, y: 0.34 },
  { name: "Clapham", x: 0.28, y: 0.72 },
  { name: "Dulwich", x: 0.78, y: 0.5 },
];

/** Stylized map view — plots nearby activity as pins on an illustrated street map. */
function NearbyMap({
  list,
  selectedId,
  onSelect,
  topInset,
  bottomInset,
  onProfile,
  onLike,
  onSave,
  onComment,
}: {
  list: NearbyActivity[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  topInset: number;
  bottomInset: number;
  onProfile: (actor: NearbyActivity["actor"]) => void;
  onLike: (id: string) => void;
  onSave: (id: string) => void;
  onComment: (act: NearbyActivity) => void;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });

  // Gentle radar pulse under the "You" marker.
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.3] });
  const pulseOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });

  const { w, h } = size;
  const cx = w / 2;
  const cy = h * 0.46;
  const innerR = 54;
  const outerR = Math.max(innerR + 40, Math.min(w, h) * 0.42);
  const maxKm = Math.max(1, ...list.map((a) => a.distanceKm || 0));
  const bands = [0.34, 0.67, 1];

  const pins = useMemo(() => {
    if (!w || !h) return [] as { a: NearbyActivity; x: number; y: number }[];
    return list.map((a) => {
      const hsh = hashStr(a.id);
      const ang = ((hsh % 3600) / 3600) * Math.PI * 2;
      const norm = Math.sqrt(Math.min(1, (a.distanceKm || 0) / maxKm));
      const jitter = ((((hsh >>> 12) % 100) / 100) - 0.5) * 16;
      const isMine = a.actor.id === "me";
      const r = isMine ? 34 : Math.max(innerR, innerR + norm * (outerR - innerR) + jitter);
      const pad = 34;
      const x = Math.max(pad, Math.min(w - pad, cx + Math.cos(ang) * r));
      const y = Math.max(topInset + 10, Math.min(h - pad, cy + Math.sin(ang) * r));
      return { a, x, y };
    });
  }, [list, w, h, cx, cy, innerR, outerR, maxKm, topInset]);

  const selected = list.find((a) => a.id === selectedId) ?? null;

  return (
    <View
      style={mp.root}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {w > 0 ? (
        <>
          {/* Illustrated map background */}
          <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
            <Defs>
              <SvgLinearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#EEF4EA" />
                <Stop offset="0.55" stopColor="#E6EEE2" />
                <Stop offset="1" stopColor="#DEE8D9" />
              </SvgLinearGradient>
              <SvgLinearGradient id="park" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#DCEEC9" />
                <Stop offset="1" stopColor="#C5E1A8" />
              </SvgLinearGradient>
              <SvgLinearGradient id="water" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#CDE6F5" />
                <Stop offset="1" stopColor="#A9D2EC" />
              </SvgLinearGradient>
              <RadialGradient id="vignette" cx="50%" cy="46%" r="75%">
                <Stop offset="0" stopColor="#000000" stopOpacity="0" />
                <Stop offset="0.72" stopColor="#000000" stopOpacity="0" />
                <Stop offset="1" stopColor="#1B3A1A" stopOpacity="0.14" />
              </RadialGradient>
              <RadialGradient id="glow" cx="50%" cy="46%" r="60%">
                <Stop offset="0" stopColor="#6C4BE0" stopOpacity="0.1" />
                <Stop offset="1" stopColor="#6C4BE0" stopOpacity="0" />
              </RadialGradient>
            </Defs>

            <Rect x={0} y={0} width={w} height={h} fill="url(#ground)" />

            {/* Soft focus glow around the user */}
            <Rect x={0} y={0} width={w} height={h} fill="url(#glow)" />

            {/* Parks (soft shadow + gradient fill + rim light) */}
            <Rect x={w * 0.06} y={h * 0.1 + 3} width={w * 0.26} height={h * 0.2} rx={18} fill="#000000" opacity={0.05} />
            <Rect x={w * 0.06} y={h * 0.1} width={w * 0.26} height={h * 0.2} rx={18} fill="url(#park)" />
            <Rect x={w * 0.62} y={h * 0.62 + 3} width={w * 0.32} height={h * 0.24} rx={20} fill="#000000" opacity={0.05} />
            <Rect x={w * 0.62} y={h * 0.62} width={w * 0.32} height={h * 0.24} rx={20} fill="url(#park)" />

            {/* Park trees (with subtle shadow) */}
            {PARK_TREES.map((t, i) => (
              <React.Fragment key={`tree-${i}`}>
                <Circle cx={w * t.x + 0.8} cy={h * t.y + 1.4} r={t.r} fill="#000000" opacity={0.06} />
                <Circle cx={w * t.x} cy={h * t.y} r={t.r} fill="#94C46A" />
                <Circle cx={w * t.x - t.r * 0.3} cy={h * t.y - t.r * 0.3} r={t.r * 0.42} fill="#B4DB8E" />
              </React.Fragment>
            ))}

            {/* Pond */}
            <Circle cx={w * 0.19} cy={h * 0.19} r={Math.min(w, h) * 0.05} fill="url(#water)" />
            <Circle cx={w * 0.19 - 4} cy={h * 0.19 - 5} r={Math.min(w, h) * 0.02} fill="#FFFFFF" opacity={0.35} />

            {/* Building blocks (texture) with drop shadow */}
            {BUILDINGS.map((b, i) => (
              <React.Fragment key={`bld-${i}`}>
                <Rect x={w * b.x + 1.5} y={h * b.y + 2.5} width={w * b.w} height={h * b.h} rx={5} fill="#000000" opacity={0.06} />
                <Rect
                  x={w * b.x}
                  y={h * b.y}
                  width={w * b.w}
                  height={h * b.h}
                  rx={5}
                  fill={i % 2 ? "#EBE6D8" : "#E1E8DB"}
                />
                <Rect x={w * b.x} y={h * b.y} width={w * b.w} height={h * b.h * 0.28} rx={5} fill="#FFFFFF" opacity={0.35} />
              </React.Fragment>
            ))}

            {/* River (casing + gradient body + centre highlight) */}
            <Path
              d={`M ${-10} ${h * 0.24} Q ${w * 0.4} ${h * 0.34} ${w * 0.55} ${h * 0.6} T ${w + 10} ${h * 0.92}`}
              stroke="#9CC6E2"
              strokeWidth={20}
              fill="none"
              strokeLinecap="round"
            />
            <Path
              d={`M ${-10} ${h * 0.24} Q ${w * 0.4} ${h * 0.34} ${w * 0.55} ${h * 0.6} T ${w + 10} ${h * 0.92}`}
              stroke="url(#water)"
              strokeWidth={16}
              fill="none"
              strokeLinecap="round"
            />
            <Path
              d={`M ${-10} ${h * 0.24} Q ${w * 0.4} ${h * 0.34} ${w * 0.55} ${h * 0.6} T ${w + 10} ${h * 0.92}`}
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeOpacity={0.4}
              fill="none"
              strokeLinecap="round"
            />

            {/* Street casing (depth) */}
            {[0.2, 0.42, 0.64, 0.86].map((f) => (
              <Line key={`hlc-${f}`} x1={0} y1={h * f} x2={w} y2={h * f} stroke="#D3DCCF" strokeWidth={11} strokeLinecap="round" />
            ))}
            {[0.16, 0.38, 0.6, 0.82].map((f) => (
              <Line key={`vlc-${f}`} x1={w * f} y1={0} x2={w * f} y2={h} stroke="#D3DCCF" strokeWidth={11} strokeLinecap="round" />
            ))}

            {/* Streets */}
            {[0.2, 0.42, 0.64, 0.86].map((f) => (
              <Line key={`hl-${f}`} x1={0} y1={h * f} x2={w} y2={h * f} stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" />
            ))}
            {[0.16, 0.38, 0.6, 0.82].map((f) => (
              <Line key={`vl-${f}`} x1={w * f} y1={0} x2={w * f} y2={h} stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" />
            ))}
            <Line x1={0} y1={h * 0.02} x2={w} y2={h * 0.72} stroke="#F4F1E8" strokeWidth={9} strokeLinecap="round" />

            {/* Bridge over the river */}
            <Line x1={w * 0.38} y1={h * 0.34} x2={w * 0.38} y2={h * 0.46} stroke="#CBBE9B" strokeWidth={13} strokeLinecap="round" />
            <Line x1={w * 0.38} y1={h * 0.34} x2={w * 0.38} y2={h * 0.46} stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" />

            {/* Main-road centre lines */}
            <Line x1={0} y1={h * 0.42} x2={w} y2={h * 0.42} stroke="#F2C94C" strokeWidth={1.5} strokeDasharray="8 11" />
            <Line x1={w * 0.38} y1={0} x2={w * 0.38} y2={h} stroke="#F2C94C" strokeWidth={1.5} strokeDasharray="8 11" />

            {/* Neighbourhood labels */}
            {NEIGHBOURHOODS.map((n) => (
              <SvgText
                key={n.name}
                x={w * n.x}
                y={h * n.y}
                fill="rgba(0,0,0,0.28)"
                fontSize={11}
                fontWeight="600"
                textAnchor="middle"
              >
                {n.name}
              </SvgText>
            ))}
            {bands.map((f) => (
              <Circle
                key={`ring-${f}`}
                cx={cx}
                cy={cy}
                r={innerR + f * (outerR - innerR)}
                stroke="rgba(76,41,179,0.3)"
                strokeWidth={1.25}
                strokeDasharray="2 8"
                fill="none"
              />
            ))}

            {/* Soft vignette to focus the eye toward the centre */}
            <Rect x={0} y={0} width={w} height={h} fill="url(#vignette)" />
          </Svg>

          {/* Ring distance labels */}
          {bands.map((f) => (
            <View
              key={`rl-${f}`}
              style={[mp.ringLabel, { left: cx - 22, top: cy - (innerR + f * (outerR - innerR)) - 9 }]}
              pointerEvents="none"
            >
              <Text style={mp.ringLabelText}>{Math.max(1, Math.round(maxKm * f * f))} km</Text>
            </View>
          ))}

          {/* You marker */}
          <Animated.View
            style={[
              mp.youPulse,
              { left: cx - 28, top: cy - 28, opacity: pulseOpacity, transform: [{ scale: pulseScale }] },
            ]}
            pointerEvents="none"
          />
          <View style={[mp.you, { left: cx - 10, top: cy - 10 }]} pointerEvents="none" />
          <View style={[mp.youLabelWrap, { left: cx - 40, top: cy + 12 }]} pointerEvents="none">
            <Text style={mp.youLabel}>You</Text>
          </View>

          {/* Tap on empty map dismisses selection */}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => onSelect(null)} />

          {/* Pins */}
          {pins.map(({ a, x, y }) => {
            const meta = nearbyKindMeta(a.kind);
            const isMine = a.actor.id === "me";
            const sel = a.id === selectedId;
            const color = isMine ? PURPLE : meta.color;
            return (
              <TouchableOpacity
                key={a.id}
                activeOpacity={0.9}
                onPress={() => onSelect(sel ? null : a.id)}
                style={[mp.pinWrap, { left: x - 20, top: y - 48, zIndex: sel ? 40 : 12 }]}
              >
                <View style={[mp.pin, { backgroundColor: color }, sel && mp.pinSel]}>
                  <Feather name={isMine ? "user" : meta.icon} size={17} color="#fff" />
                  {!isMine ? (
                    <View style={mp.pinBadge}>
                      <Text style={mp.pinBadgeText}>{a.actor.name.charAt(0)}</Text>
                    </View>
                  ) : null}
                </View>
                <View style={[mp.pinTip, { borderTopColor: color }]} />
              </TouchableOpacity>
            );
          })}

          {list.length === 0 ? (
            <View style={mp.emptyWrap} pointerEvents="none">
              <View style={mp.emptyCard}>
                <Feather name="map-pin" size={22} color={PURPLE} />
                <Text style={mp.emptyText}>No nearby activity to show on the map right now.</Text>
              </View>
            </View>
          ) : null}

          {/* Legend / note */}
          <View style={mp.note} pointerEvents="none">
            <Feather name="info" size={11} color="rgba(0,0,0,0.5)" />
            <Text style={mp.noteText}>Approximate locations</Text>
          </View>

          {/* Live nearby count */}
          <View style={mp.countPill} pointerEvents="none">
            <View style={mp.countDot} />
            <Text style={mp.countText}>{list.filter((a) => a.actor.id !== "me").length} nearby now</Text>
          </View>

          {/* Compass */}
          <View style={mp.compass} pointerEvents="none">
            <Feather name="navigation" size={15} color={PURPLE} />
            <Text style={mp.compassN}>N</Text>
          </View>

          {/* Selected preview card */}
          {selected ? (
            <View style={[mp.preview, { bottom: bottomInset + 16 }]}>
              <TouchableOpacity style={mp.previewClose} onPress={() => onSelect(null)} hitSlop={8} activeOpacity={0.7}>
                <Feather name="x" size={16} color="rgba(0,0,0,0.55)" />
              </TouchableOpacity>
              <View style={mp.previewTop}>
                <PreviewThumb act={selected} />
                <View style={{ flex: 1 }}>
                  <View
                    style={[
                      mp.kindPill,
                      { backgroundColor: selected.actor.id === "me" ? PURPLE : nearbyKindMeta(selected.kind).color },
                    ]}
                  >
                    <Feather
                      name={selected.actor.id === "me" ? "user" : nearbyKindMeta(selected.kind).icon}
                      size={10}
                      color="#fff"
                    />
                    <Text style={mp.kindPillText}>
                      {selected.actor.id === "me" ? "You" : nearbyKindMeta(selected.kind).label}
                    </Text>
                  </View>
                  <Text style={mp.previewTitle} numberOfLines={2}>{capitalize(selected.text)}</Text>
                  <View style={mp.previewMeta}>
                    <Text style={mp.previewMetaText} numberOfLines={1}>
                      {selected.actor.id === "me" ? "You" : selected.actor.name}
                    </Text>
                    {selected.actor.verified ? <Feather name="check-circle" size={10} color={PURPLE} /> : null}
                    <Text style={mp.previewDot}>·</Text>
                    <Text style={mp.previewMetaText}>{timeAgo(selected.timestamp)}</Text>
                    {selected.actor.id !== "me" ? (
                      <>
                        <Text style={mp.previewDot}>·</Text>
                        <Feather name="navigation" size={10} color="rgba(0,0,0,0.55)" />
                        <Text style={mp.previewMetaText}>{shortDistance(selected.distanceKm)}</Text>
                      </>
                    ) : null}
                  </View>
                </View>
              </View>

              {selected.actor.id !== "me" ? (
                <View style={mp.previewActions}>
                  <TouchableOpacity style={mp.previewBtn} onPress={() => onLike(selected.id)} activeOpacity={0.7}>
                    <Feather name="heart" size={15} color={selected.likedByMe ? "#B32922" : "rgba(0,0,0,0.6)"} />
                    <Text style={[mp.previewBtnText, selected.likedByMe && { color: "#B32922" }]}>{selected.likes}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={mp.previewBtn} onPress={() => onComment(selected)} activeOpacity={0.7}>
                    <Feather name="message-circle" size={15} color="rgba(0,0,0,0.6)" />
                    <Text style={mp.previewBtnText}>{selected.comments.length}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={mp.previewBtn} onPress={() => onSave(selected.id)} activeOpacity={0.7}>
                    <Feather name="bookmark" size={15} color={selected.savedByMe ? PURPLE : "rgba(0,0,0,0.6)"} />
                    <Text style={[mp.previewBtnText, selected.savedByMe && { color: PURPLE }]}>Save</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={mp.previewProfile} onPress={() => onProfile(selected.actor)} activeOpacity={0.85}>
                    <Text style={mp.previewProfileText}>View</Text>
                    <Feather name="chevron-right" size={14} color="#fff" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={mp.previewProfileWide} onPress={() => onProfile(selected.actor)} activeOpacity={0.85}>
                  <Feather name="user" size={13} color="#fff" />
                  <Text style={mp.previewProfileText}>View your profile</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

/** Small media thumbnail used in the map preview card. */
function PreviewThumb({ act }: { act: NearbyActivity }) {
  const media = act.media && act.media.length > 0 ? act.media[0] : undefined;
  const meta = nearbyKindMeta(act.kind);
  if (media && media.kind !== "video") {
    return <Image source={imageSource(media)} style={mp.thumb} contentFit="cover" />;
  }
  return (
    <View style={[mp.thumb, mp.thumbFallback, { backgroundColor: meta.color }]}>
      <Feather name={media?.kind === "video" ? "play" : meta.icon} size={20} color="#fff" />
    </View>
  );
}

const mp = StyleSheet.create({
  root: { flex: 1, overflow: "hidden", backgroundColor: "#E9F0E8" },
  ringLabel: { position: "absolute", width: 44, alignItems: "center" },
  ringLabelText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(76,41,179,0.8)",
    backgroundColor: "rgba(255,255,255,0.78)",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    overflow: "hidden",
  },
  youPulse: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(76,41,179,0.14)",
    borderWidth: 1,
    borderColor: "rgba(76,41,179,0.3)",
  },
  you: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: PURPLE,
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  youLabelWrap: { position: "absolute", width: 80, alignItems: "center" },
  youLabel: {
    fontSize: 10.5,
    fontFamily: "Inter_700Bold",
    color: PURPLE,
    backgroundColor: "rgba(255,255,255,0.85)",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    overflow: "hidden",
  },
  pinWrap: { position: "absolute", width: 40, alignItems: "center" },
  pin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.32,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 7,
  },
  pinSel: { transform: [{ scale: 1.22 }], borderColor: "#FFD36B", borderWidth: 3 },
  pinBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  pinBadgeText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#000" },
  pinTip: {
    width: 0,
    height: 0,
    marginTop: -2,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 9,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  note: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.9)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: "#1B3A1A",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  noteText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.55)" },
  countPill: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.95)",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#1B3A1A",
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  countDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#248B3E" },
  countText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: "#000" },
  compass: {
    position: "absolute",
    bottom: 14,
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1B3A1A",
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  compassN: {
    position: "absolute",
    top: 3,
    fontSize: 8,
    fontFamily: "Inter_700Bold",
    color: PURPLE,
  },
  emptyWrap: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", padding: 30 },
  emptyCard: {
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    maxWidth: 300,
  },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", textAlign: "center" },
  preview: {
    position: "absolute",
    left: 14,
    right: 14,
    backgroundColor: "#fff",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 20,
    zIndex: 60,
  },
  previewClose: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  previewTop: { flexDirection: "row", gap: 12, paddingRight: 24 },
  thumb: { width: 58, height: 58, borderRadius: 12, backgroundColor: "#eee" },
  thumbFallback: { alignItems: "center", justifyContent: "center" },
  kindPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9,
  },
  kindPillText: { fontSize: 10.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
  previewTitle: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#000", marginTop: 5, lineHeight: 19 },
  previewMeta: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 5 },
  previewMetaText: { fontSize: 11.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.6)", flexShrink: 1 },
  previewDot: { fontSize: 11, color: "rgba(0,0,0,0.4)" },
  previewActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.08)",
  },
  previewBtn: { flexDirection: "row", alignItems: "center", gap: 5 },
  previewBtnText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: "rgba(0,0,0,0.6)" },
  previewProfile: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: PURPLE,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 7,
    borderRadius: 20,
  },
  previewProfileWide: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
    backgroundColor: PURPLE,
    paddingVertical: 10,
    borderRadius: 12,
  },
  previewProfileText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: "#fff" },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0A0020" },

  floatHeader: { position: "absolute", left: 0, right: 0, zIndex: 20 },
  floatTitle: {
    marginHorizontal: 16,
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#15101F",
    letterSpacing: -0.4,
  },
  floatTitleOnMedia: {
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  chipScroll: { flexGrow: 0 },

  viewToggle: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  viewTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  viewTabOn: { backgroundColor: PURPLE, borderColor: PURPLE },
  viewTabText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: PURPLE },
  viewTabTextOn: { color: "#fff" },

  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  searchInput: { flex: 1, fontSize: 14.5, fontFamily: "Inter_400Regular", color: "#000", padding: 0 },

  grid: { marginTop: 4 },
  gridRow: { flexDirection: "row", gap: GAP, marginBottom: GAP },
  tile: { position: "relative", overflow: "hidden", backgroundColor: "#eee" },
  tileImg: { width: "100%", height: "100%" },
  tilePlaceholder: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  tileKind: {
    position: "absolute",
    top: 6,
    left: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  tileBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  tileDist: {
    position: "absolute",
    left: 6,
    bottom: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: "rgba(0,0,0,0.72)",
  },
  tileDistText: { fontSize: 10.5, fontFamily: "Inter_600SemiBold", color: "#fff" },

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

  chipRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  privacyChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#F7F4FF",
    alignItems: "center",
    justifyContent: "center",
  },
  chip: {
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
  chipOn: { backgroundColor: PURPLE, borderColor: PURPLE },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000" },
  chipTextOn: { color: "#fff" },

  empty: { alignItems: "center", gap: 8, paddingVertical: 40, paddingHorizontal: 30 },
  emptyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", textAlign: "center" },

  card: {
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  thumb: { width: "100%", backgroundColor: "#eee" },
  thumbPlaceholder: { width: "100%", alignItems: "center", justifyContent: "center" },
  kindPill: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
  },
  kindPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  expandBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  countPill: {
    position: "absolute",
    top: 10,
    right: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 28,
    paddingHorizontal: 9,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  countPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  venueChip: {
    position: "absolute",
    left: 10,
    bottom: 10,
    maxWidth: "62%",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "rgba(0,0,0,0.72)",
  },
  venueChipText: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#fff" },
  distBadge: {
    position: "absolute",
    right: 10,
    bottom: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "rgba(0,0,0,0.82)",
  },
  distBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },

  infoRow: { flexDirection: "row", gap: 12, paddingHorizontal: 14, paddingTop: 12 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: PURPLE,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  title: { fontSize: 14.5, fontFamily: "Inter_600SemiBold", color: "#000", lineHeight: 19 },
  metaLine: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3, flexWrap: "wrap" },
  metaText: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)" },
  metaDot: { fontSize: 12.5, color: "rgba(0,0,0,0.4)" },
  menuBtn: { width: 28, alignItems: "center", justifyContent: "flex-start", paddingTop: 2 },

  socialRow: {
    flexDirection: "row",
    gap: 20,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
  },
  socialBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  socialText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "rgba(0,0,0,0.55)" },

  mineFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
  },
  mineFooterText: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: PURPLE },

  // Lightbox
  lightboxRoot: { flex: 1, backgroundColor: "rgba(0,0,0,0.96)", justifyContent: "center" },
  lightboxItem: { flex: 1, alignItems: "center", justifyContent: "center" },
  lightboxImg: { width: "100%", height: "100%" },
  lightboxClose: {
    position: "absolute",
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  lightboxCaption: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  lightboxCaptionText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#fff", maxWidth: 240 },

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
  actionItem: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 6 },
  actionLabel: { fontSize: 15, fontFamily: "Inter_500Medium", color: "#000" },

  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(0,0,0,0.15)",
    marginBottom: 12,
  },
  sheetTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#000", paddingHorizontal: 4, marginBottom: 6 },
  privacySub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", paddingHorizontal: 4, marginBottom: 14, lineHeight: 18 },
  visRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 4 },
  visChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fff",
  },
  visChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#000" },

  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderWidth: 1,
    borderColor: BORDER,
  },
  commentScroll: { maxHeight: 260, marginBottom: 8 },
  commentRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.05)" },
  commentAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#000", marginBottom: 2 },
  commentText: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.75)", lineHeight: 19 },
  noComments: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.45)", paddingVertical: 18, textAlign: "center" },
  input: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    fontFamily: "Inter_400Regular",
    color: "#000",
    backgroundColor: "#fff",
  },
  inputMultiline: { minHeight: 76, textAlignVertical: "top" },
  sheetActions: { flexDirection: "row", gap: 12, marginTop: 14 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    backgroundColor: "#fff",
  },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#000" },
  saveBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
    backgroundColor: PURPLE,
    borderWidth: 1,
    borderColor: PURPLE,
  },
  saveBtnDisabled: { opacity: 0.4 },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
