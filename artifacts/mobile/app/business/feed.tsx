import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import HashtagSearch from "@/components/HashtagSearch";

import { useApp } from "@/context/AppContext";
import SponsoredCard, { buildAdPool, type AdUnit } from "@/components/SponsoredCard";
import { MOCK_SPONSORED } from "@/data/promotionData";
import MediaView from "@/components/MediaView";
import { fullscreenFit } from "@/utils/mediaFit";
import { useScreenFocused } from "@/hooks/useScreenFocused";
import MediaCarousel from "@/components/MediaCarousel";
import { BIZ, isImageUri, openWebsite, timeAgo } from "@/utils/businessUi";
import { persistMedia, pickMediaMulti, videoTooLong, alertVideoTooLong, MAX_VIDEO_SECONDS, type PickedMedia } from "@/utils/media";
import OwnershipCheckRow from "@/components/OwnershipCheckRow";
import { notify } from "@/utils/dialog";
import { addStrike, BUSINESS_OWNERSHIP_CONFIRM_TEXT, checkUploadAllowed, scanForCopyright } from "@/utils/contentPolicy";
import {
  COLLAB_TYPES,
  POST_TYPE_LABEL,
  POST_TYPE_META,
  getBusiness,
  type BusinessPollOption,
  type BusinessPost,
  type BusinessPostType,
} from "@/data/businessData";

const POST_TYPES: BusinessPostType[] = ["update", "product", "service", "offer", "collab", "swap", "story"];

/** Business feed page: a post or a full-page sponsored placement. */
type BizFeedItem = BusinessPost | { sponsoredAd: AdUnit; id: string };

interface PostBusinessInfo {
  name: string;
  industry?: string;
  location?: string;
  logoEmoji: string;
  logoImage?: string;
  website?: string;
  verified: boolean;
}

