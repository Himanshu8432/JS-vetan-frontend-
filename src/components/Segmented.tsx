import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, font, radius } from "../theme/theme";

interface Props<T extends string> {
  label?: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}

export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row} accessibilityRole="tablist">
        {options.map((o) => (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: value === o.value }}
            onPress={() => onChange(o.value)}
            style={[styles.item, value === o.value && styles.active]}
          >
            <Text style={[styles.text, value === o.value && styles.textActive]}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  row: {
    flexDirection: "row",
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  item: { flex: 1, minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: radius.sm },
  active: { backgroundColor: colors.primary },
  text: { fontSize: font.size.sm, fontWeight: font.weight.semibold, color: colors.muted },
  textActive: { color: colors.white },
});
