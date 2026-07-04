import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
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

import { useApp } from "@/context/AppContext";
import MediaView from "@/components/MediaView";
import MediaCarousel from "@/components/MediaCarousel";
import { BIZ, isImageUri, openWebsite, timeAgo } from "@/utils/businessUi";
import { persistMedia, pickMediaMulti, type PickedMedia } from "@/utils/media";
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
    isVerifiedBusiness,
    requestBusinessConnection,
    businessConnections,
  } = useApp();

  const isBusiness = profile?.accountType === "business";
  const canPost = isVerifiedBusiness;

  const [composeOpen, setComposeOpen] = useState(false);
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
  const [destinations, setDestinations] = useState({ profile: false, feed: false, story: false });
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");

  const params = useLocalSearchParams<{ compose?: string }>();
  const composeHandled = useRef(false);
  useEffect(() => {
    if (params.compose === "1" && !composeHandled.current && isVerifiedBusiness) {
      composeHandled.current = true;
      setComposeOpen(true);
    }
  }, [params.compose, isVerifiedBusiness]);

  const sortedPosts = useMemo(
    () => [...businessPosts].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [businessPosts],
  );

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
    if (!isVerifiedBusiness) {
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
          setPostMedia((prev) => [...prev, { uri: persistMedia(result.assets[0].uri), kind: "image" }]);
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
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["videos"], quality: 0.8 });
      if (!result.canceled && result.assets[0]?.uri) {
        setPostMedia((prev) => [...prev, { uri: persistMedia(result.assets[0].uri), kind: "video" }]);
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
    if (!title.trim() || !body.trim()) return false;
    if (postType === "product") return !!productName.trim();
    if (postType === "swap") return !!swapOffering.trim() && !!swapSeeking.trim();
    if (pollEnabled) return pollOptions.filter((o) => o.trim()).length >= 2;
    return true;
  })();

  function handleSubmitPost() {
    if (!canSubmit) return;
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

    const mediaItems = postMedia.map((m) => ({ uri: m.uri, kind: m.kind }));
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
    const sharedMedia: { uri: string; kind: "image" | "video" } | null = firstMedia ?? null;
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

  return (
    <View style={[s.container, { backgroundColor: c.background }]}>
      <View style={[s.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Feather name="arrow-left" size={20} color="#15101F" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>Business Feed</Text>
          <Text style={s.headerSub} numberOfLines={1}>Updates, products & polls</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        {/* ── Compose ──────────────────────────────────────────────── */}
        {isBusiness ? (
          <View style={s.section}>
            {!composeOpen ? (
              <TouchableOpacity style={[s.composeCta, { borderColor: "#000000"}]} activeOpacity={0.85} onPress={handleStartPost}>
                <View style={[s.composeIcon, { backgroundColor: c.primary }]}>
                  <Feather name={isVerifiedBusiness ? "plus" : "lock"} size={18} color="#fff" />
                </View>
                <Text style={[s.composeCtaText, { color: c.mutedForeground }]}>Share an update, product, offer or collab…</Text>
                {!isVerifiedBusiness && (
                  <View style={[s.premiumPill, { backgroundColor: c.primary + "15", borderColor: "#000000"}]}>
                    <Feather name="shield" size={11} color={c.primary} />
                    <Text style={[s.premiumPillText, { color: c.primary }]}>Premium</Text>
                  </View>
                )}
              </TouchableOpacity>
            ) : (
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
                  ] as const).map((d) => {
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
            )}
          </View>
        ) : (
          <View style={s.section}>
            <View style={[s.gateNote, { backgroundColor: c.primary + "0A", borderColor: "#000000"}]}>
              <Feather name="info" size={16} color={c.primary} />
              <Text style={[s.gateNoteText, { color: c.mutedForeground }]}>
                Browse the feed freely. Switch to a business account to post updates, products and polls.
              </Text>
            </View>
          </View>
        )}

        {/* ── Feed ─────────────────────────────────────────────────── */}
        <View style={s.feed}>
          {sortedPosts.map((post) => {
            const biz = resolvePostBusiness(post);
            const liked = likedBusinessPosts.includes(post.id);
            const saved = savedBusinessPosts.includes(post.id);
            const likeCount = post.likes + (liked ? 1 : 0);
            const commentCount = post.comments + (businessComments[post.id]?.length ?? 0);
            const myVote = businessPollVotes[post.id];
            const pollTotal = post.poll?.reduce((sum, o) => sum + o.votes, 0) ?? 0;
            return (
              <View key={post.id} style={[s.postCard, { backgroundColor: c.card, borderColor: "rgba(0,0,0,0.08)"}]}>
                {post.mediaItems && post.mediaItems.length > 1 ? (
                  <View style={s.postImageBanner}>
                    <MediaCarousel items={post.mediaItems} style={s.postImageBannerImg} />
                    <View style={s.postTypeTagFloat}>
                      <Text style={s.postTypeTagText}>{POST_TYPE_LABEL[post.type]}</Text>
                    </View>
                  </View>
                ) : isImageUri(post.video) ? (
                  <View style={s.postImageBanner}>
                    <MediaView uri={post.video!} kind="video" style={s.postImageBannerImg} contentFit="contain" />
                    <View style={s.postTypeTagFloat}>
                      <Text style={s.postTypeTagText}>{POST_TYPE_LABEL[post.type]}</Text>
                    </View>
                  </View>
                ) : isImageUri(post.image) ? (
                  <View style={s.postImageBanner}>
                    <MediaView uri={post.image!} kind="image" style={s.postImageBannerImg} scale contentFit="contain" />
                    <View style={s.postTypeTagFloat}>
                      <Text style={s.postTypeTagText}>{POST_TYPE_LABEL[post.type]}</Text>
                    </View>
                  </View>
                ) : (
                  <LinearGradient colors={post.gradient} style={s.postBanner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <View style={s.postTypeTag}>
                      <Text style={s.postTypeTagText}>{POST_TYPE_LABEL[post.type]}</Text>
                    </View>
                  </LinearGradient>
                )}

                <View style={s.postBody}>
                  <View style={s.postBizRow}>
                    <TouchableOpacity style={s.postBizTap} activeOpacity={0.7} onPress={() => openBusiness(post.businessId)}>
                      <View style={[s.postBizLogo, { backgroundColor: c.muted }]}>
                        {biz.logoImage ? (
                          <Image source={{ uri: biz.logoImage }} style={s.postBizLogoImg} resizeMode="contain" />
                        ) : (
                          <Text style={s.postBizLogoEmoji}>{biz.logoEmoji}</Text>
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={s.postBizNameRow}>
                          <Text style={[s.postBizName, { color: c.foreground }]} numberOfLines={1}>{biz.name}</Text>
                          {biz.verified && <Feather name="check-circle" size={13} color={c.verified} />}
                        </View>
                        <Text style={[s.postBizMeta, { color: c.mutedForeground }]} numberOfLines={1}>
                          {[biz.industry, biz.location].filter(Boolean).join(" · ")}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <View style={s.postHeaderRight}>
                      <Text style={[s.postTime, { color: c.mutedForeground }]}>{timeAgo(post.timestamp)}</Text>
                      {post.businessId === "me" ? (
                        <TouchableOpacity
                          style={s.postMenuBtn}
                          onPress={() => handlePostMenu(post)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          activeOpacity={0.7}
                        >
                          <Feather name="more-horizontal" size={18} color={c.mutedForeground} />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>

                  <Text style={[s.postTitle, { color: c.foreground }]}>{post.title}</Text>
                  <Text style={[s.postText, { color: c.mutedForeground }]}>{post.body}</Text>

                  {/* Product / Service showcase */}
                  {post.product ? (
                    <View style={[s.productCard, { backgroundColor: c.muted, borderColor: "rgba(0,0,0,0.08)"}]}>
                      <View style={[s.productIcon, { backgroundColor: c.blue + "16" }]}>
                        <Feather name={post.type === "service" ? "briefcase" : "shopping-bag"} size={16} color={c.blue} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.productName, { color: c.foreground }]} numberOfLines={1}>{post.product.name}</Text>
                        {post.product.url ? (
                          <TouchableOpacity onPress={() => { Haptics.selectionAsync(); openWebsite(post.product?.url); }}>
                            <Text style={[s.productLink, { color: c.primary }]} numberOfLines={1}>
                              {post.type === "service" ? "Book / enquire" : post.product.url.replace(/^https?:\/\//, "")}
                            </Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                      {post.product.price ? (
                        <View style={[s.pricePill, { backgroundColor: c.primary + "14" }]}>
                          <Text style={[s.priceText, { color: c.primary }]}>{post.product.price}</Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  {/* Offer */}
                  {post.offer ? (
                    <View style={[s.offerCard, { backgroundColor: c.orange + "12", borderColor: c.orange + "33" }]}>
                      <View style={[s.offerIcon, { backgroundColor: c.orange + "1F" }]}>
                        <Feather name="tag" size={16} color={c.orange} />
                      </View>
                      <View style={{ flex: 1 }}>
                        {post.offer.code ? (
                          <Text style={[s.offerCode, { color: c.foreground }]} numberOfLines={1}>
                            Code: <Text style={{ color: c.orange }}>{post.offer.code}</Text>
                          </Text>
                        ) : (
                          <Text style={[s.offerCode, { color: c.foreground }]} numberOfLines={1}>Exclusive duo offer</Text>
                        )}
                        {post.offer.validUntil ? (
                          <Text style={[s.offerMeta, { color: c.mutedForeground }]} numberOfLines={1}>{post.offer.validUntil}</Text>
                        ) : null}
                      </View>
                    </View>
                  ) : null}

                  {/* Collaboration */}
                  {post.collab ? (
                    <View style={[s.collabCard, { backgroundColor: c.muted, borderColor: "rgba(0,0,0,0.08)"}]}>
                      <View style={s.collabHeaderRow}>
                        <Feather name="git-merge" size={15} color={c.primary} />
                        <Text style={[s.collabHeading, { color: c.foreground }]}>Looking for</Text>
                      </View>
                      <Text style={[s.collabLookingFor, { color: c.foreground }]}>{post.collab.lookingFor}</Text>
                      <View style={s.collabMetaRow}>
                        {post.collab.collabType ? (
                          <View style={[s.collabTag, { backgroundColor: c.primary + "14" }]}>
                            <Text style={[s.collabTagText, { color: c.primary }]}>{post.collab.collabType}</Text>
                          </View>
                        ) : null}
                        {post.collab.budget ? (
                          <View style={[s.collabTag, { backgroundColor: c.green + "16" }]}>
                            <Feather name="dollar-sign" size={11} color={c.green} />
                            <Text style={[s.collabTagText, { color: c.green }]}>{post.collab.budget}</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  ) : null}

                  {/* Service swap */}
                  {post.swap ? (
                    <View style={[s.collabCard, { backgroundColor: c.muted, borderColor: "rgba(0,0,0,0.08)"}]}>
                      <View style={s.collabHeaderRow}>
                        <Feather name="repeat" size={15} color={c.primary} />
                        <Text style={[s.collabHeading, { color: c.foreground }]}>Service swap</Text>
                      </View>
                      <View style={s.swapLegRow}>
                        <View style={[s.swapLegIcon, { backgroundColor: c.green + "16" }]}>
                          <Feather name="arrow-up-right" size={13} color={c.green} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[s.swapLegLabel, { color: c.mutedForeground }]}>They give</Text>
                          <Text style={[s.swapLegText, { color: c.foreground }]}>{post.swap.offering}</Text>
                        </View>
                      </View>
                      <View style={s.swapLegRow}>
                        <View style={[s.swapLegIcon, { backgroundColor: c.primary + "14" }]}>
                          <Feather name="arrow-down-left" size={13} color={c.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[s.swapLegLabel, { color: c.mutedForeground }]}>They want</Text>
                          <Text style={[s.swapLegText, { color: c.foreground }]}>{post.swap.seeking}</Text>
                        </View>
                      </View>
                      {post.swap.terms ? (
                        <Text style={[s.swapTermsText, { color: c.mutedForeground }]}>{post.swap.terms}</Text>
                      ) : null}
                    </View>
                  ) : null}

                  {/* Poll */}
                  {post.poll ? (
                    <View style={{ gap: 8, marginTop: 2 }}>
                      {post.poll.map((opt) => {
                        const pct = pollTotal > 0 ? Math.round((opt.votes / pollTotal) * 100) : 0;
                        const voted = myVote === opt.id;
                        return (
                          <TouchableOpacity
                            key={opt.id}
                            activeOpacity={myVote ? 1 : 0.85}
                            disabled={!!myVote}
                            onPress={() => { Haptics.selectionAsync(); voteBusinessPoll(post.id, opt.id); }}
                            style={[s.pollRow, { borderColor: "rgba(0,0,0,0.08)", backgroundColor: c.card }]}
                          >
                            {myVote ? (
                              <View style={[s.pollFill, { width: `${pct}%`, backgroundColor: voted ? c.primary + "22" : c.muted }]} />
                            ) : null}
                            <View style={s.pollRowInner}>
                              <Text style={[s.pollLabel, { color: c.foreground }]} numberOfLines={1}>{opt.label}</Text>
                              {myVote ? <Text style={[s.pollPct, { color: voted ? c.primary : c.mutedForeground }]}>{pct}%</Text> : null}
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                      <Text style={[s.pollMeta, { color: c.mutedForeground }]}>
                        {pollTotal} {pollTotal === 1 ? "vote" : "votes"}{myVote ? " · You voted" : " · Tap to vote"}
                      </Text>
                    </View>
                  ) : null}

                  {biz.website ? (
                    <TouchableOpacity
                      style={[s.websiteRow, { borderColor: "rgba(0,0,0,0.08)"}]}
                      onPress={() => { Haptics.selectionAsync(); openWebsite(biz.website); }}
                      activeOpacity={0.8}
                    >
                      <Feather name="globe" size={14} color={c.primary} />
                      <Text style={[s.websiteText, { color: c.primary }]} numberOfLines={1}>
                        {biz.website.replace(/^https?:\/\//, "")}
                      </Text>
                      <Feather name="external-link" size={13} color={c.primary} />
                    </TouchableOpacity>
                  ) : null}

                  <View style={[s.actionRow, { borderTopColor: "rgba(0,0,0,0.08)"}]}>
                    <TouchableOpacity style={s.actionBtn} onPress={() => { Haptics.selectionAsync(); toggleBusinessLike(post.id); }}>
                      <Feather name="heart" size={17} color={liked ? c.primary : c.mutedForeground} />
                      <Text style={[s.actionText, { color: liked ? c.primary : c.mutedForeground }]}>{likeCount}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.actionBtn} onPress={() => openComments(post.id)}>
                      <Feather name="message-circle" size={17} color={c.mutedForeground} />
                      <Text style={[s.actionText, { color: c.mutedForeground }]}>{commentCount}</Text>
                    </TouchableOpacity>
                    {post.businessId !== "me" ? (
                      <TouchableOpacity style={s.actionBtn} onPress={() => handleMessageBusiness(post)}>
                        <Feather name="send" size={16} color={c.mutedForeground} />
                        <Text style={[s.actionText, { color: c.mutedForeground }]}>Message</Text>
                      </TouchableOpacity>
                    ) : null}
                    <View style={{ flex: 1 }} />
                    <TouchableOpacity style={s.actionBtn} onPress={() => { Haptics.selectionAsync(); toggleBusinessSave(post.id); }}>
                      <Feather name="bookmark" size={17} color={saved ? c.accent : c.mutedForeground} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <Modal visible={commentPostId !== null} transparent animationType="slide" onRequestClose={() => setCommentPostId(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={s.commentOverlay}>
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

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 14,
    backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.08)",
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: "#F4F4F7",
    borderWidth: 1, borderColor: "rgba(0,0,0,0.08)", alignItems: "center", justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: "#15101F", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(21,16,31,0.7)", marginTop: 1 },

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