export default function BusinessFeedScreen() {
  const c = BIZ;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    profile,
    businessPosts,
    addBusinessPost,
    updateBusinessPost,
    deleteBusinessPost,
    addUserPost,
    addStorySegment,
    likedBusinessPosts,
    toggleBusinessLike,
    savedBusinessPosts,
    toggleBusinessSave,
    businessComments,
    addBusinessComment,
    voteBusinessPoll,
    businessPollVotes,
    canPublishBusiness,
    requestBusinessConnection,
    businessConnections,
    campaigns,
  } = useApp();

  const isBusiness = profile?.accountType === "business";
  const canPost = canPublishBusiness;

  const [composeOpen, setComposeOpen] = useState(false);
  // Business uploads require an ownership/licence confirmation (Content Policy).
  const [ownershipOk, setOwnershipOk] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [postType, setPostType] = useState<BusinessPostType>("update");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [postMedia, setPostMedia] = useState<PickedMedia[]>([]);
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productUrl, setProductUrl] = useState("");
  const [offerCode, setOfferCode] = useState("");
  const [offerValidUntil, setOfferValidUntil] = useState("");
  const [collabType, setCollabType] = useState<string>("");
  const [collabBudget, setCollabBudget] = useState("");
  const [swapOffering, setSwapOffering] = useState("");
  const [swapSeeking, setSwapSeeking] = useState("");
  const [swapTerms, setSwapTerms] = useState("");
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  // Feed is pre-selected: uploads share to the community feed unless opted out.
  // Posts only go where the user explicitly selects — nothing is pre-ticked.
  const [destinations, setDestinations] = useState({ profile: false, feed: false, story: false });
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");

  // Full-screen reels feed state
  const [activeId, setActiveId] = useState<string | null>(null);
  const screenFocused = useScreenFocused();
  const [listH, setListH] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const listRef = useRef<FlatList<BizFeedItem>>(null);
  const [headerH, setHeaderH] = useState(64);
  const feedViewCfgRef = useRef({ itemVisiblePercentThreshold: 60 });
  const onFeedViewRef = useRef(({ viewableItems }: { viewableItems: Array<{ item: BizFeedItem }> }) => {
    if (viewableItems.length > 0) setActiveId(viewableItems[0].item.id);
  });

  const params = useLocalSearchParams<{ compose?: string }>();
  const composeHandled = useRef(false);
  useEffect(() => {
    if (params.compose === "1" && !composeHandled.current && canPublishBusiness) {
      composeHandled.current = true;
      setComposeOpen(true);
    }
  }, [params.compose, canPublishBusiness]);

  const sortedPosts = useMemo(
    () => [...businessPosts].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [businessPosts],
  );

  // Sponsored pages interleaved after every 4th post (dark full-page card).
  const adPool = useMemo(() => buildAdPool(campaigns, MOCK_SPONSORED), [campaigns]);
  const feedItems: BizFeedItem[] = useMemo(() => {
    const out: BizFeedItem[] = [];
    let ai = 0;
    sortedPosts.forEach((p, i) => {
      out.push(p);
      if ((i + 1) % 4 === 0 && ai < adPool.length) {
        out.push({ sponsoredAd: adPool[ai], id: "sponsored:" + adPool[ai].id });
        ai++;
      }
    });
    return out;
  }, [sortedPosts, adPool]);

  function resolvePostBusiness(post: BusinessPost): PostBusinessInfo {
    if (post.businessId === "me") {
      const biz = profile?.business;
      const logoIsImage = isImageUri(biz?.logo);
      return {
        name: biz?.name ?? profile?.accountName ?? "Your Business",
        industry: biz?.industry,
        location: biz?.location,
        logoEmoji: logoIsImage ? "💼" : (biz?.logo ?? "💼"),
        logoImage: logoIsImage ? biz?.logo : undefined,
        website: biz?.website,
        verified: !!biz?.verified,
      };
    }
    const biz = getBusiness(post.businessId);
    return {
      name: biz?.name ?? "Business",
      industry: biz?.industry,
      location: biz?.location,
      logoEmoji: biz?.logoEmoji ?? "💼",
      website: biz?.website,
      verified: !!biz?.verified,
    };
  }

  function openBusiness(businessId: string) {
    Haptics.selectionAsync();
    if (businessId === "me") {
      router.push("/(tabs)/profile" as any);
      return;
    }
    const coupleId = getBusiness(businessId)?.coupleId;
    if (coupleId) router.push(`/couple/${coupleId}` as any);
  }

  function handleStartPost() {
    Haptics.selectionAsync();
    if (!canPublishBusiness) {
      Alert.alert(
        "Premium businesses only",
        "Posting on the Business Hub requires a Premium business account. Upgrade to Premium in the Business Hub.",
      );
      return;
    }
    setComposeOpen(true);
  }

  function handleEditPost(post: BusinessPost) {
    Haptics.selectionAsync();
    setEditingId(post.id);
    setPostType(post.type);
    setTitle(post.title);
    setBody(post.body);
    setPostMedia(
      post.mediaItems?.length
        ? post.mediaItems
        : post.video
          ? [{ uri: post.video, kind: "video" }]
          : post.image
            ? [{ uri: post.image, kind: "image" }]
            : [],
    );
    setProductName(post.product?.name ?? "");
    setProductPrice(post.product?.price ?? "");
    setProductUrl(post.product?.url ?? "");
    setOfferCode(post.offer?.code ?? "");
    setOfferValidUntil(post.offer?.validUntil ?? "");
    setCollabType(post.collab?.collabType ?? "");
    setCollabBudget(post.collab?.budget ?? "");
    setSwapOffering(post.swap?.offering ?? "");
    setSwapSeeking(post.swap?.seeking ?? "");
    setSwapTerms(post.swap?.terms ?? "");
    setPollEnabled(!!post.poll?.length);
    setPollOptions(post.poll?.length ? post.poll.map((o) => o.label) : ["", ""]);
    setDestinations({ profile: !!post.onProfile, feed: false, story: false });
    setComposeOpen(true);
  }

  function confirmDeletePost(post: BusinessPost) {
    Alert.alert(
      "Delete post?",
      "This removes the post from the Business Hub feed. This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteBusinessPost(post.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ],
    );
  }

  function handlePostMenu(post: BusinessPost) {
    Haptics.selectionAsync();
    Alert.alert("Manage post", post.title || undefined, [
      { text: "Edit post", onPress: () => handleEditPost(post) },
      {
        text: "Promote post",
        onPress: () =>
          router.push(
            `/promote?type=business&id=${post.id}&title=${encodeURIComponent(
              (post.title || post.body).slice(0, 60),
            )}&image=${encodeURIComponent(
              post.mediaItems?.find((m) => m.kind === "image")?.uri ??
                (isImageUri(post.image) ? post.image! : ""),
            )}` as any,
          ),
      },
      { text: "Delete post", style: "destructive", onPress: () => confirmDeletePost(post) },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  function resetCompose() {
    setEditingId(null);
    setPostType("update");
    setTitle("");
    setBody("");
    setPostMedia([]);
    setProductName("");
    setProductPrice("");
    setProductUrl("");
    setOfferCode("");
    setOfferValidUntil("");
    setCollabType("");
    setCollabBudget("");
    setSwapOffering("");
    setSwapSeeking("");
    setSwapTerms("");
    setPollEnabled(false);
    setPollOptions(["", ""]);
    // Feed stays pre-selected for the next new post (share-by-default).
    setDestinations({ profile: false, feed: false, story: false });
  }

  function selectPostType(t: BusinessPostType) {
    Haptics.selectionAsync();
    setPostType(t);
    if (t !== "update") setPollEnabled(false);
    if (t !== "product" && t !== "service") {
      setProductName("");
      setProductPrice("");
      setProductUrl("");
    }
    if (t !== "offer") {
      setOfferCode("");
      setOfferValidUntil("");
    }
    if (t !== "collab") {
      setCollabType("");
      setCollabBudget("");
    }
    if (t !== "swap") {
      setSwapOffering("");
      setSwapSeeking("");
      setSwapTerms("");
    }
  }

  function closeCompose() {
    setComposeOpen(false);
    setOwnershipOk(false);
    resetCompose();
  }

  async function pickPostImageFrom(source: "camera" | "library") {
    try {
      if (source === "camera") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert("Camera access needed", "Enable camera access for DuoDate in your device settings to take a photo.");
          return;
        }
        const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 });
        if (!result.canceled && result.assets[0]?.uri) {
          const a = result.assets[0];
          setPostMedia((prev) => [
            ...prev,
            {
              uri: persistMedia(a.uri),
              kind: "image",
              // Keep intrinsic dims so the feed can auto-fit (see utils/mediaFit).
              ...(a.width && a.height && a.width > 0 && a.height > 0
                ? { width: a.width, height: a.height }
                : null),
            },
          ]);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        return;
      }
      const picked = await pickMediaMulti();
      if (picked.length) {
        setPostMedia((prev) => [...prev, ...picked]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (_) {}
  }

  function removePostMediaAt(index: number) {
    Haptics.selectionAsync();
    setPostMedia((prev) => prev.filter((_, i) => i !== index));
  }

  function handleAddPostImage() {
    Haptics.selectionAsync();
    if (Platform.OS === "web") {
      pickPostImageFrom("library");
      return;
    }
    Alert.alert("Add a photo", "Add a photo to your post.", [
      { text: "Take Photo", onPress: () => pickPostImageFrom("camera") },
      { text: "Choose from Library", onPress: () => pickPostImageFrom("library") },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  async function handleAddPostVideo() {
    Haptics.selectionAsync();
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["videos"],
        quality: 0.8,
        videoMaxDuration: MAX_VIDEO_SECONDS,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        if (videoTooLong(result.assets[0])) {
          alertVideoTooLong();
          return;
        }
        const a = result.assets[0];
        setPostMedia((prev) => [
          ...prev,
          {
            uri: persistMedia(a.uri),
            kind: "video",
            // Keep intrinsic dims so the feed can auto-fit (see utils/mediaFit).
            ...(a.width && a.height && a.width > 0 && a.height > 0
              ? { width: a.width, height: a.height }
              : null),
          },
        ]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (_) {}
  }

  function handleMessageBusiness(post: BusinessPost) {
    Haptics.selectionAsync();
    if (post.businessId === "me") return;
    // Chat is open to everyone. Connecting is business-only, so the connection
    // request is a no-op for non-business viewers (guarded in context).
    if (businessConnections[post.businessId] !== "connected") requestBusinessConnection(post.businessId);
    router.push(`/chat/${post.businessId}` as any);
  }

  const canSubmit = (() => {
    if (!ownershipOk) return false;
    if (!title.trim() || !body.trim()) return false;
    if (postType === "product") return !!productName.trim();
    if (postType === "swap") return !!swapOffering.trim() && !!swapSeeking.trim();
    if (pollEnabled) return pollOptions.filter((o) => o.trim()).length >= 2;
    return true;
  })();

  async function handleSubmitPost() {
    if (!canSubmit) return;
    // Central strike-ladder guard (see Moderation Centre).
    const guard = await checkUploadAllowed();
    if (!guard.allowed) {
      notify("Upload restricted", guard.reason);
      return;
    }
    // Simulated copyright scan on business content (see Content Policy).
    const scan = scanForCopyright(`${title} ${body}`);
    if (scan.flagged) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      addStrike(`Business post flagged for copyright ("${scan.term}")`);
      notify(
        "Upload blocked",
        "This looks like copyrighted media your business may not have rights to share. A strike has been recorded — see the Moderation Centre in Settings.",
      );
      return;
    }
    if (!canPost) {
      Alert.alert(
        "Premium businesses only",
        "Posting on the Business Hub requires a Premium business account. Upgrade to Premium in the Business Hub.",
      );
      return;
    }
    if ((destinations.feed || destinations.story) && !postMedia.length) {
      Alert.alert("Add media", "Sharing to your Community Feed or Live Story needs a photo or video. Add one, or turn those options off.");
      return;
    }

    let product;
    let poll: BusinessPollOption[] | undefined;
    let offer: { code?: string; validUntil?: string } | undefined;
    let collab: { lookingFor: string; budget?: string; collabType?: string } | undefined;
    let swap: { offering: string; seeking: string; terms?: string } | undefined;

    if (postType === "product" || postType === "service") {
      const name = productName.trim() || title.trim();
      if (name || productPrice.trim() || productUrl.trim()) {
        product = {
          name,
          price: productPrice.trim() || undefined,
          url: productUrl.trim() || undefined,
        };
      }
    } else if (postType === "offer") {
      if (offerCode.trim() || offerValidUntil.trim()) {
        offer = {
          code: offerCode.trim() || undefined,
          validUntil: offerValidUntil.trim() || undefined,
        };
      }
    } else if (postType === "collab") {
      collab = {
        lookingFor: title.trim(),
        budget: collabBudget.trim() || undefined,
        collabType: collabType || undefined,
      };
    } else if (postType === "swap") {
      swap = {
        offering: swapOffering.trim(),
        seeking: swapSeeking.trim(),
        terms: swapTerms.trim() || undefined,
      };
    }

    if (pollEnabled) {
      poll = pollOptions
        .map((o) => o.trim())
        .filter(Boolean)
        .map((label, i) => ({ id: `o${i + 1}`, label, votes: 0 }));
    }

    const mediaItems = postMedia.map((m) => ({ uri: m.uri, kind: m.kind, width: m.width, height: m.height }));
    const firstMedia = mediaItems[0];
    const imageField = firstMedia?.kind === "image" ? firstMedia.uri : undefined;
    const videoField = firstMedia?.kind === "video" ? firstMedia.uri : undefined;

    if (editingId) {
      updateBusinessPost(editingId, {
        type: postType,
        title: title.trim(),
        body: body.trim(),
        image: imageField,
        video: videoField,
        mediaItems,
        onProfile: destinations.profile,
        product,
        poll,
        offer,
        collab,
        swap,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      closeCompose();
      return;
    }

    addBusinessPost({
      type: postType,
      title: title.trim(),
      body: body.trim(),
      image: imageField,
      video: videoField,
      mediaItems,
      onProfile: destinations.profile,
      product,
      poll,
      offer,
      collab,
      swap,
    });
    const sharedMedia: { uri: string; kind: "image" | "video"; width?: number; height?: number } | null = firstMedia ?? null;
    if (destinations.feed && sharedMedia) {
      addUserPost({
        caption: [title.trim(), body.trim()].filter(Boolean).join("\n\n"),
        media: sharedMedia,
        mediaItems: mediaItems.length > 1 ? mediaItems : undefined,
      });
    }
    if (destinations.story && sharedMedia) {
      // Share every selected item as its own story segment.
      mediaItems.forEach((m) => addStorySegment(m));
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeCompose();
  }


  function openComments(postId: string) {
    Haptics.selectionAsync();
    setCommentDraft("");
    setCommentPostId(postId);
  }

  function handleSendComment() {
    if (!commentPostId || !commentDraft.trim()) return;
    addBusinessComment(commentPostId, commentDraft.trim());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCommentDraft("");
  }

  const topPad = Platform.OS === "web" ? 52 : insets.top;

  const renderBizPost = ({ item }: { item: BizFeedItem }) => {
    if ("sponsoredAd" in item) {
      return (
        <View style={{ height: listH, justifyContent: "center", backgroundColor: "#0A0020" }}>
          <SponsoredCard ad={item.sponsoredAd} dark />
        </View>
      );
    }
    const post = item;
    const biz = resolvePostBusiness(post);
    const liked = likedBusinessPosts.includes(post.id);
    const saved = savedBusinessPosts.includes(post.id);
    const likeCount = post.likes + (liked ? 1 : 0);
    const commentCount = post.comments + (businessComments[post.id]?.length ?? 0);
    const myVote = businessPollVotes[post.id];
    const pollTotal = post.poll?.reduce((sum, o) => sum + o.votes, 0) ?? 0;
    const isActive = screenFocused && activeId === post.id;
    const isMine = post.businessId === "me";

    const media: { uri: string; kind: "image" | "video"; width?: number; height?: number }[] =
      post.mediaItems && post.mediaItems.length > 0
        ? post.mediaItems.map((m) => ({ uri: m.uri, kind: m.kind, width: m.width, height: m.height }))
        : isImageUri(post.video)
          ? [{ uri: post.video!, kind: "video" }]
          : isImageUri(post.image)
            ? [{ uri: post.image!, kind: "image" }]
            : [];

    return (
      <View style={[bf.card, { height: listH }]}>
        <BizMedia media={media} isActive={isActive} gradient={post.gradient} topInset={topPad + 4 + headerH} />

        <LinearGradient colors={["rgba(0,0,0,0.55)", "transparent"]} style={bf.topScrim} pointerEvents="none" />
        <LinearGradient colors={["transparent", "rgba(0,0,0,0.82)"]} style={bf.bottomScrim} pointerEvents="none" />

        {/* Right rail */}
        <View style={[bf.rail, { bottom: insets.bottom + 150 }]}>
          <BizRail icon="heart" label={String(likeCount)} active={liked} onPress={() => { Haptics.selectionAsync(); toggleBusinessLike(post.id); }} />
          <BizRail icon="message-circle" label={String(commentCount)} onPress={() => openComments(post.id)} />
          {!isMine ? (
            <BizRail icon="send" label="Message" onPress={() => handleMessageBusiness(post)} />
          ) : null}
          <BizRail icon="bookmark" label="Save" active={saved} onPress={() => { Haptics.selectionAsync(); toggleBusinessSave(post.id); }} />
          {isMine ? (
            <BizRail icon="more-horizontal" label="Edit" onPress={() => handlePostMenu(post)} />
          ) : null}
        </View>

        {/* Bottom info */}
        <View style={[bf.info, { bottom: insets.bottom + 24 }]}>
          <View style={bf.kindRow}>
            <View style={bf.kindPill}>
              <Text style={bf.kindPillText}>{POST_TYPE_LABEL[post.type]}</Text>
            </View>
            <Text style={bf.timeText}>{timeAgo(post.timestamp)}</Text>
          </View>

          <TouchableOpacity style={bf.bizRow} activeOpacity={0.8} onPress={() => openBusiness(post.businessId)}>
            <View style={bf.bizLogo}>
              {biz.logoImage ? (
                <Image source={{ uri: biz.logoImage }} style={bf.bizLogoImg} resizeMode="contain" />
              ) : (
                <Text style={bf.bizLogoEmoji}>{biz.logoEmoji}</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <View style={bf.bizNameRow}>
                <Text style={bf.bizName} numberOfLines={1}>{biz.name}</Text>
                {biz.verified && <Feather name="check-circle" size={13} color="#fff" />}
              </View>
              {[biz.industry, biz.location].filter(Boolean).length > 0 ? (
                <Text style={bf.bizMeta} numberOfLines={1}>{[biz.industry, biz.location].filter(Boolean).join(" · ")}</Text>
              ) : null}
            </View>
          </TouchableOpacity>

          <Text style={bf.title} numberOfLines={2}>{post.title}</Text>
          {post.body ? <Text style={bf.body} numberOfLines={3}>{post.body}</Text> : null}

          {/* Type-specific chips */}
          <View style={bf.chipRow}>
            {post.product?.price ? (
              <View style={bf.chip}><Feather name="tag" size={11} color="#fff" /><Text style={bf.chipText} numberOfLines={1}>{post.product.price}</Text></View>
            ) : null}
            {post.product?.name ? (
              <View style={bf.chip}><Feather name={post.type === "service" ? "briefcase" : "shopping-bag"} size={11} color="#fff" /><Text style={bf.chipText} numberOfLines={1}>{post.product.name}</Text></View>
            ) : null}
            {post.offer?.code ? (
              <View style={bf.chip}><Feather name="gift" size={11} color="#fff" /><Text style={bf.chipText} numberOfLines={1}>Code {post.offer.code}</Text></View>
            ) : null}
            {post.collab?.lookingFor ? (
              <View style={bf.chip}><Feather name="git-merge" size={11} color="#fff" /><Text style={bf.chipText} numberOfLines={1}>{post.collab.lookingFor}</Text></View>
            ) : null}
            {post.collab?.budget ? (
              <View style={bf.chip}><Feather name="dollar-sign" size={11} color="#fff" /><Text style={bf.chipText} numberOfLines={1}>{post.collab.budget}</Text></View>
            ) : null}
            {post.swap?.offering ? (
              <View style={bf.chip}><Feather name="repeat" size={11} color="#fff" /><Text style={bf.chipText} numberOfLines={1}>Gives {post.swap.offering}</Text></View>
            ) : null}
            {post.swap?.seeking ? (
              <View style={bf.chip}><Feather name="arrow-down-left" size={11} color="#fff" /><Text style={bf.chipText} numberOfLines={1}>Wants {post.swap.seeking}</Text></View>
            ) : null}
          </View>

          {/* Product / service link */}
          {post.product?.url ? (
            <TouchableOpacity style={bf.linkRow} activeOpacity={0.8} onPress={() => { Haptics.selectionAsync(); openWebsite(post.product?.url); }}>
              <Feather name="external-link" size={13} color="#fff" />
              <Text style={bf.linkText} numberOfLines={1}>{post.type === "service" ? "Book / enquire" : post.product.url.replace(/^https?:\/\//, "")}</Text>
            </TouchableOpacity>
          ) : biz.website ? (
            <TouchableOpacity style={bf.linkRow} activeOpacity={0.8} onPress={() => { Haptics.selectionAsync(); openWebsite(biz.website); }}>
              <Feather name="globe" size={13} color="#fff" />
              <Text style={bf.linkText} numberOfLines={1}>{biz.website.replace(/^https?:\/\//, "")}</Text>
            </TouchableOpacity>
          ) : null}

          {/* Poll */}
          {post.poll ? (
            <View style={bf.poll}>
              {post.poll.map((opt) => {
                const pct = pollTotal > 0 ? Math.round((opt.votes / pollTotal) * 100) : 0;
                const voted = myVote === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    activeOpacity={myVote ? 1 : 0.85}
                    disabled={!!myVote}
                    onPress={() => { Haptics.selectionAsync(); voteBusinessPoll(post.id, opt.id); }}
                    style={bf.pollRow}
                  >
                    {myVote ? <View style={[bf.pollFill, { width: `${pct}%`, backgroundColor: voted ? "rgba(255,255,255,0.32)" : "rgba(255,255,255,0.16)" }]} /> : null}
                    <View style={bf.pollRowInner}>
                      <Text style={bf.pollLabel} numberOfLines={1}>{opt.label}</Text>
                      {myVote ? <Text style={bf.pollPct}>{pct}%</Text> : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
              <Text style={bf.pollMeta}>{pollTotal} {pollTotal === 1 ? "vote" : "votes"}{myVote ? " · You voted" : " · Tap to vote"}</Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  const hasPosts = sortedPosts.length > 0;

  return (
    <View style={[s.container, { backgroundColor: hasPosts ? "#0A0020" : c.background }]}>
      {hasPosts ? (
        <FlatList
          ref={listRef}
          data={feedItems}
          keyExtractor={(p) => p.id}
          style={StyleSheet.absoluteFill}
          onLayout={(e) => setListH(e.nativeEvent.layout.height)}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          extraData={`${activeId}:${listH}:${likedBusinessPosts.length}:${savedBusinessPosts.length}`}
          getItemLayout={(_, i) => ({ length: listH, offset: listH * i, index: i })}
          onScrollToIndexFailed={({ index }) => {
            setTimeout(() => listRef.current?.scrollToIndex({ index, animated: false }), 250);
          }}
          onViewableItemsChanged={onFeedViewRef.current}
          viewabilityConfig={feedViewCfgRef.current}
          windowSize={5}
          maxToRenderPerBatch={3}
          removeClippedSubviews
          renderItem={renderBizPost}
        />
      ) : (
        <View style={[bf.empty, StyleSheet.absoluteFill, { justifyContent: "center" }]}>
          <Feather name="briefcase" size={26} color={c.primary} />
          <Text style={[bf.emptyText, { color: c.mutedForeground }]}>No business posts yet.</Text>
        </View>
      )}

      {/* Floating header */}
      <View
        style={[s.header, { top: topPad + 4 }]}
        pointerEvents="box-none"
        onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)}
      >
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#15101F" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[s.headerTitle, hasPosts && s.headerTitleOnMedia]} numberOfLines={1}>Business Feed</Text>
          <Text style={[s.headerSub, hasPosts && s.headerSubOnMedia]} numberOfLines={1}>Updates, products & polls</Text>
        </View>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => {
            Haptics.selectionAsync();
            setSearchOpen(true);
          }}
          activeOpacity={0.8}
        >
          <Feather name="search" size={19} color="#15101F" />
        </TouchableOpacity>
      </View>

      <HashtagSearch
        visible={searchOpen}
        onClose={() => setSearchOpen(false)}
        placeholder="Search hashtags #"
        sponsored={adPool[0]}
        posts={sortedPosts.map((p) => ({
          id: p.id,
          title: resolvePostBusiness(p).name,
          text: `${p.title} ${p.body}`.trim(),
          tag: POST_TYPE_META[p.type]?.label,
        }))}
        onSelect={(id) => {
          const idx = feedItems.findIndex((p) => p.id === id);
          setSearchOpen(false);
          if (idx >= 0) {
            requestAnimationFrame(() => listRef.current?.scrollToIndex({ index: idx, animated: false }));
          }
        }}
      />

      {isBusiness ? (
        <TouchableOpacity style={[bf.fab, { bottom: insets.bottom + 24, backgroundColor: c.primary }]} onPress={handleStartPost} activeOpacity={0.9}>
          <Feather name={canPublishBusiness ? "plus" : "lock"} size={24} color="#fff" />
        </TouchableOpacity>
      ) : null}

      {/* ── Compose (modal) ──────────────────────────────────────── */}
      <Modal visible={composeOpen} animationType="slide" onRequestClose={closeCompose}>
        <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top }}>
          <ScrollView
            contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
              <View style={[s.composeCard, { backgroundColor: c.card, borderColor: "#000000"}]}>
                <View style={s.composeHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.composeTitle, { color: c.foreground }]}>{editingId ? "Edit post" : "Create a post"}</Text>
                    <Text style={[s.composeSubtitle, { color: c.mutedForeground }]}>
                      {editingId ? "Update your Business Hub post" : "Share to the Business Hub feed"}
                    </Text>
                  </View>
                  <TouchableOpacity style={[s.composeClose, { borderColor: "#000000"}]} onPress={closeCompose} activeOpacity={0.8} hitSlop={8}>
                    <Feather name="x" size={18} color={c.mutedForeground} />
                  </TouchableOpacity>
                </View>

                {/* Post type picker */}
                <Text style={[s.fieldLabel, { color: c.foreground }]}>Post type</Text>
                <View style={s.typeGrid}>
                  {POST_TYPES.map((t) => {
                    const meta = POST_TYPE_META[t];
                    const sel = postType === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[
                          s.typeCard,
                          { borderColor: sel ? c.primary : "#000000", backgroundColor: sel ? c.primary + "10" : c.card },
                        ]}
                        onPress={() => selectPostType(t)}
                        activeOpacity={0.85}
                      >
                        <View style={[s.typeCardIcon, { backgroundColor: sel ? c.primary : c.muted }]}>
                          <Feather name={meta.icon as keyof typeof Feather.glyphMap} size={16} color={sel ? "#fff" : c.mutedForeground} />
                        </View>
                        <Text style={[s.typeCardLabel, { color: sel ? c.primary : c.foreground }]}>{meta.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <Text style={[s.typeHint, { color: c.mutedForeground }]}>{POST_TYPE_META[postType].hint}</Text>

                {/* Title + body */}
                <TextInput
                  style={[s.input, { backgroundColor: c.muted, color: c.foreground, borderColor: "#000000"}]}
                  placeholder={
                    postType === "collab" ? "What are you looking for?"
                    : postType === "offer" ? "Offer headline (e.g. 2-for-1 weekends)"
                    : postType === "story" ? "Story title"
                    : postType === "product" ? "Product headline"
                    : postType === "service" ? "Service headline"
                    : postType === "swap" ? "Swap headline (e.g. photos for social content)"
                    : "Title"
                  }
                  placeholderTextColor={c.mutedForeground}
                  value={title}
                  onChangeText={setTitle}
                  maxLength={80}
                />
                <View>
                  <TextInput
                    style={[s.input, s.inputMulti, { backgroundColor: c.muted, color: c.foreground, borderColor: "#000000"}]}
                    placeholder={
                      postType === "collab" ? "Tell duos about the collaboration… add #hashtags"
                      : postType === "offer" ? "Describe the offer and how to redeem it… add #hashtags"
                      : postType === "story" ? "Share your journey… add #hashtags"
                      : postType === "swap" ? "Describe the swap and why it's a fair trade… add #hashtags"
                      : "What would you like to share? Add a few #hashtags"
                    }
                    placeholderTextColor={c.mutedForeground}
                    value={body}
                    onChangeText={setBody}
                    multiline
                    maxLength={400}
                  />
                  <Text style={[s.charCount, { color: c.mutedForeground }]}>{body.length}/400</Text>
                </View>

                {/* Product / Service details */}
                {postType === "product" || postType === "service" ? (
                  <View style={[s.fieldGroup, { borderColor: "#000000", backgroundColor: c.muted }]}>
                    <Text style={[s.fieldGroupLabel, { color: c.foreground }]}>
                      {postType === "service" ? "Service details" : "Product details"}
                    </Text>
                    <TextInput
                      style={[s.input, { backgroundColor: c.card, color: c.foreground, borderColor: "#000000"}]}
                      placeholder={postType === "service" ? "Service name (optional)" : "Product name"}
                      placeholderTextColor={c.mutedForeground}
                      value={productName}
                      onChangeText={setProductName}
                      maxLength={60}
                    />
                    <View style={s.rowGap}>
                      <TextInput
                        style={[s.input, { flex: 1, backgroundColor: c.card, color: c.foreground, borderColor: "#000000"}]}
                        placeholder={postType === "service" ? "From £…" : "Price (e.g. £45)"}
                        placeholderTextColor={c.mutedForeground}
                        value={productPrice}
                        onChangeText={setProductPrice}
                        maxLength={20}
                      />
                      <TextInput
                        style={[s.input, { flex: 1.4, backgroundColor: c.card, color: c.foreground, borderColor: "#000000"}]}
                        placeholder={postType === "service" ? "Booking link" : "Link (optional)"}
                        placeholderTextColor={c.mutedForeground}
                        value={productUrl}
                        onChangeText={setProductUrl}
                        autoCapitalize="none"
                      />
                    </View>
                  </View>
                ) : null}

                {/* Offer details */}
                {postType === "offer" ? (
                  <View style={[s.fieldGroup, { borderColor: "#000000", backgroundColor: c.muted }]}>
                    <Text style={[s.fieldGroupLabel, { color: c.foreground }]}>Offer details</Text>
                    <View style={s.rowGap}>
                      <TextInput
                        style={[s.input, { flex: 1, backgroundColor: c.card, color: c.foreground, borderColor: "#000000"}]}
                        placeholder="Promo code (optional)"
                        placeholderTextColor={c.mutedForeground}
                        value={offerCode}
                        onChangeText={(t) => setOfferCode(t.toUpperCase())}
                        autoCapitalize="characters"
                        maxLength={20}
                      />
                      <TextInput
                        style={[s.input, { flex: 1, backgroundColor: c.card, color: c.foreground, borderColor: "#000000"}]}
                        placeholder="Valid until (e.g. Sun)"
                        placeholderTextColor={c.mutedForeground}
                        value={offerValidUntil}
                        onChangeText={setOfferValidUntil}
                        maxLength={24}
                      />
                    </View>
                  </View>
                ) : null}

                {/* Collaboration details */}
                {postType === "collab" ? (
                  <View style={[s.fieldGroup, { borderColor: "#000000", backgroundColor: c.muted }]}>
                    <Text style={[s.fieldGroupLabel, { color: c.foreground }]}>What kind of partner?</Text>
                    <View style={s.collabTypeWrap}>
                      {COLLAB_TYPES.map((ct) => {
                        const sel = collabType === ct;
                        return (
                          <TouchableOpacity
                            key={ct}
                            style={[s.collabChip, { backgroundColor: sel ? c.primary + "15" : c.card, borderColor: sel ? c.primary : "#000000"}]}
                            onPress={() => { Haptics.selectionAsync(); setCollabType(sel ? "" : ct); }}
                            activeOpacity={0.85}
                          >
                            <Text style={[s.collabChipText, { color: sel ? c.primary : c.mutedForeground }]}>{ct}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    <TextInput
                      style={[s.input, s.inputExample, { backgroundColor: c.card, color: c.foreground, borderColor: "#000000"}]}
                      placeholder="Budget (optional, e.g. £300 or rev-share)"
                      placeholderTextColor={c.mutedForeground}
                      value={collabBudget}
                      onChangeText={setCollabBudget}
                      maxLength={30}
                    />
                  </View>
                ) : null}

                {/* Service swap details */}
                {postType === "swap" ? (
                  <View style={[s.fieldGroup, { borderColor: "#000000", backgroundColor: c.muted }]}>
                    <Text style={[s.fieldGroupLabel, { color: c.foreground }]}>Swap details</Text>
                    <View style={s.swapFieldRow}>
                      <Feather name="arrow-up-circle" size={14} color={c.green} />
                      <Text style={[s.swapFieldTag, { color: c.green }]}>You give</Text>
                    </View>
                    <TextInput
                      style={[s.input, s.inputExample, { backgroundColor: c.card, color: c.foreground, borderColor: "#000000"}]}
                      placeholder="Service you're offering (e.g. 2hr photo session)"
                      placeholderTextColor={c.mutedForeground}
                      value={swapOffering}
                      onChangeText={setSwapOffering}
                      maxLength={80}
                    />
                    <View style={s.swapFieldRow}>
                      <Feather name="arrow-down-circle" size={14} color={c.primary} />
                      <Text style={[s.swapFieldTag, { color: c.primary }]}>You want</Text>
                    </View>
                    <TextInput
                      style={[s.input, s.inputExample, { backgroundColor: c.card, color: c.foreground, borderColor: "#000000"}]}
                      placeholder="Service you want in return (e.g. a month of content)"
                      placeholderTextColor={c.mutedForeground}
                      value={swapSeeking}
                      onChangeText={setSwapSeeking}
                      maxLength={80}
                    />
                    <TextInput
                      style={[s.input, s.inputExample, { backgroundColor: c.card, color: c.foreground, borderColor: "#000000"}]}
                      placeholder="Terms (optional, e.g. flexible timing)"
                      placeholderTextColor={c.mutedForeground}
                      value={swapTerms}
                      onChangeText={setSwapTerms}
                      maxLength={50}
                    />
                  </View>
                ) : null}

                {/* Poll (Update only) */}
                {postType === "update" ? (
                  <TouchableOpacity
                    style={[s.pollToggle, { borderColor: pollEnabled ? c.primary : "#000000", backgroundColor: pollEnabled ? c.primary + "0D" : c.muted }]}
                    onPress={() => { Haptics.selectionAsync(); setPollEnabled((v) => !v); }}
                    activeOpacity={0.85}
                  >
                    <Feather name="bar-chart-2" size={16} color={pollEnabled ? c.primary : c.mutedForeground} />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.pollToggleText, { color: pollEnabled ? c.primary : c.foreground }]}>Add a poll</Text>
                      <Text style={[s.pollToggleHint, { color: c.mutedForeground }]}>Let duos vote on an option</Text>
                    </View>
                    <View style={[s.switchTrack, { backgroundColor: pollEnabled ? c.primary : "rgba(0,0,0,0.15)"}]}>
                      <View style={[s.switchThumb, { alignSelf: pollEnabled ? "flex-end" : "flex-start" }]} />
                    </View>
                  </TouchableOpacity>
                ) : null}

                {postType === "update" && pollEnabled ? (
                  <View style={{ gap: 10 }}>
                    {pollOptions.map((opt, i) => (
                      <View key={i} style={s.rowGap}>
                        <TextInput
                          style={[s.input, { flex: 1, backgroundColor: c.muted, color: c.foreground, borderColor: "#000000"}]}
                          placeholder={`Option ${i + 1}`}
                          placeholderTextColor={c.mutedForeground}
                          value={opt}
                          onChangeText={(t) => setPollOptions((prev) => prev.map((o, idx) => (idx === i ? t : o)))}
                          maxLength={40}
                        />
                        {pollOptions.length > 2 ? (
                          <TouchableOpacity
                            style={[s.pollRemove, { borderColor: "#000000"}]}
                            onPress={() => { Haptics.selectionAsync(); setPollOptions((prev) => prev.filter((_, idx) => idx !== i)); }}
                          >
                            <Feather name="x" size={16} color={c.mutedForeground} />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    ))}
                    {pollOptions.length < 4 ? (
                      <TouchableOpacity
                        style={[s.addOptBtn, { borderColor: "#000000"}]}
                        onPress={() => { Haptics.selectionAsync(); setPollOptions((prev) => [...prev, ""]); }}
                      >
                        <Feather name="plus" size={15} color={c.primary} />
                        <Text style={[s.addOptText, { color: c.primary }]}>Add option</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ) : null}

                {postMedia.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={s.postMediaStrip}
                    contentContainerStyle={s.postMediaStripContent}
                  >
                    {postMedia.map((m, i) => (
                      <View key={m.uri + i} style={s.postMediaThumbWrap}>
                        <MediaView uri={m.uri} kind={m.kind} style={s.postMediaThumb} contentFit="cover" controls={false} paused />
                        <TouchableOpacity style={s.postMediaThumbRemove} onPress={() => removePostMediaAt(i)} hitSlop={8} activeOpacity={0.85}>
                          <Feather name="x" size={13} color="#fff" />
                        </TouchableOpacity>
                        {m.kind === "video" && (
                          <View style={s.postMediaThumbVideo}>
                            <Feather name="play" size={11} color="#fff" />
                          </View>
                        )}
                      </View>
                    ))}
                  </ScrollView>
                )}
                <View style={s.rowGap}>
                  <TouchableOpacity style={[s.addPhotoBtn, { flex: 1, borderColor: "#000000", backgroundColor: c.muted }]} onPress={handleAddPostImage} activeOpacity={0.85}>
                    <Feather name="image" size={18} color={c.primary} />
                    <Text style={[s.addPhotoText, { color: c.mutedForeground }]}>{postMedia.length ? "Add photos" : "Photo"}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.addPhotoBtn, { flex: 1, borderColor: "#000000", backgroundColor: c.muted }]} onPress={handleAddPostVideo} activeOpacity={0.85}>
                    <Feather name="video" size={18} color={c.primary} />
                    <Text style={[s.addPhotoText, { color: c.mutedForeground }]}>Video</Text>
                  </TouchableOpacity>
                </View>

                <Text style={[s.shareLabel, { color: c.foreground }]}>Also share to</Text>
                <View style={s.destRow}>
                  {([
                    { key: "profile", icon: "user", label: "Profile" },
                    { key: "feed", icon: "globe", label: "Community Feed" },
                    { key: "story", icon: "radio", label: "Live Story" },
                  ] as const)
                    // Edits update the Hub post in place — re-sharing to the
                    // Community Feed or Live Story isn't supported, so only
                    // the Profile flag is offered when editing.
                    .filter((d) => !editingId || d.key === "profile")
                    .map((d) => {
                    const sel = destinations[d.key];
                    return (
                      <TouchableOpacity
                        key={d.key}
                        style={[s.destPill, { backgroundColor: sel ? c.primary + "15" : c.muted, borderColor: "#000000"}]}
                        onPress={() => { Haptics.selectionAsync(); setDestinations((p) => ({ ...p, [d.key]: !p[d.key] })); }}
                        activeOpacity={0.85}
                      >
                        <Feather name={sel ? "check" : d.icon} size={13} color={sel ? c.primary : c.mutedForeground} />
                        <Text style={[s.destPillText, { color: sel ? c.primary : c.mutedForeground }]}>{d.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <OwnershipCheckRow
                  checked={ownershipOk}
                  onToggle={setOwnershipOk}
                  text={BUSINESS_OWNERSHIP_CONFIRM_TEXT}
                />
                <View style={s.composeActions}>
                  <TouchableOpacity style={[s.cancelBtn, { borderColor: "#000000"}]} onPress={closeCompose}>
                    <Text style={[s.cancelBtnText, { color: c.mutedForeground }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.postBtn, { backgroundColor: canSubmit ? c.primary : c.muted }]}
                    onPress={handleSubmitPost}
                    disabled={!canSubmit}
                  >
                    <Text style={[s.postBtnText, { color: canSubmit ? "#fff" : c.mutedForeground }]}>{editingId ? "Save changes" : "Post"}</Text>
                  </TouchableOpacity>
                </View>
              </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={commentPostId !== null} transparent animationType="slide" onRequestClose={() => setCommentPostId(null)}>
        <KeyboardAvoidingView behavior="padding" style={s.commentOverlay}>
          <TouchableOpacity style={s.commentBackdrop} activeOpacity={1} onPress={() => setCommentPostId(null)} />
          <View style={[s.commentSheet, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)"}]}>
            <View style={s.commentHandle} />
            <View style={s.commentHeaderRow}>
              <Text style={[s.commentTitle, { color: c.foreground }]}>Comments</Text>
              <TouchableOpacity onPress={() => setCommentPostId(null)}>
                <Feather name="x" size={22} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>
            <ScrollView style={s.commentList} keyboardShouldPersistTaps="handled">
              {(commentPostId ? businessComments[commentPostId] ?? [] : []).length === 0 ? (
                <View style={s.commentEmpty}>
                  <Feather name="message-circle" size={32} color={c.mutedForeground} />
                  <Text style={[s.commentEmptyText, { color: c.mutedForeground }]}>No comments yet. Be the first to reply.</Text>
                </View>
              ) : (
                (commentPostId ? businessComments[commentPostId] ?? [] : []).map((cm) => (
                  <View key={cm.id} style={[s.commentItem, { borderBottomColor: "rgba(0,0,0,0.08)"}]}>
                    <View style={[s.commentAvatar, { backgroundColor: c.primary + "1A" }]}>
                      <Feather name="user" size={15} color={c.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.commentAuthor, { color: c.foreground }]}>You</Text>
                      <Text style={[s.commentText, { color: c.foreground }]}>{cm.text}</Text>
                      <Text style={[s.commentTime, { color: c.mutedForeground }]}>{timeAgo(cm.timestamp)}</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
            <View style={[s.commentInputRow, { borderTopColor: "rgba(0,0,0,0.08)"}]}>
              <TextInput
                style={[s.commentInput, { backgroundColor: c.muted, color: c.foreground }]}
                placeholder="Add a comment…"
                placeholderTextColor={c.mutedForeground}
                value={commentDraft}
                onChangeText={setCommentDraft}
                multiline
              />
              <TouchableOpacity
                style={[s.commentSend, { backgroundColor: commentDraft.trim() ? c.primary : c.muted }]}
                disabled={!commentDraft.trim()}
                onPress={handleSendComment}
              >
                <Feather name="send" size={18} color={commentDraft.trim() ? "#fff" : c.mutedForeground} />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function BizMedia({
  media,
  isActive,
  gradient,
  topInset,
}: {
  media: { uri: string; kind: "image" | "video"; width?: number; height?: number }[];
  isActive: boolean;
  gradient: readonly [string, string, ...string[]];
  topInset: number;
}) {
  const [mi, setMi] = useState(0);
  // Reel videos autoplay muted with a speaker toggle so sound is reachable.
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    if (!isActive) {
      setMi(0);
      // Sound always resets to muted when the post scrolls out of view.
      setMuted(true);
    }
  }, [isActive]);
  const idx = media.length ? Math.min(mi, media.length - 1) : 0;
  const current = media[idx];

  return (
    <>
      {current ? (
        <MediaView
          uri={current.uri}
          kind={current.kind}
          style={StyleSheet.absoluteFill as any}
          width={current.width}
          height={current.height}
          contentFit={fullscreenFit(current, SCREEN_RATIO)}
          autoPlay
          autoPlaySound={!muted}
          loop
          paused={current.kind === "video" ? !isActive : false}
        />
      ) : (
        <LinearGradient colors={gradient} style={StyleSheet.absoluteFill as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
      )}

      {media.length > 1 && (
        <View style={[bf.tapZones, { top: topInset + 40, bottom: 300 }]} pointerEvents="box-none">
          <Pressable style={{ flex: 1 }} onPress={() => setMi((i) => Math.max(0, i - 1))} />
          <Pressable style={{ flex: 1 }} onPress={() => setMi((i) => Math.min(media.length - 1, i + 1))} />
        </View>
      )}

      {media.length > 1 && (
        <View style={[bf.progressRow, { top: topInset + 8 }]} pointerEvents="none">
          {media.map((m, i) => (
            <View key={`${m.uri}-${i}`} style={bf.progressTrack}>
              <View style={[bf.progressFill, { width: i <= idx ? "100%" : "0%" }]} />
            </View>
          ))}
        </View>
      )}

      {current?.kind === "video" && (
        <TouchableOpacity
          style={[bf.soundBtn, { top: topInset + 44 }]}
          onPress={() => setMuted((m) => !m)}
          activeOpacity={0.8}
          accessibilityLabel={muted ? "Unmute video" : "Mute video"}
        >
          <Feather name={muted ? "volume-x" : "volume-2"} size={14} color="#fff" />
        </TouchableOpacity>
      )}
    </>
  );
}

function BizRail({ icon, label, active, onPress }: { icon: keyof typeof Feather.glyphMap; label: string; active?: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={bf.railBtn} onPress={onPress} activeOpacity={0.8}>
      <View style={[bf.railIcon, active && bf.railIconActive]}>
        <Feather name={icon} size={17} color={active ? "#4C29B3" : "#fff"} />
      </View>
      <Text style={bf.railLabel} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  );
}

/** Full-screen viewer fit ratio — same rule as the For You / story viewers. */
const SCREEN_RATIO = Dimensions.get("window").width / Dimensions.get("window").height;

const bf = StyleSheet.create({
  card: { width: "100%", backgroundColor: "#0A0020" },
  empty: { alignItems: "center", gap: 10, paddingHorizontal: 40 },
  emptyText: { fontFamily: "Inter_500Medium", fontSize: 14, textAlign: "center" },
  topScrim: { position: "absolute", top: 0, left: 0, right: 0, height: 140, zIndex: 4 },
  bottomScrim: { position: "absolute", bottom: 0, left: 0, right: 0, height: 400, zIndex: 4 },
  tapZones: { position: "absolute", left: 0, right: 0, flexDirection: "row", zIndex: 6 },
  progressRow: { position: "absolute", left: 12, right: 12, flexDirection: "row", gap: 4, zIndex: 12 },
  progressTrack: { flex: 1, height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.3)", overflow: "hidden" },
  progressFill: { height: 3, borderRadius: 2, backgroundColor: "#fff" },
  soundBtn: {
    position: "absolute",
    right: 14,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  fab: {
    position: "absolute", right: 20, width: 56, height: 56, borderRadius: 28,
    alignItems: "center", justifyContent: "center", zIndex: 20,
    borderWidth: 1, borderColor: "#000000",
    shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  rail: { position: "absolute", right: 10, alignItems: "center", gap: 12, zIndex: 14 },
  railBtn: { alignItems: "center", gap: 3, width: 52 },
  railIcon: {
    width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)",
  },
  railIconActive: { backgroundColor: "#fff", borderColor: "#fff" },
  railLabel: { fontFamily: "Inter_600SemiBold", fontSize: 9, color: "#fff", textShadowColor: "rgba(0,0,0,0.5)", textShadowRadius: 3 },
  info: { position: "absolute", left: 18, right: 84, zIndex: 10, gap: 8 },
  kindRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  kindPill: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
    backgroundColor: "rgba(76,41,179,0.85)", borderWidth: 1, borderColor: "#000000",
  },
  kindPillText: { fontFamily: "Inter_600SemiBold", fontSize: 11, color: "#fff", textTransform: "uppercase", letterSpacing: 0.4 },
  timeText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "rgba(255,255,255,0.8)" },
  bizRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  bizLogo: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.4)", overflow: "hidden",
  },
  bizLogoImg: { width: "100%", height: "100%" },
  bizLogoEmoji: { fontSize: 20 },
  bizNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  bizName: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#fff" },
  bizMeta: { fontFamily: "Inter_500Medium", fontSize: 12, color: "rgba(255,255,255,0.82)" },
  title: { fontFamily: "Inter_700Bold", fontSize: 18, color: "#fff", lineHeight: 24 },
  body: { fontFamily: "Inter_400Regular", fontSize: 14, color: "rgba(255,255,255,0.92)", lineHeight: 20 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 5, maxWidth: "100%",
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
  },
  chipText: { fontFamily: "Inter_600SemiBold", fontSize: 12, color: "#fff", flexShrink: 1 },
  linkRow: {
    flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start",
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.14)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
  },
  linkText: { fontFamily: "Inter_600SemiBold", fontSize: 12, color: "#fff", flexShrink: 1 },
  poll: { gap: 8, marginTop: 2 },
  pollRow: {
    borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  pollFill: { position: "absolute", left: 0, top: 0, bottom: 0 },
  pollRowInner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 10 },
  pollLabel: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: "#fff", flex: 1 },
  pollPct: { fontFamily: "Inter_700Bold", fontSize: 13, color: "#fff", marginLeft: 8 },
  pollMeta: { fontFamily: "Inter_500Medium", fontSize: 11, color: "rgba(255,255,255,0.8)" },
});

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    position: "absolute", left: 0, right: 0, zIndex: 20,
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 14,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: 1, borderColor: "rgba(0,0,0,0.12)", alignItems: "center", justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.7)", marginTop: 1 },
  headerTitleOnMedia: {
    color: "#fff", textShadowColor: "rgba(0,0,0,0.5)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6,
  },
  headerSubOnMedia: {
    color: "rgba(255,255,255,0.9)", textShadowColor: "rgba(0,0,0,0.5)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 5,
  },

  section: { paddingHorizontal: 20, paddingTop: 18 },
  composeCta: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, backgroundColor: "#FFFFFF",
    shadowColor: "#15101F", shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  composeIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  composeCtaText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  premiumPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  premiumPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  composeCard: {
    borderRadius: 18, borderWidth: 1, padding: 14, gap: 11,
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  composeHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  composeTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: -0.3 },
  composeSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  composeClose: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },

  fieldLabel: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", marginBottom: -4 },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  typeCard: {
    width: "31.5%", flexGrow: 1, alignItems: "center", gap: 5, paddingVertical: 9, paddingHorizontal: 6,
    borderRadius: 12, borderWidth: 1,
  },
  typeCardIcon: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  typeCardLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  typeHint: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: -6, marginBottom: 2 },

  fieldGroup: { borderRadius: 12, borderWidth: 1, padding: 10, gap: 8 },
  fieldGroupLabel: { fontSize: 12.5, fontFamily: "Inter_600SemiBold" },
  charCount: { position: "absolute", right: 10, bottom: 7, fontSize: 11, fontFamily: "Inter_400Regular" },
  collabTypeWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  collabChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  collabChipText: { fontSize: 12.5, fontFamily: "Inter_500Medium" },
  pollToggle: { flexDirection: "row", alignItems: "center", gap: 11, padding: 11, borderRadius: 12, borderWidth: 1 },
  pollToggleText: { fontSize: 13.5, fontFamily: "Inter_600SemiBold" },
  pollToggleHint: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  switchTrack: { width: 42, height: 24, borderRadius: 12, padding: 3, justifyContent: "center" },
  switchThumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: "#fff" },

  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13.5, fontFamily: "Inter_400Regular" },
  inputExample: { fontSize: 12 },
  inputMulti: { minHeight: 68, textAlignVertical: "top" },
  rowGap: { flexDirection: "row", gap: 8, alignItems: "center" },
  pollRemove: { width: 40, height: 40, borderRadius: 11, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  addOptBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 9, borderRadius: 11, borderWidth: 1, borderStyle: "dashed" },
  addOptText: { fontSize: 12.5, fontFamily: "Inter_600SemiBold" },
  addPhotoBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 42, borderRadius: 11, borderWidth: 1, borderStyle: "dashed" },
  addPhotoText: { fontSize: 13.5, fontFamily: "Inter_500Medium" },
  shareLabel: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", marginTop: 2 },
  destRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  destPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 7, paddingHorizontal: 11, borderRadius: 10, borderWidth: 1 },
  destPillText: { fontSize: 12.5, fontFamily: "Inter_500Medium" },
  postMediaStrip: { marginBottom: 4 },
  postMediaStripContent: { gap: 8, paddingRight: 4 },
  postMediaThumbWrap: { position: "relative", width: 84, height: 106 },
  postMediaThumb: { width: 84, height: 106, borderRadius: 10, aspectRatio: undefined },
  postMediaThumbRemove: { position: "absolute", top: 5, right: 5, width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center" },
  postMediaThumbVideo: { position: "absolute", bottom: 5, left: 5, width: 20, height: 20, borderRadius: 10, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  videoBadge: { position: "absolute", top: 8, left: 8, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.55)" },
  videoBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  composeActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, alignItems: "center" },
  cancelBtnText: { fontSize: 14.5, fontFamily: "Inter_600SemiBold" },
  postBtn: { flex: 2, paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  postBtnText: { fontSize: 14.5, fontFamily: "Inter_600SemiBold" },

  gateNote: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 16, borderWidth: 1 },
  gateNoteText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 19 },

  feed: { paddingHorizontal: 20, paddingTop: 20, gap: 18 },
  postCard: {
    borderRadius: 20, borderWidth: 1, overflow: "hidden",
    shadowColor: "#15101F", shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 3,
  },
  postBanner: { height: 90, justifyContent: "flex-start", alignItems: "flex-start", padding: 16 },
  postImageBanner: { width: "100%", position: "relative", backgroundColor: "#ECE7F6" },
  postImageBannerImg: { width: "100%", aspectRatio: 3 / 4, borderRadius: 0 },
  postTypeTagFloat: { position: "absolute", top: 12, left: 12, backgroundColor: "rgba(255,255,255,0.92)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  postTypeTag: { backgroundColor: "rgba(255,255,255,0.92)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  postTypeTagText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#15101F" },
  postBody: { padding: 18, gap: 12 },
  postBizRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  postHeaderRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  postMenuBtn: { padding: 2 },
  postBizTap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  postBizLogo: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  postBizLogoEmoji: { fontSize: 20 },
  postBizLogoImg: { width: 40, height: 40, borderRadius: 12, resizeMode: "contain" },
  postBizNameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  postBizName: { flexShrink: 1, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  postBizMeta: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 1 },
  postTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  postTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginTop: 4 },
  postText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },

  productCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, borderWidth: 1 },
  productIcon: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  productName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  productLink: { fontSize: 12.5, fontFamily: "Inter_500Medium", marginTop: 2 },
  pricePill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  priceText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  offerCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, borderWidth: 1 },
  offerIcon: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  offerCode: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  offerMeta: { fontSize: 12.5, fontFamily: "Inter_400Regular", marginTop: 2 },

  collabCard: { padding: 12, borderRadius: 14, borderWidth: 1, gap: 6 },
  collabHeaderRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  collabHeading: { fontSize: 12.5, fontFamily: "Inter_600SemiBold" },
  collabLookingFor: { fontSize: 14, fontFamily: "Inter_500Medium", lineHeight: 20 },
  collabMetaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  collabTag: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  collabTagText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  swapFieldRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  swapFieldTag: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  swapLegRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  swapLegIcon: { width: 26, height: 26, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  swapLegLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  swapLegText: { fontSize: 14, fontFamily: "Inter_500Medium", lineHeight: 19 },
  swapTermsText: { fontSize: 12.5, fontFamily: "Inter_400Regular", fontStyle: "italic", marginTop: 2 },

  pollRow: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  pollFill: { position: "absolute", top: 0, bottom: 0, left: 0 },
  pollRowInner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 12 },
  pollLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  pollPct: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginLeft: 8 },
  pollMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },

  websiteRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  websiteText: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold" },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 18, borderTopWidth: 1, paddingTop: 14, marginTop: 6 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  commentOverlay: { flex: 1, justifyContent: "flex-end" },
  commentBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  commentSheet: { maxHeight: "80%", borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, paddingHorizontal: 20, paddingBottom: 20 },
  commentHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.18)", marginTop: 10, marginBottom: 8 },
  commentHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  commentTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  commentList: { flexGrow: 0 },
  commentEmpty: { alignItems: "center", gap: 10, paddingVertical: 40 },
  commentEmptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  commentItem: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  commentAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  commentAuthor: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  commentText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginTop: 2 },
  commentTime: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 3 },
  commentInputRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, borderTopWidth: 1, paddingTop: 12, marginTop: 4 },
  commentInput: { flex: 1, minHeight: 44, maxHeight: 110, borderRadius: 22, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  commentSend: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
