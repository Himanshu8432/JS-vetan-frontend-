import { Ionicons } from "@expo/vector-icons";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { formatDate, isoToLocalDate, isValidIso, toIsoLocal } from "../lib/date";
import { colors, font, radius } from "../theme/theme";
import { TextField } from "./TextField";

interface Props {
  label: string;
  value: string; // "YYYY-MM-DD"
  onChange: (iso: string) => void;
  error?: string | null;
  maximumDate?: Date;
  minimumDate?: Date;
}

// Android: the system calendar dialog. Elsewhere (web preview): a plain YYYY-MM-DD text box.
export function DateField({ label, value, onChange, error, maximumDate, minimumDate }: Props) {
  if (Platform.OS !== "android") {
    return <TextField label={label} value={value} onChangeText={onChange} error={error} placeholder="YYYY-MM-DD" />;
  }

  const open = () =>
    DateTimePickerAndroid.open({
      value: isValidIso(value) ? isoToLocalDate(value) : new Date(),
      mode: "date",
      maximumDate,
      minimumDate,
      onValueChange: (_e, d) => onChange(toIsoLocal(d)),
    });

  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${isValidIso(value) ? formatDate(value) : "not set"}. Tap to change`}
        style={[styles.field, !!error && { borderColor: colors.danger }]}
      >
        <Text style={styles.value}>{isValidIso(value) ? formatDate(value) : "Select date"}</Text>
        <Ionicons name="calendar-outline" size={18} color={colors.muted} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: font.size.sm, color: colors.muted, marginBottom: 6 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  value: { fontSize: font.size.md, color: colors.text },
  error: { color: colors.danger, fontSize: font.size.xs, marginTop: 5 },
});
