import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Platform,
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
import { getBusiness } from "@/data/businessData";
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
  const { conversations, sendMessage, profile } = useApp();
  const [inputText, setInputText] = useState("");
  const flatListRef = useRef<FlatList>(null);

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
                  <Text
                    style={[
                      styles.bubbleText,
                      { color: isMe ? "#fff" : colors.foreground },
                    ]}
                  >
                    {item.text}
                  </Text>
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
});
