import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, font, radius } from "../theme/theme";

// Placeholder for screens that are built in a later phase.
export function ComingSoon({ title, phase, note }: { title: string; phase: string; note?: string }) {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Coming in {phase}</Text>
        {note ? <Text style={styles.note}>{note}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  title: { fontSize: font.size.xl, fontWeight: font.weight.bold, color: colors.text, marginBottom: 16 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 20, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: font.size.md, fontWeight: font.weight.semibold, color: colors.text },
  note: { marginTop: 6, fontSize: font.size.sm, color: colors.muted },
});
