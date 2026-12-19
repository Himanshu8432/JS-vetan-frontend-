import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { monthLabel, todayIso } from "../lib/date";
import { colors, font, radius } from "../theme/theme";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

interface Props {
  value: string; // "YYYY-MM"
  onChange: (month: string) => void;
  label?: string;
  maxMonth?: string; // latest month that can be chosen (default: this month)
  minYear?: number; // earliest year that can be chosen (default: 5 years back)
  // Renders the field itself. Without it, a bordered box is shown.
  children?: (open: () => void) => React.ReactNode;
}

// Pick a month and a year. A year stepper on top and a 12-month grid below; months after maxMonth are greyed out.
export function MonthYearField({ value, onChange, label, maxMonth, minYear, children }: Props) {
  const max = maxMonth ?? todayIso().slice(0, 7);
  const maxYear = Number(max.slice(0, 4));
  const firstYear = minYear ?? maxYear - 5;
  const [visible, setVisible] = useState(false);
  const [year, setYear] = useState(Number(value.slice(0, 4)));

  const open = () => {
    setYear(Number(value.slice(0, 4)));
    setVisible(true);
  };
  const pick = (m: number) => {
    onChange(`${year}-${String(m).padStart(2, "0")}`);
    setVisible(false);
  };

  return (
    <>
      {children ? (
        children(open)
      ) : (
        <View>
          {label ? <Text style={styles.label}>{label}</Text> : null}
          <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`${label ?? "Month"}: ${monthLabel(value)}. Tap to change`} style={styles.field}>
            <Text style={styles.value}>{monthLabel(value)}</Text>
            <Ionicons name="calendar-outline" size={18} color={colors.muted} />
          </Pressable>
        </View>
      )}
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <Pressable style={styles.backdrop} onPress={() => setVisible(false)} accessibilityLabel="Close">
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.yearRow}>
              <Pressable
                onPress={() => setYear(year - 1)}
                disabled={year <= firstYear}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Previous year"
                style={[styles.arrow, year <= firstYear && { opacity: 0.3 }]}
              >
                <Ionicons name="chevron-back" size={22} color={colors.text} />
              </Pressable>
              <Text style={styles.year} accessibilityLiveRegion="polite">
                {year}
              </Text>
              <Pressable
                onPress={() => setYear(year + 1)}
                disabled={year >= maxYear}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Next year"
                style={[styles.arrow, year >= maxYear && { opacity: 0.3 }]}
              >
                <Ionicons name="chevron-forward" size={22} color={colors.text} />
              </Pressable>
            </View>
            <View style={styles.grid}>
              {MONTHS.map((name, i) => {
                const m = i + 1;
                const key = `${year}-${String(m).padStart(2, "0")}`;
                const disabled = key > max;
                const selected = key === value;
                return (
                  <Pressable
                    key={name}
                    onPress={() => pick(m)}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={monthLabel(key)}
                    accessibilityState={{ selected, disabled }}
                    style={[styles.cell, selected && styles.cellOn, disabled && { opacity: 0.3 }]}
                  >
                    <Text style={[styles.cellText, selected && { color: colors.white }]}>{name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  value: { fontSize: font.size.md, color: colors.text },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center", padding: 24 },
  sheet: { width: "100%", maxWidth: 360, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16 },
  yearRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  arrow: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  year: { fontSize: font.size.lg, fontWeight: font.weight.bold, color: colors.text },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  cell: { width: "23%", flexGrow: 1, minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  cellOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  cellText: { fontSize: font.size.md, color: colors.text, fontWeight: font.weight.semibold },
});
