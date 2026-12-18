import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { LedgerEntry, LedgerType } from "../../api/types";
import { formatDate } from "../../lib/date";
import { formatInr } from "../../lib/format";
import { colors, font } from "../../theme/theme";

// Money out to the person raises what they owe (orange). Money back lowers it (green).
const META: Record<LedgerType, { label: string; sign: "+" | "−" | ""; color: string }> = {
  ADVANCE_GIVEN: { label: "Advance given", sign: "+", color: colors.warning },
  ADVANCE_REPAID: { label: "Advance repaid", sign: "−", color: colors.success },
  SALARY_PAID: { label: "Salary paid", sign: "", color: colors.text },
  ADJUSTMENT: { label: "Adjustment", sign: "", color: colors.text },
};

export function EntryRow({ entry, onDelete }: { entry: LedgerEntry; onDelete?: () => void }) {
  const m = META[entry.type];
  const amount = `${m.sign}${formatInr(entry.amountPaise)}`;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${m.label} ${amount} on ${formatDate(entry.date)}${entry.note ? `. ${entry.note}` : ""}`}>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{m.label}</Text>
        <Text style={styles.sub} numberOfLines={2}>
          {formatDate(entry.date)}
          {entry.note ? ` · ${entry.note}` : ""}
        </Text>
      </View>
      <Text style={[styles.amount, { color: m.color }]}>{amount}</Text>
      {onDelete && !entry.fromRequest && !entry.fromSalary ? (
        <Pressable onPress={onDelete} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Delete ${m.label} entry`} style={styles.del}>
          <Ionicons name="trash-outline" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 10 },
  label: { fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted, marginTop: 2 },
  amount: { fontSize: font.size.md, fontWeight: font.weight.bold },
  del: { padding: 4 },
});
