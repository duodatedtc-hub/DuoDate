import { themed } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  MONTHS,
  makeTogether,
  parseTogether,
  togetherYears,
} from "@/constants/profileDetails";

/**
 * Two "dropdown" fields (Month + Year) for picking a "Together for" date.
 * Stores/emits the value as "YYYY-MM". Shared by onboarding and edit-profile.
 */
export default function MonthYearPicker({
  value,
  onChange,
}: {
  value?: string;
  onChange: (v: string) => void;
}) {
  const accent = "#4C29B3";
  const parsed = parseTogether(value);
  const [open, setOpen] = useState<null | "month" | "year">(null);
  const years = togetherYears();

  const monthLabel = parsed ? MONTHS[parsed.month - 1] : "Month";
  const yearLabel = parsed ? String(parsed.year) : "Year";

  function selectMonth(monthIndex: number) {
    const year = parsed?.year ?? new Date().getFullYear();
    onChange(makeTogether(year, monthIndex + 1));
    setOpen(null);
  }
  function selectYear(year: number) {
    const month = parsed?.month ?? 1;
    onChange(makeTogether(year, month));
    setOpen(null);
  }

  const options =
    open === "month"
      ? MONTHS.map((m, i) => ({ key: m, label: m, value: i }))
      : years.map((y) => ({ key: String(y), label: String(y), value: y }));

  return (
    <View style={mp.wrap}>
      <View style={mp.row}>
        <DropdownButton
          label={monthLabel}
          placeholder={!parsed}
          accent={accent}
          onPress={() => {
            Haptics.selectionAsync();
            setOpen("month");
          }}
        />
        <DropdownButton
          label={yearLabel}
          placeholder={!parsed}
          accent={accent}
          onPress={() => {
            Haptics.selectionAsync();
            setOpen("year");
          }}
        />
      </View>

      {parsed && (
        <TouchableOpacity
          style={mp.clear}
          onPress={() => {
            Haptics.selectionAsync();
            onChange("");
          }}
          activeOpacity={0.7}
        >
          <Feather name="x" size={13} color="rgba(21,16,31,0.5)" />
          <Text style={mp.clearText}>Clear</Text>
        </TouchableOpacity>
      )}

      <Modal
        visible={open !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(null)}
      >
        <Pressable style={mp.backdrop} onPress={() => setOpen(null)}>
          <Pressable style={mp.sheet} onPress={() => {}}>
            <Text style={mp.sheetTitle}>
              {open === "month" ? "Select month" : "Select year"}
            </Text>
            <FlatList
              data={options}
              keyExtractor={(it) => it.key}
              style={{ maxHeight: 340 }}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const active =
                  open === "month"
                    ? parsed?.month === item.value + 1
                    : parsed?.year === item.value;
                return (
                  <TouchableOpacity
                    style={mp.option}
                    activeOpacity={0.7}
                    onPress={() =>
                      open === "month"
                        ? selectMonth(item.value)
                        : selectYear(item.value)
                    }
                  >
                    <Text
                      style={[
                        mp.optionText,
                        active && { color: accent, fontFamily: "Inter_600SemiBold" },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {active && <Feather name="check" size={18} color={accent} />}
                  </TouchableOpacity>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function DropdownButton({
  label,
  placeholder,
  accent,
  onPress,
}: {
  label: string;
  placeholder: boolean;
  accent: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={mp.button} onPress={onPress} activeOpacity={0.8}>
      <Text
        style={[mp.buttonText, placeholder && { color: "rgba(21,16,31,0.4)" }]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <Feather name="chevron-down" size={18} color={accent} />
    </TouchableOpacity>
  );
}

const mp = themed((c) => StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: "row", gap: 10 },
  clear: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingVertical: 2,
  },
  clearText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "rgba(21,16,31,0.5)",
  },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
  },
  buttonText: {
    fontSize: 14.5,
    fontFamily: "Inter_500Medium",
    color: "#15101F",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  sheet: {
    backgroundColor: c.card,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  sheetTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "#15101F",
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  optionText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "#15101F",
  },
}));
