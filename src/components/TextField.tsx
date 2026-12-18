import { StyleSheet, Text, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from "react-native";
import { colors, font, radius } from "../theme/theme";

interface Props {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string | null;
  prefix?: string;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  maxLength?: number;
  secureTextEntry?: boolean;
  autoCapitalize?: TextInputProps["autoCapitalize"];
  autoComplete?: TextInputProps["autoComplete"];
  optional?: boolean;
}

export function TextField({ label, error, prefix, optional, multiline, ...input }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        {label}
        {optional ? <Text style={styles.optional}> (optional)</Text> : null}
      </Text>
      <View style={[styles.field, multiline && styles.multiline, !!error && styles.fieldError]}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          {...input}
          multiline={multiline}
          style={[styles.input, multiline && { minHeight: 64, textAlignVertical: "top" }]}
          placeholderTextColor={colors.muted}
          accessibilityLabel={label}
        />
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  optional: { color: colors.muted, opacity: 0.7 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  multiline: { alignItems: "flex-start", paddingTop: 4 },
  fieldError: { borderColor: colors.danger },
  prefix: { fontSize: font.size.md, color: colors.text, fontWeight: font.weight.medium, marginRight: 10 },
  input: { flex: 1, fontSize: font.size.md, color: colors.text, paddingVertical: 12 },
  error: { color: colors.danger, fontSize: font.size.xs, marginTop: 5 },
});
