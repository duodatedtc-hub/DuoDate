import { themed } from "@/constants/theme";
import { OWNERSHIP_CONFIRM_TEXT } from "@/utils/contentPolicy";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

/**
 * Copyright ownership confirmation checkbox shown in every upload composer.
 * Publishing must stay disabled until `checked` is true.
 */
export default function OwnershipCheckRow({
  checked,
  onToggle,
  text = OWNERSHIP_CONFIRM_TEXT,
}: {
  checked: boolean;
  onToggle: (v: boolean) => void;
  text?: string;
}) {
  return (
    <TouchableOpacity
      style={s.row}
      onPress={() => {
        Haptics.selectionAsync();
        onToggle(!checked);
      }}
      activeOpacity={0.8}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <View style={[s.box, checked && s.boxOn]}>
        {checked && <Feather name="check" size={13} color="#fff" />}
      </View>
      <Text style={s.text}>{text}</Text>
    </TouchableOpacity>
  );
}

const s = themed((c) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 10 },
    box: {
      width: 20,
      height: 20,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 1,
    },
    boxOn: { backgroundColor: "#4C29B3", borderColor: "#4C29B3" },
    text: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: c.mutedForeground, lineHeight: 17 },
  })
);
