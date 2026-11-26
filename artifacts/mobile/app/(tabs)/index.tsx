import { themed, activeColors } from "@/constants/theme";
import { feedAuthorInitials, feedAuthorName } from "@/utils/feedAuthor";
import { formatProfileNames } from "@/utils/profileNames";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useScreenFocused } from "@/hooks/useScreenFocused";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  FlatList,
  Image,
  type ImageSourcePropType,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MediaView from "@/components/MediaView";
import MediaEditor from "@/components/MediaEditor";
import OwnershipCheckRow from "@/components/OwnershipCheckRow";
import { addStrike, checkUploadAllowed, OWNERSHIP_CONFIRM_TEXT, scanForCopyright } from "@/utils/contentPolicy";
import MediaCarousel from "@/components/MediaCarousel";
import PostViewer from "@/components/PostViewer";
import VideoTrimSheet from "@/components/VideoTrimSheet";
import StoryRing from "@/components/StoryRing";
import StoryViewer from "@/components/StoryViewer";
import MyStoryViewer from "@/components/MyStoryViewer";
import PostComments from "@/components/PostComments";
import ShareSheet from "@/components/ShareSheet";
import VibePickerSheet from "@/components/VibePickerSheet";
import UpgradePrompt from "@/components/UpgradePrompt";
import Badge from "@/components/Badge";
import { useApp, STORY_TTL_MS, type UserPost, type PostMention } from "@/context/AppContext";
import { type Couple } from "@/data/mockData";
import { FEED_POSTS, type FeedPost } from "@/data/feedData";
import { communityCategoryMeta, type CommunityQuestion, type CommunityCategory } from "@/data/communityData";
import type { BizCommunityQuestion } from "@/data/businessData";
import SponsoredCard, { buildAdPool, type AdUnit } from "@/components/SponsoredCard";
import { MOCK_SPONSORED } from "@/data/promotionData";
import {
  RECOMMEND_CATEGORIES,
  recommendCategoryMeta,
  type RecommendCategory,
} from "@/data/recommendData";
import { coupleImage, mediaImage, mediaVideo } from "@/data/imageAssets";

/** Server-backed posts carry real URLs; mock posts carry local asset keys. */
function isRemoteMedia(url: string | undefined): url is string {
  return !!url && (url.startsWith("http") || url.startsWith("/"));
}
import { useColors } from "@/hooks/useColors";
import { captureMedia, pickMediaMulti, type PickedMedia } from "@/utils/media";
import StoryCoverSheet from "@/components/StoryCoverSheet";
import { confirmDialog, notify } from "@/utils/dialog";

type FeedItem =
  | { kind: "user"; post: UserPost }
  | { kind: "feed"; post: FeedPost };

// Ask the Community posts published to the main Feed. App-wide community
// questions are always published; Business Hub questions only when the author
// opted in ("also share to main Feed").
type FeedListItem =
  | FeedItem
  | { kind: "community"; q: CommunityQuestion }
  | { kind: "bizq"; q: BizCommunityQuestion }
  | { kind: "sponsored"; ad: AdUnit };

type PostDestination = "story" | "feed" | "profile" | "recommendation";

const DESTINATIONS: {
  key: PostDestination;
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle: string;
  cta: string;
}[] = [
  { key: "story", icon: "radio", title: "Live Story", subtitle: "Disappears in 24 hours", cta: "Share to Story" },
  { key: "feed", icon: "globe", title: "Community Feed", subtitle: "Visible to everyone", cta: "Share to Feed" },
  { key: "profile", icon: "user", title: "Your Profile", subtitle: "Added to your gallery", cta: "Add to Profile" },
  { key: "recommendation", icon: "map-pin", title: "Interests & Recommendations", subtitle: "Share with the community", cta: "Share" },
];

const TAG_COLORS: Record<string, string> = {
  experience:   "#4C29B3",
  venue_review: "#34659E",
  date_night:   "#B3622E",
  travel:       "#248B3E",
  networking:   "#B32922",
};

