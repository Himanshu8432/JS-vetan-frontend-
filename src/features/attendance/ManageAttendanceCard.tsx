import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLeaveRequests } from "../../api/attendance";
import { useApprovalSummary } from "../../api/expenses";
import { colors, font, radius } from "../../theme/theme";

// The way into managing everyone's attendance. Renders nothing for staff who are not a sub admin.
export function ManageAttendanceCard() {
  const { data } = useApprovalSummary();
  if (!data?.isSubAdmin) return null;
  return <Card />;
}

// Only rendered for a sub admin, because the leave list is closed to everyone else.
function Card() {
  const leave = useLeaveRequests("PENDING");
  const n = leave.data?.pendingCount ?? 0;
  const sub = n > 0 ? `${n} leave request${n === 1 ? "" : "s"} waiting` : "Mark and correct staff attendance";
  return (
    <Pressable style={[styles.card, n > 0 && { borderColor: colors.warning }]} onPress={() => router.push("/team-attendance")} accessibilityRole="button" accessibilityLabel={`Manage attendance. ${sub}`}>
      <Ionicons name="calendar-outline" size={20} color={n > 0 ? colors.warning : colors.primary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>Manage attendance</Text>
        <Text style={styles.sub}>{sub}</Text>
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
