import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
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
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import {
  COMMUNITY_CATEGORIES,
  communityCategoryMeta,
  type CommunityCategory,
  type CommunityQuestion,
} from "@/data/communityData";
import { notify } from "@/utils/dialog";


type Sort = "trending" | "recent" | "following" | "saved";

function relative(iso: string) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return `${Math.floor(d / 7)}w`;
}

export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    communityQuestions,
    askQuestion,
    toggleQuestionLike,
    toggleFollowQuestion,
    toggleSaveQuestion,
  } = useApp();

  const [sort, setSort] = useState<Sort>("trending");
  const [category, setCategory] = useState<"All" | CommunityCategory>("All");
  const [search, setSearch] = useState("");

  const [askOpen, setAskOpen] = useState(false);
  const [aCategory, setACategory] = useState<CommunityCategory>("General");
  const [aTitle, setATitle] = useState("");
  const [aBody, setABody] = useState("");

  const list = useMemo(() => {
    let items = communityQuestions.filter((q) => !q.reported);
    if (category !== "All") items = items.filter((q) => q.category === category);
    const term = search.trim().toLowerCase();
    if (term) {
      items = items.filter(
        (q) =>
          q.title.toLowerCase().includes(term) ||
          (q.body ?? "").toLowerCase().includes(term) ||
          q.category.toLowerCase().includes(term),
      );
    }
    if (sort === "following") items = items.filter((q) => q.followedByMe);
    if (sort === "saved") items = items.filter((q) => q.savedByMe);
    const sorted = [...items];
    if (sort === "recent") {
      sorted.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } else if (sort === "trending") {
      sorted.sort(
        (a, b) => b.likes + b.replies.length * 2 - (a.likes + a.replies.length * 2),
      );
    } else {
      sorted.sort((a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime());
    }
    return sorted;
  }, [communityQuestions, category, search, sort]);

  function submitAsk() {
    const title = aTitle.trim();
    if (title.length < 8) {
      notify("Add more detail", "Write a clear question (at least 8 characters).");
      return;
    }
    askQuestion({ category: aCategory, title, body: aBody.trim() || undefined });
    setAskOpen(false);
    setATitle("");
    setABody("");
    setACategory("General");
  }

  const sorts: { key: Sort; label: string; icon: keyof typeof Feather.glyphMap }[] = [
    { key: "trending", label: "Trending", icon: "trending-up" },
    { key: "recent", label: "Recent", icon: "clock" },
    { key: "following", label: "Following", icon: "bell" },
    { key: "saved", label: "Saved", icon: "bookmark" },
  ];

  const categories: ("All" | CommunityCategory)[] = ["All", ...COMMUNITY_CATEGORIES.map((c) => c.key)];

  const renderCard = (q: CommunityQuestion) => {
    const meta = communityCategoryMeta(q.category);
    return (
      <TouchableOpacity
        key={q.id}
        style={styles.card}
        activeOpacity={0.9}
        onPress={() => router.push(`/community/${q.id}` as never)}
      >
        <View style={styles.cardHead}>
          <View style={[styles.catPill, { backgroundColor: meta.color }]}>
            <Feather name={meta.icon} size={11} color="#fff" />
            <Text style={styles.catPillText}>{q.category}</Text>
          </View>
          <Text style={styles.timeText}>{relative(q.timestamp)}</Text>
        </View>

        <Text style={styles.cardTitle}>{q.title}</Text>
        {q.body ? (
          <Text style={styles.cardBody} numberOfLines={2}>
            {q.body}
          </Text>
        ) : null}

        <View style={styles.authorRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{q.author.name.slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text style={styles.authorName} numberOfLines={1}>
            {q.author.name}
          </Text>
          {q.author.verified ? <Feather name="check-circle" size={12} color="#34659E" /> : null}
          {q.author.business ? (
            <View style={styles.bizTag}>
              <Text style={styles.bizTagText}>Business</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => toggleQuestionLike(q.id)}
            activeOpacity={0.7}
          >
            <Feather name="heart" size={15} color={q.likedByMe ? "#B32922" : "rgba(0,0,0,0.55)"} />
            <Text style={[styles.actionText, q.likedByMe && { color: "#B32922" }]}>{q.likes}</Text>
          </TouchableOpacity>
          <View style={styles.actionBtn}>
            <Feather name="message-circle" size={15} color="rgba(0,0,0,0.55)" />
            <Text style={styles.actionText}>{q.replies.length}</Text>
          </View>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => toggleFollowQuestion(q.id)}
            activeOpacity={0.7}
          >
            <Feather name={q.followedByMe ? "bell" : "bell"} size={15} color={q.followedByMe ? activeColors().primary : "rgba(0,0,0,0.55)"} />
            <Text style={[styles.actionText, q.followedByMe && { color: activeColors().primary }]}>
              {q.followedByMe ? "Following" : "Follow"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtnEnd}
            onPress={() => toggleSaveQuestion(q.id)}
            activeOpacity={0.7}
          >
            <Feather
              name="bookmark"
              size={16}
              color={q.savedByMe ? activeColors().primary : "rgba(0,0,0,0.55)"}
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <PageHeader title="Ask the Community" subtitle="Advice from real duos & businesses" />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Search */}
        <View style={styles.searchWrap}>
          <Feather name="search" size={16} color="rgba(0,0,0,0.4)" />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search questions…"
            placeholderTextColor={activeColors().mutedForeground}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color="rgba(0,0,0,0.4)" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Sort tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {sorts.map((s) => {
            const on = sort === s.key;
            return (
              <TouchableOpacity
                key={s.key}
                style={[styles.sortChip, on && { backgroundColor: activeColors().primary, borderColor: activeColors().primary }]}
                onPress={() => setSort(s.key)}
                activeOpacity={0.8}
              >
                <Feather name={s.icon} size={12} color={on ? "#fff" : "#000"} />
                <Text style={[styles.sortChipText, on && { color: "#fff" }]}>{s.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Category filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {categories.map((c) => {
            const on = category === c;
            const color = c === "All" ? "#34659E" : communityCategoryMeta(c).color;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.filterChip, on && { backgroundColor: color, borderColor: color }]}
                onPress={() => setCategory(c)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterChipText, on && { color: "#fff" }]}>{c}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* List */}
        {list.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="message-circle" size={26} color={activeColors().primary} />
            <Text style={styles.emptyText}>
              {sort === "saved"
                ? "You haven't saved any questions yet."
                : sort === "following"
                  ? "You're not following any questions yet."
                  : "No questions found. Be the first to ask!"}
            </Text>
          </View>
        ) : (
          list.map(renderCard)
        )}
      </ScrollView>
      </KeyboardAvoidingView>

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 24 }]}
        onPress={() => setAskOpen(true)}
        activeOpacity={0.9}
      >
        <Feather name="edit-3" size={22} color="#fff" />
        <Text style={styles.fabText}>Ask</Text>
      </TouchableOpacity>

      {/* Ask modal */}
      <Modal visible={askOpen} animationType="slide" transparent onRequestClose={() => setAskOpen(false)}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Ask the community</Text>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.inputLabel}>Category</Text>
              <View style={styles.catWrap}>
                {COMMUNITY_CATEGORIES.map((c) => {
                  const on = aCategory === c.key;
                  return (
                    <TouchableOpacity
                      key={c.key}
                      style={[styles.catChip, on && { backgroundColor: c.color, borderColor: c.color }]}
                      onPress={() => setACategory(c.key)}
                      activeOpacity={0.8}
                    >
                      <Feather name={c.icon} size={12} color={on ? "#fff" : c.color} />
                      <Text style={[styles.catChipText, on && { color: "#fff" }]}>{c.key}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Your question</Text>
              <TextInput
                style={styles.input}
                value={aTitle}
                onChangeText={setATitle}
                placeholder="e.g. Best date night spots in Peckham?"
                placeholderTextColor={activeColors().mutedForeground}
              />

              <Text style={styles.inputLabel}>Add detail (optional)</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={aBody}
                onChangeText={setABody}
                placeholder="Context helps people give better answers… add #hashtags"
                placeholderTextColor={activeColors().mutedForeground}
                multiline
              />
            </ScrollView>

            <View style={styles.sheetActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setAskOpen(false)} activeOpacity={0.8}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={submitAsk} activeOpacity={0.9}>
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

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.card,
  },
  searchInput: { flex: 1, fontSize: 14.5, fontFamily: "Inter_400Regular", color: c.text },
  chipRow: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  sortChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.card,
  },
  sortChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.card,
  },
  filterChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.card,
  },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  catPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: "#fff" },
  timeText: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  cardTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text, lineHeight: 22 },
  cardBody: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 6, lineHeight: 19 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 12 },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },
  authorName: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text, maxWidth: 160 },
  bizTag: { backgroundColor: "#15101F", borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  bizTagText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#fff" },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionBtnEnd: { marginLeft: "auto" },
  actionText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.mutedForeground },
  empty: { alignItems: "center", gap: 10, paddingVertical: 40, paddingHorizontal: 40 },
  emptyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", lineHeight: 20 },
  fab: {
    position: "absolute",
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 26,
    backgroundColor: activeColors().primary,
    alignSelf: "flex-end",
    borderWidth: 1,
    borderColor: activeColors().border,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  fabText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: c.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: activeColors().border,
  },
  sheetHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "#ddd", marginBottom: 12 },
  sheetTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text, marginBottom: 4 },
  inputLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 14, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: activeColors().border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 9,
    fontSize: 14.5,
    fontFamily: "Inter_400Regular",
    color: c.text,
    backgroundColor: c.card,
  },
  inputMultiline: { minHeight: 90, textAlignVertical: "top" },
  catWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.card,
  },
  catChipText: { fontSize: 12.5, fontFamily: "Inter_500Medium", color: c.text },
  sheetActions: { flexDirection: "row", gap: 12, marginTop: 16 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: activeColors().border,
    alignItems: "center",
    backgroundColor: c.card,
  },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center", backgroundColor: activeColors().primary },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));
