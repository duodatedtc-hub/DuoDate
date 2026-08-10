import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import SponsoredCard, { type AdUnit } from "@/components/SponsoredCard";

export interface SearchablePost {
  id: string;
  /** Who posted it — couple names, business name, "You", etc. */
  title: string;
  /** The post text searched for hashtags & keywords. */
  text: string;
  /** Optional small tag shown next to the title (e.g. post type). */
  tag?: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  posts: SearchablePost[];
  placeholder?: string;
  onSelect: (id: string) => void;
  /** Optional sponsored placement shown above search results. */
  sponsored?: AdUnit;
}

const HASHTAG_RE = /#\w+/g;

function extractHashtags(text: string): string[] {
  return text.match(HASHTAG_RE)?.map((h) => h.toLowerCase()) ?? [];
}

/**
 * Full-screen search modal for feed content. Typing `#tag` matches posts by
 * hashtag; plain words match anywhere in the post text. When the query is
 * empty, all hashtags found across the feed are offered as tappable chips.
 */
export default function HashtagSearch({ visible, onClose, posts, placeholder, onSelect, sponsored }: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts) {
      for (const t of extractHashtags(p.text)) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, [posts]);

  const q = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!q) return [];
    if (q.startsWith("#")) {
      const bare = q.slice(1);
      if (!bare) return [];
      return posts.filter((p) => extractHashtags(p.text).some((t) => t.slice(1).startsWith(bare)));
    }
    return posts.filter(
      (p) => p.text.toLowerCase().includes(q) || p.title.toLowerCase().includes(q),
    );
  }, [q, posts]);

  function close() {
    setQuery("");
    onClose();
  }

  function pick(id: string) {
    Haptics.selectionAsync();
    setQuery("");
    onSelect(id);
  }

  function snippet(text: string): string {
    const idx = text.toLowerCase().indexOf(q.startsWith("#") ? q : q);
    if (idx <= 30) return text;
    return "…" + text.slice(idx - 20);
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.container, { backgroundColor: c.background, paddingTop: insets.top + 8 }]}
      >
        <View style={styles.topRow}>
          <View style={[styles.inputWrap, { backgroundColor: c.card, borderColor: c.border }]}>
            <Feather name="search" size={16} color={c.mutedForeground} />
            <TextInput
              style={[styles.input, { color: c.text }]}
              value={query}
              onChangeText={setQuery}
              placeholder={placeholder ?? "Search hashtags #"}
              placeholderTextColor={c.mutedForeground}
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery("")} hitSlop={8}>
                <Feather name="x-circle" size={16} color={c.mutedForeground} />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity onPress={close} hitSlop={8} style={styles.cancelBtn}>
            <Text style={[styles.cancelText, { color: c.primary }]}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {!q ? (
          <View style={styles.tagsWrap}>
            {allTags.length > 0 ? (
              <>
                <Text style={[styles.sectionLabel, { color: c.mutedForeground }]}>
                  Trending hashtags
                </Text>
                <View style={styles.tagChips}>
                  {allTags.slice(0, 20).map((t) => (
                    <TouchableOpacity
                      key={t}
                      style={[styles.chip, { backgroundColor: c.card, borderColor: c.border }]}
                      onPress={() => setQuery(t)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.chipText, { color: c.primary }]}>{t}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            ) : (
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                Search posts by keyword, or type # to find hashtags.
              </Text>
            )}
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(p) => p.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            ListHeaderComponent={
              sponsored ? (
                <View style={{ paddingHorizontal: 16, paddingTop: 10 }}>
                  <SponsoredCard ad={sponsored} compact />
                </View>
              ) : null
            }
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                No posts match "{query}".
              </Text>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.result, { borderBottomColor: c.border }]}
                onPress={() => pick(item.id)}
                activeOpacity={0.75}
              >
                <View style={[styles.resultIcon, { backgroundColor: c.primary + "1A" }]}>
                  <Feather name={q.startsWith("#") ? "hash" : "file-text"} size={15} color={c.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.resultTop}>
                    <Text style={[styles.resultTitle, { color: c.text }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {item.tag ? (
                      <Text style={[styles.resultTag, { color: c.mutedForeground }]}>{item.tag}</Text>
                    ) : null}
                  </View>
                  <Text style={[styles.resultText, { color: c.mutedForeground }]} numberOfLines={2}>
                    {snippet(item.text)}
                  </Text>
                </View>
                <Feather name="chevron-right" size={16} color={c.mutedForeground} />
              </TouchableOpacity>
            )}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  inputWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 14.5,
    fontFamily: "Inter_400Regular",
    paddingVertical: 0,
    textAlignVertical: "center",
    includeFontPadding: false,
  },
  cancelBtn: { paddingVertical: 6 },
  cancelText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  tagsWrap: { gap: 10 },
  sectionLabel: {
    fontSize: 11.5,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  tagChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 30 },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  resultIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  resultTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  resultTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", flexShrink: 1 },
  resultTag: { fontSize: 11, fontFamily: "Inter_500Medium" },
  resultText: { fontSize: 12.5, fontFamily: "Inter_400Regular", marginTop: 2, lineHeight: 17 },
});
