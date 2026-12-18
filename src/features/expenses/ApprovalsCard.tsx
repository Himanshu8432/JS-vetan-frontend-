import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useApprovalSummary } from "../../api/expenses";
import { colors, font, radius } from "../../theme/theme";

// The way into the approvals screen. Renders nothing for staff who are not a sub admin.
export function ApprovalsCard() {
  const { data } = useApprovalSummary();
  if (!data?.isSubAdmin) return null;
  const n = data.waitingCount;
  const label = n === 0 ? "No claims waiting for you" : `${n} expense claim${n === 1 ? "" : "s"} to approve`;
  return (
    <Pressable style={[styles.card, n > 0 && { borderColor: colors.warning }]} onPress={() => router.push("/approvals")} accessibilityRole="button" accessibilityLabel={`${label}. Open approvals`}>
      <Ionicons name="shield-checkmark-outline" size={20} color={n > 0 ? colors.warning : colors.primary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>Sub admin approvals</Text>
        <Text style={styles.sub}>{label}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, minHeight: 48, marginTop: 10, marginBottom: 4 },
  title: { fontSize: font.size.sm, fontWeight: font.weight.bold, color: colors.text },
  sub: { fontSize: font.size.xs, color: colors.muted, marginTop: 1 },
});
