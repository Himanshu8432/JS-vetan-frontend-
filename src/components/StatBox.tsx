import { StyleSheet, Text, View } from "react-native";
import { colors, font, radius } from "../theme/theme";

// A small colored count box ("21 Present"). Pass the tone colors from STATUS_META or the theme.
export function StatBox({ value, label, bg, fg }: { value: string | number; label: string; bg: string; fg: string }) {
  return (
    <View style={[styles.box, { backgroundColor: bg }]} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={[styles.value, { color: fg }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, borderRadius: radius.md, paddingVertical: 10, alignItems: "center" },
  value: { fontSize: font.size.lg, fontWeight: font.weight.bold },
  label: { fontSize: font.size.xs, color: colors.muted, marginTop: 1 },
});
