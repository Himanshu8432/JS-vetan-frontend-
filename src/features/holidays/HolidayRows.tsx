import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Holiday } from "../../api/types";
import { formatDayLong } from "../../lib/date";
import { colors, font, radius } from "../../theme/theme";

// A year's holidays as a list. Pass onDelete to show a remove button (admin only).
export function HolidayRows({ items, today, onDelete }: { items: Holiday[]; today: string; onDelete?: (h: Holiday) => void }) {
  if (items.length === 0) return <Text style={styles.empty}>No holidays listed for this year.</Text>;
  return (
    <View style={styles.card}>
      {items.map((h, i) => {
        const past = h.date < today;
        return (
          <View key={h.id} style={[styles.row, i > 0 && styles.border, past && { opacity: 0.55 }]}>
            <View style={styles.icon}>
              <Ionicons name="sunny-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{h.name}</Text>
              <Text style={styles.date}>
                {formatDayLong(h.date)}
                {h.date === today ? " · today" : ""}
              </Text>
            </View>
            {onDelete ? (
              <Pressable onPress={() => onDelete(h)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${h.name}`}>
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, minHeight: 58 },
  border: { borderTopWidth: 1, borderTopColor: colors.border },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  name: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  date: { fontSize: font.size.xs, color: colors.muted, marginTop: 1 },
  empty: { fontSize: font.size.sm, color: colors.muted, textAlign: "center", paddingVertical: 24 },
});
