import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { MOCK_COUPLES, type MessageItem } from "@/data/mockData";
import { getBusiness, COLLAB_TYPES, type CollabType } from "@/data/businessData";
import { openWebsite } from "@/utils/businessUi";
import { useColors } from "@/hooks/useColors";

const ICEBREAKERS = [
  "What was the last restaurant you went to as a couple?",
  "What's your go-to date night activity?",
  "If you could travel anywhere together, where would it be?",
  "What's your favourite game night game?",
];

const BUSINESS_PROMPTS = [
  "Hi! We'd love to explore a collaboration with you.",
  "Do you offer any DuoDate member deals?",
  "Are you open to a cross-promotion with our brand?",
  "We're planning an event soon — could we partner up?",
];

// ── Safety: lightweight client-side checks that warn (never block) the sender ──
const PERSONAL_DETAILS = /\d{6,16}/; // runs of 6–16 digits (cards, accounts, phone numbers)
const INAPPROPRIATE =
  /\b(sex|sexy|nude|nudes|naked|hookup|hook[\s-]?up|horny|nsfw|dick|tits|boobs|f[\W_]*u[\W_]*c[\W_]*k|wtf|bitch|slut|whore|cunt)\b/i;

type SafetyWarning = "personal" | "inappropriate" | null;

function evaluateSafety(text: string): SafetyWarning {
  if (!text.trim()) return null;
  if (PERSONAL_DETAILS.test(text.replace(/[\s-]/g, ""))) return "personal";
  if (INAPPROPRIATE.test(text)) return "inappropriate";
  return null;
}

