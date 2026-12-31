import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { monthLabel } from "../lib/date";
import { colors, font, radius } from "../theme/theme";

// Shown on an expense claim that was paid together with a month's salary.
export function SalaryTag({ month }: { month: string }) {
  return (
    <View style={styles.tag} accessible accessibilityLabel={`Added to the ${monthLabel(month)} salary`}>
      <Ionicons name="wallet-outline" size={13} color={colors.primary} />
      <Text style={styles.text}>Added to salary · {monthLabel(month)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, marginTop: 8 },
  text: { fontSize: font.size.xs, fontWeight: font.weight.semibold, color: colors.primary },
});
