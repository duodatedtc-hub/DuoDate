import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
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
import PageHeader from "@/components/PageHeader";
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

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | NearbyKind>("all");
  const [savedOnly, setSavedOnly] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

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
  const [listH, setListH] = useState(0);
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
    const q = query.trim().toLowerCase();
    return [...myUploads, ...nearbyActivity]
      .filter((a) => filter === "all" || a.kind === filter)
      .filter((a) => !savedOnly || a.savedByMe)
      .filter(
        (a) =>
          !q ||
          a.text.toLowerCase().includes(q) ||
          (a.venue?.toLowerCase().includes(q) ?? false) ||
          a.actor.name.toLowerCase().includes(q),
      )
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [myUploads, nearbyActivity, filter, savedOnly, query]);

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
    const active = visibleIds.includes(a.id);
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

  return (
    <View style={styles.container}>
      <PageHeader title="Nearby" subtitle="What duos around you are up to" />

      {/* Search */}
      <View style={styles.searchBar}>
        <Feather name="search" size={16} color="rgba(0,0,0,0.4)" />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Search people, places or activity"
          placeholderTextColor="rgba(0,0,0,0.4)"
          returnKeyType="search"
        />
        {query.length > 0 ? (
          <TouchableOpacity onPress={() => setQuery("")} hitSlop={8}>
            <Feather name="x" size={16} color="rgba(0,0,0,0.4)" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Category chips */}
      <View style={styles.chipBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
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

      {list.length === 0 ? (
        <View style={[styles.empty, { flex: 1, justifyContent: "center" }]}>
          <Feather name="map-pin" size={26} color={PURPLE} />
          <Text style={styles.emptyText}>
            {query.trim()
              ? "No activity matches your search yet."
              : savedOnly
                ? "You haven't saved any activity yet."
                : "No nearby activity to show right now."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(a) => a.id}
          style={{ flex: 1 }}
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
              isActive={activeId === a.id}
              topInset={insets.top}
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
  useEffect(() => {
    if (!isActive) setMi(0);
  }, [isActive]);
  const idx = media.length ? Math.min(mi, media.length - 1) : 0;
  const current = media[idx];

  return (
    <View style={[nf.card, { height }]}>
      {current ? (
        current.kind === "video" ? (
          <FeedVideo source={videoSource(current)} active={isActive} />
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

      {!isMine && (
        <View style={[nf.rail, { bottom: bottomInset + 150 }]}>
          <FeedRailButton icon="heart" label={`${a.likes}`} active={a.likedByMe} activeColor="#FF4D6D" onPress={onLike} />
          <FeedRailButton icon="message-circle" label={`${a.comments.length}`} onPress={onComment} />
          <FeedRailButton icon="bookmark" label="Save" active={a.savedByMe} activeColor="#FFD36B" onPress={onSave} />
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
    <TouchableOpacity style={nf.railItem} activeOpacity={0.8} onPress={onPress}>
      <View style={nf.railBtn}>
        <Feather name={icon} size={24} color={active ? activeColor ?? "#fff" : "#fff"} />
      </View>
      <Text style={nf.railLabel}>{label}</Text>
    </TouchableOpacity>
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
  rail: { position: "absolute", right: 12, alignItems: "center", gap: 18, zIndex: 14 },
  railItem: { alignItems: "center", gap: 5 },
  railBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    borderWidth: 1,
    borderColor: BORDER,
  },
  railLabel: {
    fontSize: 11,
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

/** Feed thumbnail video — autoplays muted & looping while its card is on screen. */
function FeedVideo({ source, active }: { source: number | string; active: boolean }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);
  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },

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

  chipBar: { borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.06)" },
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
