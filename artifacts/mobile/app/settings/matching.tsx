import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import PageHeader from "@/components/PageHeader";
import { useApp } from "@/context/AppContext";

export default function MatchingSettingsScreen() {
  const { matchingEnabled, setMatchingEnabled } = useApp();

  function toggle() {
    Haptics.selectionAsync();
    setMatchingEnabled(!matchingEnabled);
  }

  return (
    <View style={s.container}>
      <PageHeader title="Matching" subtitle="Control whether you take part in matching" />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={s.intro}>
          Turn matching off if you'd rather just browse. When it's off you won't
          appear in others' discovery, and swiping and match suggestions are
          hidden for you. You can still explore the feed, experiences and
          messages.
        </Text>

        <View style={s.card}>
          <View style={s.row}>
            <View style={[s.icon, { backgroundColor: "#4C29B3" + "20" }]}>
              <Feather name="heart" size={16} color="#4C29B3" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Matching features</Text>
              <Text style={s.sub}>
                {matchingEnabled
                  ? "You're discoverable and can match with others"
                  : "Matching is turned off"}
              </Text>
            </View>
            <Switch
              value={matchingEnabled}
              onValueChange={toggle}
              trackColor={{ false: "rgba(76,41,179,0.22)", true: "#4C29B3" }}
              thumbColor="#fff"
              ios_backgroundColor="rgba(76,41,179,0.22)"
            />
          </View>
        </View>

        <Text style={s.note}>
          Existing matches and conversations are kept. You can turn matching back
          on any time.
        </Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  content: { padding: 16, paddingBottom: 60, gap: 14 },
  intro: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.55)", lineHeight: 19, paddingHorizontal: 4 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 20, paddingHorizontal: 16, borderWidth: 1, borderColor: "#000000" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#000000" },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.5)", marginTop: 1 },
  note: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(0,0,0,0.35)", lineHeight: 18, paddingHorizontal: 4 },
});
