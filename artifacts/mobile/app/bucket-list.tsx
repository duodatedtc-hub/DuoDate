import { themed, activeColors } from "@/constants/theme";
import { checkUploadAllowed, OWNERSHIP_CONFIRM_TEXT } from "@/utils/contentPolicy";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import React, { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";
import { useShare } from "@/context/ShareContext";
import {
  BUCKET_CATEGORIES,
  bucketCategoryMeta,
  type BucketCategory,
  type BucketListItem,
  type Visibility,
} from "@/data/bucketData";
import { confirmDialog, notify } from "@/utils/dialog";
import { captureMedia, pickMediaMulti, type PickedMedia } from "@/utils/media";


function formatDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function BucketListScreen() {
  const insets = useSafeAreaInsets();
  const {
    bucketList,
    addBucketItem,
    updateBucketItem,
    deleteBucketItem,
    toggleBucketVisibility,
    reorderBucketItem,
    completeBucketItem,
    reopenBucketItem,
    addUserPost,
    addStorySegment,
    profile,
  } = useApp();
  const { shareContent } = useShare();

  function shareCompletedItem(item: BucketListItem) {
    const creator = profile
      ? profile.name2
        ? `${profile.name1} & ${profile.name2}`
        : profile.name1
      : undefined;
    const photo = item.media?.find((m) => m.kind === "image");
    shareContent({
      type: "bucket",
      title: `✅ ${item.title}`,
      body: `Another one ticked off our DuoDate bucket list!${item.notes ? ` ${item.notes}` : ""}`,
      creator,
      imageSource: photo ? { uri: photo.uri } : null,
    });
  }

  const [filter, setFilter] = useState<"All" | BucketCategory>("All");

  // Add / edit form modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BucketListItem | null>(null);
  const [fTitle, setFTitle] = useState("");
  const [fDesc, setFDesc] = useState("");
  const [fCategory, setFCategory] = useState<BucketCategory>("Travel");
  const [fLocation, setFLocation] = useState("");
  const [fTargetDate, setFTargetDate] = useState("");
  const [fPublic, setFPublic] = useState(true);

  // Complete modal
  const [completeItem, setCompleteItem] = useState<BucketListItem | null>(null);
  const [cMedia, setCMedia] = useState<PickedMedia[]>([]);
  const [cNotes, setCNotes] = useState("");
  const [cPost, setCPost] = useState(true);
  const [cStory, setCStory] = useState(false);

  const active = useMemo(
    () =>
      bucketList
        .filter((b) => !b.completed)
        .filter((b) => filter === "All" || b.category === filter)
        .sort((a, b) => a.order - b.order),
    [bucketList, filter],
  );
  const completed = useMemo(
    () =>
      bucketList
        .filter((b) => b.completed)
        .filter((b) => filter === "All" || b.category === filter)
        .sort((a, b) => (b.completedDate ?? "").localeCompare(a.completedDate ?? "")),
    [bucketList, filter],
  );

  const totalCount = bucketList.length;
  const doneCount = bucketList.filter((b) => b.completed).length;

  function openAdd() {
    setEditing(null);
    setFTitle("");
    setFDesc("");
    setFCategory("Travel");
    setFLocation("");
    setFTargetDate("");
    setFPublic(true);
    setFormOpen(true);
  }

  function openEdit(item: BucketListItem) {
    setEditing(item);
    setFTitle(item.title);
    setFDesc(item.description ?? "");
    setFCategory(item.category);
    setFLocation(item.location ?? "");
    setFTargetDate(item.targetDate ?? "");
    setFPublic(item.visibility === "public");
    setFormOpen(true);
  }

  function saveForm() {
    const title = fTitle.trim();
    if (!title) {
      notify("Add a title", "Give your bucket list goal a name.");
      return;
    }
    const visibility: Visibility = fPublic ? "public" : "private";
    if (editing) {
      updateBucketItem(editing.id, {
        title,
        description: fDesc.trim() || undefined,
        category: fCategory,
        location: fLocation.trim() || undefined,
        targetDate: fTargetDate.trim() || undefined,
        visibility,
      });
    } else {
      addBucketItem({
        title,
        description: fDesc.trim() || undefined,
        category: fCategory,
        location: fLocation.trim() || undefined,
        targetDate: fTargetDate.trim() || undefined,
        visibility,
      });
    }
    setFormOpen(false);
  }

  function openComplete(item: BucketListItem) {
    setCompleteItem(item);
    setCMedia([]);
    setCNotes("");
    setCPost(true);
    setCStory(false);
  }

  async function addCompleteMedia(fromCamera: boolean) {
    if (fromCamera) {
      const m = await captureMedia();
      if (m) setCMedia((prev) => [...prev, m]);
    } else {
      const m = await pickMediaMulti(6);
      if (m.length) setCMedia((prev) => [...prev, ...m]);
    }
  }

  async function confirmComplete() {
    if (!completeItem) return;
    const media = cMedia.map((m) => ({ uri: m.uri, kind: m.kind, width: m.width, height: m.height }));
    // Sharing completion media to feed/story goes through the same policy
    // guard + ownership confirmation as every other upload route.
    if (media.length && (cPost || cStory)) {
      const guard = await checkUploadAllowed();
      if (!guard.allowed) {
        notify("Upload restricted", guard.reason);
        return;
      }
      const confirmed = await new Promise<boolean>((resolve) => {
        confirmDialog({
          title: "Before you share",
          message: OWNERSHIP_CONFIRM_TEXT + ".",
          confirmText: "I confirm — share",
          onConfirm: () => resolve(true),
          onCancel: () => resolve(false),
        });
      });
      if (!confirmed) return;
    }
    completeBucketItem(completeItem.id, {
      media: media.length ? media : undefined,
      notes: cNotes.trim() || undefined,
    });
    if (media.length && cPost) {
      addUserPost({
        caption: `✅ Bucket list: ${completeItem.title}${cNotes.trim() ? ` — ${cNotes.trim()}` : ""}`,
        media: media[0],
        mediaItems: media,
      });
    }
    if (media.length && cStory) {
      addStorySegment(media[0], `Ticked off: ${completeItem.title}`);
    }
    setCompleteItem(null);
    notify("Nice one! 🎉", "Added to your DuoDate Passport.");
  }

  function onDelete(item: BucketListItem) {
    confirmDialog({
      title: "Delete goal",
      message: `Remove "${item.title}" from your bucket list?`,
      confirmText: "Delete",
      destructive: true,
      onConfirm: () => deleteBucketItem(item.id),
    });
  }

  const chips: ("All" | BucketCategory)[] = ["All", ...BUCKET_CATEGORIES.map((c) => c.key)];

  return (
    <View style={styles.container}>
      <PageHeader title="Bucket List" subtitle={`${doneCount} of ${totalCount} completed`} />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Progress */}
        <View style={styles.progressCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.progressTitle}>Your shared goals</Text>
            <Text style={styles.progressSub}>
              {totalCount === 0
                ? "Start dreaming — add your first goal."
                : `${Math.round((doneCount / Math.max(1, totalCount)) * 100)}% of your list ticked off`}
            </Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${totalCount ? (doneCount / totalCount) * 100 : 0}%` },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Category filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {chips.map((c) => {
            const activeChip = filter === c;
            const color = c === "All" ? activeColors().primary : bucketCategoryMeta(c).color;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.filterChip, activeChip && { backgroundColor: color, borderColor: color }]}
                onPress={() => setFilter(c)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterChipText, activeChip && { color: "#fff" }]}>{c}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Active goals */}
        <Text style={styles.sectionLabel}>To do</Text>
        {active.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="flag" size={26} color={activeColors().primary} />
            <Text style={styles.emptyText}>No goals here yet. Tap + to add one.</Text>
          </View>
        ) : (
          active.map((item, idx) => {
            const meta = bucketCategoryMeta(item.category);
            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={[styles.catIcon, { backgroundColor: meta.color }]}>
                    <Feather name={meta.icon} size={15} color="#fff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <View style={styles.metaRow}>
                      <Text style={styles.metaText}>{item.category}</Text>
                      {item.location ? (
                        <Text style={styles.metaText}> · {item.location}</Text>
                      ) : null}
                      {item.targetDate ? (
                        <Text style={styles.metaText}> · 🎯 {item.targetDate}</Text>
                      ) : null}
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => toggleBucketVisibility(item.id)}
                    style={styles.visBtn}
                    activeOpacity={0.7}
                  >
                    <Feather
                      name={item.visibility === "public" ? "globe" : "lock"}
                      size={14}
                      color={item.visibility === "public" ? "#248B3E" : "rgba(0,0,0,0.5)"}
                    />
                  </TouchableOpacity>
                </View>

                {item.description ? (
                  <Text style={styles.cardDesc}>{item.description}</Text>
                ) : null}

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.primaryBtn]}
                    onPress={() => openComplete(item)}
                    activeOpacity={0.85}
                  >
                    <Feather name="check" size={14} color="#fff" />
                    <Text style={styles.primaryBtnText}>Mark done</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => openEdit(item)} activeOpacity={0.7}>
                    <Feather name="edit-2" size={14} color={activeColors().text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.iconBtn, idx === 0 && styles.iconBtnDisabled]}
                    disabled={idx === 0}
                    onPress={() => reorderBucketItem(item.id, "up")}
                    activeOpacity={0.7}
                  >
                    <Feather name="arrow-up" size={14} color={activeColors().text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.iconBtn, idx === active.length - 1 && styles.iconBtnDisabled]}
                    disabled={idx === active.length - 1}
                    onPress={() => reorderBucketItem(item.id, "down")}
                    activeOpacity={0.7}
                  >
                    <Feather name="arrow-down" size={14} color={activeColors().text} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.iconBtn} onPress={() => onDelete(item)} activeOpacity={0.7}>
                    <Feather name="trash-2" size={14} color="#B32922" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        {/* Completed goals */}
        {completed.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Completed</Text>
            {completed.map((item) => {
              const meta = bucketCategoryMeta(item.category);
              return (
                <View key={item.id} style={[styles.card, styles.cardDone]}>
                  <View style={styles.cardTop}>
                    <View style={[styles.catIcon, { backgroundColor: "#248B3E" }]}>
                      <Feather name="check" size={15} color="#fff" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, styles.cardTitleDone]}>{item.title}</Text>
                      <Text style={styles.metaText}>
                        {meta.key} · Completed {formatDate(item.completedDate)}
                      </Text>
                    </View>
                    {item.visibility === "public" ? (
                      <TouchableOpacity
                        onPress={() => shareCompletedItem(item)}
                        style={styles.visBtn}
                        activeOpacity={0.7}
                      >
                        <Feather name="share-2" size={14} color={activeColors().primary} />
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      onPress={() => reopenBucketItem(item.id)}
                      style={styles.visBtn}
                      activeOpacity={0.7}
                    >
                      <Feather name="rotate-ccw" size={14} color="rgba(0,0,0,0.5)" />
                    </TouchableOpacity>
                  </View>
                  {item.notes ? <Text style={styles.cardDesc}>{item.notes}</Text> : null}
                  {item.media && item.media.length > 0 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 8, marginTop: 10 }}
                    >
                      {item.media.map((m, i) => (
                        <View key={i} style={styles.thumbWrap}>
                          <Image source={{ uri: m.uri }} style={styles.thumb} contentFit="cover" />
                          {m.kind === "video" ? (
                            <View style={styles.playBadge}>
                              <Feather name="play" size={12} color="#fff" />
                            </View>
                          ) : null}
                        </View>
                      ))}
                    </ScrollView>
                  ) : null}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 24 }]}
        onPress={openAdd}
        activeOpacity={0.9}
      >
        <Feather name="plus" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Add / Edit modal */}
      <Modal visible={formOpen} animationType="slide" transparent onRequestClose={() => setFormOpen(false)}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{editing ? "Edit goal" : "New bucket list goal"}</Text>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.inputLabel}>Title</Text>
              <TextInput
                style={styles.input}
                value={fTitle}
                onChangeText={setFTitle}
                placeholder="e.g. Visit Paris together"
                placeholderTextColor={activeColors().mutedForeground}
              />

              <Text style={styles.inputLabel}>Description (optional)</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={fDesc}
                onChangeText={setFDesc}
                placeholder="Add a few details…"
                placeholderTextColor={activeColors().mutedForeground}
                multiline
              />

              <Text style={styles.inputLabel}>Category</Text>
              <View style={styles.catWrap}>
                {BUCKET_CATEGORIES.map((c) => {
                  const on = fCategory === c.key;
                  return (
                    <TouchableOpacity
                      key={c.key}
                      style={[styles.catChip, on && { backgroundColor: c.color, borderColor: c.color }]}
                      onPress={() => setFCategory(c.key)}
                      activeOpacity={0.8}
                    >
                      <Feather name={c.icon} size={12} color={on ? "#fff" : c.color} />
                      <Text style={[styles.catChipText, on && { color: "#fff" }]}>{c.key}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Location (optional)</Text>
              <TextInput
                style={styles.input}
                value={fLocation}
                onChangeText={setFLocation}
                placeholder="e.g. South London"
                placeholderTextColor={activeColors().mutedForeground}
              />

              <Text style={styles.inputLabel}>Target date (optional)</Text>
              <TextInput
                style={styles.input}
                value={fTargetDate}
                onChangeText={setFTargetDate}
                placeholder="e.g. Summer 2026"
                placeholderTextColor={activeColors().mutedForeground}
              />

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchLabel}>Show on our public profile</Text>
                  <Text style={styles.switchSub}>Private goals are only visible to you.</Text>
                </View>
                <Switch
                  value={fPublic}
                  onValueChange={setFPublic}
                  trackColor={{ true: activeColors().primary, false: "#ccc" }}
                />
              </View>
            </ScrollView>

            <View style={styles.sheetActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setFormOpen(false)} activeOpacity={0.8}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveForm} activeOpacity={0.9}>
                <Text style={styles.saveBtnText}>{editing ? "Save" : "Add goal"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Complete modal */}
      <Modal
        visible={!!completeItem}
        animationType="slide"
        transparent
        onRequestClose={() => setCompleteItem(null)}
      >
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Mark as done 🎉</Text>
            <Text style={styles.sheetSub} numberOfLines={2}>
              {completeItem?.title}
            </Text>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.inputLabel}>Add photos or video (optional)</Text>
              <View style={styles.mediaBtnRow}>
                <TouchableOpacity style={styles.mediaBtn} onPress={() => addCompleteMedia(true)} activeOpacity={0.8}>
                  <Feather name="camera" size={15} color={activeColors().primary} />
                  <Text style={styles.mediaBtnText}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.mediaBtn} onPress={() => addCompleteMedia(false)} activeOpacity={0.8}>
                  <Feather name="image" size={15} color={activeColors().primary} />
                  <Text style={styles.mediaBtnText}>Gallery</Text>
                </TouchableOpacity>
              </View>
              {cMedia.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {cMedia.map((m, i) => (
                    <View key={i} style={styles.thumbWrap}>
                      <Image source={{ uri: m.uri }} style={styles.thumb} contentFit="cover" />
                      <TouchableOpacity
                        style={styles.thumbRemove}
                        onPress={() => setCMedia((prev) => prev.filter((_, j) => j !== i))}
                      >
                        <Feather name="x" size={11} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              ) : null}

              <Text style={styles.inputLabel}>Notes (optional)</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={cNotes}
                onChangeText={setCNotes}
                placeholder="How was it?"
                placeholderTextColor={activeColors().mutedForeground}
                multiline
              />

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { flex: 1 }]}>Share to feed</Text>
                <Switch value={cPost} onValueChange={setCPost} trackColor={{ true: activeColors().primary, false: "#ccc" }} />
              </View>
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { flex: 1 }]}>Add to our Story (24h)</Text>
                <Switch value={cStory} onValueChange={setCStory} trackColor={{ true: activeColors().primary, false: "#ccc" }} />
              </View>
              {cMedia.length === 0 && (cPost || cStory) ? (
                <Text style={styles.hintText}>Add media to share to your feed or story.</Text>
              ) : null}
            </ScrollView>

            <View style={styles.sheetActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setCompleteItem(null)} activeOpacity={0.8}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={confirmComplete} activeOpacity={0.9}>
                <Text style={styles.saveBtnText}>Complete</Text>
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
  progressCard: {
    flexDirection: "row",
    alignItems: "center",
    margin: 16,
    marginBottom: 6,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: "#F7F4FF",
  },
  progressTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.text },
  progressSub: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#E7E0F7",
    marginTop: 12,
    overflow: "hidden",
  },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: activeColors().primary },
  chipRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.card,
  },
  filterChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.text },
  sectionLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: c.mutedForeground,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: c.card,
  },
  cardDone: { backgroundColor: "#F5FBF6" },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  catIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 15.5, fontFamily: "Inter_600SemiBold", color: c.text },
  cardTitleDone: { textDecorationLine: "line-through", color: c.mutedForeground },
  metaRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 2 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground },
  visBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: activeColors().border,
    alignItems: "center",
    justifyContent: "center",
  },
  cardDesc: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 10, lineHeight: 19 },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: activeColors().primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  primaryBtnText: { color: "#fff", fontSize: 13.5, fontFamily: "Inter_600SemiBold" },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: activeColors().border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.card,
  },
  iconBtnDisabled: { opacity: 0.3 },
  thumbWrap: { width: 84, height: 84, borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: activeColors().border },
  thumb: { width: "100%", height: "100%" },
  playBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbRemove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  empty: { alignItems: "center", gap: 8, paddingVertical: 30, paddingHorizontal: 30 },
  emptyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center" },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: activeColors().primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: activeColors().border,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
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
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#ddd",
    marginBottom: 12,
  },
  sheetTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text, marginBottom: 4 },
  sheetSub: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginBottom: 8 },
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
  inputMultiline: { minHeight: 72, textAlignVertical: "top" },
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
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16 },
  switchLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: c.text },
  switchSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  mediaBtnRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  mediaBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: "#F7F4FF",
  },
  mediaBtnText: { fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  hintText: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.accent, marginTop: 8 },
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
