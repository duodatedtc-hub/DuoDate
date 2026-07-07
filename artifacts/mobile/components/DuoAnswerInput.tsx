import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

import MediaView from "@/components/MediaView";
import type { DuoAnswerMedia } from "@/context/AppContext";
import type { DuoQuestionType } from "@/data/duoConnectData";
import { captureMedia, pickMedia } from "@/utils/media";


export interface DuoAnswerPayload {
  text?: string;
  choice?: string;
  emojis?: string;
  media?: DuoAnswerMedia;
}

interface Props {
  type: DuoQuestionType;
  options?: string[];
  /** The member currently answering — shown in the placeholder. */
  memberLabel: string;
  onSubmit: (payload: DuoAnswerPayload) => void;
}

// Renders the right input control for a Duo Connect question type and hands the
// finished answer back to the parent. Choice-style questions submit on tap;
// text / emoji / media types collect input then submit on the button.
export default function DuoAnswerInput({ type, options, memberLabel, onSubmit }: Props) {
  const [text, setText] = useState("");
  const [emojis, setEmojis] = useState("");
  const [media, setMedia] = useState<DuoAnswerMedia | null>(null);
  const [busy, setBusy] = useState(false);

  if (type === "choice" || type === "this-or-that") {
    return (
      <View style={type === "this-or-that" ? styles.torRow : styles.choiceCol}>
        {(options ?? []).map((opt) => (
          <TouchableOpacity
            key={opt}
            style={[styles.choiceBtn, type === "this-or-that" && styles.torBtn]}
            activeOpacity={0.85}
            onPress={() => onSubmit({ choice: opt })}
          >
            <Text style={styles.choiceText}>{opt}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }

  if (type === "emoji") {
    return (
      <View>
        <TextInput
          style={styles.emojiInput}
          value={emojis}
          onChangeText={setEmojis}
          placeholder="😍 🎉 ✨"
          placeholderTextColor={activeColors().mutedForeground}
          maxLength={12}
        />
        <SubmitButton
          label="Share answer"
          disabled={!emojis.trim()}
          onPress={() => onSubmit({ emojis: emojis.trim() })}
        />
      </View>
    );
  }

  if (type === "photo" || type === "video") {
    async function grab(fromCamera: boolean) {
      setBusy(true);
      try {
        const picked = fromCamera ? await captureMedia() : await pickMedia();
        if (picked) setMedia(picked);
      } finally {
        setBusy(false);
      }
    }
    const noun = type === "video" ? "video" : "photo";
    return (
      <View>
        {media ? (
          <View style={styles.mediaPreview}>
            <MediaView uri={media.uri} kind={media.kind} scale controls={media.kind === "video"} />
            <TouchableOpacity style={styles.mediaClear} onPress={() => setMedia(null)} activeOpacity={0.8}>
              <Feather name="x" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.mediaRow}>
            <TouchableOpacity style={styles.mediaBtn} activeOpacity={0.85} disabled={busy} onPress={() => grab(true)}>
              <Feather name={type === "video" ? "video" : "camera"} size={16} color={activeColors().primary} />
              <Text style={styles.mediaBtnText}>Capture</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaBtn} activeOpacity={0.85} disabled={busy} onPress={() => grab(false)}>
              <Feather name="image" size={16} color={activeColors().primary} />
              <Text style={styles.mediaBtnText}>Choose</Text>
            </TouchableOpacity>
          </View>
        )}
        <SubmitButton
          label={`Share ${noun}`}
          disabled={!media}
          onPress={() => media && onSubmit({ media })}
        />
      </View>
    );
  }

  // Default: free text.
  return (
    <View>
      <TextInput
        style={styles.textInput}
        value={text}
        onChangeText={setText}
        placeholder={`Answer as ${memberLabel}...`}
        placeholderTextColor={activeColors().mutedForeground}
        multiline
        maxLength={500}
      />
      <SubmitButton
        label="Share answer"
        disabled={!text.trim()}
        onPress={() => onSubmit({ text: text.trim() })}
      />
    </View>
  );
}

function SubmitButton({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[styles.submit, disabled && styles.submitDisabled]}
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
    >
      <Text style={[styles.submitText, disabled && styles.submitTextDisabled]}>{label}</Text>
      <Feather name="arrow-right" size={16} color={disabled ? "rgba(0,0,0,0.4)" : "#fff"} />
    </TouchableOpacity>
  );
}

const styles = themed((c) => StyleSheet.create({
  choiceCol: { gap: 10 },
  torRow: { flexDirection: "row", gap: 10 },
  choiceBtn: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: c.card,
  },
  torBtn: { flex: 1, alignItems: "center" },
  choiceText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text, textAlign: "center" },
  emojiInput: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 26,
    letterSpacing: 4,
    textAlign: "center",
    marginBottom: 12,
    backgroundColor: c.card,
  },
  textInput: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    minHeight: 92,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: c.text,
    textAlignVertical: "top",
    marginBottom: 12,
    backgroundColor: c.card,
  },
  mediaRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  mediaBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    paddingVertical: 14,
    backgroundColor: c.card,
  },
  mediaBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  mediaPreview: { position: "relative", marginBottom: 12 },
  mediaClear: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  submit: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: activeColors().primary,
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 14,
    paddingVertical: 14,
  },
  submitDisabled: { backgroundColor: c.muted },
  submitText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  submitTextDisabled: { color: c.mutedForeground },
}));