export default function FeedScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { matches, couples, userPosts, addUserPost, removeUserPost, addPhoto, photos, addRecommendation, profile, setStoryCover, clearStoryCover, myStory, addStorySegment, removeStorySegment, postComments, addPostComment, isCommentLiked, toggleCommentLike, postLikes, postSaves, togglePostLike, togglePostSave, postShares, sendMessage, isPremium, remaining, promptUpgrade, following, isFollowing, followCouple, unfollowCouple, blocked, hiddenFrom, remoteFeedPosts, remoteStories, loadServerComments, hasVibed, communityQuestions, businessCommunityQuestions, campaigns, canPromote, sendVibe, composerDraft, saveComposerDraft, clearComposerDraft } = useApp();

  // Live Story covers are picked from the user's own profile posts (images only).
  const storyCoverSources = React.useMemo(() => {
    const fromPosts = userPosts.flatMap((p) => {
      const items = p.mediaItems?.length ? p.mediaItems : [p.media];
      return items.filter((m) => m.kind === "image").map((m) => m.uri);
    });
    const fromPhotos = photos.filter((p) => p.kind === "image").map((p) => p.uri);
    return Array.from(new Set([...fromPosts, ...fromPhotos]));
  }, [userPosts, photos]);

  const [viewedStories, setViewedStories] = useState<Set<string>>(new Set());
  const [activeStory, setActiveStory] = useState<Couple | null>(null);
  const [remoteStoryCouple, setRemoteStoryCouple] = useState<Couple | null>(null);
  const [myStoryOpen, setMyStoryOpen] = useState(false);
  const [coverEditorOpen, setCoverEditorOpen] = useState(false);
  const [commentsPost, setCommentsPost] = useState<{ id: string; title: string } | null>(null);
  // When comments open on a server-backed post, pull other accounts' comments.
  useEffect(() => {
    if (commentsPost) loadServerComments(commentsPost.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commentsPost?.id]);
  const likedSet = React.useMemo(() => new Set(postLikes), [postLikes]);
  const savedSet = React.useMemo(() => new Set(postSaves), [postSaves]);
  const [sharePost, setSharePost] = useState<FeedPost | null>(null);
  const [vibeTarget, setVibeTarget] = useState<{ coupleId: string; coupleName: string } | null>(null);

  const [composerOpen, setComposerOpen] = useState(false);
  const [composerLimitPrompt, setComposerLimitPrompt] = useState<string | null>(null);
  const [draftMedia, setDraftMedia] = useState<PickedMedia[]>([]);
  const [trimIndex, setTrimIndex] = useState<number | null>(null);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [draftLocation, setDraftLocation] = useState("");
  const [draftCaption, setDraftCaption] = useState("");
  // Copyright: every upload requires an ownership confirmation (Content Policy).
  const [draftOwnershipOk, setDraftOwnershipOk] = useState(false);
  const [draftMentions, setDraftMentions] = useState<PostMention[]>([]);
  const [captionSel, setCaptionSel] = useState({ start: 0, end: 0 });
  const [selected, setSelected] = useState<Record<PostDestination, boolean>>({
    story: false,
    feed: true,
    profile: false,
    recommendation: false,
  });
  const [recVenue, setRecVenue] = useState("");
  const [recLocation, setRecLocation] = useState("");
  const [recCategory, setRecCategory] = useState<RecommendCategory>("Restaurants");
  const composerScrollRef = useRef<ScrollView>(null);
  // Latest cancelPost for the once-created pan responder (avoids stale closures).
  const cancelPostRef = useRef<() => void>(() => {});
  // True while the composer holds a resumed persisted draft.
  const editingSavedDraftRef = useRef(false);
  const sheetY = useRef(new Animated.Value(0)).current;
  const sheetPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) sheetY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 120 || g.vy > 0.8) {
          Animated.timing(sheetY, { toValue: 700, duration: 200, useNativeDriver: true }).start(
            () => {
              sheetY.setValue(0);
              // Ref-backed so the once-created responder always sees the
              // latest draft state (save-draft prompt, not a stale closure).
              cancelPostRef.current();
            },
          );
        } else {
          Animated.spring(sheetY, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
        }
      },
    }),
  ).current;

  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  function openViewer(index: number) {
    Haptics.selectionAsync();
    setViewerIndex(index);
  }

  // Only play the feed video(s) currently on screen.
  const [viewableKeys, setViewableKeys] = useState<Set<string>>(new Set());
  const screenFocused = useScreenFocused();
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ key: string }> }) => {
      setViewableKeys(new Set(viewableItems.map((v) => v.key)));
    },
  ).current;

  const topPad = Platform.OS === "web" ? 18 : insets.top;

  const myName = formatProfileNames(profile?.name1, profile?.name2, "You & Partner");
  const isBusinessAccount = profile?.accountType === "business";

  // Multi-destination publishing: story/feed/profile can be selected together;
  // recommendation is its own authoring flow and never combines with the others.
  const selectedList = (Object.keys(selected) as PostDestination[]).filter((k) => selected[k]);
  const isRec = selected.recommendation;
  const anyMediaDest = selected.story || selected.feed || selected.profile;

  // Couples the user has matched with — taggable via @ in a caption.
  const matchedCouples = couples.filter((c) => matches.includes(c.id));
  const coupleName = (c: Couple) => `${c.names[0]} & ${c.names[1]}`;

  // Detect an active "@…" token immediately before the caret.
  const beforeCaret = draftCaption.slice(0, captionSel.start);
  const mentionMatch = beforeCaret.match(/(?:^|\s)@([^\s@]*)$/);
  const mentionActive = selected.feed && mentionMatch !== null;
  const mentionQuery = mentionMatch ? mentionMatch[1].toLowerCase() : "";

  // Encourage hashtags on uploads — detect whether the draft already has one.
  const captionHasHashtag = /(?:^|\s)#[^\s#]+/.test(draftCaption);

  // Recommendations can be text-only; every other destination needs media.
  const canPublish = (isRec
    ? recVenue.trim().length > 0 && recLocation.trim().length > 0 && draftCaption.trim().length > 0
    : anyMediaDest && draftMedia.length > 0) && draftOwnershipOk;
  const publishLabel = isRec
    ? "Share"
    : selectedList.length <= 1
    ? selectedList[0]
      ? DESTINATIONS.find((d) => d.key === selectedList[0])!.cta
      : "Share"
    : `Share to ${selectedList.length} places`;
  const mentionResults = mentionActive
    ? matchedCouples.filter((c) => {
        if (draftMentions.some((m) => m.id === c.id)) return false;
        const full = coupleName(c).toLowerCase();
        return (
          mentionQuery === "" ||
          full.includes(mentionQuery) ||
          c.names.some((p) => p.toLowerCase().startsWith(mentionQuery))
        );
      })
    : [];

  function insertMention(couple: Couple) {
    const name = coupleName(couple);
    const before = draftCaption.slice(0, captionSel.start);
    const after = draftCaption.slice(captionSel.start);
    const atIdx = before.lastIndexOf("@");
    if (atIdx < 0) return;
    const newBefore = before.slice(0, atIdx) + "@" + name + " ";
    const newCaption = newBefore + after;
    const caret = newBefore.length;
    Haptics.selectionAsync();
    setDraftCaption(newCaption);
    setCaptionSel({ start: caret, end: caret });
    setDraftMentions((prev) =>
      prev.some((m) => m.id === couple.id) ? prev : [...prev, { id: couple.id, name }],
    );
  }

  // Hide blocked/hidden duos' content, and surface followed duos' posts first.
  // Real posts from other accounts (server) lead; mock feed fills in behind.
  const visibleFeedPosts = [...remoteFeedPosts, ...FEED_POSTS].filter(
    (p) =>
      !blocked.includes(p.coupleId) &&
      !hiddenFrom.feed.includes(p.coupleId) &&
      !hiddenFrom.post.includes(p.coupleId) &&
      !hiddenFrom.profile.includes(p.coupleId),
  );
  const feedItems: FeedItem[] = [
    ...userPosts.map((post) => ({ kind: "user" as const, post })),
    ...[...visibleFeedPosts]
      .sort((a, b) => {
        const af = following.includes(a.coupleId) ? 0 : 1;
        const bf = following.includes(b.coupleId) ? 0 : 1;
        return af - bf;
      })
      .map((post) => ({ kind: "feed" as const, post })),
  ];

  // Ask the Community posts published into the Feed: all app-wide community
  // questions plus Business Hub questions whose author opted into the Feed.
  const communityFeedItems: FeedListItem[] = [
    ...communityQuestions
      .filter((q) => !q.reported)
      .map((q) => ({ kind: "community" as const, q })),
    ...businessCommunityQuestions
      .filter((q) => q.sharedToFeed)
      .map((q) => ({ kind: "bizq" as const, q })),
  ].sort((a, b) => {
    const at = a.kind === "community" ? a.q.timestamp : a.q.timestamp;
    const bt = b.kind === "community" ? b.q.timestamp : b.q.timestamp;
    return new Date(bt).getTime() - new Date(at).getTime();
  });

  // Sponsored inventory: platform ads + the user's own active campaigns.
  const adPool = buildAdPool(campaigns, MOCK_SPONSORED);

  // Interleave: keep posts in order, drop a community card in after every
  // third post and a clearly-labelled sponsored card after every fifth.
  const displayItems: FeedListItem[] = (() => {
    const out: FeedListItem[] = [];
    let ci = 0;
    let ai = 0;
    feedItems.forEach((item, i) => {
      out.push(item);
      if ((i + 1) % 3 === 0 && ci < communityFeedItems.length) {
        out.push(communityFeedItems[ci++]);
      }
      if ((i + 1) % 5 === 0 && ai < adPool.length) {
        out.push({ kind: "sponsored", ad: adPool[ai++] });
      }
    });
    while (ci < communityFeedItems.length) out.push(communityFeedItems[ci++]);
    return out;
  })();

  // PostViewer only pages through real posts, so map each post's key to its
  // index within feedItems (indices shift once community cards are inserted).
  const postIndexByKey = new Map<string, number>();
  feedItems.forEach((item, i) => postIndexByKey.set(item.kind + ":" + item.post.id, i));

  function handleToggleFollow(coupleId: string) {
    if (isFollowing(coupleId)) unfollowCouple(coupleId);
    else followCouple(coupleId);
  }

  const liveStory = myStory.filter(
    (s) => Date.now() - new Date(s.timestamp).getTime() < STORY_TTL_MS,
  );
  const hasStory = liveStory.length > 0;

  async function startCapture() {
    const media = await captureMedia();
    if (!media) return;
    if (composerOpen) {
      setDraftMedia((prev) => [...prev, media]);
      return;
    }
    setDraftMedia([media]);
    setDraftCaption("");
    setDraftMentions([]);
    setCaptionSel({ start: 0, end: 0 });
    setSelected({ story: false, feed: true, profile: false, recommendation: false });
    resetRecFields();
    setComposerOpen(true);
  }

  function outOfStories(): boolean {
    if (isPremium || remaining.stories > 0) return false;
    promptUpgrade({
      title: "Story limit reached",
      message:
        "Free members can share 3 stories a day. Upgrade to DuoDate Premium for unlimited stories.",
    });
    return true;
  }

  // The header camera posts straight to Your Story (not the community feed).
  async function postToStory() {
    if (outOfStories()) return;
    const guard = await checkUploadAllowed();
    if (!guard.allowed) {
      notify("Upload restricted", guard.reason);
      return;
    }
    const media = await captureMedia();
    if (media) {
      // Direct story posting still requires the copyright ownership confirmation.
      confirmDialog({
        title: "Post to Our Story",
        message: OWNERSHIP_CONFIRM_TEXT + ".",
        confirmText: "I confirm — post",
        onConfirm: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          addStorySegment({ uri: media.uri, kind: media.kind, width: media.width, height: media.height });
        },
      });
    }
  }

  function handleMyStoryPress() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (hasStory) setMyStoryOpen(true);
    else openStorySourceChooser();
  }

  function handleMyStoryAdd() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    openStorySourceChooser();
  }

  // The + badge (and an empty Our Story circle) offers Camera or Gallery,
  // then opens the composer with Story pre-selected as the destination.
  function openStorySourceChooser() {
    if (outOfStories()) return;
    Alert.alert("Add to Our Story", "Choose where to get your photo or video from", [
      { text: "Camera", onPress: () => void storyCapture() },
      { text: "Gallery", onPress: () => void storyPick() },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  function openStoryComposer(items: PickedMedia[]) {
    setDraftMedia(items);
    setDraftCaption("");
    setDraftOwnershipOk(false);
    setDraftMentions([]);
    setCaptionSel({ start: 0, end: 0 });
    setSelected({ story: true, feed: false, profile: false, recommendation: false });
    resetRecFields();
    setComposerOpen(true);
  }

  async function storyCapture() {
    const media = await captureMedia();
    if (!media) return;
    openStoryComposer([media]);
  }

  async function storyPick() {
    const items = await pickMediaMulti();
    if (!items.length) return;
    openStoryComposer(items);
  }

  function openCoverEditor() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCoverEditorOpen(true);
  }

  function handleDeletePost(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDialog({
      title: "Delete Post",
      message: "Remove this post from your feed? This can't be undone.",
      confirmText: "Delete",
      destructive: true,
      onConfirm: () => removeUserPost(id),
    });
  }

  async function startPick() {
    const items = await pickMediaMulti();
    if (!items.length) return;
    if (composerOpen) {
      setDraftMedia((prev) => [...prev, ...items]);
      return;
    }
    setDraftMedia(items);
    setDraftCaption("");
    setDraftMentions([]);
    setCaptionSel({ start: 0, end: 0 });
    setSelected({ story: false, feed: true, profile: false, recommendation: false });
    resetRecFields();
    setComposerOpen(true);
  }

  // Creator Hub (and other screens) can deep-link into the composer with
  // ?compose=pick|capture|story. The param is cleared immediately so it
  // only fires once per navigation.
  const { compose } = useLocalSearchParams<{ compose?: string }>();
  const composeHandledRef = useRef<string | null>(null);
  useEffect(() => {
    if (!compose) {
      // Param was cleared — allow the same mode to trigger again next time.
      composeHandledRef.current = null;
      return;
    }
    if (compose === composeHandledRef.current) return;
    if (compose !== "pick" && compose !== "capture" && compose !== "story") return;
    composeHandledRef.current = compose;
    router.setParams({ compose: "" });
    if (compose === "capture") {
      startCapture();
      return;
    }
    (async () => {
      const items = await pickMediaMulti();
      if (!items.length) return;
      setDraftMedia(items);
      setDraftCaption("");
      setDraftMentions([]);
      setCaptionSel({ start: 0, end: 0 });
      setSelected({
        story: compose === "story",
        feed: compose !== "story",
        profile: false,
        recommendation: false,
      });
      resetRecFields();
      setComposerOpen(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compose]);

  function resetRecFields() {
    setRecVenue("");
    setRecLocation("");
    setRecCategory("Restaurants");
  }

  function removeDraftMediaAt(index: number) {
    setDraftMedia((prev) => prev.filter((_, i) => i !== index));
  }

  async function publishPost() {
    const dests = (Object.keys(selected) as PostDestination[]).filter((k) => selected[k]);
    if (dests.length === 0) return;

    // Central strike-ladder guard (see Moderation Centre).
    const guard = await checkUploadAllowed();
    if (!guard.allowed) {
      notify("Upload restricted", guard.reason);
      return;
    }

    const rec = dests.includes("recommendation");
    const media = draftMedia.map((m) => ({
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
    }));

    // Recommendations can be text-only (matching the dedicated add-form); every
    // other destination requires at least one photo/video.
    if (!rec && media.length === 0) return;

    if (rec) {
      if (!recVenue.trim()) {
        Alert.alert("Add a name", "Give the place a name.");
        return;
      }
      if (!recLocation.trim()) {
        Alert.alert("Add a location", "Where is it?");
        return;
      }
      if (!draftCaption.trim()) {
        Alert.alert("Add a description", "Tell others why you recommend it.");
        return;
      }
    }

    // Simulated automated copyright detection: block obvious unlicensed-media
    // captions and record a strike (see Content Policy / Moderation Centre).
    const scan = scanForCopyright(draftCaption);
    if (scan.flagged) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      addStrike(`Attempted upload flagged for copyright ("${scan.term}")`);
      notify(
        "Upload blocked",
        "This looks like copyrighted media you may not have rights to share. A strike has been recorded on your account — see the Moderation Centre in Settings.",
      );
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const caption = draftCaption.trim();
    // Destinations skipped because a free-plan limit is exhausted.
    const skipped: string[] = [];
    let posted = false;

    // ── Live Story ──
    if (dests.includes("story")) {
      if (!isPremium && remaining.stories <= 0) {
        skipped.push("Story");
      } else {
        let items = media;
        if (!isPremium && items.length > remaining.stories) {
          items = items.slice(0, remaining.stories);
          Alert.alert(
            "Story limit reached",
            `Only ${remaining.stories} more ${remaining.stories === 1 ? "story" : "stories"} can be shared today on the free plan. The rest weren't added.`,
          );
        }
        // Stories stay one segment per tap; add each selected item as its own.
        items.forEach((m, i) => addStorySegment(m, i === 0 ? caption || undefined : undefined));
        posted = true;
      }
    }

    // ── Your Profile gallery ──
    if (dests.includes("profile")) {
      if (!isPremium && remaining.photos <= 0) {
        skipped.push("Profile");
      } else {
        let items = media;
        if (!isPremium && items.length > remaining.photos) {
          items = items.slice(0, remaining.photos);
          Alert.alert(
            "Gallery is full",
            `Only ${remaining.photos} more ${remaining.photos === 1 ? "photo" : "photos"} fit on the free plan. The rest weren't added.`,
          );
        }
        items.forEach((m, i) =>
          addPhoto(
            { uri: m.uri, kind: m.kind, width: m.width, height: m.height },
            i === 0 ? caption || undefined : undefined,
          ),
        );
        posted = true;
      }
    }

    // ── Community Feed ──
    if (dests.includes("feed")) {
      if (!isPremium && remaining.posts <= 0) {
        skipped.push("Feed");
      } else {
        // Only keep mentions whose "@Name" token is still present (boundary-aware).
        const mentions = draftMentions.filter((m) =>
          new RegExp(`(?:^|\\s)${escapeRegExp("@" + m.name)}(?=$|\\s)`).test(caption),
        );
        addUserPost({ caption, media: media[0], mediaItems: media, mentions, location: draftLocation });
        posted = true;
      }
    }

    // ── Local Recommendation (exclusive of the above) ──
    if (rec) {
      addRecommendation({
        venueName: recVenue,
        category: recCategory,
        location: recLocation,
        description: draftCaption,
        media,
        suitableFor: [],
        tags: {},
      });
      posted = true;
    }

    // Nothing could be shared — every selected destination hit a free limit.
    // Shown as a nested modal INSIDE the composer Modal — the global
    // UpgradePrompt at the nav root cannot present above a native Modal.
    if (!posted && skipped.length) {
      setComposerLimitPrompt(
        `You've reached your free limit for ${skipped.join(" and ")}. Upgrade to DuoDate Premium to share without limits.`,
      );
      return;
    }

    setComposerOpen(false);
    setDraftMedia([]);
    setDraftCaption("");
    setDraftOwnershipOk(false);
    setDraftMentions([]);
    setDraftLocation("");
    setCaptionSel({ start: 0, end: 0 });
    resetRecFields();
    // Publishing consumes any saved draft — it's no longer "unfinished".
    if (composerDraft) clearComposerDraft();

    if (skipped.length) {
      Alert.alert(
        "Shared with limits",
        `Couldn't share to ${skipped.join(" and ")} — you've reached your free limit there. Upgrade for unlimited posting.`,
      );
    } else if (rec) {
      Alert.alert("Recommendation shared 🎉", "Thanks for helping other duos discover great places.");
    }
  }

  function discardComposer() {
    editingSavedDraftRef.current = false;
    setComposerOpen(false);
    setTrimIndex(null);
    setEditIndex(null);
    setPreviewOpen(false);
    setDraftMedia([]);
    setDraftCaption("");
    setDraftOwnershipOk(false);
    setDraftMentions([]);
    setDraftLocation("");
    setCaptionSel({ start: 0, end: 0 });
    resetRecFields();
  }

  function cancelPost() {
    // Offer to keep unfinished work as a draft (recommendations excluded —
    // they're a separate authoring flow with their own required fields).
    const hasContent = !isRec && (draftMedia.length > 0 || draftCaption.trim().length > 0);
    if (!hasContent) {
      discardComposer();
      return;
    }
    Alert.alert("Save as draft?", "Keep this post to finish later, or discard it.", [
      {
        text: "Save draft",
        onPress: () => {
          saveComposerDraft({
            media: draftMedia.map((m) => ({ ...m })),
            caption: draftCaption,
            location: draftLocation || undefined,
          });
          discardComposer();
        },
      },
      {
        text: "Discard",
        style: "destructive",
        onPress: () => {
          // Discarding a resumed draft removes the persisted copy too —
          // otherwise the "Draft saved" banner would resurrect rejected work.
          if (editingSavedDraftRef.current) clearComposerDraft();
          discardComposer();
        },
      },
      { text: "Keep editing", style: "cancel" },
    ]);
  }

  // Keep the pan responder's cancel handler pointing at the fresh closure.
  cancelPostRef.current = cancelPost;

  function resumeDraft() {
    if (!composerDraft) return;
    Haptics.selectionAsync();
    editingSavedDraftRef.current = true;
    setDraftMedia(
      composerDraft.media.map((m) => ({ ...m, kind: m.kind as PickedMedia["kind"] })),
    );
    setDraftCaption(composerDraft.caption);
    setDraftLocation(composerDraft.location ?? "");
    // Ownership consent is never persisted with a draft — re-confirm each time.
    setDraftOwnershipOk(false);
    setDraftMentions([]);
    setCaptionSel({ start: 0, end: 0 });
    setSelected({ story: false, feed: true, profile: false, recommendation: false });
    resetRecFields();
    setComposerOpen(true);
  }

  function toggleDestination(key: PostDestination) {
    Haptics.selectionAsync();
    setSelected((prev) => {
      // Recommendation is a distinct authoring flow (needs venue/location/etc.),
      // so it can't combine with the plain media destinations — selecting it
      // clears the others, and selecting any other clears it.
      if (key === "recommendation") {
        return { story: false, feed: false, profile: false, recommendation: !prev.recommendation };
      }
      return { ...prev, recommendation: false, [key]: !prev[key] };
    });
  }

  function handleLikePost(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    togglePostLike(id);
  }

  function handleSavePost(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    togglePostSave(id);
  }

  function handleMessage(coupleId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (matches.includes(coupleId)) {
      router.push(`/chat/${coupleId}`);
    } else {
      router.push(`/couple/${coupleId}`);
    }
  }

  function handleSharePost(post: FeedPost) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSharePost(post);
  }

  function handleVibePost(post: FeedPost) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setVibeTarget({
      coupleId: post.coupleId,
      coupleName: feedAuthorName(post.coupleNames),
    });
  }

  const header = (
    <>
      {/* ── Compact header ── */}
      <View style={[ss.header, { paddingTop: topPad }]}>
        <View style={ss.headerInner}>
          <View style={ss.wordmark}>
            <Text style={ss.wordmarkText}>DuoDate</Text>
          </View>
          <View style={ss.headerActions}>
            <TouchableOpacity
              style={[ss.headerBtn, { backgroundColor: activeColors().card, borderColor: activeColors().border}]}
              activeOpacity={0.8}
              onPress={() => router.push("/search" as any)}
            >
              <Feather name="search" size={18} color={activeColors().text} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[ss.headerBtn, { backgroundColor: activeColors().card, borderColor: activeColors().border}]}
              activeOpacity={0.8}
              onPress={() => router.push("/notifications" as any)}
            >
              <Feather name="bell" size={18} color={activeColors().text} />
              <View style={ss.notifDot} />
            </TouchableOpacity>
            {isBusinessAccount && (
              <TouchableOpacity
                style={ss.bizHubBtn}
                activeOpacity={0.85}
                onPress={() => router.push("/business-hub" as any)}
              >
                <Feather name="briefcase" size={13} color="#fff" />
                <Text style={ss.bizHubBtnText} numberOfLines={1}>View Business Hub</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* ── Stories ── */}
      <View style={ss.storiesSection}>
        <View style={ss.storiesRow}>
          {/* Your Story — pinned so it stays put while the live stories scroll */}
          <TouchableOpacity
            style={[ss.myStoryContainer, ss.myStoryPinned]}
            activeOpacity={0.8}
            onPress={handleMyStoryPress}
            onLongPress={openCoverEditor}
            delayLongPress={280}
          >
            <View style={ss.myStoryDuo}>
              {([0, 1] as const).map((i) => {
                const cover = profile?.storyCovers?.[i];
                // Fall back to the profile pic (both circles) when no cover is set.
                const uri = cover || profile?.profilePhoto;
                const initial =
                  i === 0
                    ? (profile?.name1?.[0] ?? "Y").toUpperCase()
                    : (profile?.name2?.[0] ?? profile?.name1?.[0] ?? "P").toUpperCase();
                return (
                  <View
                    key={i}
                    style={[
                      ss.myStoryCircle,
                      i === 1 && ss.myStoryCircleRight,
                      hasStory ? ss.myStoryCircleActive : ss.myStoryCircleEmpty,
                    ]}
                  >
                    {uri ? (
                      <Image source={{ uri }} style={ss.myStoryCircleImg} />
                    ) : (
                      <LinearGradient
                        colors={i === 0 ? ["#4C29B3", "#34659E"] : ["#34659E", "#4C29B3"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={ss.myStoryCircleFill}
                      >
                        <Text style={ss.myStoryCircleInitial}>{initial}</Text>
                      </LinearGradient>
                    )}
                  </View>
                );
              })}
            </View>
            <TouchableOpacity
              style={ss.myStoryAddBadge}
              onPress={handleMyStoryAdd}
              hitSlop={8}
              activeOpacity={0.8}
            >
              <Feather name="plus" size={12} color="#fff" />
            </TouchableOpacity>
            <Text style={ss.myStoryLabel} numberOfLines={2}>Our Story</Text>
          </TouchableOpacity>

          <ScrollView
            horizontal
            style={ss.storiesScroll}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={ss.storiesContent}
          >
            {couples.filter((c) => !blocked.includes(c.id) && !hiddenFrom.story.includes(c.id) && !hiddenFrom.profile.includes(c.id)).map((couple) => (
              <StoryRing
                key={couple.id}
                couple={couple}
                viewed={viewedStories.has(couple.id)}
                onPress={() => {
                  // Real server-published stories take priority; the profile
                  // slides viewer is the fallback for accounts without one.
                  if (remoteStories[couple.id]?.length) {
                    setRemoteStoryCouple(couple);
                    setViewedStories((prev) => new Set([...prev, couple.id]));
                  } else {
                    setActiveStory(couple);
                  }
                }}
              />
            ))}
          </ScrollView>
        </View>
      </View>

      {/* ── Quick shortcuts ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={ss.shortcutsScroll}
        contentContainerStyle={ss.shortcutsContent}
      >
        {[
          { label: "Weekly Challenge", icon: "flag", color: "#4C29B3", route: "/challenges" },
          { label: "Calendar", icon: "calendar", color: "#E85D9E", route: "/calendar" },
          { label: "Duo Connect", icon: "heart", color: "#4C29B3", route: "/duo-connect" },
          { label: "Who's Free", icon: "calendar", color: "#248B3E", route: "/weekend" },
          { label: "Nearby", icon: "map-pin", color: "#E85D9E", route: "/nearby" },
          { label: "Bucket List", icon: "check-square", color: "#4C29B3", route: "/bucket-list" },
        ].map((sc) => (
          <TouchableOpacity
            key={sc.route}
            style={ss.shortcutChip}
            activeOpacity={0.85}
            onPress={() => router.push(sc.route as any)}
          >
            <View style={[ss.shortcutIcon, { backgroundColor: sc.color }]}>
              <Feather name={sc.icon as any} size={15} color="#fff" />
            </View>
            <Text style={ss.shortcutLabel} numberOfLines={1}>{sc.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ── Composer ── */}
      <View style={ss.composerRow}>
        <TouchableOpacity style={ss.composerPrompt} activeOpacity={0.8} onPress={startCapture}>
          <Feather name="camera" size={16} color={activeColors().text} />
          <Text style={ss.composerPromptText}>Share a moment with the community…</Text>
        </TouchableOpacity>
        <TouchableOpacity style={ss.composerIconBtn} activeOpacity={0.8} onPress={startPick}>
          <Feather name="image" size={18} color={activeColors().text} />
        </TouchableOpacity>
        <TouchableOpacity
          style={ss.composerIconBtn}
          activeOpacity={0.8}
          onPress={() => router.push("/community" as any)}
        >
          <Text style={ss.atcLabel}>A.T.C</Text>
        </TouchableOpacity>
      </View>

      {/* ── Saved draft — resume where you left off ── */}
      {composerDraft && !composerOpen && (
        <TouchableOpacity style={ss.draftBanner} activeOpacity={0.85} onPress={resumeDraft}>
          <View style={ss.draftBannerIcon}>
            <Feather name="edit-3" size={14} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={ss.draftBannerTitle}>Draft saved</Text>
            <Text style={ss.draftBannerSub} numberOfLines={1}>
              {composerDraft.caption.trim() || `${composerDraft.media.length} item${composerDraft.media.length === 1 ? "" : "s"} ready to finish`}
            </Text>
          </View>
          <Text style={ss.draftBannerCta}>Continue</Text>
          <TouchableOpacity
            hitSlop={8}
            onPress={() => {
              confirmDialog({
                title: "Delete draft",
                message: "Remove this saved draft? This can't be undone.",
                confirmText: "Delete",
                destructive: true,
                onConfirm: clearComposerDraft,
              });
            }}
          >
            <Feather name="x" size={16} color={activeColors().mutedForeground} />
          </TouchableOpacity>
        </TouchableOpacity>
      )}
    </>
  );

  return (
    <View style={[ss.container, { backgroundColor: activeColors().card }]}>
      <FlatList
        data={displayItems}
        keyExtractor={(item) =>
          item.kind === "community" || item.kind === "bizq"
            ? item.kind + ":" + item.q.id
            : item.kind === "sponsored"
              ? "sponsored:" + item.ad.id
              : item.kind + ":" + item.post.id
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[ss.list, { paddingBottom: insets.bottom + 100 }]}
        ListHeaderComponent={header}
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={onViewableItemsChanged}
        renderItem={({ item }) =>
          item.kind === "sponsored" ? (
            // Extra wrapper keeps consistent 16px gaps around sponsored cards
            // without touching SponsoredCard's shared style (used elsewhere).
            <View style={{ marginTop: -14, marginBottom: 16 }}>
              <SponsoredCard ad={item.ad} />
            </View>
          ) : item.kind === "community" ? (
            <CommunityFeedCard
              badge="Ask the Community"
              icon="message-circle"
              category={item.q.category}
              title={item.q.title}
              body={item.q.body}
              author={item.q.author.name}
              replies={item.q.replies.length}
              onPress={() => router.push(`/community/${item.q.id}` as any)}
            />
          ) : item.kind === "bizq" ? (
            <CommunityFeedCard
              badge="Business Hub · Ask the Community"
              icon="briefcase"
              category={item.q.topic}
              title={item.q.title}
              body={item.q.body}
              author={item.q.authorName}
              replies={item.q.answers.length}
              onPress={() => router.push("/business/community" as any)}
            />
          ) : item.kind === "user" ? (
            <UserPostCard
              post={item.post}
              active={screenFocused && viewableKeys.has("user:" + item.post.id)}
              authorName={myName}
              authorPhoto={profile?.profilePhoto}
              isLiked={likedSet.has(item.post.id)}
              isSaved={savedSet.has(item.post.id)}
              onLike={() => handleLikePost(item.post.id)}
              onSave={() => handleSavePost(item.post.id)}
              onOpenPost={() => openViewer(postIndexByKey.get("user:" + item.post.id) ?? 0)}
              onDelete={() => handleDeletePost(item.post.id)}
              onPromote={
                canPromote
                  ? () =>
                      router.push(
                        `/promote?type=post&id=${item.post.id}&title=${encodeURIComponent(
                          item.post.caption?.slice(0, 60) || "My post",
                        )}&image=${encodeURIComponent(
                          (item.post.mediaItems?.[0]?.kind ?? item.post.media.kind) === "image"
                            ? item.post.mediaItems?.[0]?.uri ?? item.post.media.uri
                            : "",
                        )}` as any,
                      )
                  : undefined
              }
              onMentionPress={(id) => router.push(`/couple/${id}` as any)}
              commentCount={postComments[item.post.id]?.length ?? 0}
              onOpenComments={() => setCommentsPost({ id: item.post.id, title: myName })}
            />
          ) : (
            <FeedPostCard
              post={item.post}
              active={screenFocused && viewableKeys.has("feed:" + item.post.id)}
              isLiked={likedSet.has(item.post.id)}
              isSaved={savedSet.has(item.post.id)}
              isMatch={matches.includes(item.post.coupleId)}
              isFollowing={isFollowing(item.post.coupleId)}
              onToggleFollow={() => handleToggleFollow(item.post.coupleId)}
              commentCount={item.post.comments + (postComments[item.post.id]?.length ?? 0)}
              shareCount={postShares[item.post.id] ?? 0}
              onLike={() => handleLikePost(item.post.id)}
              onSave={() => handleSavePost(item.post.id)}
              onShare={() => handleSharePost(item.post)}
              hasVibed={hasVibed(item.post.coupleId)}
              onVibe={() => handleVibePost(item.post)}
              onProfilePress={() => router.push(`/couple/${item.post.coupleId}` as any)}
              onOpenComments={() =>
                setCommentsPost({
                  id: item.post.id,
                  title: feedAuthorName(item.post.coupleNames),
                })
              }
              onOpenPost={() => openViewer(postIndexByKey.get("feed:" + item.post.id) ?? 0)}
            />
          )
        }
        ListEmptyComponent={
          <View style={ss.feedEmpty}>
            <View style={[ss.feedEmptyIcon, { backgroundColor: colors.muted }]}>
              <Feather name="users" size={30} color={colors.primary} />
            </View>
            <Text style={[ss.feedEmptyTitle, { color: colors.foreground }]}>
              Your feed is quiet
            </Text>
            <Text style={[ss.feedEmptySub, { color: colors.mutedForeground }]}>
              Follow couples and share your first moment to fill your feed.
            </Text>
            <TouchableOpacity
              style={[ss.feedEmptyCta, { backgroundColor: colors.primary }]}
              activeOpacity={0.9}
              onPress={() => router.push("/discover" as any)}
            >
              <Feather name="compass" size={16} color="#fff" />
              <Text style={ss.feedEmptyCtaText}>Discover couples</Text>
            </TouchableOpacity>
          </View>
        }
        ListFooterComponent={
          feedItems.length === 0 ? null : (
            <View style={ss.feedFooter}>
              <Image
                source={require("../../assets/images/duodate-logo.jpg")}
                style={ss.feedFooterLogo}
                resizeMode="contain"
              />
            </View>
          )
        }
      />

      <StoryViewer
        couple={activeStory}
        onClose={() => setActiveStory(null)}
        onViewed={(coupleId) => setViewedStories((prev) => new Set([...prev, coupleId]))}
      />

      <MyStoryViewer
        segments={liveStory}
        authorName={myName}
        visible={myStoryOpen}
        onClose={() => setMyStoryOpen(false)}
        onDelete={removeStorySegment}
      />

      {/* Another account's real (server-published) story segments */}
      <MyStoryViewer
        segments={remoteStoryCouple ? (remoteStories[remoteStoryCouple.id] ?? []) : []}
        authorName={remoteStoryCouple ? remoteStoryCouple.names.filter(Boolean).join(" & ") : ""}
        visible={remoteStoryCouple !== null}
        onClose={() => setRemoteStoryCouple(null)}
      />

      <StoryCoverSheet
        visible={coverEditorOpen}
        onClose={() => setCoverEditorOpen(false)}
        covers={profile?.storyCovers ?? []}
        sources={storyCoverSources}
        onSetCover={setStoryCover}
        onClearCover={clearStoryCover}
      />

      <PostComments
        visible={commentsPost !== null}
        onClose={() => setCommentsPost(null)}
        comments={commentsPost ? (postComments[commentsPost.id] ?? []) : []}
        coupleNames={commentsPost ? commentsPost.title : ""}
        onAdd={(text) => { if (commentsPost) addPostComment(commentsPost.id, text, commentsPost.title); }}
        isLiked={isCommentLiked}
        onToggleLike={(c) =>
          toggleCommentLike({
            id: c.id,
            author: c.author,
            text: c.text,
            timestamp: c.timestamp,
            source: "feed",
            targetId: c.postId,
            targetTitle: commentsPost?.title ?? "a community post",
            savedAt: new Date().toISOString(),
          })
        }
      />

      <PostViewer
        visible={viewerIndex !== null}
        items={feedItems}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
        postLikes={likedSet}
        postSaves={savedSet}
        matches={matches}
        postComments={postComments}
        myName={myName}
        myPhoto={profile?.profilePhoto}
        isFollowing={isFollowing}
        onToggleLike={togglePostLike}
        onToggleSave={togglePostSave}
        onToggleFollow={handleToggleFollow}
        onOpenComments={(id, title) => setCommentsPost({ id, title })}
        onShare={(post) => handleSharePost(post)}
        hasVibed={hasVibed}
        onVibe={(post) => handleVibePost(post)}
        onProfilePress={(coupleId) => router.push(`/couple/${coupleId}` as any)}
      />

      {/* ── Share sheet ── */}
      <ShareSheet post={sharePost} onClose={() => setSharePost(null)} />

      {/* ── Vibe picker ── */}
      <VibePickerSheet
        visible={vibeTarget !== null}
        coupleName={vibeTarget?.coupleName ?? ""}
        onClose={() => setVibeTarget(null)}
        onSend={(vibeId) => {
          if (vibeTarget) sendVibe(vibeTarget.coupleId, vibeId);
          setVibeTarget(null);
        }}
      />

      {/* ── Post composer modal ── */}
      <Modal
        visible={composerOpen}
        animationType="slide"
        onRequestClose={cancelPost}
        onShow={() => sheetY.setValue(0)}
      >
        <KeyboardAvoidingView
          style={ss.modalBackdrop}
          behavior="padding"
        >
          <Animated.View
            style={[
              ss.modalSheet,
              {
                paddingTop: insets.top + 10,
                paddingBottom: insets.bottom + 16,
                transform: [{ translateY: sheetY }],
              },
            ]}
          >
            <View {...sheetPan.panHandlers} style={ss.sheetGrabZone}>
              <View style={ss.modalHandle} />
              <View style={ss.modalHeader}>
                <TouchableOpacity onPress={cancelPost} hitSlop={8}>
                  <Text style={ss.modalCancel}>Cancel</Text>
                </TouchableOpacity>
                <Text style={ss.modalTitle}>New Post</Text>
                <View style={{ width: 52 }} />
              </View>
            </View>

            <ScrollView
              ref={composerScrollRef}
              style={ss.composerScroll}
              contentContainerStyle={ss.composerScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
            >
            {draftMedia.length === 1 && (
              <View>
                <MediaView
                  uri={draftMedia[0].uri}
                  kind={draftMedia[0].kind}
                  style={ss.previewMedia}
                  autoPlay
                  scale
                  contentFit="contain"
                  width={draftMedia[0].width}
                  height={draftMedia[0].height}
                  trimStart={draftMedia[0].trimStart}
                  trimEnd={draftMedia[0].trimEnd}
                />
                {draftMedia[0].kind === "video" && (
                  <TouchableOpacity
                    style={ss.trimBtn}
                    onPress={() => setTrimIndex(0)}
                    activeOpacity={0.85}
                  >
                    <Feather name="scissors" size={13} color="#fff" />
                    <Text style={ss.trimBtnText}>
                      {draftMedia[0].trimStart != null || draftMedia[0].trimEnd != null ? "Trimmed" : "Trim"}
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[ss.trimBtn, ss.editMediaBtn]}
                  onPress={() => setEditIndex(0)}
                  activeOpacity={0.85}
                >
                  <Feather name="sliders" size={13} color="#fff" />
                  <Text style={ss.trimBtnText}>Edit</Text>
                </TouchableOpacity>
              </View>
            )}
            {draftMedia.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={ss.previewStrip}
                contentContainerStyle={ss.previewStripContent}
              >
                {draftMedia.map((m, i) => (
                  <View key={m.uri + i} style={ss.previewThumbWrap}>
                    <MediaView uri={m.uri} kind={m.kind} style={ss.previewThumb} contentFit="cover" controls={false} paused />
                    <TouchableOpacity
                      style={ss.previewThumbRemove}
                      onPress={() => removeDraftMediaAt(i)}
                      hitSlop={8}
                      activeOpacity={0.85}
                    >
                      <Feather name="x" size={13} color="#fff" />
                    </TouchableOpacity>
                    {m.kind === "video" && (
                      <TouchableOpacity
                        style={ss.previewThumbVideo}
                        onPress={() => setTrimIndex(i)}
                        hitSlop={6}
                        activeOpacity={0.85}
                      >
                        <Feather name="scissors" size={11} color="#fff" />
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[ss.previewThumbVideo, ss.previewThumbEdit]}
                      onPress={() => setEditIndex(i)}
                      hitSlop={6}
                      activeOpacity={0.85}
                    >
                      <Feather name="sliders" size={11} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}

            {/* ── Destination selector (pick one or more) ── */}
            <View style={ss.destList}>
              {DESTINATIONS.map((d) => {
                const on = selected[d.key];
                return (
                  <TouchableOpacity
                    key={d.key}
                    style={[ss.destRow, on && ss.destRowActive]}
                    onPress={() => toggleDestination(d.key)}
                    activeOpacity={0.8}
                  >
                    <View style={[ss.destIconWrap, on && ss.destIconWrapActive]}>
                      <Feather name={d.icon} size={18} color={on ? "#fff" : "#000"} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={ss.destTitle}>{d.title}</Text>
                      <Text style={ss.destSubtitle}>{d.subtitle}</Text>
                    </View>
                    <View style={[ss.destCheck, on && ss.destCheckOn]}>
                      {on && <Feather name="check" size={14} color="#fff" />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={ss.destHint}>Pick one or more places to share</Text>

            {isRec && (
              <>
                <TextInput
                  style={ss.recFieldInput}
                  placeholder="Place name (e.g. The Ivy House)"
                  placeholderTextColor={activeColors().mutedForeground}
                  value={recVenue}
                  onChangeText={setRecVenue}
                  maxLength={60}
                />
                <TextInput
                  style={ss.recFieldInput}
                  placeholder="Location or area (e.g. Peckham)"
                  placeholderTextColor={activeColors().mutedForeground}
                  value={recLocation}
                  onChangeText={setRecLocation}
                  maxLength={60}
                />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={ss.recCatRow}
                  style={{ flexGrow: 0, marginBottom: 16 }}
                >
                  {RECOMMEND_CATEGORIES.map((c) => {
                    const on = recCategory === c.key;
                    return (
                      <TouchableOpacity
                        key={c.key}
                        style={[ss.recCatChip, on && { backgroundColor: c.color, borderColor: c.color }]}
                        onPress={() => setRecCategory(c.key)}
                        activeOpacity={0.8}
                      >
                        <Feather name={c.icon} size={13} color={on ? "#fff" : "#000"} />
                        <Text style={[ss.recCatChipText, on && { color: "#fff" }]}>{c.key}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            )}

            {anyMediaDest && !isRec && (
              <View style={ss.locationRow}>
                <Feather name="map-pin" size={15} color={activeColors().mutedForeground} />
                <TextInput
                  style={ss.locationInput}
                  placeholder="Add a location (optional)"
                  placeholderTextColor={activeColors().mutedForeground}
                  value={draftLocation}
                  onChangeText={setDraftLocation}
                  maxLength={60}
                />
                {draftLocation.length > 0 && (
                  <TouchableOpacity onPress={() => setDraftLocation("")} hitSlop={8}>
                    <Feather name="x" size={15} color={activeColors().mutedForeground} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {(anyMediaDest || isRec) && (
              <>
                <TextInput
                  style={ss.captionInput}
                  placeholder={
                    isRec
                      ? "Describe the place — why do you recommend it?"
                      : selected.feed
                      ? "Write a caption… add #hashtags and use @ to tag a match"
                      : "Add a caption with a few #hashtags (optional)"
                  }
                  placeholderTextColor={activeColors().mutedForeground}
                  value={draftCaption}
                  onChangeText={setDraftCaption}
                  selection={captionSel}
                  onSelectionChange={(e) => setCaptionSel(e.nativeEvent.selection)}
                  onFocus={() => setTimeout(() => composerScrollRef.current?.scrollToEnd({ animated: true }), 150)}
                  multiline
                  maxLength={400}
                />

                {!isRec && !mentionActive && (
                  <View style={ss.hashtagHint}>
                    <Feather name="hash" size={13} color="#4C29B3" />
                    <Text style={ss.hashtagHintText}>
                      {captionHasHashtag
                        ? "Nice — hashtags help more duos discover your upload."
                        : "Add a few #hashtags so more duos can discover this."}
                    </Text>
                  </View>
                )}

                {mentionActive && (
                  <View style={ss.mentionBox}>
                    {matchedCouples.length === 0 ? (
                      <Text style={ss.mentionEmpty}>
                        Match with couples to tag them here.
                      </Text>
                    ) : mentionResults.length === 0 ? (
                      <Text style={ss.mentionEmpty}>No matches found.</Text>
                    ) : (
                      mentionResults.map((c) => (
                        <TouchableOpacity
                          key={c.id}
                          style={ss.mentionRow}
                          onPress={() => insertMention(c)}
                          activeOpacity={0.7}
                        >
                          <LinearGradient
                            colors={c.gradientColors}
                            style={ss.mentionAvatar}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                          >
                            <Text style={ss.mentionAvatarText}>
                              {(c.names[0][0] + c.names[1][0]).toUpperCase()}
                            </Text>
                          </LinearGradient>
                          <View style={{ flex: 1 }}>
                            <Text style={ss.mentionName}>{coupleName(c)}</Text>
                            <Text style={ss.mentionMeta}>{c.location}</Text>
                          </View>
                          <Feather name="at-sign" size={15} color={activeColors().text} />
                        </TouchableOpacity>
                      ))
                    )}
                  </View>
                )}
              </>
            )}

            <View style={ss.modalActionsRow}>
              <TouchableOpacity style={ss.modalActionBtn} onPress={startCapture} activeOpacity={0.8}>
                <Feather name="camera" size={16} color={activeColors().text} />
                <Text style={ss.modalActionText}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity style={ss.modalActionBtn} onPress={startPick} activeOpacity={0.8}>
                <Feather name="image" size={16} color={activeColors().text} />
                <Text style={ss.modalActionText}>Add photos</Text>
              </TouchableOpacity>
            </View>
            </ScrollView>

            <View style={{ paddingHorizontal: 4 }}>
              <OwnershipCheckRow checked={draftOwnershipOk} onToggle={setDraftOwnershipOk} />
            </View>
            <View style={ss.publishRow}>
              {!isRec && draftMedia.length > 0 && (
                <TouchableOpacity
                  style={ss.previewBtn}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setPreviewOpen(true);
                  }}
                  activeOpacity={0.85}
                >
                  <Feather name="eye" size={17} color={activeColors().text} />
                  <Text style={ss.previewBtnText}>Preview</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[ss.publishBtn, !canPublish && { opacity: 0.4 }]}
                onPress={publishPost}
                disabled={!canPublish}
                activeOpacity={0.85}
              >
                <Feather name="send" size={17} color="#fff" />
                <Text style={ss.publishBtnText}>{publishLabel}</Text>
              </TouchableOpacity>
            </View>

            {trimIndex !== null && draftMedia[trimIndex]?.kind === "video" && (
              <VideoTrimSheet
                visible
                uri={draftMedia[trimIndex].uri}
                initialStart={draftMedia[trimIndex].trimStart}
                initialEnd={draftMedia[trimIndex].trimEnd}
                onClose={() => setTrimIndex(null)}
                onSave={(start, end) => {
                  setDraftMedia((prev) =>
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

            {editIndex !== null && draftMedia[editIndex] && (
              <MediaEditor
                visible
                media={draftMedia[editIndex]}
                onClose={() => setEditIndex(null)}
                onSave={(updated) => {
                  setDraftMedia((prev) => prev.map((m, i) => (i === editIndex ? updated : m)));
                  setEditIndex(null);
                }}
              />
            )}

            {/* ── Preview before publishing ── */}
            <Modal
              visible={previewOpen}
              animationType="fade"
              transparent
              onRequestClose={() => setPreviewOpen(false)}
            >
              <View style={ss.previewModalBackdrop}>
                <View style={[ss.previewModalTop, { paddingTop: insets.top + 10 }]}>
                  <Text style={ss.previewModalTitle}>Preview</Text>
                  <TouchableOpacity onPress={() => setPreviewOpen(false)} hitSlop={10}>
                    <Feather name="x" size={22} color="#fff" />
                  </TouchableOpacity>
                </View>
                <ScrollView contentContainerStyle={ss.previewModalScroll} showsVerticalScrollIndicator={false}>
                  {draftMedia.map((m, i) => (
                    <MediaView
                      key={m.uri + i}
                      uri={m.uri}
                      kind={m.kind}
                      style={ss.previewModalMedia}
                      autoPlay
                      scale
                      contentFit="contain"
                      width={m.width}
                      height={m.height}
                      trimStart={m.trimStart}
                      trimEnd={m.trimEnd}
                      speed={m.speed}
                      muted={m.muted}
                      coverTime={m.coverTime}
                      altText={m.altText}
                    />
                  ))}
                  {draftLocation.trim().length > 0 && (
                    <View style={ss.previewModalMetaRow}>
                      <Feather name="map-pin" size={13} color="rgba(255,255,255,0.75)" />
                      <Text style={ss.previewModalMetaText}>{draftLocation.trim()}</Text>
                    </View>
                  )}
                  {draftCaption.trim().length > 0 && (
                    <Text style={ss.previewModalCaption}>{draftCaption.trim()}</Text>
                  )}
                </ScrollView>
                <TouchableOpacity
                  style={[ss.publishBtn, ss.previewModalPublish, !canPublish && { opacity: 0.4 }]}
                  onPress={() => {
                    setPreviewOpen(false);
                    publishPost();
                  }}
                  disabled={!canPublish}
                  activeOpacity={0.85}
                >
                  <Feather name="send" size={17} color="#fff" />
                  <Text style={ss.publishBtnText}>{publishLabel}</Text>
                </TouchableOpacity>
                <View style={{ height: insets.bottom + 14 }} />
              </View>
            </Modal>

            <UpgradePrompt
              visible={composerLimitPrompt != null}
              title="Daily limit reached"
              message={composerLimitPrompt ?? ""}
              onUpgrade={() => {
                setComposerLimitPrompt(null);
                setComposerOpen(false);
                router.push("/premium");
              }}
              onClose={() => setComposerLimitPrompt(null)}
            />
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Render a caption, highlighting "@Name" tokens for tagged couples and "#hashtag" tokens.
function renderCaptionWithMentions(
  caption: string,
  mentions: PostMention[] | undefined,
  onMentionPress: (id: string) => void,
): React.ReactNode {
  // Longest names first so overlapping names match the most specific token.
  const ordered = [...(mentions ?? [])].sort((a, b) => b.name.length - a.name.length);
  const mentionTokens = ordered.map((m) => escapeRegExp("@" + m.name));
  // Split on tagged mentions AND hashtags so both can be styled inline.
  const re = new RegExp(`(${[...mentionTokens, "#[^\\s#]+"].join("|")})`, "g");
  const parts = caption.split(re).filter((p) => p !== "");
  return parts.map((part, i) => {
    const hit = ordered.find((m) => "@" + m.name === part);
    if (hit) {
      return (
        <Text key={i} style={ss.mentionTag} onPress={() => onMentionPress(hit.id)}>
          {part}
        </Text>
      );
    }
    if (/^#[^\s#]+$/.test(part)) {
      return (
        <Text key={i} style={ss.hashtagTag}>
          {part}
        </Text>
      );
    }
    return <Text key={i}>{part}</Text>;
  });
}

/** An Ask the Community question published to the main Feed. */
function CommunityFeedCard({
  badge,
  icon,
  category,
  title,
  body,
  author,
  replies,
  onPress,
}: {
  badge: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  category: string;
  title: string;
  body?: string;
  author: string;
  replies: number;
  onPress: () => void;
}) {
  const catColor = communityCategoryMeta(category as CommunityCategory).color;
  return (
    <TouchableOpacity style={ss.cfCard} activeOpacity={0.85} onPress={onPress}>
      <View style={ss.cfBadgeRow}>
        <View style={ss.cfBadge}>
          <Feather name={icon} size={11} color="#4C29B3" />
          <Text style={ss.cfBadgeText} numberOfLines={1}>{badge}</Text>
        </View>
        <View style={[ss.cfCatChip, { backgroundColor: catColor + "18" }]}>
          <Text style={[ss.cfCatText, { color: catColor }]} numberOfLines={1}>{category}</Text>
        </View>
      </View>
      <Text style={ss.cfTitle} numberOfLines={2}>{title}</Text>
      {!!body && <Text style={ss.cfBody} numberOfLines={2}>{body}</Text>}
      <View style={ss.cfFooter}>
        <Text style={ss.cfAuthor} numberOfLines={1}>{author}</Text>
        <View style={ss.cfReplies}>
          <Feather name="message-square" size={12} color={activeColors().mutedForeground} />
          <Text style={ss.cfRepliesText}>
            {replies} {replies === 1 ? "answer" : "answers"}
          </Text>
        </View>
        <Text style={ss.cfCta}>Join in</Text>
      </View>
    </TouchableOpacity>
  );
}

function UserPostCard({
  post,
  active,
  authorName,
  isLiked,
  isSaved,
  onLike,
  onSave,
  onOpenPost,
  onDelete,
  onPromote,
  onMentionPress,
  commentCount,
  onOpenComments,
  authorPhoto,
}: {
  post: UserPost;
  active: boolean;
  authorName: string;
  authorPhoto?: string;
  isLiked: boolean;
  isSaved: boolean;
  onLike: () => void;
  onSave: () => void;
  onOpenPost: () => void;
  onDelete: () => void;
  onPromote?: () => void;
  onMentionPress: (id: string) => void;
  commentCount: number;
  onOpenComments: () => void;
}) {
  const { profile: authorProfile } = useApp();
  const isCreatorAuthor = authorProfile?.creator?.status === "approved";
  const parts = authorName.split("&").map((p) => p.trim()).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? "Y") + (parts[1]?.[0] ?? "")).toUpperCase();

  return (
    <View style={ss.postCard}>
      <View style={ss.postHeader}>
        {authorPhoto ? (
          <Image source={{ uri: authorPhoto }} style={ss.postAvatarImg} />
        ) : (
          <LinearGradient
            colors={["#4C29B3", "#34659E"]}
            style={ss.postAvatarGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={ss.postAvatarText}>{initials}</Text>
          </LinearGradient>
        )}
        <View style={{ flex: 1 }}>
          <View style={ss.postNameRow}>
            <Text style={ss.postNames}>{authorName}</Text>
            {isCreatorAuthor && <Badge id="creator" size="sm" />}
          </View>
          <View style={ss.postMetaRow}>
            <View style={[ss.postTag, { backgroundColor: "#248B3E22" }]}>
              <Text style={[ss.postTagText, { color: activeColors().text }]}>Your Post</Text>
            </View>
            {!!post.location?.trim() && (
              <View style={ss.postLocationRow}>
                <Feather name="map-pin" size={11} color={activeColors().mutedForeground} />
                <Text style={ss.postLocationText} numberOfLines={1}>{post.location.trim()}</Text>
              </View>
            )}
            <Text style={ss.postTime}>{timeAgo(post.timestamp)}</Text>
          </View>
        </View>
        {onPromote && (
          <TouchableOpacity
            onPress={onPromote}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={ss.postPromoteBtn}
            activeOpacity={0.7}
          >
            <Feather name="trending-up" size={13} color="#4C29B3" />
            <Text style={ss.postPromoteText}>Promote</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={onDelete}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={ss.postDeleteBtn}
          activeOpacity={0.7}
        >
          <Feather name="trash-2" size={17} color={activeColors().text} />
        </TouchableOpacity>
      </View>

      {!!post.caption && (
        <Text style={ss.postContent}>
          {renderCaptionWithMentions(post.caption, post.mentions, onMentionPress)}
        </Text>
      )}

      <MediaCarousel
        items={post.mediaItems?.length ? post.mediaItems : [post.media]}
        style={ss.userPostMedia}
        singleScale
        active={active}
        onPressItem={() => onOpenPost()}
      />

      <View style={ss.postActions}>
        <TouchableOpacity style={ss.actionBtn} onPress={onLike} activeOpacity={0.7}>
          <Feather name="heart" size={17} color={isLiked ? "#B32922" : "#000"} />
          <Text style={[ss.actionCount, isLiked && { color: "#B32922" }]}>{isLiked ? 1 : 0}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={ss.actionBtn} onPress={onOpenComments} activeOpacity={0.7}>
          <Feather name="message-circle" size={17} color={activeColors().text} />
          <Text style={ss.actionCount}>{commentCount}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[ss.actionBtn, ss.actionBtnRight]} onPress={onSave} activeOpacity={0.7}>
          <Feather name="bookmark" size={17} color={isSaved ? "#B3622E" : "#000"} />
          <Text style={[ss.actionCount, isSaved && { color: activeColors().text }]}>{isSaved ? 1 : 0}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Instagram-style aspect clamps so feed media fits its natural scale
// (4:5 portrait .. 1.91:1 landscape) instead of a fixed crop.
const FEED_MIN_RATIO = 0.8;
const FEED_MAX_RATIO = 1.91;
const clampFeedRatio = (r: number) =>
  Math.min(Math.max(r, FEED_MIN_RATIO), FEED_MAX_RATIO);

function FeedImageTile({ source, style }: { source: ImageSourcePropType; style: any }) {
  // resolveAssetSource is native-only; on web it's undefined, so fall back to onLoad.
  const [ratio, setRatio] = useState<number | null>(() => {
    if (typeof Image.resolveAssetSource === "function") {
      const res = Image.resolveAssetSource(source as any);
      if (res?.width && res?.height) return clampFeedRatio(res.width / res.height);
    }
    return null;
  });
  return (
    <Image
      source={source}
      style={[style, { aspectRatio: ratio ?? 4 / 5 }]}
      resizeMode="cover"
      onLoad={
        ratio == null
          ? (e) => {
              const w = e?.nativeEvent?.source?.width;
              const h = e?.nativeEvent?.source?.height;
              if (w && h) setRatio(clampFeedRatio(w / h));
            }
          : undefined
      }
    />
  );
}

function FeedVideoTile({ source, style, active }: { source: number | { uri: string }; style: any; active: boolean }) {
  const [ratio, setRatio] = useState(4 / 5);
  // Autoplays muted (standard feed behaviour) with a speaker toggle so sound
  // is always available on uploads that have it.
  const [muted, setMuted] = useState(true);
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
  useEffect(() => {
    const sub = player.addListener("sourceLoad", (payload) => {
      const size = payload.availableVideoTracks?.[0]?.size;
      if (size?.width && size?.height) setRatio(clampFeedRatio(size.width / size.height));
    });
    return () => sub.remove();
  }, [player]);
  return (
    <View style={[style, { aspectRatio: ratio }, ss.feedVideoWrap]}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />
      <TouchableOpacity
        style={ss.feedVideoSoundBtn}
        onPress={() => setMuted((m) => !m)}
        activeOpacity={0.8}
        accessibilityLabel={muted ? "Unmute video" : "Mute video"}
      >
        <Feather name={muted ? "volume-x" : "volume-2"} size={14} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

function FeedPostCard({
  post,
  active,
  isLiked,
  isSaved,
  isMatch,
  isFollowing,
  onToggleFollow,
  commentCount,
  shareCount,
  onLike,
  onSave,
  onShare,
  hasVibed,
  onVibe,
  onProfilePress,
  onOpenComments,
  onOpenPost,
}: {
  post: FeedPost;
  active: boolean;
  isLiked: boolean;
  isSaved: boolean;
  isMatch: boolean;
  isFollowing: boolean;
  onToggleFollow: () => void;
  commentCount: number;
  shareCount: number;
  onLike: () => void;
  onSave: () => void;
  onShare: () => void;
  hasVibed: boolean;
  onVibe: () => void;
  onProfilePress: () => void;
  onOpenComments: () => void;
  onOpenPost: () => void;
}) {
  const initials = feedAuthorInitials(post.coupleNames);
  const tagColor = TAG_COLORS[post.type] ?? "#4C29B3";

  return (
    <View style={ss.postCard}>
      {/* Header */}
      <TouchableOpacity style={ss.postHeader} onPress={onProfilePress} activeOpacity={0.8}>
        {post.couplePhotoUrl ? (
          <Image source={coupleImage(post.couplePhotoUrl)!} style={ss.postAvatarPhoto} />
        ) : (
          <LinearGradient
            colors={post.gradientColors as [string, string]}
            style={ss.postAvatarGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={ss.postAvatarText}>{initials}</Text>
          </LinearGradient>
        )}
        <View style={{ flex: 1 }}>
          <Text style={ss.postNames} numberOfLines={1}>
            {feedAuthorName(post.coupleNames)}
          </Text>
          <View style={ss.postMetaRow}>
            <View style={[ss.postTag, { backgroundColor: tagColor + "22" }]}>
              <Text style={[ss.postTagText, { color: tagColor }]} numberOfLines={1}>{post.tag}</Text>
            </View>
            <Text style={ss.postTime} numberOfLines={1}>{post.timeAgo}</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={onToggleFollow}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.8}
          style={[ss.followChip, isFollowing && ss.followChipActive]}
        >
          <Feather
            name={isFollowing ? "check" : "user-plus"}
            size={13}
            color={isFollowing ? "#4C29B3" : "#FFFFFF"}
          />
          <Text style={[ss.followChipText, isFollowing && ss.followChipTextActive]}>
            {isFollowing ? "Following" : "Follow"}
          </Text>
        </TouchableOpacity>
        <Text style={ss.postEmoji}>{post.emoji}</Text>
      </TouchableOpacity>

      {/* Caption */}
      <Text style={ss.postContent}>{post.content}</Text>

      {/* Media (image or video) */}
      {post.mediaUrl && (
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={onOpenPost}
        >
          {post.mediaKind === "video" ? (
            <FeedVideoTile
              source={isRemoteMedia(post.mediaUrl) ? { uri: post.mediaUrl } : mediaVideo(post.mediaUrl)!}
              style={ss.postMedia}
              active={active}
            />
          ) : isRemoteMedia(post.mediaUrl) ? (
            <Image source={{ uri: post.mediaUrl }} style={ss.postMedia} resizeMode="cover" />
          ) : (
            <FeedImageTile source={mediaImage(post.mediaUrl)!} style={ss.postMedia} />
          )}
          {/* Venue overlay */}
          {post.venue && (
            <View style={ss.mediaVenueOverlay}>
              <Feather name="map-pin" size={11} color="#fff" />
              <Text style={ss.mediaVenueText} numberOfLines={1}>{post.venue}</Text>
            </View>
          )}
        </TouchableOpacity>
      )}

      {/* Venue chip (fallback when no media) */}
      {post.venue && !post.mediaUrl && (
        <View style={ss.venueRow}>
          <Feather name="map-pin" size={11} color={activeColors().text} />
          <Text style={ss.venueText}>{post.venue}</Text>
        </View>
      )}

      {/* Actions */}
      <View style={ss.postActions}>
        <TouchableOpacity style={ss.actionBtn} onPress={onLike} activeOpacity={0.7}>
          <Feather name="heart" size={17} color={isLiked ? "#B32922" : "#000"} />
          <Text style={[ss.actionCount, isLiked && { color: "#B32922" }]}>
            {post.likes + (isLiked ? 1 : 0)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={ss.actionBtn} onPress={onOpenComments} activeOpacity={0.7}>
          <Feather name="message-circle" size={17} color={activeColors().text} />
          <Text style={ss.actionCount}>{commentCount}</Text>
        </TouchableOpacity>

        {hasVibed ? (
          <TouchableOpacity style={ss.actionBtn} onPress={onShare} activeOpacity={0.7}>
            <Feather name="share-2" size={17} color={activeColors().text} />
            <Text style={ss.actionCount}>{shareCount > 0 ? shareCount : "Share"}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={ss.actionBtn} onPress={onVibe} activeOpacity={0.7}>
            <Feather name="zap" size={17} color="#4C29B3" />
            <Text style={[ss.actionCount, { color: "#4C29B3" }]}>Vibe</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={[ss.actionBtn, ss.actionBtnRight]} onPress={onSave} activeOpacity={0.7}>
          <Feather name="bookmark" size={17} color={isSaved ? "#B3622E" : "#000"} />
          <Text style={[ss.actionCount, isSaved && { color: activeColors().text }]}>
            {post.saved + (isSaved ? 1 : 0)}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const ss = themed((c) => StyleSheet.create({
  container: { flex: 1 },
  list: { gap: 0 },

  // Header
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: c.card,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  headerInner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 8,
  },
  wordmark: { flexDirection: "row", alignItems: "center", gap: 6 },
  wordmarkGrad: { borderRadius: 4, paddingHorizontal: 2, paddingVertical: 1 },
  wordmarkText: { fontSize: 22, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.5 },
  wordmarkSpark: { display: "none" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: c.card,
    borderWidth: 1, borderColor: c.border,
    alignItems: "center", justifyContent: "center",
    position: "relative",
  },
  notifDot: {
    position: "absolute", top: 8, right: 8,
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: c.accent,
    borderWidth: 1, borderColor: c.border,
  },
  bizHubBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    height: 38, paddingHorizontal: 13, borderRadius: 19,
    backgroundColor: "#1D4ED8",
  },
  bizHubBtnText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },

  // Stories
  storiesSection: { paddingVertical: 12, backgroundColor: c.card },
  storiesRow: { flexDirection: "row", alignItems: "center" },
  storiesScroll: { flex: 1 },
  storiesContent: {
    paddingLeft: 0, paddingRight: 20, paddingBottom: 4, gap: 12,
    flexDirection: "row", alignItems: "center",
  },

  // Your Story ring
  myStoryContainer: { alignItems: "center", gap: 8, width: 108 },
  myStoryPinned: {
    paddingLeft: 20, paddingRight: 18, paddingBottom: 4,
    zIndex: 2,
  },
  myStoryAddBadge: {
    position: "absolute", bottom: 30, right: 6,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: "#9D3056",
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: c.border,
  },
  myStoryLabel: {
    fontSize: 11, lineHeight: 14, fontFamily: "Inter_500Medium",
    color: c.text, textAlign: "center", maxWidth: 104,
  },

  // Two-circle "duo" story icon (mirrors what other users see)
  myStoryDuo: { flexDirection: "row", alignItems: "center", height: 84 },
  myStoryCircle: {
    width: 58, height: 58, borderRadius: 29,
    alignItems: "center", justifyContent: "center",
    backgroundColor: c.card, overflow: "hidden",
  },
  myStoryCircleRight: { marginLeft: -20 },
  myStoryCircleActive: { borderWidth: 2, borderColor: c.border },
  myStoryCircleEmpty: { borderWidth: 1, borderColor: c.border, borderStyle: "dashed" },
  myStoryCircleImg: { width: "100%", height: "100%" },
  myStoryCircleFill: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  myStoryCircleInitial: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },

  // Following rail
  followingSection: { paddingBottom: 12, paddingTop: 6, backgroundColor: c.card },
  followingHeader: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 20, marginBottom: 12,
  },
  followingTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.2 },
  followingCount: {
    fontSize: 12, fontFamily: "Inter_500Medium", color: c.text,
    backgroundColor: c.card,
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: "hidden",
    borderWidth: 1, borderColor: c.border,
  },
  followingContent: { paddingHorizontal: 20, gap: 16, flexDirection: "row" },
  followingItem: { alignItems: "center", gap: 6, width: 64 },
  followingAvatar: {
    width: 56, height: 56, borderRadius: 28,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: c.border,
    backgroundColor: c.card,
  },
  followingInitials: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text },
  followingName: {
    fontSize: 12, fontFamily: "Inter_400Regular", color: c.text,
    textAlign: "center", maxWidth: 64,
  },

  // Follow chip (post header)
  followChip: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: c.primary, borderRadius: 10,
    paddingHorizontal: 9, paddingVertical: 5,
    borderWidth: 1, borderColor: c.border,
  },
  followChipActive: {
    backgroundColor: c.card,
    borderWidth: 1, borderColor: c.border,
    paddingHorizontal: 9, paddingVertical: 5,
  },
  followChipText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  followChipTextActive: { color: c.text },

  // Composer strip
  shortcutsScroll: { marginTop: 6 },
  shortcutsContent: { paddingHorizontal: 20, gap: 10, paddingVertical: 2 },
  shortcutChip: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: c.card, borderRadius: 20,
    paddingLeft: 6, paddingRight: 14, paddingVertical: 6,
    borderWidth: 1, borderColor: c.border,
  },
  shortcutIcon: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  shortcutLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  composerRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    marginHorizontal: 20, marginTop: 8, marginBottom: 16,
  },
  composerPrompt: {
    flex: 1, flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: c.card, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    borderWidth: 1, borderColor: c.border,
  },
  composerPromptText: { fontSize: 14, fontFamily: "Inter_400Regular", color: c.text },
  composerIconBtn: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: c.card,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: c.border,
  },
  atcLabel: { fontFamily: "Poppins_600SemiBold", fontSize: 11, color: "#4C29B3", letterSpacing: 0.3 },

  // Composer modal
  modalBackdrop: { flex: 1, backgroundColor: c.card },
  modalSheet: {
    flex: 1,
    backgroundColor: c.card,
    paddingHorizontal: 20,
  },
  composerScroll: { flex: 1 },
  composerScrollContent: { paddingBottom: 4 },
  modalHandle: {
    alignSelf: "center", width: 40, height: 4, borderRadius: 2,
    backgroundColor: "rgba(76,41,179,0.28)", marginBottom: 16,
  },
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.3 },
  modalCancel: { fontSize: 15, fontFamily: "Inter_500Medium", color: c.text },
  modalShare: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  previewMedia: { width: "100%", aspectRatio: 3 / 4, borderRadius: 16, marginBottom: 16 },
  trimBtn: {
    position: "absolute", top: 10, right: 10, flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6,
  },
  trimBtnText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  editMediaBtn: { top: undefined, bottom: 10, right: 10 },
  previewStrip: { marginBottom: 16 },
  previewStripContent: { gap: 10, paddingRight: 4 },
  previewThumbWrap: { position: "relative", width: 104, height: 130 },
  previewThumb: { width: 104, height: 130, borderRadius: 12, aspectRatio: undefined },
  previewThumbRemove: { position: "absolute", top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center" },
  previewThumbVideo: { position: "absolute", bottom: 6, left: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  previewThumbEdit: { left: undefined, right: 6 },
  locationRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: c.card, borderRadius: 14, borderWidth: 1, borderColor: c.border,
    paddingHorizontal: 16, marginBottom: 12,
  },
  locationInput: {
    flex: 1, paddingVertical: 13, fontSize: 15, fontFamily: "Inter_400Regular", color: c.text,
  },
  publishRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  previewBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
    borderRadius: 999, paddingVertical: 15, paddingHorizontal: 18,
    backgroundColor: c.card, borderWidth: 1, borderColor: c.border,
  },
  previewBtnText: { color: c.text, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  previewModalBackdrop: { flex: 1, backgroundColor: "rgba(8,6,18,0.97)", paddingHorizontal: 16 },
  previewModalTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 10 },
  previewModalTitle: { color: "#fff", fontSize: 17, fontFamily: "Inter_700Bold" },
  previewModalScroll: { gap: 14, paddingBottom: 16 },
  previewModalMedia: { width: "100%", borderRadius: 16, backgroundColor: "#000" },
  previewModalMetaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  previewModalMetaText: { color: "rgba(255,255,255,0.75)", fontSize: 13, fontFamily: "Inter_500Medium" },
  previewModalCaption: { color: "#fff", fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
  previewModalPublish: { marginTop: 4 },
  draftBanner: {
    flexDirection: "row", alignItems: "center", gap: 10,
    marginHorizontal: 20, marginBottom: 16, marginTop: -4,
    backgroundColor: c.card, borderRadius: 14, borderWidth: 1, borderColor: c.border,
    paddingHorizontal: 14, paddingVertical: 11,
  },
  draftBannerIcon: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: "#4C29B3",
    alignItems: "center", justifyContent: "center",
  },
  draftBannerTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text },
  draftBannerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 1 },
  draftBannerCta: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },
  captionInput: {
    backgroundColor: c.card, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14, minHeight: 80,
    fontSize: 15, fontFamily: "Inter_400Regular", color: c.text,
    borderWidth: 1, borderColor: c.border,
    textAlignVertical: "top", marginBottom: 16,
  },
  recFieldInput: {
    backgroundColor: c.card, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, fontFamily: "Inter_400Regular", color: c.text,
    borderWidth: 1, borderColor: c.border, marginBottom: 12,
  },
  recCatRow: { gap: 8, paddingRight: 4 },
  recCatChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
    backgroundColor: c.card, borderWidth: 1, borderColor: c.border,
  },
  recCatChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
  mentionBox: {
    marginTop: -8, marginBottom: 16,
    backgroundColor: c.card, borderRadius: 14,
    borderWidth: 1, borderColor: c.border,
    overflow: "hidden",
  },
  mentionEmpty: {
    fontSize: 14, fontFamily: "Inter_400Regular",
    color: c.text, padding: 16,
  },
  mentionRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: c.border,
  },
  mentionAvatar: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    backgroundColor: c.card,
  },
  mentionAvatarText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: c.text },
  mentionName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  mentionMeta: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.text, marginTop: 2 },
  mentionTag: { color: c.text, fontFamily: "Inter_600SemiBold" },
  hashtagTag: { color: c.primary, fontFamily: "Inter_600SemiBold" },
  hashtagHint: {
    flexDirection: "row", alignItems: "center", gap: 7,
    marginTop: -8, marginBottom: 16, paddingHorizontal: 4,
  },
  hashtagHintText: {
    flex: 1, fontSize: 12.5, fontFamily: "Inter_500Medium", color: c.primary, lineHeight: 17,
  },
  modalActionsRow: { flexDirection: "row", gap: 12 },
  modalActionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: c.card, borderRadius: 14, paddingVertical: 14,
    borderWidth: 1, borderColor: c.border,
  },
  modalActionText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },

  sheetGrabZone: { paddingTop: 4 },

  // Destination selector (multi-select)
  destList: { gap: 10 },
  destRow: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: c.card, borderRadius: 14,
    borderWidth: 1, borderColor: c.border,
    paddingVertical: 12, paddingHorizontal: 14,
  },
  destRowActive: { borderColor: c.primary, backgroundColor: "#F6F2FF" },
  destIconWrap: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: c.card,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: c.border,
  },
  destIconWrapActive: { backgroundColor: c.primary, borderColor: c.primary },
  destTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.2 },
  destSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.text, marginTop: 2 },
  destCheck: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: c.card,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: c.border,
  },
  destCheckOn: { backgroundColor: c.primary, borderColor: c.primary },
  destHint: {
    fontSize: 12, fontFamily: "Inter_500Medium", color: c.text,
    textAlign: "center", marginTop: 12, marginBottom: 4,
  },
  publishBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: c.primary, borderRadius: 14, paddingVertical: 14, marginTop: 16,
  },
  publishBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },

  // User post media
  userPostMedia: { width: "100%", aspectRatio: 3 / 4, borderRadius: 0, marginBottom: 0 },

  // Post card
  postCard: {
    width: "100%",
    marginBottom: 14,
    backgroundColor: c.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
    overflow: "hidden",
  },
  postHeader: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 16, paddingBottom: 12,
  },
  postAvatarPhoto: {
    width: 48, height: 48, borderRadius: 24, flexShrink: 0,
    borderWidth: 1, borderColor: c.border,
  },
  postAvatarGrad: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: "center", justifyContent: "center", flexShrink: 0,
    backgroundColor: c.card,
  },
  postAvatarText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text },
  postAvatarImg: { width: 48, height: 48, borderRadius: 24, flexShrink: 0 },
  postNames: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text, letterSpacing: -0.2 },
  postNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  postMetaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 },
  postLocationRow: { flexDirection: "row", alignItems: "center", gap: 3, flexShrink: 1 },
  postLocationText: { fontSize: 11, fontFamily: "Inter_500Medium", color: c.mutedForeground, flexShrink: 1 },
  postTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1, borderColor: c.border, flexShrink: 1 },
  postTagText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  postTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: c.text, flexShrink: 0 },
  postEmoji: { fontSize: 16, color: c.text }, // Swapped emoji uses in logic
  postDeleteBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    backgroundColor: c.card,
    borderWidth: 1, borderColor: c.border,
  },
  postContent: {
    fontSize: 15, fontFamily: "Inter_400Regular",
    color: c.text, lineHeight: 22,
    paddingHorizontal: 16, paddingBottom: 16,
  },

  // Media
  postMedia: {
    width: "100%",
    backgroundColor: activeColors().muted,
  },
  feedVideoWrap: { overflow: "hidden", backgroundColor: c.card },
  feedVideoSoundBtn: {
    position: "absolute",
    bottom: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  mediaVenueOverlay: {
    position: "absolute",
    bottom: 12, left: 16,
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: c.border,
  },
  mediaVenueText: {
    fontSize: 13, fontFamily: "Inter_500Medium", color: "#fff",
    maxWidth: 220,
  },

  // Venue chip (no-media fallback)
  venueRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: c.card, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: c.border,
    marginHorizontal: 16, marginBottom: 12,
  },
  venueText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },

  // Actions
  postActions: {
    flexDirection: "row", alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: c.border,
    paddingVertical: 14, paddingHorizontal: 16, gap: 0,
  },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginRight: 20 },
  actionBtnRight: { marginRight: 0, marginLeft: "auto" },
  actionCount: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },

  feedFooter: { alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  feedFooterLogo: { width: 64, height: 64 },

  // Ask the Community feed cards
  cfCard: {
    marginHorizontal: 16, marginBottom: 16, padding: 14,
    borderRadius: 14, borderWidth: 1, borderColor: c.border,
    backgroundColor: c.card,
  },
  cfBadgeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  cfBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(76,41,179,0.08)", borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4, flexShrink: 1,
  },
  cfBadgeText: { fontSize: 10.5, fontFamily: "Inter_600SemiBold", color: "#4C29B3", textTransform: "uppercase", letterSpacing: 0.4 },
  cfCatChip: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  cfCatText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  cfTitle: { fontSize: 15.5, fontFamily: "Inter_600SemiBold", color: c.foreground, marginTop: 10 },
  cfBody: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 4, lineHeight: 18 },
  cfFooter: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  cfAuthor: { flex: 1, fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  cfReplies: { flexDirection: "row", alignItems: "center", gap: 4 },
  cfRepliesText: { fontSize: 12, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  cfCta: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: c.primary },
  postPromoteBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    borderWidth: 1, borderColor: "#4C29B3", borderRadius: 9,
    paddingHorizontal: 8, paddingVertical: 5, marginRight: 10,
  },
  postPromoteText: { fontSize: 11.5, fontFamily: "Inter_600SemiBold", color: "#4C29B3" },

  feedEmpty: { alignItems: "center", justifyContent: "center", paddingHorizontal: 40, paddingTop: 56, paddingBottom: 40 },
  feedEmptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  feedEmptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  feedEmptySub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 22,
  },
  feedEmptyCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  feedEmptyCtaText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));
