import { themed, activeColors } from "@/constants/theme";
import { Feather, Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React, { useMemo, useState } from "react";
import {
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
import { useLocalSearchParams } from "expo-router";
import PageHeader from "@/components/PageHeader";
import MediaView from "@/components/MediaView";
import ShareSheet from "@/components/ShareSheet";
import { useApp, type SharedContentPreview } from "@/context/AppContext";
import { useShare } from "@/context/ShareContext";
import { passportForCouple, type PassportEntry } from "@/data/bucketData";
import { confirmDialog } from "@/utils/dialog";


function formatDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

const SOURCE_LABEL: Record<string, string> = {
  bucket: "Bucket list",
  experience: "Experience",
  event: "Event",
  venue: "Venue",
};

export default function PassportScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ coupleId?: string; name?: string; count?: string }>();
  const isVisitor = !!params.coupleId && params.coupleId !== "me";
  const visitorName = params.name?.trim() || "";
  const { passport: ownPassport, updatePassportEntry, togglePassportHidden, removePassportEntry, profile } = useApp();
  const { shareContent } = useShare();

  // Share sheet: send a memory into duo chats / Account Chat as an
  // interactive preview, or externally to other apps.
  const [shareEntry, setShareEntry] = useState<PassportEntry | null>(null);

  function entryPreview(entry: PassportEntry): SharedContentPreview {
    const creator = profile
      ? profile.name2
        ? `${profile.name1} & ${profile.name2}`
        : profile.name1
      : undefined;
    const photo = entry.media?.find((m) => m.kind === "image");
    return {
      contentType: "memory",
      refId: entry.id,
      title: `${entry.emoji} ${entry.name}`,
      subtitle: entry.location ? `📍 ${entry.location}` : "A DuoDate Passport stamp",
      imageUri: photo?.uri,
      creator,
      route: "/passport",
    };
  }

  function sharePassportEntry(entry: PassportEntry) {
    const creator = profile
      ? profile.name2
        ? `${profile.name1} & ${profile.name2}`
        : profile.name1
      : undefined;
    const photo = entry.media?.find((m) => m.kind === "image");
    shareContent({
      type: "passport",
      title: `${entry.emoji} ${entry.name}`,
      body: `A new stamp in our DuoDate Passport${entry.location ? ` · ${entry.location}` : ""}`,
      creator,
      imageSource: photo ? { uri: photo.uri } : null,
    });
  }

  const passport = useMemo(
    () =>
      isVisitor
        ? passportForCouple(params.coupleId!, Number(params.count ?? 0) || 0)
        : ownPassport,
    [isVisitor, params.coupleId, params.count, ownPassport],
  );

  const [showHidden, setShowHidden] = useState(false);
  const [detail, setDetail] = useState<PassportEntry | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [ratingDraft, setRatingDraft] = useState(0);

  const visible = useMemo(
    () =>
      [...passport]
        .filter((e) => showHidden || !e.hidden)
        .sort((a, b) => (b.dateCompleted ?? "").localeCompare(a.dateCompleted ?? "")),
    [passport, showHidden],
  );

  const totalCount = passport.length;
  const categoryCount = new Set(passport.map((e) => e.category)).size;
  const placeCount = new Set(
    passport.map((e) => (e.location ?? "").trim().toLowerCase()).filter(Boolean),
  ).size;

  function openDetail(entry: PassportEntry) {
    setDetail(entry);
    setNoteDraft(entry.notes ?? "");
    setRatingDraft(entry.rating ?? 0);
  }

  function saveNote() {
    if (!detail) return;
    updatePassportEntry(detail.id, { notes: noteDraft.trim() || undefined });
    setDetail((prev) => (prev ? { ...prev, notes: noteDraft.trim() || undefined } : prev));
  }

  function saveRating(next: number) {
    if (!detail) return;
    const value = next === ratingDraft ? 0 : next;
    setRatingDraft(value);
    updatePassportEntry(detail.id, { rating: value || undefined });
    setDetail((prev) => (prev ? { ...prev, rating: value || undefined } : prev));
  }

  function onRemove(entry: PassportEntry) {
    confirmDialog({
      title: "Remove stamp",
      message: `Remove "${entry.name}" from your passport?`,
      confirmText: "Remove",
      destructive: true,
      onConfirm: () => {
        removePassportEntry(entry.id);
        setDetail(null);
      },
    });
  }

  return (
    <View style={styles.container}>
      <PageHeader
        title={isVisitor && visitorName ? `${visitorName}'s Passport` : "DuoDate Passport"}
        subtitle={`${totalCount} ${totalCount === 1 ? "stamp" : "stamps"} collected`}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Passport cover / stats */}
        <View style={styles.cover}>
          <View style={styles.coverTop}>
            <Feather name="award" size={22} color="#fff" />
            <Text style={styles.coverTitle}>{isVisitor ? "Their Adventures" : "Our Adventures"}</Text>
          </View>
          <Text style={styles.coverSub}>
            {isVisitor ? "Experiences they've completed together." : "Every experience you complete earns a stamp."}
          </Text>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statNum}>{totalCount}</Text>
              <Text style={styles.statLabel}>Stamps</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNum}>{categoryCount}</Text>
              <Text style={styles.statLabel}>Categories</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNum}>{placeCount}</Text>
              <Text style={styles.statLabel}>Places</Text>
            </View>
          </View>
        </View>

        {/* Hidden toggle */}
        {passport.some((e) => e.hidden) ? (
          <TouchableOpacity
            style={styles.hiddenToggle}
            onPress={() => setShowHidden((s) => !s)}
            activeOpacity={0.8}
          >
            <Feather name={showHidden ? "eye-off" : "eye"} size={14} color={activeColors().primary} />
            <Text style={styles.hiddenToggleText}>
              {showHidden ? "Hide private stamps" : "Show private stamps"}
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* Stamp grid */}
        {visible.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="map-pin" size={28} color={activeColors().primary} />
            <Text style={styles.emptyTitle}>No stamps yet</Text>
            <Text style={styles.emptyText}>
              {isVisitor
                ? "This couple hasn't logged any adventures yet."
                : "Complete a bucket list goal or an experience to earn your first passport stamp."}
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {visible.map((entry) => (
              <TouchableOpacity
                key={entry.id}
                style={styles.stamp}
                onPress={() => openDetail(entry)}
                activeOpacity={0.85}
              >
                <View style={styles.stampEmojiWrap}>
                  <Text style={styles.stampEmoji}>{entry.emoji}</Text>
                </View>
                <Text style={styles.stampName} numberOfLines={2}>
                  {entry.name}
                </Text>
                <Text style={styles.stampDate}>{formatDate(entry.dateCompleted)}</Text>
                {entry.rating ? (
                  <View style={styles.stampStars}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Ionicons
                        key={n}
                        name={n <= entry.rating! ? "star" : "star-outline"}
                        size={9}
                        color={n <= entry.rating! ? "#FFB300" : "rgba(0,0,0,0.2)"}
                      />
                    ))}
                  </View>
                ) : null}
                {entry.hidden ? (
                  <View style={styles.stampLock}>
                    <Feather name="lock" size={10} color="#fff" />
                  </View>
                ) : null}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Detail modal */}
      <Modal visible={!!detail} animationType="slide" transparent onRequestClose={() => setDetail(null)}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.sheetHandle} />
            {detail ? (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={styles.detailHead}>
                  <Text style={styles.detailEmoji}>{detail.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailName}>{detail.name}</Text>
                    <Text style={styles.detailMeta}>
                      {SOURCE_LABEL[detail.source] ?? detail.source} · {formatDate(detail.dateCompleted)}
                    </Text>
                    {detail.location ? (
                      <Text style={styles.detailMeta}>📍 {detail.location}</Text>
                    ) : null}
                  </View>
                  {!detail.hidden ? (
                    <TouchableOpacity
                      style={styles.detailShareBtn}
                      onPress={() => setShareEntry(detail)}
                      activeOpacity={0.7}
                    >
                      <Feather name="share-2" size={18} color={activeColors().primary} />
                    </TouchableOpacity>
                  ) : null}
                </View>

                {detail.media && detail.media.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginTop: 14 }}>
                    {detail.media.map((m, i) => (
                      <MediaView
                        key={i}
                        uri={m.uri}
                        kind={m.kind}
                        style={styles.detailMedia}
                        controls
                      />
                    ))}
                  </ScrollView>
                ) : null}

                {(!isVisitor || !!detail.rating) ? (
                  <>
                    <Text style={styles.inputLabel}>{isVisitor ? "Their rating" : "Your rating"}</Text>
                    <View style={styles.starRow}>
                      {[1, 2, 3, 4, 5].map((n) => {
                        const filled = n <= (isVisitor ? detail.rating ?? 0 : ratingDraft);
                        const star = (
                          <Ionicons
                            name={filled ? "star" : "star-outline"}
                            size={30}
                            color={filled ? "#FFB300" : "rgba(0,0,0,0.25)"}
                          />
                        );
                        return isVisitor ? (
                          <View key={n}>{star}</View>
                        ) : (
                          <TouchableOpacity
                            key={n}
                            onPress={() => saveRating(n)}
                            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                            activeOpacity={0.7}
                          >
                            {star}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </>
                ) : null}

                {isVisitor ? (
                  detail.notes ? (
                    <>
                      <Text style={styles.inputLabel}>Notes</Text>
                      <Text style={styles.readNote}>{detail.notes}</Text>
                    </>
                  ) : null
                ) : (
                  <>
                    <Text style={styles.inputLabel}>Notes</Text>
                    <TextInput
                      style={[styles.input, styles.inputMultiline]}
                      value={noteDraft}
                      onChangeText={setNoteDraft}
                      onBlur={saveNote}
                      placeholder="Add a memory…"
                      placeholderTextColor={activeColors().mutedForeground}
                      multiline
                    />
                  </>
                )}

                {!isVisitor ? (
                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.switchLabel}>Keep this stamp private</Text>
                      <Text style={styles.switchSub}>Private stamps stay off your public passport.</Text>
                    </View>
                    <Switch
                      value={detail.hidden}
                      onValueChange={() => {
                        togglePassportHidden(detail.id);
                        setDetail((prev) => (prev ? { ...prev, hidden: !prev.hidden } : prev));
                      }}
                      trackColor={{ true: activeColors().primary, false: "#ccc" }}
                    />
                  </View>
                ) : null}

                <View style={styles.sheetActions}>
                  {!isVisitor ? (
                    <TouchableOpacity style={styles.removeBtn} onPress={() => onRemove(detail)} activeOpacity={0.85}>
                      <Feather name="trash-2" size={15} color="#B32922" />
                      <Text style={styles.removeBtnText}>Remove</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    style={styles.saveBtn}
                    onPress={() => {
                      if (!isVisitor) saveNote();
                      setDetail(null);
                    }}
                    activeOpacity={0.9}
                  >
                    <Text style={styles.saveBtnText}>{isVisitor ? "Close" : "Done"}</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Share memory into chats / Account Chat / other apps */}
      <ShareSheet
        post={null}
        content={shareEntry ? entryPreview(shareEntry) : null}
        onShareExternal={shareEntry ? () => sharePassportEntry(shareEntry) : undefined}
        onClose={() => setShareEntry(null)}
      />
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.card },
  cover: {
    margin: 16,
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: activeColors().primary,
  },
  coverTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  coverTitle: { fontSize: 19, fontFamily: "Inter_600SemiBold", color: "#fff", letterSpacing: -0.3 },
  coverSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.85)", marginTop: 6 },
  statsRow: { flexDirection: "row", alignItems: "center", marginTop: 18 },
  stat: { flex: 1, alignItems: "center" },
  statDivider: { width: 1, height: 32, backgroundColor: "rgba(255,255,255,0.25)" },
  statNum: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#fff" },
  statLabel: { fontSize: 11.5, fontFamily: "Inter_500Medium", color: "rgba(255,255,255,0.8)", marginTop: 2 },
  hiddenToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 4,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: activeColors().border,
    backgroundColor: "#F7F4FF",
  },
  hiddenToggleText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: activeColors().primary },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  stamp: {
    width: "33.333%",
    padding: 6,
    alignItems: "center",
  },
  stampEmojiWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: activeColors().primary,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F7F4FF",
  },
  stampEmoji: { fontSize: 34 },
  stampName: { fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: c.text, textAlign: "center", marginTop: 8 },
  stampDate: { fontSize: 10.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  stampLock: {
    position: "absolute",
    top: 6,
    right: 18,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  empty: { alignItems: "center", gap: 8, paddingVertical: 40, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: c.text },
  emptyText: { fontSize: 13.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, textAlign: "center", lineHeight: 20 },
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
  detailHead: { flexDirection: "row", alignItems: "center", gap: 14 },
  detailShareBtn: {
    width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: c.border, backgroundColor: "rgba(76,41,179,0.06)",
  },
  detailEmoji: { fontSize: 44 },
  detailName: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: c.text },
  detailMeta: { fontSize: 13, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  detailMedia: { width: 220, height: 220, borderRadius: 14, borderWidth: 1, borderColor: activeColors().border },
  inputLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: c.text, marginTop: 18, marginBottom: 6 },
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
  readNote: { fontSize: 14.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 21 },
  starRow: { flexDirection: "row", gap: 10, marginTop: 2 },
  stampStars: { flexDirection: "row", gap: 1, marginTop: 3 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16 },
  switchLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: c.text },
  switchSub: { fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  sheetActions: { flexDirection: "row", gap: 12, marginTop: 20, marginBottom: 8 },
  removeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.destructive,
    backgroundColor: c.card,
  },
  removeBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: c.destructive },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center", backgroundColor: activeColors().primary },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#fff" },
}));
