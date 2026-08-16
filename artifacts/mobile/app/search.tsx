import { themed, activeColors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { FEED_POSTS } from "@/data/feedData";
import { MOCK_BUSINESSES } from "@/data/businessData";
import { ALL_INTERESTS } from "@/data/mockData";

const ACCENT = "#4C29B3";
const HASHTAG_RE = /#\w+/g;

type Row =
  | { kind: "header"; key: string; label: string }
  | { kind: "profile"; key: string; id: string; title: string; sub: string; icon: keyof typeof Feather.glyphMap }
  | { kind: "hashtag"; key: string; tag: string; count: number }
  | { kind: "interest"; key: string; label: string }
  | { kind: "location"; key: string; label: string; count: number }
  | { kind: "community"; key: string; id: string; title: string; sub: string }
  | { kind: "recommendation"; key: string; id: string; title: string; sub: string }
  | { kind: "empty"; key: string; label: string };

function coupleTitle(names: [string, string], duoName?: string): string {
  if (duoName) return duoName;
  return names.filter(Boolean).join(" & ");
}

function accountLabel(type?: string): string {
  switch (type) {
    case "business": return "Business";
    case "friends": return "Duo";
    case "group": return "Group";
    default: return "Couple";
  }
}

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couples, userPosts, communityQuestions, recommendations } = useApp();
  const [query, setQuery] = useState("");
  // Inline drill-down state: an interest or location the user tapped.
  const [drill, setDrill] = useState<{ type: "interest" | "location"; value: string } | null>(null);

  const q = query.trim().toLowerCase();

  // ── Hashtag corpus (feed posts + user post captions) ──
  const hashtags = useMemo(() => {
    const counts = new Map<string, number>();
    const add = (text: string) => {
      const found = text.match(HASHTAG_RE);
      if (found) for (const h of found) {
        const t = h.toLowerCase();
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    };
    for (const p of FEED_POSTS) add(p.content);
    for (const p of userPosts) add(p.caption);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([tag, count]) => ({ tag, count }));
  }, [userPosts]);

  // ── All locations across couples ──
  const locations = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of couples) {
      if (c.location) counts.set(c.location, (counts.get(c.location) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, count }));
  }, [couples]);

  // ── Couples matching an interest / location for drill-down ──
  const drillCouples = useMemo(() => {
    if (!drill) return [];
    if (drill.type === "interest") {
      return couples.filter((c) => (c.interests ?? []).includes(drill.value));
    }
    return couples.filter((c) => c.location === drill.value);
  }, [drill, couples]);

  // ── Build result rows for the current query ──
  const rows = useMemo<Row[]>(() => {
    if (!q) return [];
    const out: Row[] = [];

    // Profiles (couple / duo / group names).
    const profileMatches = couples.filter((c) => {
      if (c.accountType === "business") return false;
      const hay = [coupleTitle(c.names, c.duoName), c.names.join(" "), c.location]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
    if (profileMatches.length) {
      out.push({ kind: "header", key: "h-profiles", label: "Profiles" });
      for (const c of profileMatches.slice(0, 12)) {
        out.push({
          kind: "profile",
          key: `p-${c.id}`,
          id: c.id,
          title: coupleTitle(c.names, c.duoName),
          sub: `${accountLabel(c.accountType)} · ${c.location}`,
          icon: "users",
        });
      }
    }

    // Businesses — business couples + mock businesses.
    const bizCoupleMatches = couples.filter(
      (c) =>
        c.accountType === "business" &&
        [c.business?.name, coupleTitle(c.names, c.duoName), c.location]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q),
    );
    const bizMatches = MOCK_BUSINESSES.filter((b) =>
      [b.name, b.owners, b.industry, b.location].join(" ").toLowerCase().includes(q),
    );
    if (bizCoupleMatches.length || bizMatches.length) {
      out.push({ kind: "header", key: "h-biz", label: "Businesses" });
      for (const c of bizCoupleMatches.slice(0, 8)) {
        out.push({
          kind: "profile",
          key: `bc-${c.id}`,
          id: c.id,
          title: c.business?.name || coupleTitle(c.names, c.duoName),
          sub: `Business · ${c.location}`,
          icon: "briefcase",
        });
      }
      const seen = new Set(bizCoupleMatches.map((c) => c.id));
      for (const b of bizMatches.slice(0, 8)) {
        // A mock business linked to an already-listed couple is a duplicate.
        if (b.coupleId && seen.has(b.coupleId)) continue;
        out.push({
          kind: "profile",
          key: `b-${b.id}`,
          id: b.coupleId || b.id,
          title: b.name,
          sub: `${b.industry} · ${b.location}`,
          icon: "briefcase",
        });
      }
    }

    // Creators — couples with creator metadata.
    const creatorMatches = couples.filter(
      (c) =>
        c.creator &&
        [coupleTitle(c.names, c.duoName), ...(c.creator.categories ?? [])]
          .join(" ")
          .toLowerCase()
          .includes(q),
    );
    if (creatorMatches.length) {
      out.push({ kind: "header", key: "h-creators", label: "Creators" });
      for (const c of creatorMatches.slice(0, 8)) {
        out.push({
          kind: "profile",
          key: `cr-${c.id}`,
          id: c.id,
          title: coupleTitle(c.names, c.duoName),
          sub: `Creator · ${(c.creator?.categories ?? []).slice(0, 2).join(", ")}`,
          icon: "star",
        });
      }
    }

    // Hashtags.
    const bareTag = q.startsWith("#") ? q.slice(1) : q;
    const tagMatches = hashtags.filter((h) => h.tag.slice(1).includes(bareTag));
    if (bareTag && tagMatches.length) {
      out.push({ kind: "header", key: "h-tags", label: "Hashtags" });
      for (const h of tagMatches.slice(0, 12)) {
        out.push({ kind: "hashtag", key: `t-${h.tag}`, tag: h.tag, count: h.count });
      }
    }

    // Interests.
    const interestMatches = ALL_INTERESTS.filter((i) => i.toLowerCase().includes(q));
    if (interestMatches.length) {
      out.push({ kind: "header", key: "h-interests", label: "Interests" });
      for (const i of interestMatches.slice(0, 12)) {
        out.push({ kind: "interest", key: `i-${i}`, label: i });
      }
    }

    // Locations.
    const locMatches = locations.filter((l) => l.label.toLowerCase().includes(q));
    if (locMatches.length) {
      out.push({ kind: "header", key: "h-locations", label: "Locations" });
      for (const l of locMatches.slice(0, 10)) {
        out.push({ kind: "location", key: `l-${l.label}`, label: l.label, count: l.count });
      }
    }

    // Community posts.
    const communityMatches = communityQuestions.filter(
      (cq) => `${cq.title} ${cq.body ?? ""}`.toLowerCase().includes(q),
    );
    if (communityMatches.length) {
      out.push({ kind: "header", key: "h-community", label: "Community" });
      for (const cq of communityMatches.slice(0, 8)) {
        out.push({
          kind: "community",
          key: `cq-${cq.id}`,
          id: cq.id,
          title: cq.title,
          sub: `${cq.category} · ${cq.author.name}`,
        });
      }
    }

    // Recommendations.
    const recMatches = recommendations.filter((r) =>
      `${r.venueName} ${r.location} ${r.description}`.toLowerCase().includes(q),
    );
    if (recMatches.length) {
      out.push({ kind: "header", key: "h-recs", label: "Recommendations" });
      for (const r of recMatches.slice(0, 8)) {
        out.push({
          kind: "recommendation",
          key: `r-${r.id}`,
          id: r.id,
          title: r.venueName,
          sub: `${r.category} · ${r.location}`,
        });
      }
    }

    if (!out.length) out.push({ kind: "empty", key: "empty", label: `No results for “${query.trim()}”` });
    return out;
  }, [q, query, couples, hashtags, locations, communityQuestions, recommendations]);

  // ── Trending / suggested when query is empty ──
  const suggestedProfiles = useMemo(
    () => couples.filter((c) => c.accountType !== "business").slice(0, 5),
    [couples],
  );

  function openCouple(id: string) {
    Haptics.selectionAsync();
    router.push(`/couple/${id}` as any);
  }

  function onHashtag(tag: string) {
    Haptics.selectionAsync();
    setDrill(null);
    setQuery(tag);
  }

  function onInterest(value: string) {
    Haptics.selectionAsync();
    setDrill({ type: "interest", value });
  }

  function onLocation(value: string) {
    Haptics.selectionAsync();
    setDrill({ type: "location", value });
  }

  const showEmptyState = !q && !drill;

  return (
    <View style={[s.container, { paddingTop: insets.top + 8 }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
      {/* ── Search bar ── */}
      <View style={s.topRow}>
        <TouchableOpacity
          onPress={() => (drill ? setDrill(null) : router.back())}
          hitSlop={10}
          style={s.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={22} color={activeColors().text} />
        </TouchableOpacity>
        <View style={s.inputWrap}>
          <Feather name="search" size={16} color={activeColors().mutedForeground} />
          <TextInput
            style={s.input}
            value={query}
            onChangeText={(t) => { setDrill(null); setQuery(t); }}
            placeholder="Search DuoDate"
            placeholderTextColor={activeColors().mutedForeground}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(""); setDrill(null); }} hitSlop={8}>
              <Feather name="x-circle" size={16} color={activeColors().mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Inline drill-down (interest / location → couples) ── */}
      {drill ? (
        <FlatList
          data={drillCouples}
          keyExtractor={(c) => c.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          ListHeaderComponent={
            <View style={s.drillHeader}>
              <Text style={s.drillTitle}>
                {drill.type === "interest" ? `Duos into ${drill.value}` : `Duos in ${drill.value}`}
              </Text>
              <Text style={s.drillSub}>
                {drillCouples.length} {drillCouples.length === 1 ? "profile" : "profiles"}
              </Text>
            </View>
          }
          ListEmptyComponent={
            <Text style={s.emptyText}>No profiles found for this {drill.type}.</Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={s.result}
              onPress={() => openCouple(item.id)}
              activeOpacity={0.75}
            >
              <View style={s.resultIcon}>
                <Feather name="users" size={15} color={ACCENT} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.resultTitle} numberOfLines={1}>
                  {coupleTitle(item.names, item.duoName)}
                </Text>
                <Text style={s.resultSub} numberOfLines={1}>
                  {accountLabel(item.accountType)} · {item.location}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
            </TouchableOpacity>
          )}
        />
      ) : showEmptyState ? (
        <FlatList
          data={suggestedProfiles}
          keyExtractor={(c) => c.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          ListHeaderComponent={
            <View>
              {hashtags.length > 0 && (
                <>
                  <Text style={s.sectionLabel}>Trending hashtags</Text>
                  <View style={s.tagChips}>
                    {hashtags.slice(0, 16).map((h) => (
                      <TouchableOpacity
                        key={h.tag}
                        style={s.chip}
                        onPress={() => onHashtag(h.tag)}
                        activeOpacity={0.8}
                      >
                        <Text style={s.chipText}>{h.tag}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}
              <Text style={[s.sectionLabel, { marginTop: 20 }]}>Suggested profiles</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={s.result}
              onPress={() => openCouple(item.id)}
              activeOpacity={0.75}
            >
              <View style={s.resultIcon}>
                <Feather name="users" size={15} color={ACCENT} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.resultTitle} numberOfLines={1}>
                  {coupleTitle(item.names, item.duoName)}
                </Text>
                <Text style={s.resultSub} numberOfLines={1}>
                  {accountLabel(item.accountType)} · {item.location}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
            </TouchableOpacity>
          )}
        />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.key}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          renderItem={({ item }) => {
            switch (item.kind) {
              case "header":
                return <Text style={s.sectionLabel}>{item.label}</Text>;
              case "empty":
                return <Text style={s.emptyText}>{item.label}</Text>;
              case "profile":
                return (
                  <TouchableOpacity style={s.result} onPress={() => openCouple(item.id)} activeOpacity={0.75}>
                    <View style={s.resultIcon}>
                      <Feather name={item.icon} size={15} color={ACCENT} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.resultTitle} numberOfLines={1}>{item.title}</Text>
                      <Text style={s.resultSub} numberOfLines={1}>{item.sub}</Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
                  </TouchableOpacity>
                );
              case "hashtag":
                return (
                  <TouchableOpacity style={s.result} onPress={() => onHashtag(item.tag)} activeOpacity={0.75}>
                    <View style={s.resultIcon}>
                      <Feather name="hash" size={15} color={ACCENT} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.resultTitle} numberOfLines={1}>{item.tag}</Text>
                      <Text style={s.resultSub} numberOfLines={1}>
                        {item.count} {item.count === 1 ? "post" : "posts"}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
                  </TouchableOpacity>
                );
              case "interest":
                return (
                  <TouchableOpacity style={s.result} onPress={() => onInterest(item.label)} activeOpacity={0.75}>
                    <View style={s.resultIcon}>
                      <Feather name="tag" size={15} color={ACCENT} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.resultTitle} numberOfLines={1}>{item.label}</Text>
                      <Text style={s.resultSub} numberOfLines={1}>See duos into {item.label}</Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
                  </TouchableOpacity>
                );
              case "location":
                return (
                  <TouchableOpacity style={s.result} onPress={() => onLocation(item.label)} activeOpacity={0.75}>
                    <View style={s.resultIcon}>
                      <Feather name="map-pin" size={15} color={ACCENT} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.resultTitle} numberOfLines={1}>{item.label}</Text>
                      <Text style={s.resultSub} numberOfLines={1}>
                        {item.count} {item.count === 1 ? "duo here" : "duos here"}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
                  </TouchableOpacity>
                );
              case "community":
                return (
                  <TouchableOpacity
                    style={s.result}
                    onPress={() => { Haptics.selectionAsync(); router.push("/community" as any); }}
                    activeOpacity={0.75}
                  >
                    <View style={s.resultIcon}>
                      <Feather name="help-circle" size={15} color={ACCENT} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.resultTitle} numberOfLines={2}>{item.title}</Text>
                      <Text style={s.resultSub} numberOfLines={1}>{item.sub}</Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
                  </TouchableOpacity>
                );
              case "recommendation":
                return (
                  <TouchableOpacity
                    style={s.result}
                    onPress={() => { Haptics.selectionAsync(); router.push("/recommendations" as any); }}
                    activeOpacity={0.75}
                  >
                    <View style={s.resultIcon}>
                      <Feather name="map" size={15} color={ACCENT} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.resultTitle} numberOfLines={1}>{item.title}</Text>
                      <Text style={s.resultSub} numberOfLines={1}>{item.sub}</Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={activeColors().mutedForeground} />
                  </TouchableOpacity>
                );
              default:
                return null;
            }
          }}
        />
      )}
      </KeyboardAvoidingView>
    </View>
  );
}

const s = themed((c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.background, paddingHorizontal: 16 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  backBtn: { paddingVertical: 6, paddingRight: 2 },
  inputWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    paddingHorizontal: 12,
    height: 44,
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 14.5,
    fontFamily: "Inter_400Regular",
    color: c.text,
    paddingVertical: 0,
    textAlignVertical: "center",
    includeFontPadding: false,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontFamily: "Inter_600SemiBold",
    color: c.mutedForeground,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 14,
    marginBottom: 4,
  },
  tagChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: c.primary },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: c.mutedForeground,
    textAlign: "center",
    marginTop: 30,
  },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
  },
  resultIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(76,41,179,0.10)",
  },
  resultTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: c.text },
  resultSub: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
  drillHeader: { paddingVertical: 10 },
  drillTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: c.text },
  drillSub: { fontSize: 12.5, fontFamily: "Inter_400Regular", color: c.mutedForeground, marginTop: 2 },
}));