const SAFETY_COPY: Record<Exclude<SafetyWarning, null>, string> = {
  personal:
    "It may be unsafe to share personal details such as bank details, account numbers, or private information. Please stay safe.",
  inappropriate:
    "This message may be inappropriate or unwarranted. Please keep your conversations respectful.",
};

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { conversations, sendMessage, profile, isVerifiedBusiness } = useApp();
  const [inputText, setInputText] = useState("");
  const flatListRef = useRef<FlatList>(null);

  // Business messaging: structured collab-request / product-share composers.
  const [composer, setComposer] = useState<null | "collab" | "product">(null);
  const [collabType, setCollabType] = useState<CollabType>("Cross-promotion");
  const [collabNote, setCollabNote] = useState("");
  const [prodName, setProdName] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodUrl, setProdUrl] = useState("");

  const couple = MOCK_COUPLES.find((c) => c.id === id);
  const business = couple ? undefined : getBusiness(id ?? "");
  const messages: MessageItem[] = conversations[id ?? ""] ?? [];
  const systemMessages = messages.filter((m) => m.senderId === "system");
  const realMessages = messages.filter((m) => m.senderId !== "system");

  // Safety: warn (never block) when a draft contains personal details or
  // inappropriate language. The warning is dismissible and resets whenever the
  // type of issue changes.
  const safetyWarning = useMemo(() => evaluateSafety(inputText), [inputText]);
  const [warningDismissed, setWarningDismissed] = useState(false);
  useEffect(() => {
    setWarningDismissed(false);
  }, [safetyWarning]);
  const showWarning = safetyWarning !== null && !warningDismissed;

  function handleSend() {
    if (!inputText.trim() || !id) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sendMessage(id, inputText.trim());
    setInputText("");
  }

  function handleIcebreaker(text: string) {
    if (!id) return;
    Haptics.selectionAsync();
    sendMessage(id, text);
  }

  function openComposer(kind: "collab" | "product") {
    Haptics.selectionAsync();
    setCollabType("Cross-promotion");
    setCollabNote("");
    setProdName("");
    setProdPrice("");
    setProdUrl("");
    setComposer(kind);
  }

  function handleSendCollab() {
    if (!id) return;
    const note = collabNote.trim();
    const text = note || `I'd love to explore a ${collabType.toLowerCase()} collaboration with you.`;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sendMessage(id, text, { kind: "collab-request", meta: { collabType } });
    setComposer(null);
  }

  function handleSendProduct() {
    if (!id || !prodName.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sendMessage(id, `Check out ${prodName.trim()}`, {
      kind: "product-share",
      meta: {
        productName: prodName.trim(),
        price: prodPrice.trim() || undefined,
        url: prodUrl.trim() || undefined,
      },
    });
    setComposer(null);
  }

  function formatTime(timestamp: string) {
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  if (!couple && !business) return null;

  const target = couple
    ? {
        isCouple: true,
        title: `${couple.names[0]} & ${couple.names[1]}`,
        sub: couple.vibe,
        gradient0: couple.gradientColors[0],
        initials:
          couple.names[0][0].toUpperCase() + couple.names[1][0].toUpperCase(),
      }
    : {
        isCouple: false,
        title: business!.name,
        sub: business!.owners
          ? `${business!.industry} · ${business!.owners}`
          : business!.industry,
        gradient0: business!.gradient[0],
        initials: business!.name.slice(0, 2).toUpperCase(),
      };

  const prompts = target.isCouple ? ICEBREAKERS : BUSINESS_PROMPTS;
  const promptTitle = target.isCouple ? "Break the ice" : "Start the conversation";
  const canOpenProfile = target.isCouple || !!business?.coupleId;

  const openProfile = () => {
    if (target.isCouple) router.push(`/couple/${id}`);
    else if (business?.coupleId) router.push(`/couple/${business.coupleId}`);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: Platform.OS === "web" ? 28 : insets.top + 4, borderBottomColor: colors.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerIdentity}
          onPress={openProfile}
          activeOpacity={canOpenProfile ? 0.7 : 1}
        >
          <View style={[styles.headerAvatar, { backgroundColor: target.gradient0 }]}>
            <Text style={styles.headerAvatarText}>{target.initials}</Text>
          </View>

          <View style={styles.headerInfo}>
            <Text style={[styles.headerNames, { color: colors.foreground }]} numberOfLines={1}>
              {target.title}
            </Text>
            <Text style={[styles.headerSub, { color: colors.mutedForeground }]} numberOfLines={1}>
              {target.sub}
            </Text>
          </View>
        </TouchableOpacity>

        {canOpenProfile && (
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={openProfile}
            activeOpacity={0.7}
          >
            <Feather name={target.isCouple ? "user" : "briefcase"} size={20} color={colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        ref={flatListRef}
        data={[...realMessages].reverse()}
        keyExtractor={(item) => item.id}
        inverted
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          realMessages.length === 0 ? (
            <View style={styles.icebreakerSection}>
              <Text style={[styles.icebreakerTitle, { color: colors.mutedForeground }]}>
                {promptTitle}
              </Text>
              {prompts.map((ib, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.icebreakerChip, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "40" }]}
                  onPress={() => handleIcebreaker(ib)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.icebreakerText, { color: colors.primary }]}>{ib}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const isMe = item.senderId === "me";
          const senderName = isMe
            ? (profile?.accountName?.trim() ||
               [profile?.name1, profile?.name2].filter(Boolean).join(" & ") ||
               "You")
            : target.title;
          return (
            <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowThem]}>
              {!isMe && (
                <View style={[styles.msgAvatar, { backgroundColor: target.gradient0 }]}>
                  <Text style={styles.msgAvatarText}>{target.initials[0]}</Text>
                </View>
              )}
              <View style={{ maxWidth: "75%", gap: 3 }}>
                <Text
                  style={[
                    styles.msgSender,
                    { color: colors.mutedForeground, textAlign: isMe ? "right" : "left" },
                  ]}
                  numberOfLines={1}
                >
                  {senderName}
                </Text>
                <View
                  style={[
                    styles.bubble,
                    isMe
                      ? { backgroundColor: colors.primary }
                      : { backgroundColor: colors.card },
                  ]}
                >
                  {item.kind === "collab-request" && (
                    <View style={[styles.attachHead, { borderBottomColor: isMe ? "rgba(255,255,255,0.25)" : colors.border }]}>
                      <Feather name="git-merge" size={13} color={isMe ? "#fff" : colors.primary} />
                      <Text style={[styles.attachHeadText, { color: isMe ? "#fff" : colors.primary }]}>
                        Collaboration · {item.meta?.collabType ?? "Partnership"}
                      </Text>
                    </View>
                  )}
                  {item.kind === "product-share" && (
                    <View style={[styles.attachHead, { borderBottomColor: isMe ? "rgba(255,255,255,0.25)" : colors.border }]}>
                      <Feather name="shopping-bag" size={13} color={isMe ? "#fff" : colors.primary} />
                      <Text style={[styles.attachHeadText, { color: isMe ? "#fff" : colors.primary }]} numberOfLines={1}>
                        {item.meta?.productName ?? "Product"}
                        {item.meta?.price ? ` · ${item.meta.price}` : ""}
                      </Text>
                    </View>
                  )}
                  <Text
                    style={[
                      styles.bubbleText,
                      { color: isMe ? "#fff" : colors.foreground },
                    ]}
                  >
                    {item.text}
                  </Text>
                  {item.kind === "product-share" && item.meta?.url ? (
                    <TouchableOpacity
                      style={styles.attachLinkRow}
                      onPress={() => openWebsite(item.meta?.url)}
                      activeOpacity={0.8}
                    >
                      <Feather name="external-link" size={12} color={isMe ? "#fff" : colors.primary} />
                      <Text style={[styles.attachLinkText, { color: isMe ? "#fff" : colors.primary }]} numberOfLines={1}>
                        {item.meta.url.replace(/^https?:\/\//, "")}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                <Text style={[styles.timestamp, { color: colors.mutedForeground, textAlign: isMe ? "right" : "left" }]}>
                  {formatTime(item.timestamp)}
                </Text>
              </View>
            </View>
          );
        }}
      />

      {showWarning && safetyWarning && (
        <View style={[styles.safetyBanner, { backgroundColor: "#FFF4E8", borderColor: "#FF8C42" }]}>
          <Feather name="shield" size={16} color="#FF8C42" style={{ marginTop: 1 }} />
          <Text style={[styles.safetyText, { color: "#8A4B12" }]}>{SAFETY_COPY[safetyWarning]}</Text>
          <TouchableOpacity
            onPress={() => setWarningDismissed(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
          >
            <Feather name="x" size={16} color="#8A4B12" />
          </TouchableOpacity>
        </View>
      )}

      {isVerifiedBusiness && (
        <View style={[styles.quickBar, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <TouchableOpacity
            style={[styles.quickChip, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}
            onPress={() => openComposer("collab")}
            activeOpacity={0.85}
          >
            <Feather name="git-merge" size={14} color={colors.primary} />
            <Text style={[styles.quickChipText, { color: colors.primary }]}>Collab request</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickChip, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}
            onPress={() => openComposer("product")}
            activeOpacity={0.85}
          >
            <Feather name="shopping-bag" size={14} color={colors.primary} />
            <Text style={[styles.quickChipText, { color: colors.primary }]}>Share product</Text>
          </TouchableOpacity>
        </View>
      )}

      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: Platform.OS === "web" ? 14 : insets.bottom + 6,
          },
        ]}
      >
        <TextInput
          style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground }]}
          placeholder="Message..."
          placeholderTextColor={colors.mutedForeground}
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={500}
          returnKeyType="default"
        />
        <TouchableOpacity
          style={[
            styles.sendBtn,
            { backgroundColor: inputText.trim() ? colors.primary : colors.muted },
          ]}
          onPress={handleSend}
          disabled={!inputText.trim()}
          activeOpacity={0.8}
        >
          <Feather name="send" size={18} color={inputText.trim() ? "#fff" : colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      <Modal visible={composer !== null} transparent animationType="slide" onRequestClose={() => setComposer(null)}>
        <View style={styles.composerOverlay}>
          <TouchableOpacity style={styles.composerBackdrop} activeOpacity={1} onPress={() => setComposer(null)} />
          <View style={[styles.composerSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.composerHandle} />
            <View style={styles.composerHeadRow}>
              <Text style={[styles.composerTitle, { color: colors.foreground }]}>
                {composer === "collab" ? "Send collab request" : "Share a product"}
              </Text>
              <TouchableOpacity onPress={() => setComposer(null)}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            {composer === "collab" ? (
              <View style={{ gap: 12 }}>
                <Text style={[styles.composerLabel, { color: colors.foreground }]}>Type</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {COLLAB_TYPES.map((t) => {
                    const sel = collabType === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[styles.composerChip, { backgroundColor: sel ? colors.primary + "15" : colors.muted, borderColor: sel ? colors.primary : colors.border }]}
                        onPress={() => { Haptics.selectionAsync(); setCollabType(t); }}
                      >
                        <Text style={[styles.composerChipText, { color: sel ? colors.primary : colors.mutedForeground }]}>{t}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <TextInput
                  style={[styles.composerInput, styles.composerInputMulti, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                  placeholder="Add a note (optional)…"
                  placeholderTextColor={colors.mutedForeground}
                  value={collabNote}
                  onChangeText={setCollabNote}
                  multiline
                  maxLength={300}
                />
                <TouchableOpacity style={[styles.composerSend, { backgroundColor: colors.primary }]} onPress={handleSendCollab} activeOpacity={0.9}>
                  <Feather name="send" size={16} color="#fff" />
                  <Text style={styles.composerSendText}>Send request</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                <TextInput
                  style={[styles.composerInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                  placeholder="Product name"
                  placeholderTextColor={colors.mutedForeground}
                  value={prodName}
                  onChangeText={setProdName}
                  maxLength={60}
                />
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <TextInput
                    style={[styles.composerInput, { flex: 1, backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                    placeholder="Price (e.g. £45)"
                    placeholderTextColor={colors.mutedForeground}
                    value={prodPrice}
                    onChangeText={setProdPrice}
                    maxLength={20}
                  />
                  <TextInput
                    style={[styles.composerInput, { flex: 1.4, backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                    placeholder="Link (optional)"
                    placeholderTextColor={colors.mutedForeground}
                    value={prodUrl}
                    onChangeText={setProdUrl}
                    autoCapitalize="none"
                  />
                </View>
                <TouchableOpacity
                  style={[styles.composerSend, { backgroundColor: prodName.trim() ? colors.primary : colors.muted }]}
                  onPress={handleSendProduct}
                  disabled={!prodName.trim()}
                  activeOpacity={0.9}
                >
                  <Feather name="send" size={16} color={prodName.trim() ? "#fff" : colors.mutedForeground} />
                  <Text style={[styles.composerSendText, { color: prodName.trim() ? "#fff" : colors.mutedForeground }]}>Share product</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatarText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  headerIdentity: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  headerInfo: { flex: 1 },
  headerNames: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: -0.2,
  },
  headerSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  profileBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  msgRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 6,
  },
  msgRowMe: { justifyContent: "flex-end" },
  msgRowThem: { justifyContent: "flex-start" },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  msgAvatarText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  msgSender: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    paddingHorizontal: 4,
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  bubbleText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 21,
  },
  timestamp: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    paddingHorizontal: 4,
  },
  icebreakerSection: {
    gap: 8,
    paddingTop: 8,
    paddingBottom: 16,
  },
  icebreakerTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  icebreakerChip: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(108,59,255,0.34)",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  icebreakerText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "#000000",
    lineHeight: 20,
  },
  safetyBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginHorizontal: 12,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  safetyText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    fontFamily: "Inter_500Medium",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    maxHeight: 100,
    borderWidth: 1,
    borderColor: "rgba(108,59,255,0.34)",
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  attachHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingBottom: 6,
    marginBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  attachHeadText: { fontSize: 12, fontFamily: "Inter_600SemiBold", flexShrink: 1 },
  attachLinkRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  attachLinkText: { fontSize: 12.5, fontFamily: "Inter_500Medium", flexShrink: 1 },
  quickBar: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  quickChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  composerOverlay: { flex: 1, justifyContent: "flex-end" },
  composerBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  composerSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  composerHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.18)", marginTop: 10, marginBottom: 8 },
  composerHeadRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  composerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  composerLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  composerChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  composerChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  composerInput: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  composerInputMulti: { minHeight: 80, textAlignVertical: "top" },
  composerSend: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, marginTop: 2 },
  composerSendText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
