import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from "react-native";
import { colors, font, radius } from "../theme/theme";

interface Props {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "outline" | "danger-soft";
  style?: ViewStyle;
}

export function Button({ label, onPress, loading, disabled, variant = "primary", style }: Props) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [styles.base, styles[variant], pressed && styles.pressed, inactive && styles.inactive, style]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? colors.white : colors.primary} />
      ) : (
        <Text style={[styles.label, variant === "primary" ? styles.labelOnPrimary : variant === "danger-soft" ? styles.labelDanger : styles.labelOutline]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 52, borderRadius: radius.md, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  primary: { backgroundColor: colors.primary },
  outline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  "danger-soft": { backgroundColor: colors.dangerSoft },
  pressed: { opacity: 0.85 },
  inactive: { opacity: 0.6 },
  label: { fontSize: font.size.md, fontWeight: font.weight.semibold },
  labelOnPrimary: { color: colors.white },
  labelOutline: { color: colors.primary },
  labelDanger: { color: colors.danger },
});
